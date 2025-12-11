import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable, Animated, Dimensions, Linking, Modal, PanResponder, Platform } from 'react-native';
import { AppContainer, Card, H1, P, AppButton, Spacer } from '../components/ui';

const ICON = 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?q=80&w=800&auto=format&fit=crop';

const STEPS = [
  'Fill a large pot with water and add a generous pinch of salt.',
  'Bring water to a rolling boil over high heat.',
  'Add pasta and stir to prevent sticking.',
  'Cook according to package directions until al dente (taste to check).',
  'Reserve a cup of pasta water, then drain pasta through a colander.',
  'Toss pasta with sauce, adding reserved water as needed to loosen.',
];

export default function BoilingPastaLessonScreen() {
  const [index, setIndex] = useState(0);
  const [elapsedStep, setElapsedStep] = useState(0); // seconds in current step
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [flash, setFlash] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current; // 0..1
  const percent = useRef(0).current;
  const [percentText, setPercentText] = useState('0.00%');
  const isLast = index === STEPS.length - 1;
  const [showBadge, setShowBadge] = useState(false);

  useEffect(() => {
    setElapsedStep(0);
    const id = setInterval(() => setElapsedStep((s) => s + 0.2), 200);
    return () => clearInterval(id);
  }, [index]);

  const stepProgress = Math.min(1, elapsedStep / 10); // 10s per step visual progress
  const overallProgress = Math.min(1, (index + stepProgress) / STEPS.length);

  useEffect(() => {
    Animated.timing(progressAnim, { toValue: overallProgress, duration: 350, useNativeDriver: false }).start(() => {
      setFlash(true);
      setTimeout(() => setFlash(false), 250);
    });
  }, [overallProgress, progressAnim]);

  useEffect(() => {
    let raf: number;
    const start = parseFloat(percentText) / 100 || 0;
    const end = overallProgress;
    const startTime = Date.now();
    const duration = 400;
    const tick = () => {
      const t = Math.min(1, (Date.now() - startTime) / duration);
      const value = start + (end - start) * t;
      setPercentText((value * 100).toFixed(2) + '%');
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [overallProgress]);

  const submitQuiz = () => {
    setQuizSubmitted(true);
    if (quizAnswer === 'True') {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 1500);
    }
  };

  return (
    <AppContainer>
      <H1>Boiling Pasta</H1>
      <P>Master a staple: perfectly al dente, every time.</P>
      <Spacer h={10} />

      <Card>
        <View style={styles.headerRow}>
          <Image source={{ uri: ICON }} style={styles.heroImg} />
          <View style={{ flex: 1 }}>
            <Text style={styles.stepLabel}>Step {index + 1} of {STEPS.length}</Text>
            <Text style={styles.step}>{STEPS[index]}</Text>
          </View>
        </View>
        <Spacer h={10} />
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressAnim.interpolate({ inputRange: [0,1], outputRange: ['0%', '100%'] }) }]} />
        </View>
        <Spacer h={6} />
        <Text style={[styles.percent, flash && styles.percentFlash]}>{percentText}</Text>
        <Spacer h={10} />
        <AppButton title={isLast ? 'Finish' : 'Next Step'} onPress={() => {
          if (isLast) setShowBadge(true);
          setIndex(isLast ? 0 : index + 1);
        }} />
        <Spacer h={8} />
        <RowButtons />
      </Card>

      <Spacer h={16} />
      <Card>
        <Text style={styles.quizTitle}>Quick quiz</Text>
        <P>True or False: Adding salt to water makes it take longer to boil.</P>
        <Spacer h={8} />
        <View style={styles.quizRow}>
          {['True', 'False'].map((opt) => (
            <Pressable key={opt} onPress={() => setQuizAnswer(opt)} style={({ hovered, pressed }) => [
              styles.option,
              quizAnswer === opt && styles.optionActive,
              hovered && { opacity: 0.95 },
              pressed && { opacity: 0.85 },
            ]}>
              <Text style={[styles.optionText, quizAnswer === opt && styles.optionTextActive]}>{opt}</Text>
            </Pressable>
          ))}
        </View>
        <Spacer h={10} />
        <AppButton title={quizSubmitted ? 'Submitted' : 'Submit Answer'} onPress={submitQuiz} disabled={!quizAnswer || quizSubmitted} />
        {quizSubmitted && (
          <>
            <Spacer h={8} />
            {quizAnswer === 'True' ? (
              <Text style={styles.correct}>Correct! Salt raises boiling point slightly, so it takes longer to boil.</Text>
            ) : (
              <Text style={styles.incorrect}>Not quite. Salt raises boiling point slightly, so it takes longer to boil.</Text>
            )}
          </>
        )}
      </Card>

      {showConfetti && <EmojiConfetti />}

      <Modal visible={showBadge} transparent animationType='fade' onRequestClose={() => setShowBadge(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <H1>Congrats!</H1>
            <P>You earned the Boiling Water badge</P>
            <InteractiveSphere />
            <Spacer h={10} />
            <AppButton title='Close' onPress={() => setShowBadge(false)} />
          </View>
        </View>
      </Modal>
    </AppContainer>
  );
}

function RowButtons() {
  const Item = ({ title, onPress, primary }: { title: string; onPress: () => void; primary?: boolean }) => (
    <Pressable onPress={onPress} style={({ hovered, pressed }) => ([
      styles.pill,
      primary ? styles.pillPrimary : styles.pillSecondary,
      hovered && { opacity: 0.95 },
      pressed && { opacity: 0.9 },
    ])}>
      <Text style={[styles.pillText, primary && { color: '#fff' }]}>{title}</Text>
    </Pressable>
  );
  return (
    <View style={styles.pillRow}>
      <Item title='Talk to SousChef' onPress={() => {}} />
      <Item title='Learn' onPress={() => Linking.openURL('https://housing.utexas.edu/about-us/tips-boiling-water')} />
      <Item title='Video' onPress={() => Linking.openURL('https://www.youtube.com/watch?v=kieGBkOdyMU')} primary />
    </View>
  );
}

function EmojiConfetti() {
  const W = Dimensions.get('window').width;
  const H = Dimensions.get('window').height;
  const EMOJI = ['🎉', '🎊', '😎'];
  const left = Array.from({ length: 18 }).map((_, i) => ({
    key: 'L' + i,
    startX: 0,
    endX: 0.35 * W + Math.random() * 0.15 * W,
  }));
  const right = Array.from({ length: 18 }).map((_, i) => ({
    key: 'R' + i,
    startX: W,
    endX: 0.65 * W - Math.random() * 0.15 * W,
  }));
  const drops = [...left, ...right].map((d, i) => ({
    ...d,
    emoji: EMOJI[i % EMOJI.length],
    delay: Math.random() * 200,
    dur: 900 + Math.random() * 700,
  }));
  return (
    <View pointerEvents='none' style={StyleSheet.absoluteFill}>
      {drops.map(({ key, startX, endX, delay, dur, emoji }) => (
        <Rain key={key} startX={startX} endX={endX} delay={delay} dur={dur} emoji={emoji} />
      ))}
    </View>
  );
}

function Rain({ startX, endX, delay, dur, emoji }: { startX: number; endX: number; delay: number; dur: number; emoji: string }) {
  const y = useRef(new Animated.Value(-30)).current;
  const x = useRef(new Animated.Value(startX)).current;
  useEffect(() => {
    const anim = Animated.parallel([
      Animated.sequence([Animated.delay(delay), Animated.timing(y, { toValue: Dimensions.get('window').height, duration: dur, useNativeDriver: true })]),
      Animated.sequence([Animated.delay(delay), Animated.timing(x, { toValue: endX, duration: dur, useNativeDriver: true })]),
    ]);
    anim.start();
  }, [x, y, delay, dur, endX]);
  const rot = y.interpolate({ inputRange: [-30, Dimensions.get('window').height], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.Text style={{ position: 'absolute', transform: [{ translateX: x }, { translateY: y }, { rotate: rot }], fontSize: 20 }}>
      {emoji}
    </Animated.Text>
  );
}

function InteractiveSphere() {
  const rotate = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(1)).current;
  const pan = React.useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Animated.spring(scale, { toValue: 1.05, useNativeDriver: true }).start();
      },
      onPanResponderMove: Animated.event([
        null,
        { dx: pan.x, dy: pan.y },
      ], { useNativeDriver: false }),
      onPanResponderRelease: () => {
        Animated.parallel([
          Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true }),
        ]).start();
      },
    })
  ).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.timing(rotate, { toValue: 1, duration: 4000, useNativeDriver: true })
    ).start();
  }, [rotate]);

  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={{ height: 240, borderRadius: 12, overflow: 'hidden', backgroundColor: '#e0f2ff', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          width: 160, height: 160, borderRadius: 80,
          backgroundColor: '#3b82f6',
          transform: [
            { translateX: pan.x },
            { translateY: pan.y },
            { rotate: spin },
            { scale },
          ],
          shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10,
        }}
      />
      <Text style={{ position: 'absolute', bottom: 10, color: '#0b5' }}>Drag the sphere</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', gap: 12 as any, alignItems: 'center' },
  heroImg: { width: 88, height: 66, borderRadius: 8, backgroundColor: '#eee' },
  stepLabel: { fontSize: 12, color: '#666', marginBottom: 6 },
  step: { fontSize: 18, lineHeight: 26 },
  progressTrack: { height: 10, borderRadius: 999, backgroundColor: '#eee', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#22c55e' },
  percent: { fontWeight: '800', color: '#111' },
  percentFlash: Platform.select({
    web: { color: '#16a34a', textShadow: '0px 0px 8px rgba(34,197,94,0.5)' } as any,
    default: { color: '#16a34a', textShadowColor: 'rgba(34,197,94,0.5)', textShadowRadius: 8 }
  }),

  quizTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  quizRow: { flexDirection: 'row', gap: 10 as any },
  option: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, borderColor: '#ddd', borderWidth: 1, backgroundColor: '#fff' },
  optionActive: { backgroundColor: '#111', borderColor: '#111' },
  optionText: { color: '#111', fontWeight: '700' },
  optionTextActive: { color: '#fff' },
  correct: { color: '#16a34a', fontWeight: '700' },
  incorrect: { color: '#dc2626', fontWeight: '700' },
  pillRow: { flexDirection: 'row', gap: 10 as any, flexWrap: 'wrap' },
  pill: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: '#ddd' },
  pillPrimary: { backgroundColor: '#ef4444', borderColor: '#ef4444' },
  pillSecondary: { backgroundColor: '#fff' },
  pillText: { fontWeight: '800', color: '#111' },
});
