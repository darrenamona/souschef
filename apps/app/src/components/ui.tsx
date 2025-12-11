import React from 'react';
import { View, Text, Pressable, Image, StyleSheet, Platform, ViewProps } from 'react-native';
import { useIsWide, BRAND } from '../lib/layout';
// Default profile image fallback (panda)
const DEFAULT_AVATAR = require('../../assets/SousChefGeneratedPandaProfileTest.png');

export const AppContainer: React.FC<{ children: React.ReactNode; padded?: boolean }>
  = ({ children, padded = true }) => {
  const wide = useIsWide();
  return (
    <View style={[styles.page, padded && styles.pagePadded]}>
      <View style={[styles.content, wide && styles.contentWide]}>
        {children}
      </View>
    </View>
  );
};

export const H1: React.FC<{ children: React.ReactNode; style?: any }>
  = ({ children, style }) => <Text style={[styles.h1, style]}>{children}</Text>;
export const H2: React.FC<{ children: React.ReactNode; style?: any }>
  = ({ children, style }) => <Text style={[styles.h2, style]}>{children}</Text>;
export const P: React.FC<{ children: React.ReactNode; style?: any }>
  = ({ children, style }) => <Text style={[styles.p, style]}>{children}</Text>;

export const Card: React.FC<ViewProps & { children?: React.ReactNode }>
  = ({ children, style, ...rest }) => (
    <View {...rest} style={[styles.card, style]}>
      {children}
    </View>
  );

export const AppButton: React.FC<{ title: string; onPress: () => void; variant?: 'primary' | 'secondary'; disabled?: boolean; style?: any }>
  = ({ title, onPress, variant = 'primary', disabled, style }) => (
    <Pressable onPress={onPress} disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        variant === 'secondary' ? styles.btnSecondary : styles.btnPrimary,
        disabled && { opacity: 0.6 },
        pressed && { opacity: 0.9 },
        style,
      ]}
    >
      <Text style={variant === 'secondary' ? styles.btnTextSecondary : styles.btnTextPrimary}>{title}</Text>
    </Pressable>
  );

export const Avatar: React.FC<{ uri?: string; size?: number; shape?: 'rounded' | 'circle' }>
  = ({ uri, size = 64, shape = 'rounded' }) => {
    const radius = shape === 'circle' ? size / 2 : 12;
    // On web, render <img> with srcSet for Unsplash to reduce blurriness at zoom/scales
    if (Platform.OS === 'web' && uri) {
      const isUnsplash = /images\.unsplash\.com/.test(uri);
      if (isUnsplash) {
        try {
          const mk = (u: string, dpr: number) => {
            const url = new URL(u);
            url.searchParams.set('auto', 'format');
            url.searchParams.set('fit', url.searchParams.get('fit') || 'cover');
            url.searchParams.set('q', url.searchParams.get('q') || '80');
            url.searchParams.set('w', String(Math.max(size * (shape === 'circle' ? 2 : 2), 512))); // ensure decent base width
            url.searchParams.set('dpr', String(dpr));
            return url.toString();
          };
          const src1 = mk(uri, 1);
          const src2 = mk(uri, 2);
          const src3 = mk(uri, 3);
          // eslint-disable-next-line react/no-unknown-property
          return React.createElement('img', {
            src: src2,
            srcSet: `${src1} 1x, ${src2} 2x, ${src3} 3x`,
            alt: 'avatar',
            style: { width: size, height: size, borderRadius: radius, objectFit: 'cover', background: '#ddd' },
          } as any);
        } catch {}
      }
    }
    return uri
      ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius, backgroundColor: '#ddd' }} />
      : <Image source={DEFAULT_AVATAR} style={{ width: size, height: size, borderRadius: radius, backgroundColor: '#ddd' }} />
  };

export const Row: React.FC<{ children: React.ReactNode; style?: any; gap?: number; center?: boolean }>
  = ({ children, style, gap = 12, center }) => (
    <View style={[{ flexDirection: 'row', alignItems: center ? 'center' : 'flex-start' }, style, { columnGap: gap, rowGap: gap, flexWrap: 'wrap' }]}>
      {children}
    </View>
  );

export const Spacer: React.FC<{ h?: number }>
  = ({ h = 12 }) => <View style={{ height: h }} />;

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fafafa', minHeight: '100%' },
  pagePadded: { paddingHorizontal: 16, paddingVertical: Platform.OS === 'web' ? 24 : 12 },
  content: { width: '100%', flex: 1 },
  contentWide: { maxWidth: 1100, alignSelf: 'center' },

  h1: { fontSize: 26, fontWeight: '900' },
  h2: { fontSize: 18, fontWeight: '800' },
  p: { fontSize: 14, color: '#444' },

  card: {
    backgroundColor: '#fff', borderRadius: 12, borderColor: '#eee', borderWidth: 1, padding: 16,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 4px 18px rgba(0,0,0,0.06)' } as any)
      : { shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8 }),
  },

  btn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: BRAND },
  btnSecondary: { backgroundColor: '#fff', borderColor: '#ddd', borderWidth: 1 },
  btnTextPrimary: { color: '#fff', fontWeight: '800' },
  btnTextSecondary: { color: '#111', fontWeight: '700' },
});
