import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { verifyRecaptchaV3 } from '../utils/api';

// Configure WebBrowser for OAuth
WebBrowser.maybeCompleteAuthSession();

type AuthContextType = {
  session: import('@supabase/supabase-js').Session | null;
  user: import('@supabase/supabase-js').User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: any }>
  signUp: (email: string, password: string, data?: Record<string, any>) => Promise<{ error?: any }>
  signInWithGoogle: () => Promise<{ error?: any }>
  signOut: () => Promise<void>
  updateEmail: (email: string) => Promise<{ error?: any }>
  updatePassword: (password: string) => Promise<{ error?: any }>
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<import('@supabase/supabase-js').Session | null>(null);
  const [loading, setLoading] = useState(true);
  const { executeRecaptcha } = useGoogleReCaptcha();
  const [authReady, setAuthReady] = useState(false);

  // Handy promise to await initialization before performing auth actions
  const readyRef = React.useRef<{ resolve?: () => void }>({});

  useEffect(() => {
    let mounted = true;
    // Subscribe first to avoid missing early SIGNED_IN events
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      if (!mounted) return;
      setSession(sess);
    });
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data.session);
      } finally {
        if (mounted) {
          setLoading(false);
          setAuthReady(true);
          readyRef.current.resolve?.();
        }
      }
    })();
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const ensureAuthReady = React.useCallback(async () => {
    if (authReady) return;
    await new Promise<void>((resolve) => {
      readyRef.current.resolve = resolve;
    });
  }, [authReady]);

  // Refresh session when app returns to foreground (captures external updates like email change)
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'active') {
        const { data } = await supabase.auth.getSession();
        setSession(data.session);
      }
    });
    return () => sub.remove();
  }, []);

  // Handle OAuth deep links
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      const { queryParams } = Linking.parse(url);
      const code = queryParams?.code as string;
      
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          console.error('OAuth error:', error);
        }
      }
    };

    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    // Handle initial URL if app was opened from a deep link
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    return () => subscription?.remove();
  }, []);

  useEffect(() => {
    const syncProfile = async () => {
      if (!session?.user) return;
      const u = session.user;
      const md = u.user_metadata || {};
      // Source of truth is DB: only create if missing. Avoid overwriting username.
      const { data: existing } = await supabase
        .from('profiles')
        .select('id, avatar_url')
        .eq('id', u.id)
        .maybeSingle();
      if (!existing) {
        await supabase.from('profiles').insert({
          id: u.id,
          username: md.username || null,
          full_name: md.full_name || null,
          avatar_url: md.avatar_url || null,
        });
      } else if (!existing.avatar_url && md.avatar_url) {
        // Backfill avatar from metadata if DB is missing it
        await supabase.from('profiles').update({ avatar_url: md.avatar_url }).eq('id', u.id);
      }
    };
    syncProfile();
  }, [session]);

  const value = useMemo<AuthContextType>(() => ({
    session,
    user: session?.user ?? null,
    loading,
    // Helper to run recaptcha v3 with a timeout and avoid UI hangs
    // Returns true if verification passes or recaptcha is unavailable (dev), false if definitively failed
    signIn: async (email: string, password: string) => {
      await ensureAuthReady();
      // reCAPTCHA v3 gate with timeout to avoid hangs
      try {
        const isWeb = Platform.OS === 'web';
        const isProd = process.env.NODE_ENV === 'production';
        if (isWeb && executeRecaptcha) {
          const token = await Promise.race([
            executeRecaptcha('signIn'),
            new Promise<string>((_, rej) => setTimeout(() => rej(new Error('recaptcha_timeout')), 6000)),
          ]) as string;
          const result = await verifyRecaptchaV3(token, 'signIn');
          const ok = !!result?.success && (typeof result?.score !== 'number' || result.score >= 0.5);
          if (!ok) {
            if (isProd) return { error: new Error('Verification failed. Please try again.') };
            console.warn('reCAPTCHA v3 verification failed (dev fail-open):', result);
          }
        }
      } catch (e: any) {
        if (process.env.NODE_ENV === 'production' && e?.message !== 'recaptcha_timeout') {
          return { error: new Error('Verification failed. Please try again.') };
        }
        // In dev or on timeout, log and continue to avoid UI hang
        console.warn('reCAPTCHA v3 warning:', e?.message || e);
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error };
    },
    signUp: async (email: string, password: string, data?: Record<string, any>) => {
      await ensureAuthReady();
      try {
        const isWeb = Platform.OS === 'web';
        const isProd = process.env.NODE_ENV === 'production';
        if (isWeb && executeRecaptcha) {
          const token = await Promise.race([
            executeRecaptcha('signUp'),
            new Promise<string>((_, rej) => setTimeout(() => rej(new Error('recaptcha_timeout')), 6000)),
          ]) as string;
          const result = await verifyRecaptchaV3(token, 'signUp');
          const ok = !!result?.success && (typeof result?.score !== 'number' || result.score >= 0.5);
          if (!ok) {
            if (isProd) return { error: new Error('Verification failed. Please try again.') };
            console.warn('reCAPTCHA v3 verification failed (dev fail-open):', result);
          }
        }
      } catch (e: any) {
        if (process.env.NODE_ENV === 'production' && e?.message !== 'recaptcha_timeout') {
          return { error: new Error('Verification failed. Please try again.') };
        }
        console.warn('reCAPTCHA v3 warning:', e?.message || e);
      }
      const { error } = await supabase.auth.signUp({ email, password, options: { data } });
      return { error };
    },
    signInWithGoogle: async () => {
      await ensureAuthReady();
      const redirectUrl = 'capstone-orange-8://auth/callback';
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
        },
      });

      if (error) return { error };

      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
        if (result.type === 'cancel') {
          return { error: new Error('OAuth cancelled') };
        }
      }

      return { error: null };
    },
    signOut: async () => {
      await ensureAuthReady();
      await supabase.auth.signOut();
    },
    updateEmail: async (email: string) => {
      try {
        const isWeb = Platform.OS === 'web';
        const isProd = process.env.NODE_ENV === 'production';
        if (isWeb && executeRecaptcha) {
          const token = await Promise.race([
            executeRecaptcha('updateEmail'),
            new Promise<string>((_, rej) => setTimeout(() => rej(new Error('recaptcha_timeout')), 6000)),
          ]) as string;
          const result = await verifyRecaptchaV3(token, 'updateEmail');
          const ok = !!result?.success && (typeof result?.score !== 'number' || result.score >= 0.5);
          if (!ok) {
            if (isProd) return { error: new Error('Verification failed. Please try again.') };
            console.warn('reCAPTCHA v3 verification failed (dev fail-open):', result);
          }
        }
      } catch (e: any) {
        if (process.env.NODE_ENV === 'production' && e?.message !== 'recaptcha_timeout') {
          return { error: new Error('Verification failed. Please try again.') };
        }
        console.warn('reCAPTCHA v3 warning:', e?.message || e);
      }
      const { error } = await supabase.auth.updateUser({ email });
      return { error };
    },
    updatePassword: async (password: string) => {
      try {
        const isWeb = Platform.OS === 'web';
        const isProd = process.env.NODE_ENV === 'production';
        if (isWeb && executeRecaptcha) {
          const token = await Promise.race([
            executeRecaptcha('updatePassword'),
            new Promise<string>((_, rej) => setTimeout(() => rej(new Error('recaptcha_timeout')), 6000)),
          ]) as string;
          const result = await verifyRecaptchaV3(token, 'updatePassword');
          const ok = !!result?.success && (typeof result?.score !== 'number' || result.score >= 0.5);
          if (!ok) {
            if (isProd) return { error: new Error('Verification failed. Please try again.') };
            console.warn('reCAPTCHA v3 verification failed (dev fail-open):', result);
          }
        }
      } catch (e: any) {
        if (process.env.NODE_ENV === 'production' && e?.message !== 'recaptcha_timeout') {
          return { error: new Error('Verification failed. Please try again.') };
        }
        console.warn('reCAPTCHA v3 warning:', e?.message || e);
      }
      const { error } = await supabase.auth.updateUser({ password });
      // Refresh session to avoid stale state
      await supabase.auth.getSession();
      return { error };
    },
  }), [session, loading]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
