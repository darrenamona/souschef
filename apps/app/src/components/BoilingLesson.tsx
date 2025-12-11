import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Button, Platform, TouchableOpacity, Animated, AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { P, Card, Spacer, AppButton } from '../components/ui';
// @ts-ignore
import { GLView } from 'expo-gl';
import { Renderer } from 'expo-three';
import * as THREE from 'three';
// Shared in-memory cache for native fallback
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
if (typeof globalThis.__lessonProgressCache === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  globalThis.__lessonProgressCache = {};
}
const TOTAL_STEPS = 5;

export default function BoilingLesson({
  onComplete,
  ingredient = 'pasta',
}: {
  onComplete?: () => void;
  ingredient?: string;
}) {
  const storageKey = `lessonProgress:boiling-${ingredient}`;
  const [step, setStep] = useState<number>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw != null) {
          const n = parseInt(raw, 10);
          if (!Number.isNaN(n)) return Math.max(1, Math.min(TOTAL_STEPS, n));
        }
      } catch {}
    }
    return 1;
  });
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  const cache = globalThis.__lessonProgressCache as Record<string, number>;
  useEffect(() => {
  let saved: number | null = null;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem(storageKey);
    if (raw != null) {
      const n = parseInt(raw, 10);
      if (!Number.isNaN(n)) saved = n;
    }
  } else if (cache[storageKey] != null) {
    saved = cache[storageKey];
  }

  if (saved != null) {
    const clamped = Math.max(1, Math.min(TOTAL_STEPS, saved));
    setStep(clamped);
  } else {
    cache[storageKey] = 1;
  }
}, []);

useEffect(() => {
  cache[storageKey] = step;
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
    try { window.localStorage.setItem(storageKey, String(step)); } catch {}
  }
}, [cache, step, storageKey]);

// Persist on blur/visibility and restore on focus
useEffect(() => {
  const persist = () => {
    cache[storageKey] = step;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try { window.localStorage.setItem(storageKey, String(step)); } catch {}
    }
  };

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const onVisibility = () => { if (document.hidden) persist(); };
    const onBlur = () => persist();
    const onPageHide = () => persist();
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onPageHide);
    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onPageHide);
    };
  } else {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') persist();
    });
    return () => {
      // @ts-ignore
      if (typeof sub?.remove === 'function') sub.remove();
    };
  }
}, [cache, step, storageKey]);

useFocusEffect(
  React.useCallback(() => {
    let saved: number | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw != null) {
          const n = parseInt(raw, 10);
          if (!Number.isNaN(n)) saved = n;
        }
      } catch {}
    } else if (cache[storageKey] != null) {
      saved = cache[storageKey];
    }
    if (saved != null) {
      const clamped = Math.max(1, Math.min(TOTAL_STEPS, saved));
      if (clamped !== step) setStep(clamped);
    }
  }, [cache, step, storageKey])
);
  
  const [materials, setMaterials] = useState<{ [key: string]: boolean }>({
    Pot: false,
    Water: false,
    Spoon: false,
  });

  // next / previous
  const nextStep = () => setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  const prevStep = () => setStep((s) => Math.max(1, s - 1));

  // 3D Pot preview (placeholder)
  const onContextCreate = async (gl: any) => {
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, width / height, 0.01, 1000);
    camera.position.z = 2;
    const renderer = new Renderer({ gl });
    renderer.setSize(width, height);

    const geometry = new THREE.CylinderGeometry(0.6, 0.6, 0.4, 32);
    const material = new THREE.MeshStandardMaterial({ color: '#888' });
    const pot = new THREE.Mesh(geometry, material);
    scene.add(pot);
    scene.add(new THREE.AmbientLight('#fff', 1));

    const render = () => {
      requestAnimationFrame(render);
      pot.rotation.y += 0.01; // slow spin
      renderer.render(scene, camera);
      gl.endFrameEXP();
    };
    render();
  };

  // check if ready to proceed
  const allChecked = Object.values(materials).every(Boolean);

  return (
    <View style={styles.container}>
      <ProgressBar step={step} total={TOTAL_STEPS} />
      <Spacer h={12} />

      {step === 1 && (
        <Card>
          <Text style={styles.title}>Step 1: Gather Materials</Text>
          <Spacer h={8} />
          <View style={styles.glWrap}>
            <GLView style={styles.gl} onContextCreate={onContextCreate} />
          </View>
          <Spacer h={8} />
          {Object.keys(materials).map((item) => (
            <CheckboxItem
              key={item}
              label={item}
              checked={materials[item]}
              onToggle={() =>
                setMaterials((prev) => ({ ...prev, [item]: !prev[item] }))
              }
            />
          ))}
          <Spacer h={8} />
          <AppButton
            title="Continue"
            onPress={nextStep}
            disabled={!allChecked}
          />
        </Card>
      )}

      {step === 2 && (
        <LessonStep
          title="Step 2: Fill Pot with Water"
          description="Fill about ¾ of the pot with water. Add salt and cover with a lid to boil faster."
          stats={['Fill level: 75%', 'Add salt', 'Cover with lid']}
          onNext={nextStep}
          onPrev={prevStep}
        />
      )}

      {step === 3 && (
        <LessonStep
            title={`Step 3: Add ${ingredient}`}
            description={`Once the water is boiling, drop the ${ingredient} in carefully.`}
            warning={`⚠️ Be careful not to touch boiling water. Use a utensil to drop the ${ingredient}.`}
            showTimer
            onNext={nextStep}
            onPrev={prevStep}
        />
        )}

        {step === 4 && (
        <LessonStep
            title={`Step 4: Drain ${ingredient}`}
            description={`Carefully pour the ${ingredient} into a strainer. Use oven mitts and tilt away from your body.`}
            warning="⚠️ Hot steam and water can cause burns!"
            onNext={nextStep}
            onPrev={prevStep}
        />
        )}

      {step === 5 && (
        <Card>
          <Text style={styles.title}>Lesson Complete!</Text>
          <P>You’ve successfully completed the boiling lesson 🎉</P>
          <Spacer h={8} />
          <AppButton
            title="Finish Lesson"
            onPress={() => {
              if (Platform.OS === 'web' && typeof window !== 'undefined') {
                window.localStorage.removeItem(storageKey);
              }
              delete cache[storageKey];
              onComplete?.();
            }}
          />
        </Card>
      )}
    </View>
  );
}

/* ---------------------- SUBCOMPONENTS ---------------------- */

function ProgressBar({ step, total }: { step: number; total: number }) {
  const progress = (step / total) * 100;
  return (
    <View style={styles.progressBarOuter}>
      <View style={[styles.progressBarInner, { width: `${progress}%` }]} />
    </View>
  );
}

function CheckboxItem({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <TouchableOpacity onPress={onToggle} style={styles.checkboxRow}>
      <View style={[styles.checkbox, checked && styles.checkboxChecked]} />
      <Text style={styles.checkboxLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

type LessonStepProps = {
  title: string;
  description: string;
  stats?: string[];
  warning?: string;
  showTimer?: boolean;
  onNext?: () => void;
  onPrev?: () => void;
};

function LessonStep({
  title,
  description,
  stats,
  warning,
  showTimer,
  onNext,
  onPrev,
}: LessonStepProps) {
  const [timer, setTimer] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (running && timer > 0) {
      const t = setTimeout(() => setTimer(timer - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [running, timer]);

  return (
    <Card>
      <Text style={styles.title}>{title}</Text>
      <P>{description}</P>
      {stats && (
        <View style={styles.statsBox}>
          {stats.map((s: string) => (
            <Text key={s} style={styles.statLine}>• {s}</Text>
          ))}
        </View>
      )}
      {warning && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>{warning}</Text>
        </View>
      )}

      {showTimer && (
        <View style={styles.timerBox}>
          <Text>⏱ Timer: {timer}s</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <AppButton title="Set 10s" onPress={() => setTimer(10)} variant="secondary" />
            <AppButton title={running ? "Pause" : "Start"} onPress={() => setRunning(!running)} />
          </View>
        </View>
      )}
      <Spacer h={8} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppButton title="Back" onPress={onPrev ?? (() => {})} variant="secondary" />
        <AppButton title="Next" onPress={onNext ?? (() => {})} />
      </View>
    </Card>
  );
}

/* ---------------------- STYLES ---------------------- */

const styles = StyleSheet.create({
  container: { paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: '600', marginBottom: 8 },
  glWrap: { height: 180, borderRadius: 12, overflow: 'hidden' },
  gl: { flex: 1 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 4 },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#ccc',
    marginRight: 8,
  },
  checkboxChecked: { backgroundColor: '#4CAF50', borderColor: '#4CAF50' },
  checkboxLabel: { fontSize: 16 },
  progressBarOuter: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#eee',
    overflow: 'hidden',
  },
  progressBarInner: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  statsBox: { marginTop: 8 },
  statLine: { fontSize: 14, color: '#555' },
  warningBox: {
    backgroundColor: '#ffe5e5',
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  warningText: { color: '#c0392b', fontWeight: '600' },
  timerBox: { marginTop: 10 },
});
