import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BRAND } from '../lib/layout';

export default function PillBar() {
  const nav = useNavigation<any>();
  const route = useRoute();
  const current = route.name;

  const HOME = String.fromCodePoint(0x1f3e0);
  const GALLERY = String.fromCodePoint(0x1F5BC);
  const FRIENDS = String.fromCodePoint(0x1f465);
  const MESSAGES = String.fromCodePoint(0x2708, 0xfe0f);
  const SETTINGS = String.fromCodePoint(0x2699, 0xfe0f);

  const Item = ({ label, icon, to }: { label: string; icon: string; to: string }) => (
    <Pressable
      onPress={() => nav.navigate(to)}
      style={({ hovered, pressed }) => [
        styles.item,
        current === to && styles.itemActive,
        hovered && Platform.OS === 'web' && styles.itemHover,
        pressed && { opacity: 0.95 },
      ]}
    >
      <Text style={[styles.icon, current === to && styles.iconActive]}>{icon}</Text>
      <Text style={[styles.label, current === to && styles.labelActive]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <View style={styles.bar}>
        <Item label="Dashboard" icon={HOME} to="Dashboard" />
        <Item label="Gallery" icon = {GALLERY} to = "Gallery"/>
        <Item label="Friends" icon={FRIENDS} to="Friends" />
        <Item label="Messages" icon={MESSAGES} to="Messages" />
        <Item label="Settings" icon={SETTINGS} to="Profile" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    gap: 12 as any,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    pointerEvents: 'auto' as any,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(12px)', boxShadow: '0 8px 30px rgba(0,0,0,0.08)' } as any)
      : { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 20 }),
  },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  itemHover: {
    transform: [{ translateY: -4 }, { scale: 1.05 }],
    backgroundColor: 'rgba(255,255,255,0.75)',
    ...(Platform.OS === 'web' ? ({ boxShadow: '0 6px 18px rgba(239,68,68,0.25)' } as any) : { shadowColor: BRAND, shadowOpacity: 0.2, shadowRadius: 10 }),
  },
  itemActive: { backgroundColor: 'rgba(255,255,255,0.95)', ...(Platform.OS === 'web' ? ({ boxShadow: '0 4px 14px rgba(0,0,0,0.08)' } as any) : {}) },
  icon: { fontSize: 16 },
  iconActive: {},
  label: { marginLeft: 6, fontWeight: '700', color: '#111' },
  labelActive: { color: BRAND },
});
