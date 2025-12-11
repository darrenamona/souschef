import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Pressable,
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Platform,
  Linking,
  ScrollView,
  AppState,
  Alert,
} from 'react-native';
import { AppContainer, Card, H1, P, AppButton, Spacer, Row } from './ui';
import { ResizeMode } from 'expo-av';
import ConfettiCannon from 'react-native-confetti-cannon';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import SpinningCube from '../components/SpinningCube';
import ToolGrid from './ToolGrid';
import LessonVideo from './LessonVideo';
import * as Animatable from 'react-native-animatable';
import MorphCheckbox from "../web/MorphCheckbox";
import { LinearGradient } from 'expo-linear-gradient';
import Timer from './Timer';
import SousChefChatbot from './SousChefChatbot';
import StarRating from './StarRating';
import { supabase } from '../lib/supabase';

export type LessonStep = {
  text: string;
  image?: string;
  component?: React.ReactNode;
  video?: string | number; // local require or remote URL
  videoAspectRatio?: number; // optional aspect ratio for single video
  videoHeight?: number; // optional fixed height for single video
  reminders?: string[];    // checklist items for this step
  videos?: Array<string | number>; // optional multi-video sequence for this step
  videoAspectRatios?: number[]; // optional ratios aligned to videos
  videoHeights?: number[]; // optional heights aligned to videos
  videoScale?: number; // optional scale for single video (content scale)
  videoScales?: number[]; // optional per-video scales aligned to videos
  timerSeconds?: number; // optional: show a timer for this step
};

export type LessonContent = {
  // optional stable identifier to persist progress across mounts
  id?: string;
  title: string;
  subtitle?: string;
  icon?: string;
  steps: LessonStep[];
  quiz?: { question: string; options: string[]; correct: string; explanation: string };
  links?: { video?: string; learn?: string };
  onSousChef?: () => void;
  onComplete?: () => void;
  badgeImage?: any; // optional lesson-specific badge image (require())
};

export default function LessonPlayer({ lesson, resetOnMount }: { lesson: LessonContent; resetOnMount?: boolean }) {
  const navigation = useNavigation<any>();
  const [currentRating, setCurrentRating] = useState<number>(0);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [index, setIndex] = useState<number>(() => {
    // Synchronously read saved step to avoid reset/flicker on first paint
    const base = lesson.id && typeof lesson.id === 'string' && lesson.id.trim().length > 0
      ? lesson.id.trim()
      : lesson.title;
    const key = `lessonProgress:${base}`;
    if (resetOnMount) {
      try {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key);
        }
      } catch {}
      return 0;
    }
    let saved: number | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw != null) {
          const n = parseInt(raw, 10);
          if (!Number.isNaN(n)) saved = n;
        }
        // One-time migration: if no saved under id-based key, try legacy title-based key
        if (saved == null) {
          const legacyKey = `lessonProgress:${lesson.title}`;
          const legacyRaw = window.localStorage.getItem(legacyKey);
          if (legacyRaw != null) {
            const n2 = parseInt(legacyRaw, 10);
            if (!Number.isNaN(n2)) {
              saved = n2;
              // migrate to new key
              try { window.localStorage.setItem(key, String(n2)); } catch {}
            }
          }
        }
      } catch {}
    }
    const clamped = saved != null ? Math.max(0, Math.min(lesson.steps.length - 1, saved)) : 0;
    return clamped;
  });
  // Per-step tools state (so tools work on any step, not just step 0)
  const [toolsSelectedByStep, setToolsSelectedByStep] = useState<Record<number, string[]>>({});
  const [toolsReadyByStep, setToolsReadyByStep] = useState<Record<number, boolean>>({});
  const [toolCardHeight, setToolCardHeight] = useState<number | null>(null);
  const [contentCardHeight, setContentCardHeight] = useState<number | null>(null);
  // per-step reminders state
  const [remindersByStep, setRemindersByStep] = useState<Record<number, Record<string, boolean>>>({});
  const initRemindersForStep = (i: number) => {
    const r = lesson.steps[i]?.reminders || [];
    if (!remindersByStep[i] && r.length) {
      setRemindersByStep((prev) => ({ ...prev, [i]: Object.fromEntries(r.map(k => [k, false])) }));
    }
  };
  const [videoKey, setVideoKey] = useState(0);
  const [videoIndexByStep, setVideoIndexByStep] = useState<Record<number, number>>({});
  const [revealedByStep, setRevealedByStep] = useState<Record<number, number>>({});
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [flash, setFlash] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showBadge, setShowBadge] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [percentText, setPercentText] = useState('0.00%');
  const step = lesson.steps[index];
  const isLast = index === lesson.steps.length - 1;

  // Reset content card height when changing steps so it re-measures
  useEffect(() => {
    setContentCardHeight(null);
  }, [index]);

  // --- Persist current step across re-mounts / tab switches ---
  const storageKey = useMemo(() => {
    const base = lesson.id && typeof lesson.id === 'string' && lesson.id.trim().length > 0
      ? lesson.id.trim()
      : lesson.title;
    return `lessonProgress:${base}`;
  }, [lesson.id, lesson.title]);
  // In-memory fallback (for native without AsyncStorage)
  // Module-local cache shared across navigations while runtime is alive
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  if (typeof globalThis.__lessonProgressCache === 'undefined') {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-ignore
    globalThis.__lessonProgressCache = {} as Record<string, number>;
  }
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  const cache: Record<string, number> = globalThis.__lessonProgressCache;

  useEffect(() => {
    // Initialize video index for steps with sequences
    if (step?.videos && videoIndexByStep[index] == null) {
      setVideoIndexByStep((prev) => ({ ...prev, [index]: 0 }));
    }
    // Initialize revealed count for reminder-driven steps (show first by default)
    if ((step?.reminders?.length || 0) > 0 && revealedByStep[index] == null) {
      setRevealedByStep((prev) => ({ ...prev, [index]: 1 }));
    }
  }, [index, step?.videos, step?.reminders, videoIndexByStep, revealedByStep]);

  // Restore progress when the screen regains focus (e.g., after tab switch)
  useFocusEffect(
    React.useCallback(() => {
      if (resetOnMount) return; // respect explicit reset only on mount
      let saved: number | null = null;
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        try {
          const raw = window.localStorage.getItem(storageKey);
          if (raw != null) {
            const n = parseInt(raw, 10);
            if (!Number.isNaN(n)) saved = n;
          }
          if (saved == null) {
            const legacyKey = `lessonProgress:${lesson.title}`;
            const legacyRaw = window.localStorage.getItem(legacyKey);
            if (legacyRaw != null) {
              const n2 = parseInt(legacyRaw, 10);
              if (!Number.isNaN(n2)) {
                saved = n2;
                try { window.localStorage.setItem(storageKey, String(n2)); } catch {}
              }
            }
          }
        } catch {}
      } else if (cache[storageKey] != null) {
        saved = cache[storageKey];
      }
      if (saved != null) {
        const clamped = Math.max(0, Math.min(lesson.steps.length - 1, saved));
        if (clamped !== index) setIndex(clamped);
      }
    }, [cache, index, lesson.steps.length, resetOnMount, storageKey])
  );

  useEffect(() => {
    // Save step whenever it changes
    cache[storageKey] = index;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try { window.localStorage.setItem(storageKey, String(index)); } catch {}
    }
  }, [cache, index, storageKey]);

  // Ensure latest progress is persisted when the tab/app loses focus
  useEffect(() => {
    const persist = () => {
      cache[storageKey] = index;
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
        // @ts-ignore - compatibility across RN versions
        if (typeof sub?.remove === 'function') sub.remove();
      };
    }
  }, [cache, index, storageKey]);

  const clearSavedProgress = () => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(storageKey);
      }
    } catch {}
    delete cache[storageKey];
    setIndex(0);
  };

  // Synchronously persist index when user navigates steps to avoid race during tab switches
  const setIndexPersist = React.useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(lesson.steps.length - 1, next));
    setIndex(clamped);
    cache[storageKey] = clamped;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      try { window.localStorage.setItem(storageKey, String(clamped)); } catch {}
    }
  }, [cache, lesson.steps.length, storageKey]);

  // Smooth progress bar + percent text
  const overallProgress = (index + 1) / lesson.steps.length;
  useEffect(() => {
    Animated.timing(progressAnim, { toValue: overallProgress, duration: 400, useNativeDriver: false }).start(() => {
      setFlash(true);
      setTimeout(() => setFlash(false), 250);
    });
  }, [index]);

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
    if (quizAnswer === lesson.quiz?.correct) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 1500);
    }
  };

  // Fire celebration confetti in background when badge modal opens
  const [burst, setBurst] = useState(false);
  // useEffect(() => {
  //   if (!showBadge) return;
  //   if (Platform.OS === 'web') {
  //     try {
  //       // dynamic import to avoid bundling on native
  //       // @ts-ignore
  //       const confetti = require('canvas-confetti');
  //       const colors = ['#bb0000', '#ffffff', '#22c55e'];
  //       const end = Date.now() + 2000;
  //       (function frame() {
  //         confetti({ particleCount: 3, angle: 60, spread: 55, origin: { x: 0 }, colors });
  //         confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1 }, colors });
  //         if (Date.now() < end) requestAnimationFrame(frame);
  //       })();
  //     } catch {}
  //   } else {
  //     setBurst(true);
  //     const t = setTimeout(() => setBurst(false), 2500);
  //     return () => clearTimeout(t);
  //   }
  // }, [showBadge]);

  const celebrate = () => {
  if (Platform.OS === 'web') {
    try {
      const confettiModule = require('canvas-confetti');
      const confetti = confettiModule.default || confettiModule;

      // 💫 your original pastel palette
      const colorsNew = [
        '#F68AC9', // pink
        '#59C4F8', // sky blue
        '#B28BFF', // lavender
        '#A6E68C', // mint green
        '#FFE380', // pastel yellow
        '#FFB47B', // peach orange
        '#E3C2A2', // tan
      ];

      const end = Date.now() + 2000; // run ~2 seconds

      (function frame() {
        // left side burst
        confetti({
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: colorsNew.sort(() => Math.random() - 0.5),
        });
        // right side burst
        confetti({
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: colorsNew.sort(() => Math.random() - 0.5),
        });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    } catch (err) {
      console.warn('Confetti failed to load:', err);
    }
  } else {
    // 🎊 Native fallback using ConfettiCannon
    setBurst(true);
    setTimeout(() => setBurst(false), 2500);
  }
};


  return (
    <AppContainer>
      <ScrollView
        style={[{ flex: 1 }, Platform.OS === 'web' ? ({ scrollbarWidth: 'none' } as any) : null]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 }}
      >

      <View style={styles.topHeader}>
      <H1>{lesson.title}</H1>
      <LinearGradient
        colors={['#22c55e', '#86efac']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.percentPill}
      >
        <Text style={styles.percentPillText}>{percentText}</Text>
      </LinearGradient>
    </View>

    {lesson.subtitle && <P>{lesson.subtitle}</P>}

    {/* PROGRESS BAR (moved here, directly under title/subtitle) */}
    <View style={styles.progressTrack}>
      <Animated.View
        style={[
          styles.progressFill,
          { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
        ]}
      />
    </View>
      
      <Spacer h={16} />


      {/* {index === 0 && (
      <ToolGrid
        onAllChecked={(done) => {
          if (done) setIndex(index + 1); // advance automatically if all selected
        }}
      />
    )}  */}
    
      <Card>
        <View style={styles.headerRow}>
          {lesson.icon && <Image source={{ uri: lesson.icon }} style={styles.heroImg} />}
          <View style={{ flex: 1 }}>
            <Text style={styles.stepLabel}>Step {index + 1} of {lesson.steps.length}</Text>
            <Text style={styles.step}>{step.text}</Text>
          </View>
        </View>

        {step.component && index !== 0 && (
          <>
            <Spacer h={10} />
            <View>{step.component}</View>
          </>
        )}

        {/* Show tools if this step has a tools array (for gather steps) */}
        {(step as any)?.tools && Array.isArray((step as any).tools) && (step as any).tools.length > 0 && (() => {
          // Get tools selected for this specific step
          const currentStepTools = toolsSelectedByStep[index] || [];
          const currentStepReady = toolsReadyByStep[index] || false;
          
          return (
            <>
              <Spacer h={10} />
              <View style={styles.toolPairRow}>
                <Card style={styles.miniCard} onLayout={(e) => setToolCardHeight(e.nativeEvent.layout.height)} key={`tools-${index}`}>
                  <ToolGrid
                    key={`toolgrid-${index}-${(step as any).tools?.map((t: any) => t.label).join('-')}`}
                    items={(step as any).tools}
                    onAllChecked={(done) => {
                      setToolsReadyByStep((prev) => ({ ...prev, [index]: done }));
                    }}
                    onProgress={(sel) => {
                      setToolsSelectedByStep((prev) => ({ ...prev, [index]: sel }));
                    }}
                  />
                </Card>
                <Card style={[styles.miniCardSide, toolCardHeight ? { height: toolCardHeight } : null]}>
                  <Text style={styles.trackerTitle}>Tools</Text>
                  {((step as any).tools?.map((it: any) => it.label) || []).map((t: string) => (
                    <View key={t} style={styles.trackerItem}>
                      <Text style={[styles.trackerBullet, currentStepTools.includes(t) && styles.trackerBulletOn]}>•</Text>
                      <Text style={styles.trackerLabel}>{t}</Text>
                    </View>
                  ))}
                  <Spacer h={8} />
                  <Text style={styles.trackerHint}>{currentStepTools.length}/{((step as any).tools?.length || 0)} selected</Text>
                </Card>
              </View>
            </>
          );
        })()}

        {/* Generic: if a step defines video/reminders, show paired mini-cards */}
        {(!!step.video || (step.videos && step.videos.length) || step.reminders?.length) && (
          <>
            <Spacer h={10} />
            <View style={styles.toolPairRow}>
              <Card style={[styles.miniCard, styles.miniCardNarrow, { minHeight: 250 }]}
                onLayout={(e) => setContentCardHeight(e.nativeEvent.layout.height)}
              >
                {(() => {
                  // determine which video to show
                  const rem = remindersByStep[index] || {};
                  const checkedCount = Object.values(rem).filter(Boolean).length;
                  const maxUnlocked = step.videos ? Math.min(checkedCount, (step.videos.length - 1)) : 0;
                  const currentIdx = step.videos ? Math.min(videoIndexByStep[index] ?? 0, maxUnlocked) : 0;
                  if (step.videos && (videoIndexByStep[index] ?? 0) !== currentIdx) {
                    // clamp if needed
                    setVideoIndexByStep((prev) => ({ ...prev, [index]: currentIdx }));
                  }
                  const src = step.videos ? step.videos[currentIdx] : step.video;
                  const aspectFromPlan = step.videos
                    ? (step.videoAspectRatios && step.videoAspectRatios[currentIdx])
                    : step.videoAspectRatio;
                  const heightFromPlan = step.videos
                    ? (step.videoHeights && step.videoHeights[currentIdx])
                    : step.videoHeight;
                  const aspect = heightFromPlan != null ? undefined : (aspectFromPlan ?? 0.65);
                  const fixedH = heightFromPlan != null ? heightFromPlan : undefined;
                  const scaleFromPlan = step.videos
                    ? (step.videoScales && step.videoScales[currentIdx])
                    : step.videoScale;
                  const innerScale = typeof scaleFromPlan === 'number' ? scaleFromPlan : 1;
                  return src ? (
                    <Animatable.View key={`${index}-${currentIdx}-${videoKey}`} animation="fadeIn" duration={300}>
                      <LessonVideo source={src} aspectRatio={aspect as any} height={fixedH as any} fit={ResizeMode.CONTAIN} innerScale={innerScale} />
                      {/* Centered controls row: back, replay, next */}
                      <View style={styles.videoControlsRow}>
                        {step.videos ? (
                          <Pressable
                            onPress={() => setVideoIndexByStep((prev)=>({ ...prev, [index]: Math.max(0, (prev[index]??0)-1) }))}
                            disabled={(videoIndexByStep[index] ?? 0) === 0}
                            style={({ pressed }) => [styles.controlBtn, pressed && { opacity: 0.9 }, (videoIndexByStep[index] ?? 0) === 0 && { opacity: 0.5 }]}
                          >
                            <Text style={styles.replayIcon}>‹</Text>
                          </Pressable>
                        ) : null}
                        <Pressable onPress={() => setVideoKey((k) => k + 1)}
                          style={({ pressed }) => [styles.controlBtn, pressed && { opacity: 0.9 }]}
                        >
                          <Text style={styles.replayIcon}>↻</Text>
                        </Pressable>
                        {step.videos ? (() => {
                          const cur = videoIndexByStep[index] ?? 0;
                          const unlocked = maxUnlocked + 1; // number of unlocked videos
                          const canFwd = unlocked >= 2 && cur < maxUnlocked; // show as soon as 2 unlocked
                          return (
                            <Pressable
                              onPress={() => setVideoIndexByStep((prev)=>({ ...prev, [index]: Math.min(maxUnlocked, cur+1) }))}
                              disabled={!canFwd}
                              style={({ pressed }) => [styles.controlBtn, pressed && { opacity: 0.9 }, !canFwd && { opacity: 0.5 }]}
                            >
                              <Text style={styles.replayIcon}>›</Text>
                            </Pressable>
                          );
                        })() : null}
                      </View>
                    </Animatable.View>
                  ) : null;
                })()}
              </Card>
              <Card style={[styles.miniCardSide, styles.miniCardWide, contentCardHeight ? { minHeight: contentCardHeight } : null]}>
                <Text style={styles.trackerTitle}>Steps to complete</Text>
                {(() => { initRemindersForStep(index); const rem = remindersByStep[index] || {}; const total = step.reminders?.length || 0; const checkedCount = Object.values(rem).filter(Boolean).length; const revealed = Math.max(1, revealedByStep[index] ?? 1); const visibleCount = Math.min(total, Math.max(revealed, checkedCount + 1)); return (
                  <View>
                    {(step.reminders || []).slice(0, visibleCount).map((key, i) => (
                      <View key={key} style={styles.reminderItem}>
                        {Platform.OS === 'web' ? (
                          <MorphCheckbox
                            checked={!!rem[key]}
                            onChange={() => {
                              const next = !rem[key];
                              const updated = { ...rem, [key]: next } as Record<string, boolean>;
                              setRemindersByStep((prev) => ({ ...prev, [index]: updated }));
                              if (next) {
                                // If checking the last currently visible item, reveal the next one (one-way)
                                if (i + 1 === (revealedByStep[index] ?? 1) && (revealedByStep[index] ?? 1) < (step.reminders?.length ?? 0)) {
                                  setRevealedByStep((prev) => ({ ...prev, [index]: (prev[index] ?? 1) + 1 }));
                                }
                                if (step.videos) {
                                  const newChecked = Object.values(updated).filter(Boolean).length;
                                  setVideoIndexByStep((prev) => ({ ...prev, [index]: Math.min(step.videos!.length - 1, newChecked) }));
                                }
                              }
                            }}
                          />
                        ) : (
                          <Pressable onPress={() => {
                            const next = !rem[key];
                            const updated = { ...rem, [key]: next } as Record<string, boolean>;
                            setRemindersByStep((prev) => ({ ...prev, [index]: updated }));
                            if (next) {
                              if (i + 1 === (revealedByStep[index] ?? 1) && (revealedByStep[index] ?? 1) < (step.reminders?.length ?? 0)) {
                                setRevealedByStep((prev) => ({ ...prev, [index]: (prev[index] ?? 1) + 1 }));
                              }
                              if (step.videos) {
                                const newChecked = Object.values(updated).filter(Boolean).length;
                                setVideoIndexByStep((prev) => ({ ...prev, [index]: Math.min(step.videos!.length - 1, newChecked) }));
                              }
                            }
                          }}
                            style={[styles.reminderCheck, rem[key] && styles.reminderCheckOn]}
                          />
                        )}
                        <Text style={styles.reminderText}>{key}</Text>
                      </View>
                    ))}
                  </View>
                )})()}
                {!!step.timerSeconds && (
                  <>
                    <Spacer h={10} />
                    <Timer initialSeconds={step.timerSeconds} />
                  </>
                )}
              </Card>
            </View>
          </>
        )}

        <Spacer h={10} />
        {/* <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              { width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
            ]}
          />
        </View> */}
        <Spacer h={6} />
        {/* <Text style={[styles.percent, flash && styles.percentFlash]}>{percentText}</Text> */}
        <Spacer h={10} />
        {isLast && (
          <>
            <StarRating onRatingChange={setCurrentRating} />
            <Spacer h={12} />
          </>
        )}
        <Row style={{ justifyContent: 'center', marginBottom: 12 }} gap={10}>
          <AppButton
            title={'Previous'}
            variant='secondary'
            onPress={() => setIndexPersist(Math.max(0, index - 1))}
            disabled={index === 0}
            style={{ minWidth: 110 }}
          />
          <AppButton
            title={isLast ? 'Finish Lesson' : 'Next Step'}
            onPress={() => {
              if (isLast) {
                celebrate();
                setTimeout(() => setShowBadge(true), 100);
              } else {
                setIndexPersist(index + 1);
              }
            }}
            disabled={((step as any)?.tools && Array.isArray((step as any).tools) && (step as any).tools.length > 0 && !toolsReadyByStep[index]) || ((step.reminders?.length ?? 0) > 0 && Object.values(remindersByStep[index] || {}).filter(Boolean).length < (step.reminders?.length ?? 0))}
            style={{ minWidth: 140 }}
          />
        </Row>
        <Spacer h={12} />
        <View style={styles.cardDivider} />
        <Spacer h={10} />
        <RowButtons
          onSousChef={() => { try { lesson.onSousChef?.(); } catch {} setChatOpen(true); }}
          learnLink={lesson.links?.learn}
          videoLink={lesson.links?.video}
        />
      </Card>

      {lesson.quiz && (
        <>
          <Spacer h={16} />
          <Card>
            <Text style={styles.quizTitle}>Quick quiz</Text>
            <P>{lesson.quiz.question}</P>
            <Spacer h={8} />
            <View style={styles.quizRow}>
            {lesson.quiz.options.map((opt) => (
              <Pressable
                key={opt}
                onPress={() => setQuizAnswer(opt)}
                style={({ pressed }) => [
                  styles.option,
                  quizAnswer === opt && styles.optionActive,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    quizAnswer === opt && styles.optionTextActive,
                  ]}
                >
                  {opt}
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
                {quizAnswer === lesson.quiz.correct ? (
                  <Text style={styles.correct}>Correct! {lesson.quiz.explanation}</Text>
                ) : (
                  <Text style={styles.incorrect}>Not quite. {lesson.quiz.explanation}</Text>
                )}
              </>
            )}
          </Card>
        </>
      )}

      </ScrollView>

      {showConfetti && <EmojiConfetti />}
      {burst && Platform.OS !== 'web' && (
        <View pointerEvents='none' style={StyleSheet.absoluteFill}>
          <ConfettiCannon
            autoStart
            count={160}
            origin={{ x: 0, y: 0 }}
            fadeOut
            explosionSpeed={350}
            fallSpeed={2500}
          />
        </View>
      )}

      <Modal visible={showBadge} transparent animationType='fade' onRequestClose={() => setShowBadge(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <H1>Congrats!</H1>
            <Spacer h={2} />
            <P>You earned the {lesson.title} badge</P>
            <Spacer h={15} />
            <InteractiveSphere badgeImage={lesson.badgeImage} />
            <Spacer h={10} />
            {/* Confetti fires automatically in background on modal open */}
            <AppButton
              title={savingCompletion ? 'Collecting...' : 'Collect'}
              disabled={savingCompletion}
              onPress={async () => {
                console.log('🎯 [COLLECT] Starting lesson completion for:', lesson.title);
                setSavingCompletion(true);
                try {
                  // Strip emojis from lesson title before searching
                  // Emoji regex matches all emoji characters
                  const cleanTitle = lesson.title.replace(/[\p{Emoji}\p{Emoji_Presentation}\p{Emoji_Modifier}\p{Emoji_Modifier_Base}\p{Emoji_Component}]/gu, '').trim();

                  console.log('🔍 [COLLECT] Original title:', lesson.title);
                  console.log('🔍 [COLLECT] Cleaned title for search:', cleanTitle);

                  // Get lesson ID from lessons table by title (we need to map lesson title to DB ID)
                  const { data: lessonData, error: lessonError } = await supabase
                    .from('lessons')
                    .select('id, title')
                    .ilike('title', `%${cleanTitle}%`)
                    .maybeSingle();

                  console.log('📊 [COLLECT] Lesson query result:', { lessonData, lessonError });

                  if (lessonError) {
                    console.error('❌ [COLLECT] Error finding lesson:', lessonError);
                    Alert.alert('Error', 'Could not save completion. Please try again.');
                    setSavingCompletion(false);
                    return;
                  }

                  if (!lessonData?.id) {
                    console.warn('⚠️ [COLLECT] Lesson not found in database:', lesson.title);
                    console.warn('💡 [COLLECT] Skipping DB save - continuing to dashboard');
                    // Still allow user to continue even if DB record fails
                    clearSavedProgress();
                    setShowBadge(false);
                    navigation.navigate('Dashboard');
                    setSavingCompletion(false);
                    return;
                  }

                  const lessonId = lessonData.id;
                  console.log('✅ [COLLECT] Found lesson ID:', lessonId);

                  // Mark lesson as completed
                  console.log('💾 [COLLECT] Calling complete_lesson RPC...');
                  const { data: completionResult, error: completionError } = await supabase
                    .rpc('complete_lesson', { p_lesson_id: lessonId });

                  console.log('📊 [COLLECT] Completion result:', { completionResult, completionError });

                  if (completionError) {
                    console.error('❌ [COLLECT] Error completing lesson:', completionError);
                    Alert.alert('Error', 'Could not save completion. Please try again.');
                    setSavingCompletion(false);
                    return;
                  }

                  console.log('✅ [COLLECT] Lesson marked as completed!');

                  // Submit rating if user provided one
                  if (currentRating > 0) {
                    console.log('⭐ [COLLECT] Submitting rating:', currentRating);
                    const { error: ratingError } = await supabase
                      .rpc('rate_lesson', {
                        p_lesson_id: lessonId,
                        p_rating: Math.round(currentRating) // Database expects 1-5
                      });

                    if (ratingError) {
                      console.error('❌ [COLLECT] Error saving rating:', ratingError);
                      // Don't block on rating error, just log it
                    } else {
                      console.log('✅ [COLLECT] Rating saved successfully!');
                    }
                  }

                  // Success! Clear progress and navigate
                  console.log('🎉 [COLLECT] Completion successful! Navigating to dashboard...');
                  clearSavedProgress();
                  setShowBadge(false);
                  lesson.onComplete?.();
                  navigation.navigate('Dashboard');
                } catch (err) {
                  console.error('❌ [COLLECT] Unexpected error:', err);
                  Alert.alert('Error', 'Could not save completion. Please try again.');
                } finally {
                  setSavingCompletion(false);
                }
              }}
            />
          </View>
        </View>
      </Modal>
      {/* SousChef Chat Modal */}
      <SousChefChatbot
        visible={chatOpen}
        onClose={() => setChatOpen(false)}
        currentStep={{
          // Use lesson + step text so searches are context-aware
          title: lesson.title,
          description: step?.text || '',
          action: step?.text || lesson.title,
        }}
        recipeContext={{
          name: lesson.title,
          steps: lesson.steps.map((s) => ({ title: s.text.slice(0, 32) + (s.text.length > 32 ? '…' : ''), description: s.text })),
        }}
      />
    </AppContainer>
  );
}

/* ---------- Reused UI Helpers ---------- */

function RowButtons({
  onSousChef,
  learnLink,
  videoLink,
}: {
  onSousChef?: () => void;
  learnLink?: string;
  videoLink?: string;
}) {
   const Item = ({
    title,
    onPress,
    primary,
  }: {
    title: string;
    onPress: () => void;
    primary?: boolean;
  }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        primary ? styles.pillPrimary : styles.pillSecondary,
        pressed && { opacity: 0.9 },
      ]}
    >
      <Text style={[styles.pillText, primary && { color: '#fff' }]}>{title}</Text>
    </Pressable>
  );
  return (
    <View style={styles.pillRow}>
      <Item title='Talk to SousChef' onPress={onSousChef ?? (() => {})} />
      {learnLink && <Item title='Learn' onPress={() => Linking.openURL(learnLink)} />}
      {videoLink && <Item title='Video' onPress={() => Linking.openURL(videoLink)} primary />}
    </View>
  );
}

/* ---------- Confetti + Sphere ---------- */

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

function InteractiveSphere({ badgeImage }: { badgeImage?: any }) {
  const rotate = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(1)).current;
  const pan = React.useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const containerSize = React.useRef({ w: 240, h: 240 });
  const spherePos = React.useRef({ x: 120, y: 120 }); // center default
  const [drops, setDrops] = React.useState<Array<{ key: string; x: number; y: Animated.Value; rot: Animated.Value; emoji: string }>>([]);
  const lastSpawn = React.useRef(0);
  const EMOJIS = ['🍝','🍕','🍔','🥗','🍤','🍪','🍣','🌮','🍩'];

  const spawn = (count: number) => {
    const now = Date.now();
    const items: typeof drops = [];
    for (let i = 0; i < count; i++) {
      const jitter = 30;
      const x = spherePos.current.x + (Math.random() * jitter - jitter/2);
      const startY = spherePos.current.y + (Math.random() * 20 - 10);
      const y = new Animated.Value(startY);
      const rot = new Animated.Value(0);
      const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
      const key = `d${now}-${i}-${Math.random().toString(36).slice(2, 6)}`;
      items.push({ key, x, y, rot, emoji });
    }
    setDrops((prev) => [...prev, ...items]);
    // run animations and clean up
    items.forEach((it) => {
      Animated.parallel([
        Animated.timing(it.y, { toValue: containerSize.current.h + 30, duration: 900 + Math.random()*700, useNativeDriver: true }),
        Animated.timing(it.rot, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]).start(() => {
        setDrops((prev) => prev.filter((p) => p.key !== it.key));
      });
    });
  };

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        Animated.spring(scale, { toValue: 1.05, useNativeDriver: true }).start();
      },
      onPanResponderMove: (_e, gesture) => {
        pan.setValue({ x: gesture.dx, y: gesture.dy });
        // Track sphere position inside container (center + delta)
        spherePos.current = {
          x: containerSize.current.w / 2 + gesture.dx,
          y: containerSize.current.h / 2 + gesture.dy,
        };
        // Shake metric based on velocity magnitude
        const speed = Math.hypot(gesture.vx, gesture.vy); // ~0..>3
        const now = Date.now();
        // Dynamic throttle: slower shakes spawn less + are throttled more
        const throttle = speed > 1.2 ? 50 : speed > 0.6 ? 90 : 160;
        if (now - lastSpawn.current > throttle) {
          lastSpawn.current = now;
          let n = 0;
          if (speed > 2.2) n = 7 + Math.floor(Math.random() * 4); // 7-10
          else if (speed > 1.2) n = 4 + Math.floor(Math.random() * 3); // 4-6
          else if (speed > 0.6) n = 2 + Math.floor(Math.random() * 2); // 2-3
          else if (speed > 0.25) n = 1; // gentle
          if (n > 0) spawn(n);
        }
      },
      onPanResponderRelease: () => {
        Animated.parallel([
          Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: true }),
        ]).start();
      },
    })
  ).current;

  React.useEffect(() => {
    Animated.loop(Animated.timing(rotate, { toValue: 1, duration: 4000, useNativeDriver: true })).start();
  }, [rotate]);

  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View
      style={{ height: 240, borderRadius: 12, overflow: 'hidden', backgroundColor: '#e0f2ff', alignItems: 'center', justifyContent: 'center', position: 'relative' }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        containerSize.current = { w: width, h: height };
      }}
    >
      {badgeImage ? (
        <Animated.Image
          {...panResponder.panHandlers}
          source={badgeImage}
          resizeMode="contain"
          style={{
            width: 160,
            height: 160,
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
      ) : (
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
      )}
      {/* falling emojis */}
      <View pointerEvents='none' style={StyleSheet.absoluteFill}>
        {drops.map((d) => (
          <Animated.Text
            key={d.key}
            style={{ position: 'absolute', left: d.x, transform: [{ translateY: d.y }, { rotate: d.rot.interpolate({ inputRange: [0,1], outputRange: ['0deg','360deg'] }) }] }}
          >
            {d.emoji}
          </Animated.Text>
        ))}
      </View>
      <Text style={{ position: 'absolute', bottom: 10, color: '#0b5' }}>Drag the badge</Text>
    </View>
  );
}

/* ---------- STYLES ---------- */
const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', gap: 12 as any, alignItems: 'center' },
  heroImg: { width: 88, height: 66, borderRadius: 8, backgroundColor: '#eee' },
  stepLabel: { fontSize: 12, color: '#666', marginBottom: 6 },
  step: { fontSize: 18, lineHeight: 26 },
  // progressTrack: { height: 10, borderRadius: 999, backgroundColor: '#eee', overflow: 'hidden' },
  // progressFill: { height: '100%', backgroundColor: '#22c55e' },
  // topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },

  percentPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    minWidth: 72,
    alignItems: 'center',
  },
  percentPillText: {
    fontWeight: '800',
    color: '#f9fafb',
    fontSize: 14,
  },
  percent: { fontWeight: '800', color: '#111' },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  percentText: {
    fontWeight: '800',
    color: '#16a34a',
    fontSize: 16,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#eee',
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: { height: '100%', backgroundColor: '#22c55e' },
  percentFlash: Platform.select({
    web: { color: '#16a34a', textShadow: '0px 0px 8px rgba(34,197,94,0.5)' } as any,
    default: { color: '#16a34a', textShadowColor: 'rgba(34,197,94,0.5)', textShadowRadius: 8 },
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
  cardDivider: { height: 1, backgroundColor: '#eaeaea', alignSelf: 'stretch', width: '100%', marginTop: 12 },
  toolsRow: { flexDirection: 'row', gap: 16 as any, alignItems: 'flex-start' },
  // NEW paired mini-cards
  toolPairRow: { flexDirection: 'row', alignItems: 'stretch', gap: 16 as any },
  miniCard: { marginTop: 25, flex: 1 },
  miniCardNarrow: { flex: 2 },
  miniCardWide: { flex: 3 },
  miniCardSide: { marginTop: 25, width: 240, alignSelf: 'stretch' },
  toolsTracker: { width: 220, borderWidth: 1, borderColor: '#eee', borderRadius: 12, padding: 12, backgroundColor: '#fafafa' },
  trackerTitle: { fontWeight: '800', marginBottom: 6 },
  trackerItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  trackerBullet: { color: '#bbb', fontSize: 24, width: 16, textAlign: 'center' },
  trackerBulletOn: { color: '#22c55e' },
  trackerLabel: { marginLeft: 6 },
  trackerHint: { color: '#666', fontSize: 12 },
  reminderItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  // larger hit target for mobile
  reminderCheck: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: '#bbb', marginRight: 10, backgroundColor: '#fff' },
  reminderCheckOn: { borderColor: '#22c55e', backgroundColor: '#22c55e' },
  reminderText: { fontSize: 16, color: '#111' },
  replayBtn: { width: 36, height: 36, borderRadius: 18, alignSelf: 'center', marginTop: 8, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  videoControlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', columnGap: 12 as any, marginTop: 8 },
  controlBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  replayIcon: { fontSize: 16, fontWeight: '800', color: '#333' },
  modalOverlay: {
  ...StyleSheet.absoluteFillObject,
  backgroundColor: 'rgba(0,0,0,0.45)',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
},
modalCard: {
  width: '90%',
  maxWidth: 420,
  borderRadius: 16,
  backgroundColor: '#fff',
  padding: 20,
  ...Platform.select({
    web: { boxShadow: '0 10px 30px rgba(0,0,0,0.15)' } as any,
    default: {
      shadowColor: '#000',
      shadowOpacity: 0.16,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
  }),
},
});
