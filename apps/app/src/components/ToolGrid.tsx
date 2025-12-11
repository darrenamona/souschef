// src/components/ToolGrid.tsx
import React, { useState, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, Animated, Platform } from 'react-native';
import MorphCheckbox from "../web/MorphCheckbox"; // safe on web only
import { LinearGradient } from 'expo-linear-gradient';
import SpinningCube from './SpinningCube';

export type ToolItem = { label: string; component?: React.ReactNode };
type Props = {
  items?: ToolItem[];
  onAllChecked?: (done: boolean) => void;
  onProgress?: (selected: string[]) => void;
};

export default function ToolGrid({ items, onAllChecked, onProgress }: Props) {
  const defaultItems: ToolItem[] = [
    { label: 'Pot', component: <SpinningCube /> },
    { label: 'Water', component: <SpinningCube /> },
    { label: 'Spoon', component: <SpinningCube /> },
  ];
  const tools = (items && items.length ? items : defaultItems);
  const labels = tools.map(t => t.label);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const animValues = useRef<Record<string, Animated.Value>>(Object.fromEntries(labels.map(t => [t, new Animated.Value(0)]))).current;

  const toggle = (tool: string) => {
    const next = { ...checked, [tool]: !checked[tool] };
    setChecked(next);
    const selected = Object.entries(next).filter(([, v]) => v).map(([k]) => k);
    const done = labels.every((t) => !!next[t]);
    onAllChecked?.(done);
    onProgress?.(selected);
  
    Animated.timing(animValues[tool], {
      toValue: next[tool] ? 1 : 0,
      duration: 400,
      useNativeDriver: false,
    }).start();
  };

  return (
    <View style={styles.gridContainer}>
      {tools.map((toolItem, i) => {
        const tool = toolItem.label;
        const isChecked = checked[tool];
        const animatedColor = animValues[tool].interpolate({
          inputRange: [0, 1],
          outputRange: ['#cccccc', '#22c55e'],
        });

        return (
          <Animated.View
            key={tool}
            style={[
              styles.outerBox,
              { borderColor: animatedColor, shadowColor: isChecked ? '#22c55e' : '#999' },
            ]}
          >
            <LinearGradient
              colors={isChecked ? ['#22c55e', '#86efac'] : ['#f3f4f6', '#f3f4f6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientWrapper}
            >
              <Pressable onPress={() => toggle(tool)} style={styles.innerCard}>
                {/* Bigger cube (takes up more area) */}
                <View style={styles.glContainer}>
                  {toolItem.component ?? <SpinningCube />}
                </View>

                {/* Text and checkbox inline */}
                <View style={styles.labelRow}>
                  <Text style={styles.label}>{tool}</Text>
                  {Platform.OS === "web" ? (
                    <View pointerEvents="none">
                      <MorphCheckbox
                          checked={!!checked[tool]}
                          onChange={() => toggle(tool)}
                      />
                    </View>
                    ) : (
                    <View
                        style={[styles.checkbox, isChecked && styles.checkboxActive]}
                    />
                    )}
                </View>
              </Pressable>
            </LinearGradient>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gridContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 14, // tighter spacing
    marginTop: 8,
  },
  outerBox: {
    borderWidth: 2,
    borderRadius: 18,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    backgroundColor: '#e5e7eb',
  },
  gradientWrapper: {
    borderRadius: 16,
    padding: 3,
  },
  innerCard: {
  borderRadius: 14,
  backgroundColor: '#fff',
  width: 170,
  height: 230,
  alignItems: 'center',
  justifyContent: 'center', // centers cube + label
  paddingVertical: 10,
  },
  glContainer: {
  width: '100%',
  height: 170,            // taller — fills more of the card
  marginTop: -15,          // visually lifts the cube higher
  alignItems: 'center',
  justifyContent: 'center',
},
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between', // text left, checkbox right
    alignItems: 'center',
    width: '85%',
  },
  label: { fontWeight: '700', fontSize: 15, color: '#111' },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#555',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },

  },
  outerInactive: {
  backgroundColor: '#f5f5f5',
  borderWidth: 2,
  borderColor: '#ccc',
  borderRadius: 16,
  padding: 2,
  },
  outerGradient: {
  borderRadius: 16,
  },
  checkboxActive: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
});
