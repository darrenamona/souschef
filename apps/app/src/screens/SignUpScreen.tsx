import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ensureProfileAtSignup } from '../utils/api';

const BRAND = '#ef4444';
const INTEREST_OPTIONS = ['Beginner', 'Intermediate', 'Advanced'];

export default function SignUpScreen() {
  const navigation = useNavigation<any>();
  const { signUp } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [interest, setInterest] = useState<string>(INTEREST_OPTIONS[0]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error'>('idle');

  const isValidEmailSyntax = (addr: string) => {
    const emailTrimmed = (addr || '').trim();
    const basic = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    if (!basic.test(emailTrimmed)) return false;
    if (/\.\./.test(emailTrimmed)) return false;
    const domain = emailTrimmed.split('@')[1] || '';
    return domain.split('.').every((label) => label.length > 0 && label.length <= 63 && !/^-/ .test(label) && !/-$/.test(label));
  };

  const validateUsernameLocally = (name: string) => {
    const trimmed = (name || '').trim();
    if (!trimmed) return 'invalid' as const;
    if (trimmed.length < 3 || trimmed.length > 30) return 'invalid' as const;
    if (!/^[A-Za-z0-9_]+$/.test(trimmed)) return 'invalid' as const;
    return 'ok' as const;
  };

  const checkUsernameAvailability = async (name: string) => {
    const local = validateUsernameLocally(name);
    if (local !== 'ok') { setUsernameStatus('invalid'); return 'invalid' as const; }
    setUsernameStatus('checking');
    const trimmed = (name || '').trim();
    const { data, error } = await supabase.rpc('username_available', { name: trimmed });
    if (error || typeof data !== 'boolean') { setUsernameStatus('error'); return 'error' as const; }
    const taken = data === false;
    setUsernameStatus(taken ? 'taken' : 'available');
    return taken ? ('taken' as const) : ('available' as const);
  };

  // Debounce availability while typing
  useEffect(() => {
    if (!username) { setUsernameStatus('idle'); return; }
    const t = setTimeout(() => { checkUsernameAvailability(username); }, 400);
    return () => clearTimeout(t);
  }, [username]);

  const canSubmit = useMemo(() => {
    const uLocal = validateUsernameLocally(username) === 'ok';
    const passOk = password.length >= 5 && password === password2 && password !== username && password !== email;
    const emailOk = isValidEmailSyntax(email);
    return uLocal && passOk && emailOk && !loading;
  }, [username, password, password2, email, loading]);

  const submit = async () => {
    // Syntactic checks first
    if (!isValidEmailSyntax(email)) {
      return Alert.alert('Invalid email', 'Please enter a valid email address.');
    }
    if (password.length < 5) {
      return Alert.alert('Weak password', 'Password must be at least 5 characters.');
    }
    if (password !== password2) {
      return Alert.alert('Passwords do not match', 'Please re-enter your password.');
    }
    if (password === username || password === email) {
      return Alert.alert('Insecure password', 'Password should not match your username or email.');
    }

    // Username validation + availability
    const uLocal = validateUsernameLocally(username);
    if (uLocal !== 'ok') {
      setUsernameStatus('invalid');
      return Alert.alert('Invalid username', 'Usernames must be 3–30 chars, letters/numbers/underscore only.');
    }
    const uStatus = await checkUsernameAvailability(username);
    if (uStatus === 'taken') {
      return Alert.alert('Username taken', 'Please choose a different username.');
    }
    if (uStatus === 'error') {
      return Alert.alert('Try again', 'We could not verify your username right now.');
    }

    // Email existence (confirm-time check to prevent enumeration in UI)
    const { data: existsData, error: existsErr } = await supabase.rpc('email_exists', { email_text: email.trim() });
    if (existsErr) {
      return Alert.alert('Try again', 'We could not verify your email right now.');
    }
    if (existsData) {
      // Allow users who registered via an external provider to add a password via a recovery link
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (resetErr) {
        return Alert.alert('Account exists', 'This email is already registered. Sign in with your provider, then set a password in Security.');
      }
      Alert.alert('Check your email', 'We sent a link to set your password. After setting it, you can sign in with email + password.');
      navigation.navigate('Login');
      return;
    }

    setLoading(true);
    const { error } = await signUp(email.trim(), password, { username: username.trim(), full_name: fullName.trim(), interest_level: interest });
    if (error) { setLoading(false); return Alert.alert('Sign up failed', error.message ?? String(error)); }

    // Best effort: seed profile row via backend so DB reflects chosen username before first login
    try {
      const resp = await ensureProfileAtSignup({ email: email.trim(), username: username.trim(), full_name: fullName.trim() });
      if (!resp?.ok) {
        if (resp?.error === 'username_taken') {
          Alert.alert('Heads up', 'Account created, but that username was just taken. You can pick a new one after confirming.');
        } else {
          // Silent for other errors to avoid blocking signup UX
          console.warn('ensureProfileAtSignup failed:', resp);
        }
      }
    } catch (e) {
      console.warn('ensureProfileAtSignup error', e);
    }
    setLoading(false);
    Alert.alert('Check your email', 'Confirm your email to complete signup.');
    navigation.navigate('Login');
  };

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.sub}>Start your cooking journey</Text>

        <TextInput style={styles.input} placeholder='Username' value={username} autoCapitalize='none' onChangeText={setUsername} />
        {usernameStatus === 'invalid' && (
          <Text style={{ color: BRAND, marginTop: -6, marginBottom: 6 }}>3–30 chars; letters, numbers, underscore only</Text>
        )}
        {usernameStatus === 'taken' && (
          <Text style={{ color: BRAND, marginTop: -6, marginBottom: 6 }}>Username is taken</Text>
        )}
        {usernameStatus === 'available' && (
          <Text style={{ color: '#16a34a', marginTop: -6, marginBottom: 6 }}>Username is available</Text>
        )}
        <TextInput style={styles.input} placeholder='Full name' value={fullName} onChangeText={setFullName} />
        <Text style={styles.label}>Interest level</Text>
        <Pressable onPress={() => setOpen(v => !v)} style={styles.select}>
          <Text style={styles.selectText}>{interest}</Text>
          <Text style={styles.chev}>{open ? '▲' : '▼'}</Text>
        </Pressable>
        {open && (
          <View style={styles.options}>
            {INTEREST_OPTIONS.map(opt => (
              <Pressable
                key={opt}
                onPress={() => { setInterest(opt); setOpen(false); }}
                style={({ pressed, hovered }) => [
                  styles.option,
                  hovered && { backgroundColor: '#f7f7f7' },
                  opt === interest && styles.optionSelected,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[styles.optionText, opt === interest && styles.optionTextSelected]}>{opt}</Text>
                  {opt === interest && <Text style={styles.tick}>✓</Text>}
                </View>
              </Pressable>
            ))}
          </View>
        )}
        <TextInput style={styles.input} placeholder='Email' value={email} autoCapitalize='none' keyboardType='email-address' onChangeText={setEmail} />
        <TextInput style={styles.input} placeholder='Password (min 5 chars)' value={password} secureTextEntry onChangeText={setPassword} />
        {password.length > 0 && password.length < 5 && (
          <Text style={{ color: BRAND, marginTop: -6, marginBottom: 6 }}>Must be at least 5 characters</Text>
        )}
        <TextInput style={styles.input} placeholder='Confirm Password' value={password2} secureTextEntry onChangeText={setPassword2} />
        {password && password2 && password !== password2 && (
          <Text style={{ color: BRAND, marginTop: -6, marginBottom: 6 }}>Passwords do not match</Text>
        )}
        {password && (password === username || password === email) && (
          <Text style={{ color: BRAND, marginTop: -6, marginBottom: 6 }}>Password should not match your username or email</Text>
        )}

        <Pressable onPress={submit} disabled={loading || !canSubmit} style={({ pressed }) => [styles.cta, (pressed || loading || !canSubmit) && { opacity: 0.9 }]}>
          <Text style={styles.ctaText}>{loading ? 'Creating…' : 'Create Account'}</Text>
        </Pressable>
        <View style={styles.switchRow}>
          <Text style={styles.switchText}>Already have an account?</Text>
          <Pressable onPress={() => navigation.navigate('Login')}><Text style={styles.link}>Log in</Text></Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', padding: 24, backgroundColor: '#fafafa' },
  card: { width: '100%', maxWidth: 520, backgroundColor: '#fff', padding: 20, borderRadius: 12, borderColor: '#eee', borderWidth: 1 },
  title: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  sub: { fontSize: 12, color: '#666', marginBottom: 12 },
  label: { fontSize: 12, color: '#666', marginBottom: 6 },
  input: { borderColor: '#ddd', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 10 },
  cta: { backgroundColor: BRAND, paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  ctaText: { color: '#fff', fontWeight: '700' },
  switchRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  switchText: { color: '#666' },
  link: { color: BRAND, fontWeight: '600' },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderColor: '#ddd', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 8 },
  selectText: { fontSize: 14 },
  chev: { color: '#999' },
  options: { borderColor: '#eee', borderWidth: 1, borderRadius: 10, overflow: 'hidden', marginBottom: 10 },
  option: { paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#fff' },
  optionSelected: { backgroundColor: '#111', borderColor: '#111' },
  optionText: { fontSize: 14, color: '#111' },
  optionTextSelected: { color: '#fff', fontWeight: '700' },
  tick: { fontWeight: '900' },
});
