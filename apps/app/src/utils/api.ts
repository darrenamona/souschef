// Simple API utility functions
// Resolve API base dynamically for dev/prod. Prefer env; fallback to sensible defaults.
export const API_BASE = (typeof __DEV__ !== 'undefined' && __DEV__)
  ? (process.env.EXPO_PUBLIC_API_BASE_DEV || process.env.EXPO_PUBLIC_API_URL_DEV || 'http://localhost:5001')
  : (
      process.env.EXPO_PUBLIC_API_BASE ||
      process.env.EXPO_PUBLIC_API_URL ||
      (process as any)?.env?.NEXT_PUBLIC_API_BASE ||
      'https://api.souschefhub.com'
    );

export interface SubstituteResponse {
  success: boolean;
  substitute?: string;
  error?: string;
}

export const getIngredientSubstitute = async (data: any, authToken?: string): Promise<SubstituteResponse> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}/api/chatgpt/substitute`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });
  return response.json();
};

export interface VideoResponse {
  success: boolean;
  videos?: Array<{ title: string; url: string; duration: string; channelTitle?: string }>;
  error?: string;
}

export const searchCookingVideos = async (query: string, maxResults = 3, authToken?: string): Promise<VideoResponse> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE}/api/youtube/search`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, maxResults }),
  });
  return response.json();
};

export interface RecaptchaVerifyResponse {
  success: boolean;
  score?: number | null;
  action?: string | null;
  error?: string;
}

export const verifyRecaptchaV3 = async (token: string, action?: string): Promise<RecaptchaVerifyResponse> => {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
  const to = setTimeout(() => ctrl?.abort(), 8000);
  try {
    const response = await fetch(`${API_BASE}/verify/recaptcha-v3`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, action }),
      signal: ctrl?.signal,
    });
    return await response.json();
  } catch (e) {
    return { success: false, error: 'timeout_or_network' } as any;
  } finally {
    clearTimeout(to);
  }
};

export const verifyRecaptchaV2 = async (token: string): Promise<{ success: boolean } & { error?: string }> => {
  const response = await fetch(`${API_BASE}/verify/recaptcha-v2`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  return response.json();
};

export const getLoginGuardStatus = async (identifier: string): Promise<{ requireCaptchaV2: boolean; cooldownRemainingSec: number }> => {
  const response = await fetch(`${API_BASE}/auth/guard-status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier }),
  });
  return response.json();
};

export const recordLoginFailure = async (identifier: string): Promise<{ requireCaptchaV2: boolean; cooldownRemainingSec: number; failed: number }> => {
  const response = await fetch(`${API_BASE}/auth/record-login-failure`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier }),
  });
  return response.json();
};

export const recordLoginSuccess = async (identifier: string): Promise<{ ok: true }> => {
  const response = await fetch(`${API_BASE}/auth/record-login-success`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier }),
  });
  return response.json();
};

export const ensureProfileAtSignup = async (payload: { email: string; username?: string; full_name?: string; avatar_url?: string }): Promise<{ ok: boolean; error?: string }> => {
  const response = await fetch(`${API_BASE}/auth/profiles/ensure`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return response.json();
};
