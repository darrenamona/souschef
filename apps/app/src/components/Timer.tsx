import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Platform } from 'react-native';

type Props = {
  initialSeconds?: number;
  onComplete?: () => void;
  style?: any;
};

export default function Timer({ initialSeconds = 600, onComplete, style }: Props) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const [done, setDone] = useState(false);
  const flash = useRef(new Animated.Value(0)).current;

  const mmss = useMemo(() => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    if (seconds <= 0) {
      setRunning(false);
      setDone(true);
      onComplete?.();
      return;
    }
    intervalRef.current = setInterval(() => {
      setSeconds((v) => (v > 0 ? v - 1 : 0));
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
    };
  }, [running, seconds, onComplete]);

  // Gentle flashing when done: slow 1s fade in/out loop
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    if (done) {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(flash, { toValue: 1, duration: 1000, useNativeDriver: false }),
          Animated.timing(flash, { toValue: 0, duration: 1000, useNativeDriver: false }),
        ])
      );
      loop.start();
    } else {
      flash.stopAnimation();
      flash.setValue(0);
    }
    return () => {
      if (loop) loop.stop();
    };
  }, [done, flash]);

  const adjust = (delta: number) => {
    setSeconds((v) => Math.max(0, Math.min(60 * 60, v + delta)));
    setDone(false);
  };

  const reset = () => {
    setRunning(false);
    setSeconds(initialSeconds);
    setDone(false);
  };

  return (
    <View style={[styles.wrap, style]}> 
      <Animated.View
        style={[
          styles.face,
          done
            ? {
                backgroundColor: flash.interpolate({ inputRange: [0, 1], outputRange: ['#f8fafc', '#ffe5e5'] }),
                borderColor: flash.interpolate({ inputRange: [0, 1], outputRange: ['#e5e7eb', '#ef4444'] }),
              }
            : null,
        ]}
      > 
        <Text selectable={false} style={[styles.time, styles.noSelect]}>{mmss}</Text>
        <Text selectable={false} style={[styles.subtitle, styles.noSelect]}>Pasta timer</Text>
      </Animated.View>
      <View style={styles.controlsRow}>
        <Pressable onPress={() => adjust(-30)} style={({ pressed }) => [styles.badgeBtn, pressed && styles.pressed]}>
          <Text selectable={false} style={[styles.badgeText, styles.noSelect]}>-30s</Text>
        </Pressable>
        <Pressable onPress={() => setRunning((r) => !r)} style={({ pressed }) => [styles.mainBtn, running && styles.mainBtnStop, pressed && styles.pressed]}>
          <Text selectable={false} style={[styles.mainBtnText, styles.noSelect]}>{running ? 'Pause' : 'Start'}</Text>
        </Pressable>
        <Pressable onPress={() => adjust(+30)} style={({ pressed }) => [styles.badgeBtn, pressed && styles.pressed]}>
          <Text selectable={false} style={[styles.badgeText, styles.noSelect]}>+30s</Text>
        </Pressable>
      </View>
      <View style={styles.secondaryRow}>
        <Pressable onPress={() => adjust(-60)} style={({ pressed }) => [styles.smallBtn, pressed && styles.pressed]}>
          <Text selectable={false} style={[styles.smallBtnText, styles.noSelect]}>-1m</Text>
        </Pressable>
        <Pressable onPress={() => reset()} style={({ pressed }) => [styles.smallBtnAlt, pressed && styles.pressed]}>
          <Text selectable={false} style={[styles.smallBtnText, styles.noSelect]}>Reset</Text>
        </Pressable>
        <Pressable onPress={() => adjust(+60)} style={({ pressed }) => [styles.smallBtn, pressed && styles.pressed]}>
          <Text selectable={false} style={[styles.smallBtnText, styles.noSelect]}>+1m</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  face: {
    width: 220,
    height: 120,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  badgeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#eef2ff',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  badgeText: { fontWeight: '700', color: '#3730a3' },
  mainBtn: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    backgroundColor: '#22c55e',
    borderRadius: 999,
    shadowColor: '#22c55e',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  mainBtnStop: {
    backgroundColor: '#f59e0b',
    shadowColor: '#f59e0b',
  },
  mainBtnText: { color: '#fff', fontWeight: '800', letterSpacing: 0.5 },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#e5e7eb',
    borderRadius: 10,
  },
  smallBtnAlt: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fde68a',
    borderRadius: 10,
  },
  smallBtnText: { fontWeight: '700', color: '#111827' },
  pressed: { opacity: 0.9 },
  // Prevent accidental text selection on web while keeping buttons clickable
  noSelect: Platform.select({ web: { userSelect: 'none' as any }, default: {} }),
});
