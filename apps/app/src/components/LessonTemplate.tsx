import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Image, Pressable, Animated, Dimensions, Linking, Modal, PanResponder, Platform, AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { AppContainer, Card, H1, P, AppButton, Spacer } from '../components/ui';
import SousChefChatbot from '../components/SousChefChatbot';

export interface LessonStep {
  id: string;
  title: string;
  description: string;
  ingredients?: string[];
  action?: string;
  duration?: string;
  tips?: string[];
  image?: string;
}

export interface LessonConfig {
  id?: string; // stable identifier for persistence
  id: string;
  name: string;
  description: string;
  icon?: string;
  steps: LessonStep[];
  quiz?: {
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  };
  badge?: {
    name: string;
    description: string;
  };
}

interface LessonTemplateProps {
  config: LessonConfig;
  onComplete?: () => void;
  onBack?: () => void;
}

export default function LessonTemplate({ config, onComplete, onBack }: LessonTemplateProps) {
  const storageKey = useMemo(() => {
    const base = (config.id && config.id.trim()) || config.name;
    return `lessonProgress:${base}`;
  }, [config.id, config.name]);
  const [index, setIndex] = useState<number>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw != null) {
          const n = parseInt(raw, 10);
          if (!Number.isNaN(n)) {
            return Math.max(0, Math.min((config.steps?.length ?? 1) - 1, n));
          }
        }
      } catch {}
    }
    return 0;
  });
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [flash, setFlash] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showBadge, setShowBadge] = useState(false);
  const [chatbotVisible, setChatbotVisible] = useState(false);
  
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  const isLast = index === config.steps.length - 1;
  const currentStep = config.steps[index];

  // Progress based on step completion (not time)
  const stepProgress = 1; // Each step is 100% complete when you're on it
  const overallProgress = (index + 1) / config.steps.length; // Step 1 of 7 = 1/7, Step 2 of 7 = 2/7, etc.

  useEffect(() => {
    Animated.timing(progressAnim, { 
      toValue: overallProgress, 
      duration: 350, 
      useNativeDriver: false 
    }).start(() => {
      setFlash(true);
      setTimeout(() => setFlash(false), 250);
    });
  }, [overallProgress, progressAnim]);

  // Save step whenever it changes
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try { window.localStorage.setItem(storageKey, String(index)); } catch {}
    }
  }, [index, storageKey]);

  // Persist on blur/visibility and restore on focus
  useEffect(() => {
    const persist = () => {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try { window.localStorage.setItem(storageKey, String(index)); } catch {}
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
  }, [index, storageKey]);

  useFocusEffect(
    React.useCallback(() => {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try {
          const raw = window.localStorage.getItem(storageKey);
          if (raw != null) {
            const n = parseInt(raw, 10);
            if (!Number.isNaN(n)) {
              const clamped = Math.max(0, Math.min(config.steps.length - 1, n));
              if (clamped !== index) setIndex(clamped);
            }
          }
        } catch {}
      }
    }, [config.steps.length, index, storageKey])
  );


  const handleNextStep = () => {
    if (isLast) {
      if (config.badge) {
        setShowBadge(true);
      }
      if (onComplete) {
        onComplete();
      }
    } else {
      setIndex(index + 1);
    }
  };

  const handlePreviousStep = () => {
    if (index > 0) {
      setIndex(index - 1);
    } else if (onBack) {
      onBack();
    }
  };

  const submitQuiz = () => {
    setQuizSubmitted(true);
    if (config.quiz && quizAnswer === config.quiz.correctAnswer) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 1500);
    }
  };

  const openChatbot = () => {
    setChatbotVisible(true);
  };

  return (
    <AppContainer>
      <H1>{config.name}</H1>
      <P>{config.description}</P>
      <Spacer h={10} />

      <Card>
        <View style={styles.headerRow}>
          {currentStep.image && (
            <Image source={{ uri: currentStep.image }} style={styles.heroImg} />
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.stepLabel}>steps</Text>
            <Text style={styles.step}>{currentStep.description}</Text>
          </View>
        </View>
        <Spacer h={10} />
        <View style={styles.progressTrack}>
          <Animated.View style={[
            styles.progressFill, 
            { width: progressAnim.interpolate({ inputRange: [0,1], outputRange: ['0%', '100%'] }) }
          ]} />
        </View>
        <Spacer h={10} />
        
        <View style={styles.navigationContainer}>
          <AppButton 
            title={index === 0 ? 'Back' : 'Previous'} 
            onPress={handlePreviousStep}
            variant="secondary"
          />
          <AppButton 
            title={isLast ? 'Finish' : 'Next Step'} 
            onPress={handleNextStep}
          />
        </View>
        
        <Spacer h={8} />
        <ActionButtons onTalkToSousChef={openChatbot} />
      </Card>

      {config.quiz && (
        <>
          <Spacer h={16} />
          <Card>
            <Text style={styles.quizTitle}>Quick quiz</Text>
            <P>{config.quiz.question}</P>
            <Spacer h={8} />
            <View style={styles.quizRow}>
              {config.quiz.options.map((option) => (
                <Pressable 
                  key={option} 
                  onPress={() => setQuizAnswer(option)} 
                  style={({ pressed }) => [
                    styles.option,
                    quizAnswer === option && styles.optionActive,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Text style={[
                    styles.optionText, 
                    quizAnswer === option && styles.optionTextActive
                  ]}>
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Spacer h={10} />
            <AppButton 
              title={quizSubmitted ? 'Submitted' : 'Submit Answer'} 
              onPress={submitQuiz} 
              disabled={!quizAnswer || quizSubmitted} 
            />
            {quizSubmitted && (
              <>
                <Spacer h={8} />
                <Text style={[
                  quizAnswer === config.quiz.correctAnswer ? styles.correct : styles.incorrect
                ]}>
                  {config.quiz.explanation}
                </Text>
              </>
            )}
          </Card>
        </>
      )}

      {showConfetti && <EmojiConfetti />}

      {config.badge && (
        <Modal visible={showBadge} transparent animationType='fade' onRequestClose={() => setShowBadge(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <H1>Congrats!</H1>
              <P>You earned the {config.badge.name} badge</P>
              <InteractiveSphere />
              <Spacer h={10} />
              <AppButton title='Close' onPress={() => setShowBadge(false)} />
            </View>
          </View>
        </Modal>
      )}

      {/* SousChef Chatbot Modal */}
      <SousChefChatbot
        visible={chatbotVisible}
        onClose={() => setChatbotVisible(false)}
        currentStep={{
          title: currentStep.title,
          description: currentStep.description,
          action: currentStep.action || currentStep.description.toLowerCase(),
          ingredients: currentStep.ingredients,
        }}
        recipeContext={{
          name: config.name,
          steps: config.steps.map((step, i) => ({
            title: step.title,
            description: step.description,
          })),
        }}
      />
    </AppContainer>
  );
}

function ActionButtons({ onTalkToSousChef }: { onTalkToSousChef: () => void }) {
  const Item = ({ title, onPress }: { title: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={({ pressed }) => ([
      styles.pill,
      pressed && { opacity: 0.9 },
    ])}>
      <Text style={styles.pillText}>{title}</Text>
    </Pressable>
  );
  
  return (
    <View style={styles.pillRow}>
      <Item title='Talk to SousChef' onPress={onTalkToSousChef} />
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
      Animated.sequence([
        Animated.delay(delay), 
        Animated.timing(y, { toValue: Dimensions.get('window').height, duration: dur, useNativeDriver: true })
      ]),
      Animated.sequence([
        Animated.delay(delay), 
        Animated.timing(x, { toValue: endX, duration: dur, useNativeDriver: true })
      ]),
    ]);
    anim.start();
  }, [x, y, delay, dur, endX]);
  
  const rot = y.interpolate({ 
    inputRange: [-30, Dimensions.get('window').height], 
    outputRange: ['0deg', '360deg'] 
  });
  
  return (
    <Animated.Text style={{ 
      position: 'absolute', 
      transform: [{ translateX: x }, { translateY: y }, { rotate: rot }], 
      fontSize: 20 
    }}>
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
    <View style={{ 
      height: 240, 
      borderRadius: 12, 
      overflow: 'hidden', 
      backgroundColor: '#e0f2ff', 
      alignItems: 'center', 
      justifyContent: 'center' 
    }}>
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          width: 160, 
          height: 160, 
          borderRadius: 80,
          backgroundColor: '#3b82f6',
          transform: [
            { translateX: pan.x },
            { translateY: pan.y },
            { rotate: spin },
            { scale },
          ],
          shadowColor: '#000', 
          shadowOpacity: 0.2, 
          shadowRadius: 10,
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
  navigationContainer: { 
    flexDirection: 'row', 
    gap: 12, 
    justifyContent: 'space-between' 
  },
  quizTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  quizRow: { flexDirection: 'row', gap: 10 as any },
  option: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, borderColor: '#ddd', borderWidth: 1, backgroundColor: '#fff' },
  optionActive: { backgroundColor: '#111', borderColor: '#111' },
  optionText: { color: '#111', fontWeight: '700' },
  optionTextActive: { color: '#fff' },
  correct: { color: '#16a34a', fontWeight: '700' },
  incorrect: { color: '#dc2626', fontWeight: '700' },
  pillRow: { flexDirection: 'row', gap: 10 as any, flexWrap: 'wrap' },
  pill: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  pillText: { fontWeight: '800', color: '#111' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: '#fff', padding: 24, borderRadius: 16, margin: 20, maxWidth: 400, width: '90%' },
});
