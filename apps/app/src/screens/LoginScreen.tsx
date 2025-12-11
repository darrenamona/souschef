import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, Pressable, Platform, Image } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import ReCAPTCHA from 'react-google-recaptcha';
import { getLoginGuardStatus, recordLoginFailure, recordLoginSuccess, verifyRecaptchaV2 } from '../utils/api';

const BRAND = '#ef4444';

export default function LoginScreen() {
  const { signIn, signInWithGoogle } = useAuth();
  const navigation = useNavigation<any>();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [guard, setGuard] = useState<{ requireCaptchaV2: boolean; cooldownRemainingSec: number }>({ requireCaptchaV2: false, cooldownRemainingSec: 0 });
  const [verificationHint, setVerificationHint] = useState<string | null>(null);
  const recaptchaRef = React.useRef<ReCAPTCHA | null>(null);
  const V2_SITE_KEY = (process.env.EXPO_PUBLIC_RECAPTCHA_V2_SITE_KEY || process.env.VITE_RECAPTCHA_V2_SITE_KEY || '').trim();

  React.useEffect(() => {
    const id = identifier.trim();
    if (!id) {
      setGuard({ requireCaptchaV2: false, cooldownRemainingSec: 0 });
      return;
    }
    (async () => {
      try {
        const status = await getLoginGuardStatus(id);
        setGuard(status);
      } catch {}
    })();
  }, [identifier]);

  const handleSignIn = async () => {
    setLoading(true);
    let email = identifier.trim();
    // Dev admin shortcut: always ensure admin exists, then sign in
    if (email.toLowerCase() === 'admin' || email.toLowerCase() === 'admin@souschef.com') {
      try {
        await fetch(`${API_BASE}/dev/ensureAdmin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'admin@souschef.com', password }),
        });
      } catch {}
      email = 'admin@souschef.com';
    }
    if (!email.includes('@')) {
      try {
        const resp = await fetch(`${API_BASE}/auth/email-by-username?u=` + encodeURIComponent(email));
        const json = await resp.json();
        if (!resp.ok) throw new Error(json?.error || 'Could not resolve username');
        email = json.email;
      } catch (e: any) {
        setLoading(false);
        return Alert.alert('Login failed', 'Use your email to sign in, or ensure the username exists.\n' + (e?.message || ''));
      }
    }
    if (Platform.OS === 'web' && guard.requireCaptchaV2) {
      try {
        const widgetValue = recaptchaRef.current?.getValue();
        if (!widgetValue) {
          setLoading(false);
          setVerificationHint('Please complete the captcha to continue.');
          return;
        }
        const v2 = await verifyRecaptchaV2(widgetValue);
        if (!v2?.success) {
          setLoading(false);
          setVerificationHint('Captcha verification failed. Please try again.');
          recaptchaRef.current?.reset();
          return;
        }
      } catch (e) {
        setLoading(false);
        setVerificationHint('Captcha verification failed. Please try again.');
        recaptchaRef.current?.reset();
        return;
      }
    }

    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      const msg = (error.message || String(error));
      const lower = msg.toLowerCase();
      const isUnverified = lower.includes('confirm') || lower.includes('not confirmed') || lower.includes('verify');
      setUnverified(isUnverified);
      const hint = isUnverified ? '\n\nTip: Check your email and confirm your account, then try again.' : '';
      const advice = guard.requireCaptchaV2 ? '\n\nPlease complete the captcha and try again.' : '\n\nIf this keeps happening, try again in a moment.';
      Alert.alert('Sign in failed', msg + hint + advice);
      setVerificationHint(guard.requireCaptchaV2 ? 'Please complete the captcha and try again.' : 'Verification failed. Please try again.');
      try { await recordLoginFailure(identifier.trim()); } catch {}
      if (lower.includes('invalid login credentials') || lower.includes('invalid email or password')) {
        setAuthMessage('Incorrect email or password');
      } else if (isUnverified) {
        setAuthMessage('User has not yet been verified');
      }
      try { setGuard(await getLoginGuardStatus(identifier.trim())); } catch {}
    }
    else {
      try { await recordLoginSuccess(identifier.trim()); } catch {}
      setGuard({ requireCaptchaV2: false, cooldownRemainingSec: 0 });
      setVerificationHint(null);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    setGoogleLoading(false);
    if (error) {
      Alert.alert('Google Sign In Failed', error.message || 'Please try again');
    }
  };

  // No SVG. Use bundled PNG icon instead.

  return (
    <View style={styles.page}>
      <View style={styles.hero}>
        <Text style={styles.brand}>🍳 SousChef</Text>
        <Text style={styles.tagline}>Learn to cook, one bite-sized lesson at a time.</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Welcome back</Text>
        <Text style={styles.cardSub}>Log in to continue</Text>
        <TextInput
          style={styles.input}
          placeholder="Email or username"
          value={identifier}
          autoCapitalize="none"
          onChangeText={(t) => { setIdentifier(t); setUnverified(false); }}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          secureTextEntry
          onChangeText={(t) => { setPassword(t); setUnverified(false); }}
        />
        {authMessage && (
          <Text style={styles.unverified}>{authMessage}</Text>
        )}
        {unverified && (
          <Text style={styles.unverified}>User email has not yet been verified</Text>
        )}
        <Pressable onPress={handleSignIn} disabled={loading || !identifier.trim() || !password} style={({ pressed }) => [styles.cta, (pressed || loading || !identifier.trim() || !password) && { opacity: 0.9 }]}>
          <Text style={styles.ctaText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
        </Pressable>
        {Platform.OS === 'web' && guard.requireCaptchaV2 && !!V2_SITE_KEY && (
          <View style={{ marginTop: 16, alignItems: 'center' }}>
            <ReCAPTCHA
              ref={recaptchaRef as any}
              sitekey={V2_SITE_KEY}
            />
          </View>
        )}
        {Platform.OS === 'web' && guard.requireCaptchaV2 && !V2_SITE_KEY && (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.verificationHint}>
              Captcha required but missing site key. Set EXPO_PUBLIC_RECAPTCHA_V2_SITE_KEY in apps/app/.env and reload.
            </Text>
          </View>
        )}
        
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>
        
        <Pressable onPress={handleGoogleSignIn} disabled={googleLoading} style={({ pressed }) => [styles.googleButton, pressed && { opacity: 0.9 }]}>
          <View style={styles.googleButtonContent}>
            <Image source={require('../../assets/GoogleLoginIconFile.png')} style={styles.googlePng} />
            <Text style={styles.googleButtonText}>{googleLoading ? 'Signing in...' : 'Continue with Google'}</Text>
          </View>
        </Pressable>
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>New here?</Text>
          <Pressable onPress={() => navigation.navigate('SignUp')}><Text style={styles.link}>Create an account</Text></Pressable>
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Just browsing?</Text>
          <Pressable onPress={() => navigation.navigate('Marketing')}><Text style={styles.link}>Explore SousChef</Text></Pressable>
        </View>
      </View>
    </View>
  );
} 

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', padding: 24, backgroundColor: '#fafafa' },
  hero: { width: '100%', maxWidth: 420, marginTop: 60, marginBottom: 16 },
  brand: { fontSize: 32, fontWeight: '800', color: BRAND },
  tagline: { fontSize: 14, color: '#555', marginTop: 6 },
  card: { 
    width: '100%', maxWidth: 420, backgroundColor: '#fff', padding: 20, borderRadius: 12, borderColor: '#eee', borderWidth: 1,
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 6px 18px rgba(0,0,0,0.06)' } as any) : { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6 })
  },
  cardTitle: { fontSize: 20, fontWeight: '700' },
  cardSub: { fontSize: 12, color: '#666', marginBottom: 16 },
  input: { borderColor: '#ddd', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  cta: { backgroundColor: BRAND, paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  ctaText: { color: '#fff', fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#ddd' },
  dividerText: { marginHorizontal: 16, color: '#666', fontSize: 12 },
  googleButton: { backgroundColor: '#fff', borderColor: '#ddd', borderWidth: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  googleButtonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', columnGap: 10 },
  googlePng: { width: 20, height: 20, borderRadius: 2 },
  googleButtonText: { color: '#333', fontWeight: '600' },
  switchRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  switchText: { color: '#666' },
  link: { color: BRAND, fontWeight: '600' },
  unverified: { color: BRAND, marginBottom: 8, marginTop: -4, fontSize: 12 },
  captchaHelp: { color: '#666', fontSize: 12, marginTop: 8 },
  verificationHint: { color: BRAND, marginTop: 8, fontSize: 12 },
});






import { API_BASE } from '../utils/api';
