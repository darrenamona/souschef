import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Alert, Pressable, Animated, Easing, Platform, Modal, Image, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { AppContainer, Card, AppButton, H1, H2, P, Row, Spacer, Avatar } from '../components/ui';
import { useFocusEffect } from '@react-navigation/native';
import { isElevatedUser } from '../utils/auth';
import { useNavigation } from '@react-navigation/native';
import { BRAND } from '../lib/layout';

type SectionId = 'about' | 'dishes' | 'friends' | 'settings';

export default function ProfileScreen() {
  const { user, updateEmail, updatePassword, signOut } = useAuth();
  const [isElevated, setIsElevated] = useState<boolean>(false);

  //Edit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  
  // Email confirmation modal
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailConfirmText, setEmailConfirmText] = useState('');

  // Password change modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword1, setNewPassword1] = useState('');
  const [newPassword2, setNewPassword2] = useState('');
  const [oldPasswordError, setOldPasswordError] = useState('');
  const [newPasswordError, setNewPasswordError] = useState('');



  const [active, setActive] = useState<SectionId>('about');
  const [editingAbout, setEditingAbout] = useState(false);
  const [saving, setSaving] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'error'>('idle');
  // No inline email availability disclosure; check only on confirm
  const [faqOpen, setFaqOpen] = useState(false);
  const [faqVisible, setFaqVisible] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current; // FAQ chevron rotate/scale
  const faqAnim = useRef(new Animated.Value(0)).current; // FAQ content fade/slide
  const accountRotate = useRef(new Animated.Value(0)).current;
  const accountAnim = useRef(new Animated.Value(0)).current;
  const privacyRotate = useRef(new Animated.Value(0)).current;
  const privacyAnim = useRef(new Animated.Value(0)).current;
  const giftRotate = useRef(new Animated.Value(0)).current;
  const giftAnim = useRef(new Animated.Value(0)).current;
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountVisible, setAccountVisible] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [privacyVisible, setPrivacyVisible] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftVisible, setGiftVisible] = useState(false);
  const [friends, setFriends] = useState<any[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [completedLessons, setCompletedLessons] = useState<any[]>([]);
  const [loadingCompletions, setLoadingCompletions] = useState(true);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [currentDishIndex, setCurrentDishIndex] = useState(0);
  const dishesScrollViewRef = useRef<ScrollView>(null);
  const nav = useNavigation();

  const isLikelyEmail = (value?: string | null) => {
    if (!value) return false;
    return /[^\s@]+@[^\s@]+\.[^\s@]+/.test(value);
  };


  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: faqOpen ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    if (faqOpen) {
      setFaqVisible(true);
      faqAnim.setValue(0);
      Animated.timing(faqAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (faqVisible) {
      Animated.timing(faqAnim, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setFaqVisible(false);
      });
    }
  }, [faqOpen]);

  useEffect(() => {
    if (!user) return;
    const fetchFriends = async () => {
      setLoadingFriends(true);
      const { data, error } = await supabase
        .from('friends')
        .select(`
          user_id,
          friend_id,
          status,
          user_profile:user_id (id, username, full_name, avatar_url),
          friend_profile:friend_id (id, username, full_name, avatar_url)
        `)
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)
        .eq('status', 'accepted');
      console.log('Fetched friends:', data, 'Error:', error);

      if (error) console.error('Error fetching friends:', error);
      setFriends(data || []);
      setLoadingFriends(false);
    };

    fetchFriends();
  }, [user]);

  // Fetch completed lessons
  useEffect(() => {
    if (!user?.id) {
      setLoadingCompletions(false);
      return;
    }
    const fetchCompletions = async () => {
      setLoadingCompletions(true);
      try {
        const { data, error } = await supabase.rpc('get_user_completed_lessons');
        if (error) {
          console.error('Error fetching completed lessons:', error);
        } else {
          setCompletedLessons(data || []);
        }
      } catch (err) {
        console.error('Unexpected error fetching completions:', err);
      } finally {
        setLoadingCompletions(false);
      }
    };
    fetchCompletions();
  }, [user?.id]);

  // Carousel handlers for dishes
  const cardWidth = 152; // dishCard minWidth 120 + padding 32
  const gap = 12;
  const totalCardWidth = cardWidth + gap;

  const handleDishesScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollX = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollX / totalCardWidth);
    setCurrentDishIndex(index);
    setCanScrollLeft(scrollX > 10);

    const maxScrollX = (completedLessons.length - 1) * totalCardWidth;
    setCanScrollRight(scrollX < maxScrollX - 10);
  };

  const scrollDishesToIndex = (index: number) => {
    if (dishesScrollViewRef.current) {
      const offset = index * totalCardWidth;
      dishesScrollViewRef.current.scrollTo({ x: offset, animated: true });
    }
  };

  const handleScrollDishesLeft = () => {
    if (canScrollLeft) {
      scrollDishesToIndex(Math.max(0, currentDishIndex - 1));
    }
  };

  const handleScrollDishesRight = () => {
    if (canScrollRight) {
      scrollDishesToIndex(Math.min(completedLessons.length - 1, currentDishIndex + 1));
    }
  };

  // Profile fields (prefer DB values; fallback to auth metadata until load)
  const [username, setUsername] = useState<string>((user?.user_metadata?.username as string) || '');
  const [avatarUrl, setAvatarUrl] = useState<string>((user?.user_metadata?.avatar_url as string) || '');
  const [interest, setInterest] = useState<string>((user?.user_metadata?.interest_level as string) || '');

  // Draft fields for edit modal (do not affect About display until save)
  const [draftUsername, setDraftUsername] = useState<string>(username);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string>(avatarUrl);
  const [draftInterest, setDraftInterest] = useState<string>(interest);

  // Account fields
  const [email, setEmail] = useState<string>(user?.email ?? '');
  // Deprecated inline password input (handled fully in modal now)
  const [password, setPassword] = useState<string>('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [pendingCreatedAt, setPendingCreatedAt] = useState<Date | null>(null);
  const [resendCountdown, setResendCountdown] = useState<number>(0);
  const RESEND_COOLDOWN_SECONDS = 60;

  const memberSince = useMemo(() => user?.created_at ? new Date(user.created_at) : null, [user]);
  const activeDays = useMemo(() => memberSince ? Math.max(1, Math.ceil((Date.now() - memberSince.getTime()) / (1000*60*60*24))) : 0, [memberSince]);

  const aboutRef = useRef<ScrollView | null>(null);
  const authProvider = (user?.app_metadata as any)?.provider as string | undefined;
  const identities = (user as any)?.identities as Array<{ provider?: string }> | undefined;
  const hasPasswordIdentity = Boolean((identities && identities.some((i) => i?.provider === 'email')) || authProvider === 'email');
  const hasExternalProvider = Boolean((identities && identities.some((i) => i?.provider && i.provider !== 'email')) || (authProvider && authProvider !== 'email'));
  const canChangeEmail = !hasExternalProvider; // disable if any external provider is linked
  const canChangePassword = hasPasswordIdentity; // enable only if password identity exists
  const providerLabel = authProvider
    ? authProvider.charAt(0).toUpperCase() + authProvider.slice(1)
    : 'External provider';

  // Username availability check via RPC to match DB semantics
  const checkUsernameAvailability = async (name: string) => {
    const trimmed = (name || '').trim();
    if (!trimmed) {
      setUsernameStatus('idle');
      return 'idle' as const;
    }
    setUsernameStatus('checking');
    const { data, error } = await supabase.rpc('username_available', { name: trimmed });
    if (error || typeof data !== 'boolean') {
      setUsernameStatus('error');
      return 'error' as const;
    }
    const takenByOther = data === false;
    setUsernameStatus(takenByOther ? 'taken' : 'available');
    return takenByOther ? ('taken' as const) : ('available' as const);
  };

  const validateUsername = (name: string) => {
    const trimmed = (name || '').trim();
    if (trimmed.length < 3 || trimmed.length > 30) return 'Username must be 3-30 characters';
    if (!/^[A-Za-z0-9_]+$/.test(trimmed)) return 'Use only letters, numbers, and underscores';
    return null;
  };

  const checkEmailAvailability = async (addr: string) => {
    const trimmed = (addr || '').trim();
    if (!trimmed) return 'idle' as const;
    // If same as current email, treat as available
    if (trimmed.toLowerCase() === (user?.email || '').toLowerCase()) {
      return 'available' as const;
    }
    const { data, error } = await supabase.rpc('email_exists', { email_text: trimmed });
    if (error) return 'error' as const;
    const exists = Boolean(data);
    return exists ? ('taken' as const) : ('available' as const);
  };

  const handleCancelPendingEmail = async () => {
    if (!user?.id) return;
    await supabase.from('pending_email_changes').delete().eq('user_id', user.id);
    setPendingEmail(null);
    setEmail(user?.email ?? '');
    Alert.alert('Email change canceled', 'Your pending email change has been canceled.');
  };

  // Email syntax validation (simple and robust)
  const isValidEmailSyntax = (addr: string) => {
    const emailTrimmed = (addr || '').trim();
    // Basic structure user@domain.tld with at least 2 char TLD
    const basic = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    if (!basic.test(emailTrimmed)) return false;
    // Disallow consecutive dots
    if (/\.\./.test(emailTrimmed)) return false;
    // Domain labels 1-63 chars, no leading/trailing hyphen
    const domain = emailTrimmed.split('@')[1] || '';
    return domain.split('.').every((label) => label.length > 0 && label.length <= 63 && !/^-/ .test(label) && !/-$/.test(label));
  };

  // Load profile from DB as source of truth
  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      const { data, error } = await supabase
        .from('profiles')
        .select('username, avatar_url, is_elevated')
        .eq('id', user.id)
        .maybeSingle();
      if (!error && data) {
        const dbUsername = (data as any)?.username as string | null;
        const dbAvatar = (data as any)?.avatar_url as string | null;
        const dbElevated = (data as any)?.is_elevated as boolean | null;
        setUsername(dbUsername || '');
        setAvatarUrl(dbAvatar || '');
        if (dbElevated != null) setIsElevated(!!dbElevated);
        // keep interest from metadata unless you add it to profiles later
        setDraftUsername(dbUsername || '');
        setDraftAvatarUrl(dbAvatar || '');
        setDraftInterest(interest);
      }
    };
    load();
  }, [user?.id]);

  // Fallback/refresh check for elevated status on focus
  const checkElevatedStatus = useCallback(async () => {
    if (!user) { setIsElevated(false); return; }
    try {
      const elevated = await isElevatedUser(user as any);
      setIsElevated(!!elevated);
    } catch {}
  }, [user]);

  useEffect(() => { checkElevatedStatus(); }, [checkElevatedStatus]);
  useFocusEffect(useCallback(() => { checkElevatedStatus(); }, [checkElevatedStatus]));

  // Debounce username availability while typing (modal only)
  useEffect(() => {
    if (!showEditModal) return;
    const trimmed = (draftUsername || '').trim();
    if (!trimmed) {
      setUsernameStatus('idle');
      return;
    }
    setUsernameStatus('checking');
    const t = setTimeout(() => {
      checkUsernameAvailability(trimmed);
    }, 400);
    return () => clearTimeout(t);
  }, [draftUsername, showEditModal]);

  // Initialize drafts when opening modal
  useEffect(() => {
    if (showEditModal) {
      setDraftUsername(username);
      setDraftAvatarUrl(avatarUrl);
      setDraftInterest(interest);
      setUsernameStatus('idle');
    }
  }, [showEditModal, username, avatarUrl, interest]);

  // No polling; availability checks are triggered directly onBlur of inputs

  // Intentionally no inline email availability checks for security UX
  // Load and reconcile pending email on mount and when user changes
  useEffect(() => {
    const loadPending = async () => {
      if (!user?.id) return;
      const { data } = await supabase
        .from('pending_email_changes')
        .select('pending_email, created_at')
        .eq('user_id', user.id)
        .maybeSingle();
      const p = (data as any)?.pending_email as string | undefined;
      const cAt = (data as any)?.created_at as string | undefined;
      if (p) {
        setPendingEmail(p);
        setPendingCreatedAt(cAt ? new Date(cAt) : new Date());
      } else {
        setPendingEmail(null);
        setPendingCreatedAt(null);
      }

      // If pending matches current email, clear it
      if (p && user.email && p.toLowerCase() === user.email.toLowerCase()) {
        await supabase.from('pending_email_changes').delete().eq('user_id', user.id);
        setPendingEmail(null);
        setPendingCreatedAt(null);
      }
    };
    loadPending();
  }, [user?.id, user?.email]);

  // Countdown timer for resend cooldown
  useEffect(() => {
    if (!pendingEmail || !pendingCreatedAt) {
      setResendCountdown(0);
      return;
    }
    const tick = () => {
      const elapsed = Math.floor((Date.now() - pendingCreatedAt.getTime()) / 1000);
      const left = Math.max(0, RESEND_COOLDOWN_SECONDS - elapsed);
      setResendCountdown(left);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [pendingEmail, pendingCreatedAt]);

  const handleSaveProfile = async () => {
    setSaving(true);
    // Client-side validation first
    const vErr = validateUsername(draftUsername);
    if (vErr) {
      setSaving(false);
      Alert.alert('Invalid username', vErr);
      return;
    }
    // Update username atomically via RPC
    const { data: upd, error: updErr } = await supabase.rpc('update_username', { new_name: draftUsername.trim() });
    if (updErr || !upd || upd.success !== true) {
      setSaving(false);
      const reason = (upd && upd.error) || (updErr as any)?.code || 'unknown';
      if (reason === 'taken') return Alert.alert('Username taken', 'Please choose a different username.');
      if (reason === 'invalid_length') return Alert.alert('Invalid username', 'Username must be 3-30 characters.');
      if (reason === 'invalid_chars') return Alert.alert('Invalid username', 'Use only letters, numbers, and underscores.');
      return Alert.alert('Failed to update profile', 'Please try again.');
    }

    // Update avatar via RPC (security definer)
    const { data: profUpd, error: avatarErr } = await supabase.rpc('update_profile', {
      avatar_url_in: (draftAvatarUrl || '').trim(),
    });
    if (avatarErr) {
      setSaving(false);
      return Alert.alert('Failed to update photo', avatarErr.message || 'Please try again.');
    }
    if (!profUpd || profUpd.success !== true) {
      setSaving(false);
      return Alert.alert('Failed to update photo', 'Please try again.');
    }

    // Mirror to auth metadata for convenience (non-canonical)
    const { error: authError } = await supabase.auth.updateUser({
      data: { username: draftUsername?.trim() || null, avatar_url: draftAvatarUrl, interest_level: draftInterest },
    });
    // Refresh from DB to ensure UI reflects canonical state
    const { data: refreshed, error: refreshErr } = await supabase
      .from('profiles')
      .select('username, avatar_url')
      .eq('id', user?.id || '')
      .maybeSingle();

    setSaving(false);
    if (authError) {
      Alert.alert('Updated profile, but had an issue syncing to auth', authError.message ?? String(authError));
    }
    if (refreshErr) {
      Alert.alert('Profile updated, but could not refresh view', refreshErr.message || 'Please reload.');
    } else if (refreshed) {
      setUsername(((refreshed as any).username as string) || draftUsername);
      setAvatarUrl(((refreshed as any).avatar_url as string) || draftAvatarUrl);
    } else {
      setUsername(draftUsername);
      setAvatarUrl(draftAvatarUrl);
    }
    setInterest(draftInterest);
    setEditingAbout(false);
    setShowEditModal(false);
    Alert.alert('Profile updated', 'Your profile has been saved.');
  };

  const handleUpdateEmail = async () => {
    if (!canChangeEmail) {
      Alert.alert('Email managed by your provider', 'To change your email, update it with your sign-in provider.');
      return;
    }
    setSaving(true);
    // Respect resend cooldown when targeting same pending email
    if (
      pendingEmail &&
      pendingEmail.toLowerCase() === email.trim().toLowerCase() &&
      resendCountdown > 0
    ) {
      setSaving(false);
      Alert.alert('Please wait', `You can resend in ${resendCountdown}s.`);
      return;
    }
    const status = await checkEmailAvailability(email);
    if (status !== 'available') {
      setSaving(false);
      if (status === 'taken') {
        Alert.alert('Email already in use', 'Please use a different email address.');
      } else {
        Alert.alert('Unable to verify', 'We could not verify this email right now. Please try again later.');
      }
      return;
    }
    // Upsert pending row for banner persistence
    if (user?.id) {
      await supabase
        .from('pending_email_changes')
        .upsert({ user_id: user.id, pending_email: email.trim(), created_at: new Date().toISOString() }, { onConflict: 'user_id' });
      setPendingEmail(email.trim());
      setPendingCreatedAt(new Date());
    }

    const { error } = await updateEmail(email.trim());
    setSaving(false);
    if (error) Alert.alert('Failed to update email', error.message ?? String(error));
    else Alert.alert('Email updated', 'Check your inbox to confirm changes.');
  };

  const handleResendVerification = async () => {
    if (!pendingEmail) return;
    if (resendCountdown > 0) {
      Alert.alert('Please wait', `You can resend in ${resendCountdown}s.`);
      return;
    }
    // Reuse update flow pointing at pending email
    const backup = email;
    try {
      setEmail(pendingEmail);
      await handleUpdateEmail();
    } finally {
      setEmail(backup);
    }
  };

  const handleUpdatePassword = async () => {
    if (!canChangePassword) {
      Alert.alert('Password managed by your provider', 'To change your password, update it with your sign-in provider.');
      return;
    }
    setSaving(true);
    const { error } = await updatePassword(password);
    setSaving(false);
    if (error) Alert.alert('Failed to update password', error.message ?? String(error));
    else Alert.alert('Password updated', 'Your password has been changed.');
    setPassword('');
  };

  const NavItem = ({ id, icon, label }: { id: SectionId; icon: string; label: string }) => (
    <Pressable
      onPress={() => scrollToSection(id)}
      style={(state) => {
        const hovered = 'hovered' in state ? (state as any).hovered : false;
        return [
          styles.navItem,
          active === id && styles.navItemActive,
          hovered && Platform.OS === 'web' && active !== id && styles.navItemHover,
        ];
      }}
    >
      <Text style={styles.navIcon}>{icon}</Text>
      <Text style={[styles.navLabel, active === id && styles.navLabelActive]}>{label}</Text>
    </Pressable>
  );
  const sectionPositions = useRef<{ [key in SectionId]?: number }>({});
  const isManualScrolling = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastY = useRef(0);
  const stableFrames = useRef(0);
  const scrollToSection = (id: SectionId) => {
    const y = sectionPositions.current[id] ?? 0;
    isManualScrolling.current = true;
    stableFrames.current = 0;
    setActive(id);
    aboutRef.current?.scrollTo({ y, animated: true });
    
    // Fallback: reset after animation should be done (typically 300-500ms for React Native)
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => {
      isManualScrolling.current = false;
      stableFrames.current = 0;
    }, 600);
  };

  const handleScroll = (e: any) => {
    const scrollY = e.nativeEvent.contentOffset.y;

    // Detect when scroll animation has settled (near same Y for a few frames)
    if (isManualScrolling.current) {
      const diff = Math.abs(scrollY - lastY.current);
      if (diff < 1) stableFrames.current++;
      else stableFrames.current = 0;

      // Once stable for ~3 frames, re-enable auto tracking
      if (stableFrames.current > 3) {
        isManualScrolling.current = false;
        stableFrames.current = 0;
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
          scrollTimeoutRef.current = null;
        }
      }
    }

    lastY.current = scrollY;

    if (isManualScrolling.current) return; // skip auto-updating while animating

    const positions = sectionPositions.current;
    const ordered = Object.entries(positions).sort((a, b) => (a[1] ?? 0) - (b[1] ?? 0));

    for (let i = 0; i < ordered.length; i++) {
      const [id, pos] = ordered[i];
      const next = ordered[i + 1]?.[1] ?? Infinity;
      if (scrollY >= pos - 80 && scrollY < next - 80) {
        if (active !== id) setActive(id as SectionId);
        break;
      }
    }
  };

// When user starts manually dragging (interrupts programmatic scroll)
const handleScrollBeginDrag = () => {
  if (scrollTimeoutRef.current) {
    clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = null;
  }
  isManualScrolling.current = false;
};


  return (
    <AppContainer padded={false}>
      <View style={styles.container}>
        {/* Sidebar */}
        <View style={styles.sidebar}>
          <Text style={styles.sidebarTitle}>Profile</Text>
          <View style={styles.nav}>
            <NavItem id="about" icon="👤" label="About me" />
            <NavItem id="dishes" icon="🍳" label="Dishes prepared" />
            <NavItem id="friends" icon="👥" label="Friends" />
            <NavItem id="settings" icon="⚙️" label="Settings" />
          </View>
        </View>

        {/* Main content */}
        {/* <ScrollView
          style={[styles.main, Platform.OS === 'web' ? ({ scrollbarWidth: 'none' } as any) : null]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 40, paddingBottom: 160 }}
          ref={(r) => (aboutRef.current = r)}
        > */}
          <ScrollView
          style={[styles.main, Platform.OS === 'web' ? ({ scrollbarWidth: 'none' } as any) : null]}
          contentContainerStyle={{ padding: 40, paddingBottom: 160 }} 
          ref={aboutRef} 
          onScroll={handleScroll} 
          onScrollBeginDrag={handleScrollBeginDrag} 
           >
          {/* About Me */}
          <View 
            style={styles.sectionWrapper}
            onLayout={(e) => {
              sectionPositions.current.about = e.nativeEvent.layout.y;
            }}
          >
            <View style={styles.sectionHeaderAligned}>
              <Text style={styles.sectionTitle}>About me</Text>
              <AppButton
                title="Edit"
                onPress={() => 
                    setShowEditModal(true)
                  }
                style={{ borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 }}
              />
            </View>
            <Card>
              <View style={styles.aboutContent}>
                <View style={styles.profileImageWrapper}>
                  <View style={styles.avatarContainer}>
                    <Avatar uri={avatarUrl} size={260} shape='circle' />
                    {isElevated && (
                      <View style={styles.crownContainer}>
                        <Text style={styles.crownIcon}>👑</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.profileStats}>
                  <View style={styles.statRow}>
                    <View style={styles.nameRow}>
                      <Text style={styles.username}>{username || (user?.email?.split('@')[0] ?? 'User')}</Text>
                      {isElevated && <Text style={styles.elevatedBadge}>Elevated</Text>}
                    </View>
                    <Text style={styles.handle}>{user?.email}</Text>
                  </View>

                  <View style={styles.statRow}>
                    <Text style={styles.statNumber}>{completedLessons.length}</Text>
                    <Text style={styles.statLabel}>Meals Made</Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={styles.statNumber}>{activeDays}</Text>
                    <Text style={styles.statLabel}>day(s) on SousChef</Text>
                  </View>
                  
                  {editingAbout && (
                    <View style={{ marginTop: 16 }}>
                      <Text style={styles.formLabel}>Username</Text>
                      <TextInput
                        style={styles.input}
                        value={draftUsername}
                        onChangeText={setDraftUsername}
                        autoCapitalize='none'
                        onBlur={() => { checkUsernameAvailability(draftUsername); }}
                      />
                      {usernameStatus === 'checking' && (
                        <Text style={{ color: '#666', marginTop: 2, marginBottom: 6 }}>Checking…</Text>
                      )}
                      {usernameStatus === 'available' && (
                        <Text style={{ color: '#16a34a', marginTop: 2, marginBottom: 6 }}>Username is available</Text>
                      )}
                      {usernameStatus === 'taken' && (
                        <Text style={{ color: BRAND, marginTop: 2, marginBottom: 6 }}>Username is taken</Text>
                      )}
                      {usernameStatus === 'error' && (
                        <Text style={{ color: BRAND, marginTop: 2, marginBottom: 6 }}>Could not verify right now</Text>
                      )}
                      <Text style={styles.formLabel}>Avatar URL</Text>
                      <TextInput style={styles.input} value={draftAvatarUrl} onChangeText={setDraftAvatarUrl} autoCapitalize='none' />
                      <Text style={styles.formLabel}>Interest level</Text>
                      <TextInput style={styles.input} value={draftInterest} onChangeText={setDraftInterest} placeholder='Beginner / Intermediate / Advanced' />
                      <Row>
                        <AppButton title={saving ? 'Saving…' : 'Save Profile'} onPress={handleSaveProfile} disabled={saving} />
                      </Row>
                    </View>
                  )}
                </View>
              </View>
            </Card>
          </View>

          {/* Dishes Prepared */}
          <View
            style={styles.sectionWrapper}
            onLayout={(e) => (
              sectionPositions.current.dishes = e.nativeEvent.layout.y
            )}
          >
            <View style={styles.sectionHeaderAligned}>
              <Text style={styles.sectionTitle}>Dishes prepared</Text>
            </View>
            {loadingCompletions ? (
              <Card>
                <Text style={{ color: '#777', padding: 16 }}>Loading completed lessons...</Text>
              </Card>
            ) : completedLessons.length === 0 ? (
              <Card>
                <Text style={{ color: '#777', padding: 16 }}>No lessons completed yet. Start cooking! 🍳</Text>
              </Card>
            ) : (
              <Card>
                <View style={styles.dishesCarouselWrapper}>
                  {/* Left edge fade */}
                  {canScrollLeft && <View style={[styles.edgeFade, styles.edgeFadeLeft]} pointerEvents="none" />}

                  <ScrollView
                    ref={dishesScrollViewRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    scrollEnabled={true}
                    onScroll={handleDishesScroll}
                    scrollEventThrottle={16}
                    contentContainerStyle={styles.dishesScrollContent}
                    style={styles.dishesScrollView}
                    decelerationRate="fast"
                    snapToInterval={totalCardWidth}
                    snapToAlignment="start"
                  >
                    {completedLessons.map((lesson: any, index: number) => {
                  // Map lesson titles to badge images
                  const getBadgeImage = (title: string) => {
                    const lowerTitle = title?.toLowerCase() || '';
                    if (lowerTitle.includes('scrambled') || lowerTitle.includes('egg')) {
                      return require('../../assets/ScrambledEggsLessonPlan.png');
                    }
                    if (lowerTitle.includes('bolognese')) {
                      return require('../../assets/BolognesePastaLessonPlan.png');
                    }
                    if (lowerTitle.includes('boiling')) {
                      return require('../../assets/BoilingPastaLessonBadge.png');
                    }
                    if (lowerTitle.includes('rice')) {
                      return require('../../assets/PreparingRiceLessonPlan.png');
                    }
                    if (lowerTitle.includes('toast') || lowerTitle.includes('bread')) {
                      return require('../../assets/ToastingBreadLessonPlan.png');
                    }
                    // Fallback emoji for unknown lessons
                    return null;
                  };

                  const badgeImage = getBadgeImage(lesson.lesson_title);

                  // Format completion date
                  const formatDate = (dateString: string) => {
                    if (!dateString) return '';
                    const date = new Date(dateString);
                    const now = new Date();
                    const diffMs = now.getTime() - date.getTime();
                    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

                    // If today, show time
                    if (diffDays === 0) {
                      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
                    }
                    // If within a week, show "X days ago"
                    if (diffDays === 1) return 'Yesterday';
                    if (diffDays < 7) return `${diffDays} days ago`;
                    // Otherwise show date
                    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                  };

                  return (
                    <View key={lesson.lesson_id} style={styles.dishCard}>
                      <View style={styles.dishImage}>
                        {badgeImage ? (
                          <Image
                            source={badgeImage}
                            style={{ width: 90, height: 90 }}
                            resizeMode="contain"
                          />
                        ) : (
                          <Text style={{ fontSize: 48 }}>🍽️</Text>
                        )}
                      </View>
                      <Text style={styles.dishName}>{lesson.lesson_title}</Text>
                      {lesson.completed_at && (
                        <Text style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                          {formatDate(lesson.completed_at)}
                        </Text>
                      )}
                    </View>
                  );
                })}
                  </ScrollView>

                  {/* Right edge fade */}
                  {canScrollRight && <View style={[styles.edgeFade, styles.edgeFadeRight]} pointerEvents="none" />}

                  {/* Arrow buttons */}
                  {canScrollLeft && (
                    <Pressable
                      onPress={handleScrollDishesLeft}
                      style={[styles.arrowButtonWrapper, styles.arrowButtonLeft]}
                    >
                      <View style={styles.arrowButton}>
                        <Text style={styles.arrowIcon}>←</Text>
                      </View>
                    </Pressable>
                  )}
                  {canScrollRight && (
                    <Pressable
                      onPress={handleScrollDishesRight}
                      style={[styles.arrowButtonWrapper, styles.arrowButtonRight]}
                    >
                      <View style={styles.arrowButton}>
                        <Text style={styles.arrowIcon}>→</Text>
                      </View>
                    </Pressable>
                  )}
                </View>
              </Card>
            )}
          </View>

          {/* Friends */}
          <View 
            style={styles.sectionWrapper}
            onLayout={(e) => (
              sectionPositions.current.friends = e.nativeEvent.layout.y
            )}

          >
            <View style={styles.sectionHeaderAligned}>
              <Text style={styles.sectionTitle}>Friends</Text>
            </View>
            <Card>
              <View style={{ paddingVertical: 12, paddingHorizontal: 16 }}>
                {loadingFriends ? (
                  <Text style={{ color: '#777' }}>Loading friends…</Text>
                ) : friends.length === 0 ? (
                  <Text style={{ color: '#777' }}>No friends yet 👥</Text>
                ) : (
                  friends.map((f) => {
                    const friendProfile =
                      f.user_id === user?.id ? f.friend_profile : f.user_profile;
                    if (!friendProfile) return null;
                    return (
                      <View
                        key={friendProfile.id}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginVertical: 8,
                          borderBottomColor: '#eee',
                          borderBottomWidth: 1,
                          paddingBottom: 6,
                        }}
                      >
                        <Avatar uri={friendProfile.avatar_url || undefined} size={36} />
                        <View style={{ marginLeft: 8 }}>
                          <Text style={{ fontWeight: '700' }}>
                            @{friendProfile.username}
                          </Text>
                          {friendProfile.full_name && !isLikelyEmail(friendProfile.full_name) && (
                            <Text style={{ color: '#666' }}>{friendProfile.full_name}</Text>
                          )}
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </Card>
          </View>

          {/* Settings */}
          <View 
            style={styles.sectionWrapper}
            onLayout={(e) => (sectionPositions.current.settings = e.nativeEvent.layout.y)}
          >
            <View style={styles.sectionHeaderAligned}>
              <Text style={styles.sectionTitle}>Settings</Text>
            </View>
            <Card>
              <View>
                {/* Account settings row */}
                <Pressable style={styles.settingsRow} onPress={() => {
                  const next = !accountOpen; setAccountOpen(next);
                  Animated.timing(accountRotate, { toValue: next ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
                  if (next) { setAccountVisible(true); accountAnim.setValue(0); Animated.timing(accountAnim, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
                  else { Animated.timing(accountAnim, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(({ finished }) => finished && setAccountVisible(false)); }
                }}>
                  <View style={styles.settingsItemContent}><Text style={styles.settingsIcon}>⚙️</Text><Text style={styles.settingsLabel}>Account settings</Text></View>
                  <Animated.View style={{ transform: [
                    { rotate: accountRotate.interpolate({ inputRange: [0,1], outputRange: ['0deg','90deg'] }) },
                    { scale: accountRotate.interpolate({ inputRange: [0,1], outputRange: [2.1, 2.45] }) },
                  ] }}>
                    <View style={styles.arrowWrap}><Text style={styles.settingsArrow}>›</Text></View>
                  </Animated.View>
                </Pressable>
                {accountVisible && (
                  <Animated.View style={[styles.faqContent, { opacity: accountAnim, transform: [{ translateY: accountAnim.interpolate({ inputRange: [0,1], outputRange: [6, 0] }) }] }]}>
                    <Text style={{ color: '#666' }}>Manage email and password updates below in the Account section.</Text>
                  </Animated.View>
                )}
                <Pressable style={styles.settingsRow} onPress={() => setFaqOpen((v) => !v)}>
                  <View style={styles.settingsItemContent}><Text style={styles.settingsIcon}>❓</Text><Text style={styles.settingsLabel}>FAQ</Text></View>
                  <Animated.View style={{ transform: [
                    { rotate: rotateAnim.interpolate({ inputRange: [0,1], outputRange: ['0deg','90deg'] }) },
                    { scale: rotateAnim.interpolate({ inputRange: [0,1], outputRange: [2.1, 2.45] }) },
                  ] }}>
                    <View style={styles.arrowWrap}><Text style={styles.settingsArrow}>›</Text></View>
                  </Animated.View>
                </Pressable>
                {faqVisible && (
                  <Animated.View style={[
                    styles.faqContent,
                    {
                      opacity: faqAnim,
                      transform: [{ translateY: faqAnim.interpolate({ inputRange: [0,1], outputRange: [6, 0] }) }],
                    },
                  ]}>
                    <Text style={{ color: '#666' }}>• How do I change my password? Use the form below in Security.</Text>
                    <Text style={{ color: '#666', marginTop: 6 }}>• Where do I find my dishes? See Dishes prepared above.</Text>
                  </Animated.View>
                )}
                {/* Privacy row */}
                <Pressable style={styles.settingsRow} onPress={() => {
                  const next = !privacyOpen; setPrivacyOpen(next);
                  Animated.timing(privacyRotate, { toValue: next ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
                  if (next) { setPrivacyVisible(true); privacyAnim.setValue(0); Animated.timing(privacyAnim, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
                  else { Animated.timing(privacyAnim, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(({ finished }) => finished && setPrivacyVisible(false)); }
                }}>
                  <View style={styles.settingsItemContent}><Text style={styles.settingsIcon}>🔒</Text><Text style={styles.settingsLabel}>Privacy</Text></View>
                  <Animated.View style={{ transform: [
                    { rotate: privacyRotate.interpolate({ inputRange: [0,1], outputRange: ['0deg','90deg'] }) },
                    { scale: privacyRotate.interpolate({ inputRange: [0,1], outputRange: [2.1, 2.45] }) },
                  ] }}>
                    <View style={styles.arrowWrap}><Text style={styles.settingsArrow}>›</Text></View>
                  </Animated.View>
                </Pressable>
                {privacyVisible && (
                  <Animated.View style={[styles.faqContent, { opacity: privacyAnim, transform: [{ translateY: privacyAnim.interpolate({ inputRange: [0,1], outputRange: [6, 0] }) }] }]}>
                    <Text style={{ color: '#666' }}>We respect your privacy. Manage data sharing and visibility settings here soon.</Text>
                  </Animated.View>
                )}
                {/* Gift cards row */}
                <Pressable style={styles.settingsRow} onPress={() => {
                  const next = !giftOpen; setGiftOpen(next);
                  Animated.timing(giftRotate, { toValue: next ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
                  if (next) { setGiftVisible(true); giftAnim.setValue(0); Animated.timing(giftAnim, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }
                  else { Animated.timing(giftAnim, { toValue: 0, duration: 160, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(({ finished }) => finished && setGiftVisible(false)); }
                }}>
                  <View style={styles.settingsItemContent}><Text style={styles.settingsIcon}>🎁</Text><Text style={styles.settingsLabel}>Gift cards</Text></View>
                  <Animated.View style={{ transform: [
                    { rotate: giftRotate.interpolate({ inputRange: [0,1], outputRange: ['0deg','90deg'] }) },
                    { scale: giftRotate.interpolate({ inputRange: [0,1], outputRange: [2.1, 2.45] }) },
                  ] }}>
                    <View style={styles.arrowWrap}><Text style={styles.settingsArrow}>›</Text></View>
                  </Animated.View>
                </Pressable>
                {giftVisible && (
                  <Animated.View style={[styles.faqContent, { opacity: giftAnim, transform: [{ translateY: giftAnim.interpolate({ inputRange: [0,1], outputRange: [6, 0] }) }] }]}>
                    <Text style={{ color: '#666' }}>Redeem codes and manage gift balances will be available here.</Text>
                  </Animated.View>
                )}
                {/* Feedback row */}
                <Pressable style={styles.settingsRow} onPress={() => (nav as any).navigate('Feedback')}>
                  <View style={styles.settingsItemContent}><Text style={styles.settingsIcon}>📝</Text><Text style={styles.settingsLabel}>Leave feedback</Text></View>
                  <Animated.View style={{ transform: [{ scale: 2.1 }] }}>
                    <View style={styles.arrowWrap}><Text style={styles.settingsArrow}>›</Text></View>
                  </Animated.View>
                </Pressable>
              </View>
            </Card>
            <Spacer h={12} />
            <Card>
              <H2 style={{ marginBottom: 8 }}>Account</H2>
              {pendingEmail && pendingEmail.toLowerCase() !== (user?.email || '').toLowerCase() && (
                <View style={{ backgroundColor: '#fff7ed', borderColor: '#fed7aa', borderWidth: 1, padding: 12, borderRadius: 8, marginBottom: 8 }}>
                  <Text style={{ color: '#9a3412', fontWeight: '700' }}>Email change pending</Text>
                  <Text style={{ color: '#9a3412', marginTop: 4 }}>We sent a verification link to {pendingEmail}. Click the link to finish changing your email.</Text>
                  <Text style={{ color: '#7c2d12', marginTop: 6 }}>
                    For security, you must confirm from both inboxes:
                  </Text>
                  <Text style={{ color: '#7c2d12', marginTop: 2 }}>• Current email: open the email from SousChef and tap "Change email".</Text>
                  <Text style={{ color: '#7c2d12', marginTop: 2 }}>• New email: open the email and tap "Change email" to finalize.</Text>
                  <Text style={{ color: '#7c2d12', marginTop: 2, marginBottom: 10 }}>If prompted to sign in after tapping, complete sign-in to continue.</Text>
                  <Row style={{ marginTop: 12 }}>
                    <AppButton
                      title="Cancel change"
                      variant="secondary"
                      onPress={handleCancelPendingEmail}
                    />
                    <AppButton
                      title={resendCountdown > 0 ? `Resend (${resendCountdown}s)` : 'Resend verification'}
                      onPress={handleResendVerification}
                      disabled={resendCountdown > 0}
                    />
                  </Row>
                </View>
              )}
              {!canChangeEmail && (
                <View style={{ backgroundColor: '#eff6ff', borderColor: '#bfdbfe', borderWidth: 1, padding: 12, borderRadius: 8, marginBottom: 8 }}>
                  <Text style={{ color: '#1e3a8a', fontWeight: '700' }}>Email managed by your provider</Text>
                  <Text style={{ color: '#1e3a8a', marginTop: 4 }}>
                    You signed in with {providerLabel}. Your email is managed by your sign‑in provider.
                  </Text>
                  <Text style={{ color: '#1e3a8a', marginTop: 2 }}>
                    To change it, update your {providerLabel} account email.
                  </Text>
                </View>
              )}
              <Text style={styles.formLabel}>Update email</Text>
              <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize='none' keyboardType='email-address' editable={canChangeEmail} />
              <AppButton
                title={saving ? 'Saving…' : 'Save Email'}
                onPress={() => setShowEmailModal(true)}
                disabled={
                  saving || !canChangeEmail ||
                  (email.trim().toLowerCase() === (user?.email || '').toLowerCase()) ||
                  !isValidEmailSyntax(email)
                }
              />              
              <Spacer h={12} />
              <H2 style={{ marginBottom: 8 }}>Security</H2>
              {!canChangePassword && (
                <View style={{ backgroundColor: '#eff6ff', borderColor: '#bfdbfe', borderWidth: 1, padding: 12, borderRadius: 8, marginBottom: 8 }}>
                  <Text style={{ color: '#1e3a8a', fontWeight: '700' }}>Password managed by your provider</Text>
                  <Text style={{ color: '#1e3a8a', marginTop: 4 }}>
                    You signed in with {providerLabel}. You can’t change your password here.
                  </Text>
                  <Text style={{ color: '#1e3a8a', marginTop: 2 }}>
                    To change it, update your {providerLabel} account password.
                  </Text>
                </View>
              )}
              <AppButton
                title={saving ? 'Saving…' : 'Change Password'}
                onPress={() => { if (canChangePassword) setShowPasswordModal(true); }}
                disabled={saving || !canChangePassword}
              />
              
              <Spacer h={16} />
              <Pressable onPress={signOut} style={(state) => {
                const pressed = state.pressed;
                const hovered = 'hovered' in state ? (state as any).hovered : false;
                return [
                  { backgroundColor: BRAND, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, alignSelf: 'flex-start' },
                  hovered && { opacity: 0.95 },
                  pressed && { opacity: 0.9 },
                ];
              }}>
                <Text style={{ color: '#fff', fontWeight: '800' }}>Sign Out</Text>
              </Pressable>
            </Card>
          </View>
        </ScrollView>
      </View>
      {/* Edit Confirmation Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditModal(false)}
      >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <H1>Edit Profile</H1>
          <Spacer h={10} />

          <Text style={styles.formLabel}>Username</Text>
          <TextInput
            style={[styles.input, { width: 280 }]}
            value={draftUsername}
            onChangeText={setDraftUsername}
            autoCapitalize="none"
            onBlur={() => { checkUsernameAvailability(draftUsername); }}
          />
          {usernameStatus === 'checking' && (
            <Text style={{ color: '#666', marginTop: 2, marginBottom: 6 }}>Checking…</Text>
          )}
          {usernameStatus === 'available' && (
            <Text style={{ color: '#16a34a', marginTop: 2, marginBottom: 6 }}>Username is available</Text>
          )}
          {usernameStatus === 'taken' && (
            <Text style={{ color: BRAND, marginTop: 2, marginBottom: 6 }}>Username is taken</Text>
          )}
          {usernameStatus === 'error' && (
            <Text style={{ color: BRAND, marginTop: 2, marginBottom: 6 }}>Could not verify right now</Text>
          )}

          <Text style={styles.formLabel}>Avatar URL</Text>
          <TextInput
            style={[styles.input, { width: 280 }]}
            value={draftAvatarUrl}
            onChangeText={setDraftAvatarUrl}
            autoCapitalize="none"
          />

          <Text style={styles.formLabel}>Interest level</Text>
          <TextInput
            style={[styles.input, { width: 280 }]}
            value={draftInterest}
            onChangeText={setDraftInterest}
            placeholder="Beginner / Intermediate / Advanced"
          />

          <Spacer h={12} />
          <Row style={{ columnGap: 12 }}>
            <AppButton
              title={saving ? 'Saving…' : 'Save'}
              variant="secondary"
              style={{ backgroundColor: '#ccc' }}
              onPress={handleSaveProfile}
              disabled={saving}
            />
            <AppButton
              title="Cancel"
              onPress={() => setShowEditModal(false)}
            />
          </Row>
        </View>
      </View>
    </Modal>

    {/* Confirm Email Update Modal */}

    <Modal
      visible={showEmailModal}
      transparent
      animationType="fade"
      onRequestClose={() => setShowEmailModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <H1>Confirm Email Update</H1>
          <Spacer h={4} />
          <P>Are you sure you want to update your email to:</P>
          <P style={{ fontWeight: '700' }}>{email}</P>
          <Spacer h={10} />
          <P>Type <Text style={{ fontWeight: 'bold' }}>"CONFIRM"</Text> below to proceed:</P>
          <TextInput
            value={emailConfirmText}
            onChangeText={setEmailConfirmText}
            style={[styles.input, { width: 280, textAlign: 'center' }]}
            autoCapitalize="characters"
          />
          <Spacer h={12} />
          <Row style={{ columnGap: 12 }}>
            <AppButton
              title="Confirm"
              variant="secondary"
              style={{ backgroundColor: '#ccc' }}
              disabled={
                emailConfirmText.trim().toUpperCase() !== 'CONFIRM' ||
                !isValidEmailSyntax(email) ||
                email.trim().toLowerCase() === (user?.email || '').toLowerCase()
              }
              onPress={async () => {
                setShowEmailModal(false);
                setEmailConfirmText('');
                await handleUpdateEmail();
              }}
            />
            <AppButton
              title="Cancel"
              onPress={() => {
                setEmailConfirmText('');
                setShowEmailModal(false);
              }}
            />
          </Row>
        </View>
      </View>
    </Modal>

    {/* Confirm Password Change Modal */}
    <Modal
      visible={showPasswordModal}
      transparent
      animationType="fade"
      onRequestClose={() => {
        setOldPassword('');
        setNewPassword1('');
        setNewPassword2('');
        setOldPasswordError('');
        setNewPasswordError('');
        setShowPasswordModal(false);
      }}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <H1>Confirm Password Change</H1>
          <Spacer h={4} />
          <P>Enter your current password and a new password to continue.</P>
          <Spacer h={10} />
          <Text style={[styles.formLabel, styles.modalFieldLabel]}>Current password</Text>
          <TextInput
            value={oldPassword}
            onChangeText={(t) => { setOldPassword(t); setOldPasswordError(''); }}
            style={[styles.input, { width: 280 }]}
            secureTextEntry
            autoComplete='off'
            autoCorrect={false}
            textContentType='none'
          />
          {oldPasswordError ? (
            <Text style={{ color: BRAND, marginTop: 2, marginBottom: 6 }}>{oldPasswordError}</Text>
          ) : null}

          <Text style={[styles.formLabel, styles.modalFieldLabel]}>New password</Text>
          <TextInput
            value={newPassword1}
            onChangeText={(t) => { setNewPassword1(t); setNewPasswordError(''); }}
            style={[styles.input, { width: 280 }]}
            secureTextEntry
            autoComplete='new-password'
            autoCorrect={false}
            textContentType='newPassword'
          />
          <Text style={[styles.formLabel, styles.modalFieldLabel]}>Confirm new password</Text>
          <TextInput
            value={newPassword2}
            onChangeText={(t) => { setNewPassword2(t); setNewPasswordError(''); }}
            style={[styles.input, { width: 280 }]}
            secureTextEntry
            autoComplete='new-password'
            autoCorrect={false}
            textContentType='newPassword'
          />
          {newPassword1 && newPassword2 && newPassword1 !== newPassword2 ? (
            <Text style={{ color: BRAND, marginTop: 2, marginBottom: 6 }}>New passwords do not match</Text>
          ) : null}
          {newPasswordError ? (
            <Text style={{ color: BRAND, marginTop: 2, marginBottom: 6 }}>{newPasswordError}</Text>
          ) : null}
          <Spacer h={16} />
          <Row style={{ columnGap: 12 }}>
            <AppButton
              title="Confirm"
              variant="secondary"
              style={{ backgroundColor: '#ccc' }}
              disabled={
                saving ||
                !oldPassword ||
                !newPassword1 ||
                !newPassword2 ||
                newPassword1 !== newPassword2 ||
                newPassword1.length < 5
              }
              onPress={async () => {
                // Validate locally
                if (newPassword1 !== newPassword2) {
                  setNewPasswordError('New passwords do not match');
                  return;
                }
                if (newPassword1.length < 5) {
                  setNewPasswordError('Password must be at least 5 characters');
                  return;
                }
                if (oldPassword === newPassword1) {
                  setNewPasswordError('New password cannot match the current password');
                  return;
                }
                setSaving(true);
                // Reauthenticate with current password
                const emailLower = (user?.email || '').toLowerCase();
                const { error: reauthError } = await supabase.auth.signInWithPassword({ email: emailLower, password: oldPassword });
                if (reauthError) {
                  setSaving(false);
                  setOldPasswordError('Original password is incorrect');
                  return;
                }
                // Update to new password
                const { error: updError } = await supabase.auth.updateUser({ password: newPassword1 });
                setSaving(false);
                if (updError) {
                  Alert.alert('Failed to update password', updError.message ?? String(updError));
                  return;
                }
                Alert.alert('Password updated', 'Your password has been changed.');
                setOldPassword('');
                setNewPassword1('');
                setNewPassword2('');
                setOldPasswordError('');
                setNewPasswordError('');
                setShowPasswordModal(false);
              }}
            />
            <AppButton
              title="Cancel"
              onPress={() => {
                setOldPassword('');
                setNewPassword1('');
                setNewPassword2('');
                setOldPasswordError('');
                setNewPasswordError('');
                setShowPasswordModal(false);
              }}
            />
          </Row>
        </View>
      </View>
    </Modal>


    </AppContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', backgroundColor: '#fff', minHeight: '100%' },
  sidebar: { width: 280, borderRightWidth: 2, borderRightColor: '#d0d0d0', padding: 24 },
  sidebarTitle: { fontSize: 28, fontWeight: '800', marginBottom: 24 },
  nav: { rowGap: 8 },
  navItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
  navItemHover: { backgroundColor: '#f2f2f2', borderColor: '#ddd' },
  navItemActive: { backgroundColor: '#2c2c2c' },
  navIcon: { fontSize: 18 },
  navLabel: { marginLeft: 10, fontSize: 16, fontWeight: '600' },
  navLabelActive: { color: '#fff' },

  main: { flex: 1 },
  sectionWrapper: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionHeaderAligned: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 24, fontWeight: '800' },

  aboutContent: { flexDirection: 'row', columnGap: 40, alignItems: 'center', marginTop: 18, marginBottom: 18 },
  profileImageWrapper: { paddingTop: 0, paddingLeft: 10, alignSelf: 'center' },
  avatarContainer: { position: 'relative' },
  crownContainer: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#f59e0b',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  crownIcon: { fontSize: 24 },
  profileImagePlaceholder: { width: 180, height: 180, borderRadius: 12, backgroundColor: '#d0d0d0', alignItems: 'center', justifyContent: 'center' },
  profileImagePlaceholderCircle: { width: 180, height: 180, borderRadius: 90, backgroundColor: '#d0d0d0', alignItems: 'center', justifyContent: 'center' },
  profileImagePlaceholderCircleLarge: { width: 260, height: 260, borderRadius: 130, backgroundColor: '#d0d0d0', alignItems: 'center', justifyContent: 'center' },
  profileStats: { flex: 1, rowGap: 16, marginLeft: 24 },
  statHeaderRow: { paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#d0d0d0', width: 220, alignSelf: 'flex-start', marginLeft: 16 },
  username: { fontSize: 22, fontWeight: '800' },
  // When nested inside a statRow, avoid extra margins/width so it left-aligns with email
  nameRow: { flexDirection: 'row', alignItems: 'baseline', columnGap: 8 },
  elevatedBadge: { marginLeft: 6, backgroundColor: '#fef3c7', color: '#9a3412', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, fontSize: 12, fontWeight: '800', borderWidth: 1, borderColor: '#fde68a', transform: [{ translateY: -2.5 }] },
  handle: { color: '#666', marginTop: 0 },
  emailRow: { marginTop: 0, paddingBottom: 6 },
  statRow: { paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#d0d0d0', width: 220, marginTop: 8, alignSelf: 'flex-start', marginLeft: 16 },
  nameEmailBlock: { width: 220, alignSelf: 'flex-start', marginLeft: 16, marginTop: 8, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: '#d0d0d0' },
  statNumber: { fontSize: 26, fontWeight: '800' },
  statLabel: { color: '#666' },

  dishesCarouselWrapper: { position: 'relative', paddingVertical: 12 },
  dishesScrollView: { flex: 1 },
  dishesScrollContent: { gap: 12, paddingRight: 16, paddingLeft: 16 },
  dishCard: { backgroundColor: '#f5f5f5', borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#d0d0d0', minWidth: 120 },
  dishImage: { width: 96, height: 96, borderRadius: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  dishName: { fontWeight: '600' },

  // Carousel edge fades
  edgeFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 80,
    zIndex: 10,
    pointerEvents: 'none',
  },
  edgeFadeLeft: {
    left: 0,
    ...(Platform.OS === 'web'
      ? {
          background: 'linear-gradient(to right, rgba(255,255,255,0.95), transparent)',
        } as any
      : {
          backgroundColor: 'transparent',
        }),
  },
  edgeFadeRight: {
    right: 0,
    ...(Platform.OS === 'web'
      ? {
          background: 'linear-gradient(to left, rgba(255,255,255,0.95), transparent)',
        } as any
      : {
          backgroundColor: 'transparent',
        }),
  },

  // Arrow buttons
  arrowButtonWrapper: {
    position: 'absolute',
    top: '50%',
    marginTop: -22, // Half of button height
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    ...(Platform.OS === 'web'
      ? {
          cursor: 'pointer',
        } as any
      : {}),
  },
  arrowButtonLeft: {
    left: 0,
  },
  arrowButtonRight: {
    right: 0,
  },
  arrowButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(128, 128, 128, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    ...(Platform.OS === 'web'
      ? {
          transition: 'all 0.2s ease',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        } as any
      : {
          shadowColor: '#000',
          shadowOpacity: 0.3,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        }),
  },
  arrowIcon: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginTop: -3,
    ...(Platform.OS === 'web'
      ? {
          userSelect: 'none',
        } as any
      : {}),
  },

  settingsItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#e2e2e2', fontSize: 16 },
  formLabel: { fontSize: 14, color: '#666', marginBottom: 6, marginTop: 6 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, marginBottom: 8 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  faqContent: { paddingVertical: 10, paddingLeft: 36 },
  settingsItemContent: { flexDirection: 'row', alignItems: 'center', columnGap: 12 },
  settingsIcon: { fontSize: 20, width: 24, textAlign: 'center' },
  settingsLabel: { fontSize: 16, fontWeight: '500' },
  settingsArrow: { fontSize: 20, color: '#999' },
  settingsArrowBig: { fontSize: 42, color: '#999' },
  arrowWrap: { width: 36, alignItems: 'center', justifyContent: 'center' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    width: 320,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 6,
    elevation: 8,
  },
  modalFieldLabel: {
    alignSelf: 'flex-start',
    width: 280,
    textAlign: 'left',
  },
});
