import 'dotenv/config';
console.log("Loaded YouTube key:", process.env.YOUTUBE_API_KEY ? "✅ Found" : "❌ Missing");

import express from 'express';
import helmet from 'helmet';
import { createClient } from "@supabase/supabase-js";
import fetch from 'node-fetch';
import OpenAI from 'openai';
import rateLimit from 'express-rate-limit';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers
app.use(helmet({
  // This API serves JSON only; no need for CSP here
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: false,
  referrerPolicy: { policy: 'no-referrer' },
}));

// Add CORS support (allowlist)
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://souschefhub.com,https://www.souschefhub.com,https://app.souschefhub.com,https://api.souschefhub.com,http://localhost:8081,http://localhost:19006,http://localhost:3000')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
app.use((req, res, next) => {

  const origin = (req.headers.origin as string) || '';
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);

  }
  res.header('Vary', 'Origin');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, X-Internal-Auth, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(express.json());


// Rate limiting (trust proxy already enabled above)
const clientIp = (req: express.Request) =>
  ((req.headers['cf-connecting-ip'] as string) || (req.headers['x-forwarded-for'] as string) || req.ip);

const baseLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientIp as any,
});

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientIp as any,
  message: { ok: false, error: 'rate_limited' },
});

const strictLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: clientIp as any,
  message: { ok: false, error: 'rate_limited' },
});

app.use(baseLimiter);


const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(
  supabaseUrl!,
  supabaseServiceKey!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// Internal-only guard using header secret
const requireInternal: import('express').RequestHandler = (req, res, next) => {
  const secret = process.env.INTERNAL_API_SECRET || '';
  const header = (req.headers['x-internal-auth'] as string) || '';
  if (!secret || header !== secret) return res.status(401).json({ ok: false, error: 'unauthorized' });
  next();
};

// Dev-only guard: hide endpoints in production
const devOnly: import('express').RequestHandler = (_req, res, next) => {
  if (process.env.NODE_ENV === 'production') return res.status(404).end();
  next();
};

// Admin emails (keep in sync with frontend if duplicated)
const ADMIN_EMAILS = new Set([
  'rylorx4@gmail.com',
  'amonadarren@gmail.com',
  'saaskum12@gmail.com',
  'ahaas2026@gmail.com',
]);

// Verify admin based on Supabase auth token and allowlist
async function verifyAdmin(authToken: string | undefined): Promise<{ isAdmin: boolean; userId?: string; error?: string }> {
  if (!authToken) return { isAdmin: false, error: 'No authentication token provided' };
  try {
    const { data: { user }, error } = await supabase.auth.getUser(authToken);
    if (error || !user) return { isAdmin: false, error: 'Invalid authentication token' };
    const isAdminUser = !!(user.email && ADMIN_EMAILS.has(user.email.toLowerCase()));
    return { isAdmin: isAdminUser, userId: user.id };
  } catch (e: any) {
    return { isAdmin: false, error: e?.message || 'Authentication failed' };
  }
}

// Verify elevated (admin OR is_elevated flag in profiles)
async function verifyElevatedOrAdmin(authToken: string | undefined): Promise<{ isElevated: boolean; userId?: string; error?: string }> {
  if (!authToken) return { isElevated: false, error: 'No authentication token provided' };
  try {
    const { data: { user }, error } = await supabase.auth.getUser(authToken);
    if (error || !user) return { isElevated: false, error: 'Invalid authentication token' };
    if (user.email && ADMIN_EMAILS.has(user.email.toLowerCase())) return { isElevated: true, userId: user.id };
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_elevated')
      .eq('id', user.id)
      .single();
    if (profileError || !profile) return { isElevated: false, error: 'Profile not found' };
    return { isElevated: profile.is_elevated === true, userId: user.id };
  } catch (e: any) {
    return { isElevated: false, error: e?.message || 'Authentication failed' };
  }
}

// In-memory login guard store (per IP + identifier)
type GuardKey = string;
type GuardState = {
  failed: number;
  lastFailedAt: number; // epoch ms
  lockedUntil?: number; // epoch ms
};
const loginGuard = new Map<GuardKey, GuardState>();
const MAX_FAILED = 5;
const COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes

function guardKey(ip: string, identifier: string) {
  return `${ip}|${(identifier || '').toLowerCase()}`;
}

function getGuardStatus(ip: string, identifier: string) {
  const key = guardKey(ip, identifier);
  const now = Date.now();
  const s = loginGuard.get(key);
  if (!s) return { requireCaptchaV2: false, cooldownRemainingSec: 0 };
  // Expire old failures
  if (now - s.lastFailedAt > COOLDOWN_MS) {
    loginGuard.delete(key);
    return { requireCaptchaV2: false, cooldownRemainingSec: 0 };
  }
  const requireCaptchaV2 = !!s.lockedUntil && s.lockedUntil > now;
  const cooldownRemainingSec = requireCaptchaV2 ? Math.ceil((s.lockedUntil! - now) / 1000) : 0;
  return { requireCaptchaV2, cooldownRemainingSec };
}

app.post('/auth/guard-status', (req, res) => {
  const identifier = (req.body?.identifier as string) || '';
  const ip = req.ip || req.headers['x-forwarded-for'] as string || 'unknown';
  const status = getGuardStatus(ip, identifier);
  res.json(status);
});

app.post('/auth/record-login-failure', (req, res) => {
  const identifier = (req.body?.identifier as string) || '';
  const ip = req.ip || req.headers['x-forwarded-for'] as string || 'unknown';
  const key = guardKey(ip, identifier);
  const now = Date.now();
  let s = loginGuard.get(key);
  if (!s) {
    s = { failed: 0, lastFailedAt: now };
    loginGuard.set(key, s);
  }
  // Reset if cooldown elapsed
  if (now - s.lastFailedAt > COOLDOWN_MS) {
    s.failed = 0;
    delete s.lockedUntil;
  }
  s.failed += 1;
  s.lastFailedAt = now;
  if (!s.lockedUntil && s.failed >= MAX_FAILED) {
    s.lockedUntil = now + COOLDOWN_MS;
  }
  const status = getGuardStatus(ip, identifier);
  res.json({ ...status, failed: s.failed });
});

app.post('/auth/record-login-success', (req, res) => {
  const identifier = (req.body?.identifier as string) || '';
  const ip = req.ip || req.headers['x-forwarded-for'] as string || 'unknown';
  const key = guardKey(ip, identifier);
  loginGuard.delete(key);
  res.json({ ok: true });
});

// Apply tighter limits to auth/verification endpoints
app.use([
  '/verify/recaptcha-v3',
  '/verify/recaptcha-v2',
  '/auth/guard-status',
  '/auth/record-login-failure',
  '/auth/record-login-success',
  '/auth/profiles/ensure',
], authLimiter);

// Optional stricter limit for admin endpoints
app.use(['/api/admin/search-user', '/api/admin/update-elevated'], strictLimiter);

// Admin: search users by email/name/username (admins only; includes email)
app.post('/api/admin/search-user', async (req, res) => {
  try {
    const authHeader = (req.headers.authorization as string) || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
    const admin = await verifyAdmin(token);
    if (!admin.isAdmin) return res.status(403).json({ success: false, error: 'Admin access required' });

    const searchTerm = (req.body?.searchTerm as string || '').trim();
    if (!searchTerm) return res.status(400).json({ success: false, error: 'searchTerm is required' });
    const q = searchTerm.toLowerCase();

    // List auth users (service role)
    const { data: authUsers, error: authErr } = await (supabase as any).auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (authErr) return res.status(500).json({ success: false, error: 'list_users_failed' });
    const users: any[] = authUsers?.users || [];

    const processed = new Set<string>();
    const results: any[] = [];

    for (const u of users) {
      const id = u.id as string;
      if (!id || processed.has(id)) continue;
      const email = (u.email || '').toLowerCase();
      const name = (u.user_metadata?.full_name || u.user_metadata?.name || u.raw_user_meta_data?.full_name || u.raw_user_meta_data?.name || '').toLowerCase();
      const metaUsername = (u.user_metadata?.username || u.raw_user_meta_data?.username || '').toLowerCase();
      const matches = (
        (email && (email.includes(q) || email === q || email.startsWith(q))) ||
        (name && name.includes(q)) ||
        (metaUsername && metaUsername.includes(q))
      );
      if (matches) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username, full_name, is_elevated')
          .eq('id', id)
          .maybeSingle();

        results.push({
          id,
          email: u.email,
          username: profile?.username || u.user_metadata?.username || u.raw_user_meta_data?.username || null,
          full_name: profile?.full_name || u.user_metadata?.full_name || u.raw_user_meta_data?.full_name || null,
          is_elevated: !!profile?.is_elevated,
        });
        processed.add(id);
      }
    }

    // Also search profiles by username for misses
    const { data: profilesByUsername } = await supabase
      .from('profiles')
      .select('id, username, full_name, is_elevated')
      .ilike('username', `%${q}%`);
    if (profilesByUsername) {
      for (const p of profilesByUsername) {
        if (processed.has(p.id)) continue;
        const authUser = users.find((u: any) => u.id === p.id);
        results.push({
          id: p.id,
          email: authUser?.email || null,
          username: p.username,
          full_name: p.full_name || null,
          is_elevated: !!p.is_elevated,
        });
        processed.add(p.id);
      }
    }

    return res.json({ success: true, users: results });
  } catch (e: any) {
    return res.status(500).json({ success: false, error: 'server', details: e?.message || String(e) });
  }
});

// Admin: update elevated status for a user
app.post('/api/admin/update-elevated', async (req, res) => {
  try {
    const authHeader = (req.headers.authorization as string) || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : authHeader;
    const admin = await verifyAdmin(token);
    if (!admin.isAdmin) return res.status(403).json({ error: 'Admin access required' });

    const userId = (req.body?.userId as string || '').trim();
    const isElevated = req.body?.isElevated === true;
    if (!userId) return res.status(400).json({ error: 'userId is required' });

    // Try RPC first, then fallback to direct update
    let rpcErr: any = null;
    try {
      const { error } = await supabase.rpc('admin_update_elevated_status', {
        target_user_id: userId,
        new_elevated_status: isElevated,
      });
      rpcErr = error || null;
    } catch (e: any) {
      rpcErr = e;
    }

    if (rpcErr) {
      const { error: updErr } = await supabase
        .from('profiles')
        .update({ is_elevated: isElevated })
        .eq('id', userId);
      if (updErr) return res.status(500).json({ error: 'Failed to update elevated status' });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_elevated')
      .eq('id', userId)
      .maybeSingle();
    return res.json({ success: true, userId, is_elevated: !!profile?.is_elevated });
  } catch (e: any) {
    return res.status(500).json({ error: 'server', details: e?.message || String(e) });
  }
});

// Verify Google reCAPTCHA v3 tokens server-side
app.post('/verify/recaptcha-v3', async (req, res) => {
  try {
    const secret = process.env.RECAPTCHA_V3_SECRET_KEY;
    const token: string | undefined = req.body?.token;
    const action: string | undefined = req.body?.action;

    if (!secret) {
      return res.status(500).json({ success: false, error: 'Recaptcha secret not configured' });
    }
    if (!token) {
      return res.status(400).json({ success: false, error: 'Token is required' });
    }

    const params = new URLSearchParams();
    params.append('secret', secret);
    params.append('response', token);

    const verifyResp = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data = await verifyResp.json() as any;

    // success boolean + score (0.0-1.0) + action (if provided client-side)
    const success = !!data?.success;
    const score = typeof data?.score === 'number' ? data.score : null;
    const serverAction = data?.action ?? null;

    // Enforce minimum score of 0.5
    const meetsThreshold = success && score !== null && score >= 0.5;

    if (!meetsThreshold) {
      // Log with minimal details to avoid user enumeration
      console.warn('recaptcha_v3_failed', {
        success, score, clientAction: action ?? null, serverAction,
        errorCodes: data?.['error-codes'] ?? [],
      });
      return res.status(200).json({ success: false, score, action: serverAction });
    }

    return res.json({ success: true, score, action: serverAction });
  } catch (err: any) {
    console.error('recaptcha_v3_error', { error: err?.message || String(err) });
    return res.status(500).json({ success: false, error: 'verification_failed' });
  }
});

// Verify Google reCAPTCHA v2 tokens server-side
app.post('/verify/recaptcha-v2', async (req, res) => {
  try {
    const secret = process.env.RECAPTCHA_V2_SECRET_KEY;
    const token: string | undefined = req.body?.token;
    if (!secret) {
      return res.status(500).json({ success: false, error: 'Recaptcha v2 secret not configured' });
    }
    if (!token) {
      return res.status(400).json({ success: false, error: 'Token is required' });
    }
    const params = new URLSearchParams();
    params.append('secret', secret);
    params.append('response', token);

    const verifyResp = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    const data = await verifyResp.json() as any;
    const success = !!data?.success;
    if (!success) {
      console.warn('recaptcha_v2_failed', { errorCodes: data?.['error-codes'] ?? [] });
      return res.status(200).json({ success: false });
    }
    return res.json({ success: true });
  } catch (err: any) {
    console.error('recaptcha_v2_error', { error: err?.message || String(err) });
    return res.status(500).json({ success: false, error: 'verification_failed' });
  }
});

app.post("/seed", async (_req, res) => {
  const { data, error } = await supabase
    .from("lessons")
    .insert([
      { title: "Boiling Basics", description: "Learn how to boil water!" },
      { title: "Knife Skills", description: "Learn to chop safely and efficiently" },
      { title: "Baking 101", description: "Basics of baking bread and cookies" },
    ])
    .select(); // return the inserted rows

  res.json({ data, error });
});

// Dev endpoint: create a confirmed user with metadata (requires service role)
app.post('/dev/createUser', async (req, res) => {
  const { email, password, username, full_name, interest_level } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const { data, error } = await (supabase as any).auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username, full_name, interest_level },
  });
  res.status(error ? 400 : 200).json({ data, error });
});

// Resolve email by username (from user_metadata.username) for demo login
app.get('/auth/email-by-username', devOnly, async (req, res) => {
  const u = (req.query.u as string)?.trim();
  if (!u) return res.status(400).json({ error: 'username required' });
  const { data, error } = await (supabase as any).auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) return res.status(500).json({ error });
  const match = (data?.users || []).find((usr: any) => usr?.user_metadata?.username?.toLowerCase() === u.toLowerCase());
  if (!match) return res.status(404).json({ error: 'not_found' });
  res.json({ email: match.email });
});

// Ensure the admin demo user exists (and reset password if provided)
app.post('/dev/ensureAdmin', devOnly, async (req, res) => {
  const email = (req.body?.email as string) || 'admin@souschef.com';
  const password = (req.body?.password as string) || 'orange-8';
  // Find by email
  const { data, error } = await (supabase as any).auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) return res.status(500).json({ error });
  const existing = (data?.users || []).find((u: any) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) {
    const { data: upd, error: updErr } = await (supabase as any).auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { username: 'admin', full_name: 'SousChef Admin', interest_level: 'Advanced' },
    });
    return res.status(updErr ? 500 : 200).json({ data: upd, error: updErr });
  }
  const { data: created, error: createErr } = await (supabase as any).auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username: 'admin', full_name: 'SousChef Admin', interest_level: 'Advanced' },
  });
  return res.status(createErr ? 500 : 200).json({ data: created, error: createErr });
});


// Ensure a profile exists for a user and set initial fields using service role
// Body: { email: string, username?: string, full_name?: string, avatar_url?: string }
app.post('/auth/profiles/ensure', requireInternal, async (req, res) => {
  const email = (req.body?.email as string || '').trim();
  const username = (req.body?.username as string | undefined)?.trim();
  const full_name = (req.body?.full_name as string | undefined)?.trim();
  const avatar_url = (req.body?.avatar_url as string | undefined)?.trim();
  if (!email) return res.status(400).json({ ok: false, error: 'email_required' });

  try {
    // Find user by email via admin API
    const { data: usersData, error: usersErr } = await (supabase as any).auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (usersErr) return res.status(500).json({ ok: false, error: 'admin_list_failed', details: usersErr });
    const match = (usersData?.users || []).find((u: any) => (u.email || '').toLowerCase() === email.toLowerCase());
    if (!match) return res.status(404).json({ ok: false, error: 'user_not_found' });
    const userId = match.id as string;

    // Upsert profile; attempt to set username if provided, handle unique conflict
    const payload: any = { id: userId };
    if (typeof username === 'string' && username.length > 0) payload.username = username;
    if (typeof full_name === 'string' && full_name.length > 0) payload.full_name = full_name;
    if (typeof avatar_url === 'string' && avatar_url.length > 0) payload.avatar_url = avatar_url;

    if (Object.keys(payload).length === 1) {
      // Ensure row exists even without extra fields
      const { error: insertErr } = await supabase.from('profiles').insert({ id: userId }).select().maybeSingle();
      if (insertErr && (insertErr as any).code !== '23505') {
        return res.status(500).json({ ok: false, error: 'insert_failed', details: insertErr });
      }
      return res.json({ ok: true, created: true });
    }

    const { error: upsertErr } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
    if (upsertErr) {
      const code = (upsertErr as any)?.code;
      if (code === '23505') {
        // Username conflict
        return res.status(200).json({ ok: false, error: 'username_taken' });
      }
      return res.status(500).json({ ok: false, error: 'upsert_failed', details: upsertErr });
    }
    return res.json({ ok: true });
  } catch (e: any) {
    return res.status(500).json({ ok: false, error: 'server', details: e?.message || String(e) });

  }
});

// YouTube search endpoint
app.post('/api/youtube/search', async (req, res) => {
  // Check authentication first
  const authToken = req.headers.authorization?.replace('Bearer ', '');
  
  if (!authToken) {
    return res.status(401).json({ 
      success: false,
      error: 'Authentication required. Please sign in to use this feature.' 
    });
  }

  // Check elevated status before making any external API calls
  const elevatedCheck = await verifyElevatedOrAdmin(authToken);
  
  if (!elevatedCheck.isElevated) {
    // Return 403 with clear message - no external API call made
    return res.status(403).json({ 
      success: false,
      error: 'Elevated user access required. This feature is restricted to protect API credits. Please contact an administrator to request access.' 
    });
  }

  try {
    const { query, maxResults = 5 } = req.body;
    
    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({ 
        success: false,
        error: 'A search query is required.' 
      });
    }

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      console.error('YouTube API key not configured');
      return res.status(500).json({ 
        success: false,
        error: 'YouTube service is temporarily unavailable. Please try again later.' 
      });
    }

    // Search for cooking videos
    const searchResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/search?` +
      `part=snippet&` +
      `q=${encodeURIComponent(query)}&` +
      `type=video&` +
      `videoDuration=short&` + // Prefer shorter videos
      `videoDefinition=high&` + // Prefer HD videos
      `maxResults=${maxResults}&` +
      `key=${apiKey}`
    );

    if (!searchResponse.ok) {
      const errorData = await searchResponse.json().catch(() => ({}));
      console.error('YouTube API error:', searchResponse.status, errorData);
      
      // Handle specific YouTube API errors
      if (searchResponse.status === 403) {
        return res.status(503).json({
          success: false,
          error: 'YouTube API quota exceeded or access denied. Please try again later.'
        });
      }
      
      throw new Error(`YouTube API error: ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json() as any;
    
    // Check if we have results
    if (!searchData.items || searchData.items.length === 0) {
      return res.json({
        success: true,
        videos: [],
        query,
        totalResults: 0,
        message: 'No videos found for this search.'
      });
    }
    
    // Get video details for duration
    const videoIds = searchData.items.map((item: any) => item.id.videoId).join(',');
    const detailsResponse = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?` +
      `part=contentDetails&` +
      `id=${videoIds}&` +
      `key=${apiKey}`
    );

    if (!detailsResponse.ok) {
      console.error('YouTube details API error:', detailsResponse.status);
      // Still return search results even if details fail
    }

    const detailsData = await detailsResponse.json().catch(() => ({ items: [] })) as any;
    
    // Combine search results with video details
    const videos = searchData.items.map((item: any, index: number) => {
      const details = detailsData.items?.[index];
      const duration = details?.contentDetails?.duration || 'PT0S';
      
      return {
        videoId: item.id.videoId,
        title: item.snippet.title,
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
        thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
        duration: formatDuration(duration),
        channelTitle: item.snippet.channelTitle,
        publishedAt: item.snippet.publishedAt,
      };
    });

    res.json({
      success: true,
      videos,
      query,
      totalResults: searchData.pageInfo?.totalResults || videos.length,
    });
  } catch (error: any) {
    console.error('YouTube search error:', error);
    
    // Provide user-friendly error messages
    let errorMessage = 'Unable to search for videos at this time.';
    if (error.message?.includes('fetch') || error.code === 'ECONNREFUSED') {
      errorMessage = 'Could not connect to YouTube service. Please check your internet connection.';
    } else if (error.message?.includes('quota') || error.message?.includes('403')) {
      errorMessage = 'YouTube API quota exceeded. Please try again later.';
    }
    
    res.status(500).json({
      success: false,
      error: errorMessage,
    });
  }
});

// ChatGPT ingredient substitution endpoint
app.post('/api/chatgpt/substitute', async (req, res) => {
  // Check authentication first
  const authToken = req.headers.authorization?.replace('Bearer ', '');
  
  if (!authToken) {
    return res.status(401).json({ 
      success: false,
      error: 'Authentication required. Please sign in to use this feature.' 
    });
  }

  // Check elevated status before making any external API calls
  console.log('\n=== CHATGPT ELEVATED STATUS CHECK ===');
  console.log('Auth token present:', !!authToken);
  const elevatedCheck = await verifyElevatedOrAdmin(authToken);
  console.log('Elevated check result:', JSON.stringify(elevatedCheck, null, 2));
  
  if (!elevatedCheck.isElevated) {
    console.log('❌ Access denied - user is not elevated. Blocking OpenAI API call.');
    // Return 403 with clear message - no external API call made
    return res.status(403).json({ 
      success: false,
      error: 'Elevated user access required. This feature is restricted to protect API credits. Please contact an administrator to request access.' 
    });
  }
  console.log('✅ Access granted - user is elevated or admin. Proceeding with OpenAI API call.');

  console.log('\n=== ChatGPT Substitution Request ===');
  console.log('Request body:', JSON.stringify(req.body, null, 2));
  
  const { ingredient, currentStep, recipeContext } = req.body;
  
  try {
    
    console.log('\n📋 Context received:');
    console.log('- Ingredient:', ingredient);
    console.log('- Current step title:', currentStep?.title);
    console.log('- Current step description:', currentStep?.description);
    console.log('- Current step ingredients:', currentStep?.ingredients);
    console.log('- Recipe name:', recipeContext?.name);
    console.log('- Total recipe steps:', recipeContext?.steps?.length);
    
    if (!ingredient || typeof ingredient !== 'string' || !ingredient.trim()) {
      console.error('❌ Missing or invalid ingredient parameter');
      return res.status(400).json({ 
        success: false,
        error: 'A valid ingredient name is required.' 
      });
    }

    if (!currentStep || typeof currentStep !== 'object') {
      console.error('❌ Missing or invalid currentStep parameter');
      return res.status(400).json({ 
        success: false,
        error: 'Current step information is required.' 
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      console.error('❌ OpenAI API key not configured');
      return res.status(500).json({ 
        success: false,
        error: 'AI service is temporarily unavailable. Please try again later.' 
      });
    }

    // Create a detailed prompt for ChatGPT
    const prompt = `You are SousChef, an AI cooking assistant. The user is currently on a recipe step: "${currentStep.title}: ${currentStep.description}".
    
The overall recipe is "${recipeContext?.name || 'a recipe'}".
The current step involves ingredients: ${currentStep.ingredients?.join(', ') || 'none specified'}.

The user wants to know if there's a substitute for "${ingredient}".
Please provide a concise and practical substitute. If no direct substitute, suggest a close alternative or a way to omit it.
Consider the context of the current step and the overall recipe.
Format your response as a direct suggestion, e.g., "For [ingredient], you can use [substitute]..."`;

    console.log('\n🤖 Prompt being sent to OpenAI:');
    console.log(prompt);
    console.log('\n📤 Calling OpenAI API...');

    const chatCompletion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 150,
      temperature: 0.7,
    });

    console.log('\n✅ OpenAI API responded!');
    console.log('Response structure:', JSON.stringify(chatCompletion, null, 2));

    const substitute = chatCompletion.choices[0]?.message?.content?.trim();
    console.log('\n📝 Extracted substitute:', substitute);

    if (substitute) {
      console.log('✅ Successfully returning substitute to client\n');
      res.json({ success: true, substitute });
    } else {
      console.error('❌ No substitute in OpenAI response');
      res.status(500).json({ 
        success: false, 
        error: 'Unable to generate a substitute suggestion at this time. Please try again later.' 
      });
    }
  } catch (error: any) {
    console.error('\n❌ ChatGPT API ERROR:', error);
    console.error('Error message:', error?.message);
    console.error('Error code:', error?.code);
    console.error('Error status:', error?.status);
    
    // Handle specific OpenAI API errors gracefully
    if (error?.code === 'insufficient_quota' || error?.status === 429) {
      console.log('💰 OpenAI quota exceeded, providing fallback response');
      
      const fallbackSubstitutes: Record<string, string> = {
        'ground beef': 'Ground turkey, ground chicken, or plant-based meat alternatives like Beyond Meat or Impossible Burger',
        'ground pork': 'Ground turkey, ground chicken, or plant-based sausage',
        'beef stock': 'Vegetable stock, mushroom stock, or water with soy sauce',
        'red wine': 'Beef stock, vegetable stock, or balsamic vinegar (use 1/4 the amount)',
        'pasta': 'Zucchini noodles, spaghetti squash, or gluten-free pasta',
        'onion': 'Shallots, leeks, or onion powder (use 1 tsp per medium onion)',
        'butter': 'Margarine, coconut oil, or olive oil (use 3/4 the amount)',
        'eggs': 'Applesauce, mashed banana, or flax eggs (1 tbsp ground flaxseed + 3 tbsp water)',
        'milk': 'Almond milk, oat milk, or coconut milk',
        'flour': 'Almond flour, coconut flour, or gluten-free flour blend',
      };
      
      const ingredientStr = (ingredient && typeof ingredient === 'string') ? ingredient.toLowerCase().trim() : '';
      const fallback = ingredientStr && fallbackSubstitutes[ingredientStr] 
        ? fallbackSubstitutes[ingredientStr]
        : `For ${ingredient || 'this ingredient'}, try using a similar ingredient or omitting it. You can search online for specific substitutes.`;
      
      // Return fallback as success to provide helpful response
      return res.json({ success: true, substitute: fallback });
    }
    
    // Provide user-friendly error messages for other errors
    let errorMessage = 'Unable to get substitute suggestion at this time.';
    if (error?.code === 'rate_limit_exceeded') {
      errorMessage = 'AI service is currently busy. Please try again in a moment.';
    } else if (error?.message?.includes('fetch') || error?.code === 'ECONNREFUSED') {
      errorMessage = 'Could not connect to AI service. Please check your internet connection.';
    } else if (error?.code === 'invalid_api_key') {
      errorMessage = 'AI service configuration error. Please contact support.';
    }
    
    res.status(500).json({ 
      success: false, 
      error: errorMessage
    });
  }
});

// ChatGPT recipe generation endpoint
app.post('/api/chatgpt/generate-recipe', async (req, res) => {
  // Check authentication first
  const authToken = req.headers.authorization?.replace('Bearer ', '');
  
  if (!authToken) {
    return res.status(401).json({ 
      success: false,
      error: 'Authentication required. Please sign in to use this feature.' 
    });
  }

  // Check elevated status before making any external API calls
  const elevatedCheck = await verifyElevatedOrAdmin(authToken);
  
  if (!elevatedCheck.isElevated) {
    return res.status(403).json({ 
      success: false,
      error: 'Elevated user access required. This feature is restricted to protect API credits. Please contact an administrator to request access.' 
    });
  }

  try {
    const prompt = `Generate a random cooking recipe in JSON format for BEGINNER COOKS. The recipe should be:
- A complete, cookable dish (main course, side dish, dessert, or snack)
- SIMPLE and beginner-friendly (not too complex, not too many steps)
- Suitable for home cooking with basic equipment
- Organized into logical sections (e.g., "preparation", "cooking", "assembly", "baking")
- Include a quiz question about the recipe
- Format the response as a JSON object with this exact structure:

{
  "title": "Recipe name with emoji",
  "subtitle": "Brief description of the dish",
  "icon": "https://images.unsplash.com/photo-[random-food-photo]?q=80&w=800&auto=format&fit=crop",
  "sections": [
    {
      "name": "Section name (e.g., 'Preparation', 'Cooking', 'Assembly')",
      "tools": ["tool1", "tool2", "ingredient1", "ingredient2", ...],
      "steps": [
        {
          "text": "Actionable step instruction with QUANTITIES (e.g., 'Add 2 tablespoons of olive oil', 'Dice 1 medium onion')",
          "timerSeconds": 300 (REQUIRED if step mentions any cook time. Convert time to seconds)
        },
        ...
      ]
    },
    ...
  ],
  "quiz": {
    "question": "Question about the recipe",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
    "correct": "Correct option text",
    "explanation": "Why this is correct"
  }
}

CRITICAL STRUCTURE RULES:
1. This recipe is for BEGINNER COOKS - keep it simple, clear, and not overwhelming
2. Organize the recipe into 2-4 logical sections maximum (e.g., "Preparation", "Cooking", "Assembly")
3. For EACH section:
   - The "tools" array should contain EVERYTHING needed for that section: actual tools (knife, pan, etc.) AND ingredients (onion, salt, etc.)
   - "Tools" is a general term meaning "anything the cook needs to grab" - it includes both cooking tools and ingredients
   - List tools first, then ingredients in the tools array
   - The gather step is automatically generated, so do NOT include it in the steps array
4. DO NOT use "reminders" anywhere - not on gather steps, not on action steps, nowhere
5. ALWAYS include quantities in step text (e.g., "Add 2 tablespoons of olive oil", "Dice 1 medium onion", "Add 1 cup of water")
6. If a step mentions a cook time (e.g., "cook for 5 minutes", "simmer for 10 minutes", "bake for 30 minutes"), it MUST be a separate step with timerSeconds set to the time in seconds
7. Steps with timers MUST be separate steps - never combine a timer step with another step
8. Convert all times to seconds (e.g., 5 minutes = 300, 10 minutes = 600, 30 minutes = 1800, 1 hour = 3600)
9. Keep the total number of steps reasonable for beginners (aim for 8-15 steps total across all sections)
10. Make all steps clear, actionable, and in order
11. Use simple language appropriate for beginners

EXAMPLE STRUCTURE (note: NO reminders anywhere, each action is a separate step):
{
  "sections": [
    {
      "name": "Preparation",
      "tools": ["Knife", "Cutting board", "1 medium onion", "2 cloves garlic", "2 tablespoons olive oil"],
      "steps": [
        {"text": "Peel 1 medium onion"},
        {"text": "Dice 1 medium onion into small, even pieces"},
        {"text": "Peel 2 cloves of garlic"},
        {"text": "Mince 2 cloves of garlic"}
      ]
    },
    {
      "name": "Cooking",
      "tools": ["Large pan", "Spatula", "1 lb ground beef", "1 teaspoon salt", "1/2 teaspoon pepper"],
      "steps": [
        {"text": "Heat 2 tablespoons of olive oil in a large pan over medium-high heat"},
        {"text": "Add 1 lb ground beef to the pan"},
        {"text": "Cook the ground beef until browned, breaking it up with a spoon, about 8-10 minutes", "timerSeconds": 600}
      ]
    }
  ]
}

IMPORTANT NOTES:
- "tools" array includes BOTH actual tools (knife, pan) AND ingredients (onion, salt) - it's everything needed
- Do NOT include "Gather everything you need" steps in the steps array - those are automatically generated
- Do NOT use "reminders" anywhere - not on gather steps, not on action steps
- Just list the action steps in each section

Return ONLY valid JSON, no markdown formatting.`;

    console.log('🤖 Generating random recipe with OpenAI...');
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful cooking assistant specializing in beginner-friendly recipes. Generate simple, clear recipes with explicit quantities in each step. Use valid JSON format only, no markdown or code blocks. Never use reminders anywhere - not on gather steps, not on action steps. The "tools" array should include both cooking tools (knife, pan) and ingredients (onion, salt) - it means "everything the cook needs to grab".',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.9, // Higher temperature for more variety
      max_tokens: 2000,
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    console.log('📝 Raw OpenAI response:', content);

    // Parse the JSON response
    let recipeData;
    try {
      recipeData = JSON.parse(content);
    } catch (parseError) {
      console.error('❌ Failed to parse OpenAI JSON:', parseError);
      // Try to extract JSON from markdown code blocks if present
      const jsonMatch = content.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        recipeData = JSON.parse(jsonMatch[1]);
      } else {
        throw new Error('Invalid JSON response from OpenAI');
      }
    }

    // Validate and format the response to match LessonContent structure
    // Convert sections-based structure to flat steps array
    const formattedSteps: any[] = [];
    
    if (recipeData.sections && Array.isArray(recipeData.sections)) {
      // Process each section
      recipeData.sections.forEach((section: any, sectionIndex: number) => {
        const sectionName = section.name || `Section ${sectionIndex + 1}`;
        const sectionTools = section.tools || [];
        const sectionSteps = section.steps || [];
        
        // First step of each section: Gather tools/ingredients
        // Note: "tools" includes both actual tools and ingredients - it's everything needed
        const gatherStep: any = {
          text: `Gather everything you need for ${sectionName.toLowerCase()}:`,
          tools: sectionTools.map((tool: any) => ({
            label: String(tool || ''),
            // Component will be handled by frontend (defaults to SpinningObj)
          })),
          // NO reminders on gather steps - the tools array is enough
        };
        formattedSteps.push(gatherStep);
        
        // Then add all action steps for this section
        sectionSteps.forEach((step: any) => {
          // Skip the gather step if AI included it (we generate it automatically)
          const stepText = (step.text || '').toLowerCase();
          if (stepText.includes('gather') && stepText.includes('everything you need')) {
            return; // Skip duplicate gather steps
          }
          
          const formattedStep: any = {
            text: step.text || `Step ${formattedSteps.length + 1}`,
          };
          
          // Add timer if specified
          if (step.timerSeconds) {
            formattedStep.timerSeconds = step.timerSeconds;
          }
          
          // DO NOT add reminders - AI recipes should not use reminders
          // All actions should be separate steps instead
          // This prevents formatting issues and keeps recipes simple for beginners
          
          formattedSteps.push(formattedStep);
        });
      });
    } else {
      // Fallback: if no sections, use old format
      const steps = recipeData.steps || [];
      formattedSteps.push(...steps.map((step: any, index: number) => {
        const formattedStep: any = {
          text: step.text || `Step ${index + 1}`,
        };
        
        if (step.timerSeconds) {
          formattedStep.timerSeconds = step.timerSeconds;
        }
        
        // DO NOT add reminders from steps - AI recipes should not have reminders
        // First step should include tools (but NO reminders for AI recipes)
        // Note: "tools" includes both actual tools and ingredients - it's everything needed
        if (index === 0 && (recipeData.tools || recipeData.ingredients)) {
          const tools: any[] = [];
          if (recipeData.tools && Array.isArray(recipeData.tools)) {
            tools.push(...recipeData.tools.map((tool: any) => ({
              label: String(tool || ''),
            })));
          }
          if (recipeData.ingredients && Array.isArray(recipeData.ingredients)) {
            tools.push(...recipeData.ingredients.map((ing: any) => ({
              label: String(ing || ''),
            })));
          }
          if (tools.length > 0) {
            formattedStep.tools = tools;
            // NO reminders - the tools array is enough
          }
        }
        
        return formattedStep;
      }));
    }

    const formattedRecipe = {
      id: `ai-recipe-${Date.now()}`,
      title: recipeData.title || 'AI Generated Recipe',
      subtitle: recipeData.subtitle || 'A delicious recipe generated just for you',
      icon: recipeData.icon || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800&auto=format&fit=crop',
      steps: formattedSteps,
      quiz: recipeData.quiz || {
        question: 'Did you enjoy making this recipe?',
        options: ['Yes', 'No', 'Maybe', 'Not sure'],
        correct: 'Yes',
        explanation: 'Cooking is all about trying new things!',
      },
    };

    console.log('✅ Successfully generated recipe:', formattedRecipe.title);

    res.json({
      success: true,
      recipe: formattedRecipe,
    });
  } catch (error: any) {
    console.error('Recipe generation error:', error);
    
    // Provide user-friendly error messages
    let errorMessage = 'Unable to generate recipe at this time.';
    if (error?.code === 'rate_limit_exceeded' || error?.message?.includes('quota')) {
      errorMessage = 'AI service is currently busy. Please try again in a moment.';
    } else if (error?.message?.includes('fetch') || error?.code === 'ECONNREFUSED') {
      errorMessage = 'Could not connect to AI service. Please check your internet connection.';
    } else if (error?.code === 'invalid_api_key') {
      errorMessage = 'AI service configuration error. Please contact support.';
    }
    
    res.status(500).json({ 
      success: false, 
      error: errorMessage
    });
  }
});

// Helper function to format YouTube duration (PT4M13S -> 4:13)
function formatDuration(duration: string): string {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '0:00';
  
  const hours = parseInt(match[1] || '0');
  const minutes = parseInt(match[2] || '0');
  const seconds = parseInt(match[3] || '0');
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

app.listen(5001, () => {
  console.log('API running on :5001');
});

