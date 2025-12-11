import React, { useRef } from 'react';
import { View, Text, StyleSheet, Animated, Pressable, Image, TextInput, Linking, NativeSyntheticEvent, NativeScrollEvent, useWindowDimensions, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';

export default function MarketingScreen() {
  const nav = useNavigation<any>();
  const scrollYAnim = useRef(new Animated.Value(0)).current;
  const scrollYRef = useRef(0);
  const { height: vh } = useWindowDimensions();

  const heroParallax = scrollYAnim.interpolate({ inputRange: [0, 300], outputRange: [0, -80], extrapolate: 'clamp' });

  type Sect = { opacity: Animated.Value; translateY: Animated.Value; y: number; shown: boolean };
  const makeSect = (): Sect => ({ opacity: new Animated.Value(0), translateY: new Animated.Value(30), y: 0, shown: false });
  const s1 = useRef<Sect>(makeSect()).current; // What you'll master
  const s2 = useRef<Sect>(makeSect()).current; // Guided by technique
  const s3 = useRef<Sect>(makeSect()).current; // Stay motivated
  const s4 = useRef<Sect>(makeSect()).current; // Watch and learn
  const s5 = useRef<Sect>(makeSect()).current; // Join community
  const s6 = useRef<Sect>(makeSect()).current; // Footer

  const revealIfNeeded = () => {
    const y = scrollYRef.current;
    const threshold = y + vh * 0.85;
    [s1, s2, s3, s4, s5, s6].forEach((s) => {
      if (!s.shown && threshold > s.y) {
        s.shown = true;
        Animated.parallel([
          Animated.timing(s.opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(s.translateY, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]).start();
      }
    });
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    scrollYRef.current = y;
    scrollYAnim.setValue(y);
    revealIfNeeded();
  };

  const open = (url: string) => Linking.openURL(url).catch(() => {});

  return (
    <Animated.ScrollView
      style={styles.page}
      scrollEventThrottle={16}
      onScroll={onScroll}
      contentContainerStyle={styles.content}
    >
      <View style={styles.heroWrap}>
        <Animated.Image
          source={{ uri: 'https://cdn.shopify.com/s/files/1/0445/1365/6985/files/elements-of-cooking-flavor-profiling.jpg?v=1638211100' }}
          style={[styles.heroBg, { transform: [{ translateY: heroParallax }] }]}
          resizeMode='cover'
        />
        <View style={styles.heroOverlay} />
        <View style={styles.hero}>
          <Text style={styles.logo}>🍳 SousChef</Text>
          <Text style={styles.h1}>Learn to cook with confidence.</Text>
          <Text style={styles.sub}>Bite-sized lessons, daily streaks, and progress that sticks.</Text>
          <View style={styles.row}>
            <Pressable style={styles.cta} onPress={() => nav.navigate('SignUp')}><Text style={styles.ctaText}>Get Started</Text></Pressable>
            <Pressable style={styles.secondary} onPress={() => nav.navigate('Login')}><Text style={styles.secondaryText}>Log In</Text></Pressable>
          </View>
        </View>
      </View>

      <Animated.View onLayout={(e) => { s1.y = e.nativeEvent.layout.y; revealIfNeeded(); }} style={[styles.section, { opacity: s1.opacity, transform: [{ translateY: s1.translateY }] }]}>
        <Text style={styles.h2}>What you’ll master</Text>
        <Text style={styles.p}>Knife skills, boiling, sautéing, roasting, and more—taught in minutes.</Text>
        <View style={styles.cards}>
          {[
            { t: 'Knife Skills', u: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=1400&auto=format&fit=crop' },
            { t: 'Boiling Basics', u: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=1400&auto=format&fit=crop' },
            { t: 'Seasoning', u: 'https://media.istockphoto.com/id/168738383/photo/spices.jpg?s=612x612&w=0&k=20&c=EHn1AqYjfKtdMBcrWVuEEs9uDErJrMBJTplVE7P3_Fw=' },
          ].map(({ t, u }) => (
            <Pressable key={t} style={({ hovered, pressed }) => [
              styles.card,
              hovered && styles.cardHover,
              pressed && { transform: [{ scale: 0.98 }] },
            ]}>
              <Image source={{ uri: u }} style={styles.cardImg} />
              <Text style={styles.cardTitle}>{t}</Text>
              <Text style={styles.cardBody}>Short lessons with interactive steps and quick wins.</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      <Animated.View onLayout={(e) => { s2.y = e.nativeEvent.layout.y; revealIfNeeded(); }} style={[styles.sectionAlt, { opacity: s2.opacity, transform: [{ translateY: s2.translateY }] }]}>
        <Text style={styles.h2}>Guided by technique</Text>
        <Text style={styles.p}>We focus on core methods first—recipes become easy when the foundations are strong.</Text>
        <View style={styles.grid2}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=1470&auto=format&fit=crop' }} style={styles.gridImg} />
          <Image source={{ uri: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1470&auto=format&fit=crop' }} style={styles.gridImg} />
        </View>
      </Animated.View>

      <Animated.View onLayout={(e) => { s3.y = e.nativeEvent.layout.y; revealIfNeeded(); }} style={[styles.section, { opacity: s3.opacity, transform: [{ translateY: s3.translateY }] }]}>
        <Text style={styles.h2}>Stay motivated</Text>
        <Text style={styles.p}>Streaks, XP, and collectibles keep you coming back for more.</Text>
        <View style={styles.badgesRow}>
          {['🔥 7‑day streak', '🏅 Pasta Pro', '🍞 Baker Beginner', '🥗 Veggie Virtuoso'].map(b => (
            <Pressable key={b} style={({ hovered }) => [styles.badge, hovered && { backgroundColor: '#fff5f5' }]}>
              <Text>{b}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      <Animated.View onLayout={(e) => { s4.y = e.nativeEvent.layout.y; revealIfNeeded(); }} style={[styles.sectionAlt, { opacity: s4.opacity, transform: [{ translateY: s4.translateY }] }]}>
        <Text style={styles.h2}>Watch and learn</Text>
        <Text style={styles.p}>Quick clips and step-by-step guides show the technique clearly.</Text>
        <View style={styles.videoMock}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?q=80&w=1470&auto=format&fit=crop' }} style={styles.videoImg} />
          <View style={styles.playBtn}><Text style={{ color: '#fff', fontWeight: '900' }}>▶</Text></View>
        </View>
      </Animated.View>

      <Animated.View onLayout={(e) => { s5.y = e.nativeEvent.layout.y; revealIfNeeded(); }} style={[styles.section, { opacity: s5.opacity, transform: [{ translateY: s5.translateY }] }]}>
        <Text style={styles.h2}>Join the community</Text>
        <Text style={styles.p}>Tips, challenges, and shared wins—with optional weekly goals.</Text>
        <View style={styles.socials}>
          {[
            { label: 'X / Twitter', url: 'https://twitter.com' },
            { label: 'Instagram', url: 'https://instagram.com' },
            { label: 'TikTok', url: 'https://tiktok.com' },
            { label: 'YouTube', url: 'https://youtube.com' },
          ].map(({ label, url }) => (
            <Pressable key={label} onPress={() => open(url)} style={({ hovered }) => [styles.socialBtn, hovered && { opacity: 0.85 }]}>
              <Text style={styles.socialText}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      <Animated.View onLayout={(e) => { s6.y = e.nativeEvent.layout.y; revealIfNeeded(); }} style={[styles.footer, { opacity: s6.opacity, transform: [{ translateY: s6.translateY }] }]}>
        <Text style={styles.h2}>Questions or feedback?</Text>
        <Text style={styles.p}>We’d love to hear from you. Send us a message and we’ll get back ASAP.</Text>
        <View style={styles.formRow}>
          <TextInput placeholder='Your name' style={styles.input} />
          <TextInput placeholder='Your email' keyboardType='email-address' style={styles.input} />
        </View>
        <TextInput placeholder='Message' multiline numberOfLines={4} style={[styles.input, styles.messageInput, { height: 120 }]} />
        <Pressable style={styles.ctaWide} onPress={() => open('mailto:team@souschef.example.com?subject=SousChef%20Feedback')}>
          <Text style={styles.ctaText}>Email Us</Text>
        </Pressable>
        <Text style={styles.footNote}>© {new Date().getFullYear()} SousChef — All rights reserved.</Text>
      </Animated.View>
    </Animated.ScrollView>
  );
}

const BRAND = '#ef4444';

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  content: { paddingBottom: 120 },

  heroWrap: { height: 360, marginBottom: 40 },
  heroBg: { position: 'absolute', top: 0, left: 0, right: 0, height: 360, width: '100%' },
  heroOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: 360, backgroundColor: 'rgba(0,0,0,0.35)' },
  hero: { height: 360, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  logo: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 10 },
  h1: { fontSize: 40, fontWeight: '900', textAlign: 'center', color: '#fff' },
  sub: { fontSize: 16, color: '#f2f2f2', textAlign: 'center', marginTop: 8, maxWidth: 760 },
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
  cta: { backgroundColor: BRAND, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 10 },
  ctaText: { color: '#fff', fontWeight: '800' },
  secondary: { borderColor: '#fff', borderWidth: 1, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 10 },
  secondaryText: { color: '#fff', fontWeight: '700' },

  section: { paddingHorizontal: 24, paddingVertical: 40 },
  sectionAlt: { paddingHorizontal: 24, paddingVertical: 40, backgroundColor: '#fff5f5' },
  h2: { fontSize: 26, fontWeight: '900', marginBottom: 10, textAlign: 'center' },
  p: { fontSize: 15, color: '#444', textAlign: 'center', marginBottom: 18 },

  cards: { flexDirection: 'row', gap: 16, flexWrap: 'wrap', justifyContent: 'center' },
  card: { width: 260, borderColor: '#eee', borderWidth: 1, borderRadius: 14, padding: 14, backgroundColor: '#fff' },
  cardHover: { shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, transform: [{ translateY: -2 }] },
  cardImg: { width: '100%', height: 140, borderRadius: 10, marginBottom: 10, backgroundColor: '#eee', ...(Platform.OS === 'web' ? ({ objectFit: 'cover' } as any) : {}) },
  cardTitle: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  cardBody: { color: '#555' },

  grid2: { flexDirection: 'row', gap: 16, flexWrap: 'wrap', justifyContent: 'center' },
  gridImg: { width: 320, height: 200, borderRadius: 12, backgroundColor: '#eee' },

  badgesRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 },
  badge: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, backgroundColor: '#fff', borderColor: '#ffd7dc', borderWidth: 1 },

  videoMock: { height: 240, borderRadius: 16, overflow: 'hidden', borderColor: '#ffd7dc', borderWidth: 1, alignSelf: 'center', width: '90%', maxWidth: 820 },
  videoImg: { width: '100%', height: '100%' },
  playBtn: { position: 'absolute', top: '45%', left: '50%', marginLeft: -20, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },

  socials: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' },
  socialBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, backgroundColor: '#111' },
  socialText: { color: '#fff', fontWeight: '700' },

  footer: { paddingHorizontal: 24, paddingVertical: 60, backgroundColor: '#111' },
  formRow: { flexDirection: 'row', gap: 10, justifyContent: 'center', marginBottom: 10, flexWrap: 'wrap' },
  input: { borderColor: '#333', backgroundColor: '#1a1a1a', borderWidth: 1, borderRadius: 12, padding: 14, minWidth: 260, color: '#fff' },
  messageInput: { alignSelf: 'center', ...(Platform.OS === 'web' ? ({ width: 540 } as any) : {}) },
  footNote: { color: '#aaa', marginTop: 16, textAlign: 'center' },
  ctaWide: { alignSelf: 'center', backgroundColor: BRAND, paddingVertical: 14, paddingHorizontal: 26, borderRadius: 12, marginTop: 8 },
});
