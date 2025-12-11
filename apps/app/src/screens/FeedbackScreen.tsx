import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, Alert, Platform, Pressable } from 'react-native';
import { AppContainer, Card, H1, P, AppButton, Row, Spacer } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { BRAND } from '../lib/layout';

const MAX_LEN = 500;
const SCALE = [1, 2, 3, 4, 5] as const; // 1=Strongly Disagree .. 5=Strongly Agree
const LABELS = ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'];

export default function FeedbackScreen() {
  const { user } = useAuth();
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const [progress, setProgress] = useState('');
  const [clarity, setClarity] = useState('');
  const [question, setQuestion] = useState('');
  const [strengths, setStrengths] = useState('');
  const [challenges, setChallenges] = useState('');

  const [s1, setS1] = useState<number | null>(null);
  const [s2, setS2] = useState<number | null>(null);
  const [s3, setS3] = useState<number | null>(null);
  const [s4, setS4] = useState<number | null>(null);
  const [s5, setS5] = useState<number | null>(null);

  const canSubmit = useMemo(() => {
    if (!showForm) return false;
    const textsOk = [progress, clarity, question, strengths, challenges]
      .every((t) => t.trim().length > 0 && t.length <= MAX_LEN);
    const scalesOk = [s1, s2, s3, s4, s5]
      .every((v) => typeof v === 'number' && v! >= 1 && v! <= 5);
    return !!user && textsOk && scalesOk;
  }, [showForm, user, progress, clarity, question, strengths, challenges, s1, s2, s3, s4, s5]);

  const handleVerifyPasscode = () => {
    if (passcode.trim().toLowerCase() === 'professorsherriff') {
      setShowForm(true);
    } else {
      Alert.alert('Invalid passcode', 'Please enter the passcode provided during class.');
    }
  };

  const BubblyButtonWeb: React.FC<{ label: string; onPress: () => void }> = ({ label, onPress }) => {
    if (Platform.OS !== 'web') return null as any;
    useEffect(() => {
      const id = 'bubbly-button-styles';
      if (!document.getElementById(id)) {
        const style = document.createElement('style');
        style.id = id;
        const C = '#e74c49';
        style.innerHTML = `
        .bubbly-button{font-family:Helvetica,Arial,sans-serif;display:inline-block;font-size:16px;padding:10px 16px;margin:8px 0;appearance:none;background-color:${C};color:#fff;border-radius:10px;border:none;cursor:pointer;position:relative;transition:transform .1s ease-in, box-shadow .25s ease-in;box-shadow:0 2px 18px ${C}80;width:auto;max-width:max-content;z-index:1}
        .bubbly-button:focus{outline:0}
        .bubbly-button::before,.bubbly-button::after{position:absolute;content:'';display:none;width:140%;height:100%;left:-20%;z-index:0;transition:all .5s ease-in-out;background-repeat:no-repeat;pointer-events:none}
        .bubbly-button::before{top:-75%;background-image:
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, transparent 20%, ${C} 20%, transparent 30%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, transparent 10%, ${C} 15%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%);
          background-size:10% 10%,20% 20%,15% 15%,20% 20%,18% 18%,10% 10%,15% 15%,10% 10%,18% 18%;
          background-position:5% 90%,10% 90%,10% 90%,15% 90%,25% 90%,25% 90%,40% 90%,55% 90%,70% 90%;
        }
        .bubbly-button::after{bottom:-75%;background-image:
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, transparent 10%, ${C} 15%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%),
          radial-gradient(circle, ${C} 20%, transparent 20%);
          background-size:15% 15%,20% 20%,18% 18%,20% 20%,15% 15%,10% 10%,20% 20%;
          background-position:10% -10%,30% 10%,55% -10%,70% -10%,85% -10%,70% -10%,70% 0%;
        }
        .bubbly-button:active{transform:scale(.96);box-shadow:0 2px 18px ${C}55}
        .bubbly-button.animate::before{animation:topBubbles .75s ease-in-out forwards;display:block}
        .bubbly-button.animate::after{animation:bottomBubbles .75s ease-in-out forwards;display:block}
        @keyframes topBubbles{0%{background-position:5% 90%,10% 90%,10% 90%,15% 90%,25% 90%,25% 90%,40% 90%,55% 90%,70% 90%}
          50%{background-position:0% 80%,0% 20%,10% 40%,20% 0%,30% 30%,22% 50%,50% 50%,65% 20%,90% 30%}
          100%{background-position:0% 70%,0% 10%,10% 30%,20% -10%,30% 20%,22% 40%,50% 40%,65% 10%,90% 20%;background-size:0% 0%,0% 0%,0% 0%,0% 0%,0% 0%,0% 0%}}
        @keyframes bottomBubbles{0%{background-position:10% -10%,30% 10%,55% -10%,70% -10%,85% -10%,70% -10%,70% 0%}
          50%{background-position:0% 80%,20% 80%,45% 60%,60% 100%,75% 70%,95% 60%,105% 0%}
          100%{background-position:0% 90%,20% 90%,45% 70%,60% 110%,75% 80%,95% 70%,110% 10%;background-size:0% 0%,0% 0%,0% 0%,0% 0%,0% 0%,0% 0%}}
        `;
        document.head.appendChild(style);
      }
    }, []);
    const onClick = (e: any) => {
      const el = e.currentTarget as HTMLButtonElement;
      el.classList.remove('animate');
      void el.offsetWidth; // reflow
      el.classList.add('animate');
      setTimeout(() => el.classList.remove('animate'), 700);
      onPress();
    };
    return <button className="bubbly-button" onClick={onClick} type="button">{label}</button>;
  };

  const submit = async () => {
    if (!canSubmit) { setShowErrors(true); return; }
    try {
      setSubmitting(true);
      const { data, error } = await supabase.rpc('submit_presentation_feedback', {
        passcode: passcode.trim(),
        progress_text: progress.trim(),
        clarity_text: clarity.trim(),
        question_text: question.trim(),
        strengths_text: strengths.trim(),
        challenges_text: challenges.trim(),
        q_progress_on_track: s1,
        q_explained_clearly: s2,
        q_understanding_challenges: s3,
        q_will_meet_goals: s4,
        q_earn_50_xp: s5,
      });
      if (error || !data?.success) {
        const code = (data && (data as any).error) || error?.message;
        if (code === 'daily_limit') {
          Alert.alert('Daily limit reached', 'You can submit up to 4 feedback entries per day. Please try again tomorrow.');
          return;
        }
        throw new Error(code || 'Submission failed');
      }
      Alert.alert('Thanks!', 'Your feedback was recorded.');
      setProgress(''); setClarity(''); setQuestion(''); setStrengths(''); setChallenges('');
      setS1(null); setS2(null); setS3(null); setS4(null); setS5(null);
    } catch (e: any) {
      Alert.alert('Submission error', e?.message || 'Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  const CharCount: React.FC<{ len: number }> = ({ len }) => {
    const color = len >= MAX_LEN ? '#991b1b' : len >= MAX_LEN - 10 ? '#ef4444' : '#666';
    return (
      <Text style={{ color, fontSize: 12, marginTop: 4, alignSelf: 'flex-end' }}>{len}/{MAX_LEN}</Text>
    );
  };

  const SubmitButton: React.FC = () => {
    const disabled = !canSubmit || submitting;
    const btn = (
      <AppButton
        title={submitting ? 'Submitting…' : 'Submit Feedback'}
        onPress={submit}
        disabled={disabled}
      />
    );
    if (Platform.OS === 'web' && disabled) {
      const [hover, setHover] = React.useState(false);
      return React.createElement(
        'div',
        {
          style: { display: 'inline-block', position: 'relative', cursor: 'not-allowed', userSelect: 'none' },
          onMouseEnter: () => setHover(true),
          onMouseLeave: () => setHover(false),
        },
        btn as any,
        hover
          ? React.createElement(
              'div',
              {
                style: {
                  position: 'absolute',
                  bottom: '100%',
                  left: '50%',
                  transform: 'translate(-50%, -8px)',
                  background: '#fee2e2',
                  color: '#7f1d1d',
                  border: '2px solid #fecaca',
                  borderRadius: '999px',
                  padding: '6px 10px',
                  fontSize: 12,
                  fontFamily: 'inherit',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 6px 20px rgba(239,68,68,0.25)',
                  pointerEvents: 'none',
                  zIndex: 10,
                },
              },
              'One or more sections is incomplete'
            )
          : null
      );
    }
    return btn as any;
  };

  const RatingsGrid: React.FC = () => {
    const questions = [
      "The team's progress appears to be on track for this stage of the project.",
      'The team explained their recent work clearly.',
      'The team demonstrated a good understanding of their challenges and next steps.',
      "I believe this team's project will meet its goals by the end of the semester.",
      "I believe this team should earn 50 XP this week.",
    ];
    const values: (number | null)[] = [s1, s2, s3, s4, s5];
    const setters = [setS1, setS2, setS3, setS4, setS5];
    const anyMissing = values.some((v) => v == null);
    return (
      <View>
        <View style={[styles.gridRow, styles.gridHeaderRow]}>
          <View style={styles.gridQuestionCell}><Text style={styles.gridHeaderText}>Question</Text></View>
          {LABELS.map((lbl) => (
            <View key={lbl} style={[styles.gridCell, styles.gridHeaderCell]}><Text style={styles.gridHeaderText}>{lbl}</Text></View>
          ))}
        </View>
        {questions.map((q, idx) => (
          <View key={idx} style={styles.gridRow}>
            <View style={styles.gridQuestionCell}>
              <Text style={[styles.gridQuestionText, showErrors && values[idx] == null && { color: '#dc2626' }]}>{q}</Text>
            </View>
            {SCALE.map((v) => {
              const selected = values[idx] === v;
              return (
                <Pressable key={v} onPress={() => setters[idx](v)} style={[styles.gridCell, selected ? styles.gridCellSelected : styles.gridCellIdle]}>
                  <View style={[styles.dot, selected ? styles.dotSelected : styles.dotIdle]} />
                </Pressable>
              );
            })}
          </View>
        ))}
        {showErrors && anyMissing && (
          <Text style={[styles.errorText, { marginTop: 8 }]}>Please answer all rating questions</Text>
        )}
      </View>
    );
  };

  return (
    <AppContainer>
      <ScrollView
        style={[{ flex: 1 }, Platform.OS === 'web' ? ({ scrollbarWidth: 'none' } as any) : null]}
        contentContainerStyle={{ paddingVertical: 16, paddingBottom: 160 }}
      >
        <View style={styles.headerNarrow}>
          <H1 style={{ textAlign: 'center' }}>CS 4971 / Team Presentation Evaluation</H1>
          <P style={{ textAlign: 'center' }}>Team orange-8</P>
        </View>
        {showForm ? <Spacer h={28} /> : <Spacer h={28} />}

        {!showForm ? (
          <Card style={[styles.narrowCard, styles.centeredCard]}>
            <Text style={[styles.sectionTitle, styles.centerTitle]}>Enter Passcode</Text>
            <Spacer h={8} />
            <TextInput
              style={[styles.input, styles.inputNarrow]}
              placeholder="Passcode from class"
              value={passcode}
              onChangeText={setPasscode}
              autoCapitalize="none"
            />
            <Spacer h={10} />
            <View style={{ alignItems: 'center' }}>
              {Platform.OS === 'web' ? (
                <BubblyButtonWeb label="Continue" onPress={handleVerifyPasscode} />
              ) : (
                <AppButton title="Continue" onPress={handleVerifyPasscode} style={{ alignSelf: 'center' }} />
              )}
            </View>
          </Card>
        ) : (
          <>
            <Card style={styles.wideCard}>
              <Text style={styles.sectionTitle}>Overall Progress</Text>
              <Text style={styles.sectionSub}>What do you think this team has accomplished recently?</Text>
              <TextInput
                style={styles.inputMultiline}
                value={progress}
                onChangeText={(t) => t.length <= MAX_LEN && setProgress(t)}
                placeholder="Your thoughts…"
                multiline
              />
              <CharCount len={progress.length} />
              {showErrors && progress.trim().length === 0 && (
                <Text style={styles.errorText}>This section must be completed</Text>
              )}

              <Spacer h={10} />
              <Text style={styles.sectionTitle}>Clarity of presentation</Text>
              <Text style={styles.sectionSub}>One thing they explained especially well:</Text>
              <TextInput
                style={styles.inputMultiline}
                value={clarity}
                onChangeText={(t) => t.length <= MAX_LEN && setClarity(t)}
                placeholder="Your thoughts…"
                multiline
              />
              <CharCount len={clarity.length} />
              {showErrors && clarity.trim().length === 0 && (
                <Text style={styles.errorText}>This section must be completed</Text>
              )}

              <Spacer h={10} />
              <Text style={styles.sectionTitle}>Question for the Team</Text>
              <Text style={styles.sectionSub}>Write one question you'd ask the team about their work:</Text>
              <TextInput
                style={styles.inputMultiline}
                value={question}
                onChangeText={(t) => t.length <= MAX_LEN && setQuestion(t)}
                placeholder="Your question…"
                multiline
              />
              <CharCount len={question.length} />
              {showErrors && question.trim().length === 0 && (
                <Text style={styles.errorText}>This section must be completed</Text>
              )}

              <Spacer h={10} />
              <Text style={styles.sectionTitle}>Strengths</Text>
              <Text style={styles.sectionSub}>What's one strength you noticed in their progress, teamwork, or presentation style?</Text>
              <TextInput
                style={styles.inputMultiline}
                value={strengths}
                onChangeText={(t) => t.length <= MAX_LEN && setStrengths(t)}
                placeholder="Your thoughts…"
                multiline
              />
              <CharCount len={strengths.length} />
              {showErrors && strengths.trim().length === 0 && (
                <Text style={styles.errorText}>This section must be completed</Text>
              )}

              <Spacer h={10} />
              <Text style={styles.sectionTitle}>Challenges / Risks</Text>
              <Text style={styles.sectionSub}>What is one challenge or risk the team should focus on, and (if possible) one suggestion for addressing it?</Text>
              <TextInput
                style={styles.inputMultiline}
                value={challenges}
                onChangeText={(t) => t.length <= MAX_LEN && setChallenges(t)}
                placeholder="Your thoughts…"
                multiline
              />
              <CharCount len={challenges.length} />
              {showErrors && challenges.trim().length === 0 && (
                <Text style={styles.errorText}>This section must be completed</Text>
              )}
            </Card>

            <Spacer h={12} />
            <Card style={styles.wideCard}>
              <Text style={styles.sectionTitle}>Ratings</Text>
              <P>Choose one option for each statement.</P>
              <Spacer h={8} />
              <RatingsGrid />
            </Card>

            <Spacer h={24} />
            <View style={styles.wideCard}>
              <View style={{ alignItems: 'center' }}>
                <SubmitButton />
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </AppContainer>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  sectionSub: { color: '#555', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, backgroundColor: '#fff' },
  inputMultiline: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12, minHeight: 90, textAlignVertical: 'top', backgroundColor: '#fff' },
  scaleLabel: { fontWeight: '600', marginBottom: 6 },
  narrowCard: { maxWidth: 420, alignSelf: 'center', width: '100%' },
  centeredCard: { alignItems: 'center' },
  inputNarrow: { width: '40%', minWidth: 220, alignSelf: 'center' },
  centerTitle: { textAlign: 'center', alignSelf: 'center' },
  headerNarrow: { maxWidth: 520, alignSelf: 'center', width: '100%', alignItems: 'center' },
  wideCard: { maxWidth: 860, alignSelf: 'center', width: '100%' },
  errorText: { color: '#dc2626', marginTop: 4, alignSelf: 'flex-start' },
  gridRow: { flexDirection: 'row', alignItems: 'stretch', marginBottom: 12 },
  gridHeaderRow: { borderBottomWidth: 1, borderColor: '#e5e5e5', paddingBottom: 6, marginBottom: 8 },
  gridQuestionCell: { flex: 2, paddingRight: 8, justifyContent: 'center', minHeight: 66 },
  gridCell: { flex: 1, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', minHeight: 66, borderWidth: 1, borderColor: '#eee', marginHorizontal: 4, borderRadius: 8, backgroundColor: '#fff' },
  gridCellIdle: { backgroundColor: '#fff' },
  gridCellSelected: { backgroundColor: BRAND, borderColor: BRAND },
  gridHeaderCell: { flex: 1, alignItems: 'center' },
  gridHeaderText: { fontWeight: '800', color: '#444', textAlign: 'center' },
  gridQuestionText: { color: '#111' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotIdle: { backgroundColor: '#d4d4d4' },
  dotSelected: { backgroundColor: '#fff' },
});
