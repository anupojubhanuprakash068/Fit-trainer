import React, { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { Screen, H1, H2, Txt, Card, Btn, Chip, Wrap, Row, Field, Stat } from '../components/ui';
import { useApp } from '../store';
import { getWorkout, workoutSets, saveFeedback, newPRs, addWeight, setWorkoutFeedback } from '../services/db';
import { adapt } from '../engine/planner';
import { completeSession, computeStreak } from '../engine/schedule';
import { localFeedback } from '../engine/coach';
import { aiCoach } from '../services/ai';
import { dateStr, fmtMin } from '../util';
import { C } from '../theme';

const L5 = (a, b) => [[1, a], [2, ''], [3, 'OK'], [4, ''], [5, b]];
const AREAS = ['knee', 'back', 'shoulder', 'wrist', 'elbow', 'ankle', 'neck', 'other'];

export default function Complete({ route, navigation }) {
  const app = useApp();
  const { workoutId, sessionIdx, early, planned } = route.params;
  const [w, setW] = useState(null);
  const [sets, setSets] = useState([]);
  const [difficulty, setDifficulty] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [pain, setPain] = useState('none'); // none | mild | sharp
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');
  const [bw, setBw] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => { (async () => { setW(await getWorkout(workoutId)); setSets(await workoutSets(workoutId)); })(); }, []);
  const main = sets.filter((s) => !/^[wcr]_/.test(s.slot));
  const done = main.filter((s) => s.completed);
  const plannedTotal = Object.values(planned || {}).reduce((a, b) => a + b, 0);

  const submit = async () => {
    if (pain !== 'none' && !area) return Alert.alert('Where did it hurt?', 'Pick the area so I can protect it in your next sessions.');
    setBusy(true);
    try {
      const painObj = pain === 'none' ? { has: false } : { has: true, severity: pain, area };
      const out = adapt(app.profile, app.progress, {
        difficulty, energy, pain: painObj, planned,
        sets: main.map((s) => ({ slot: s.slot, completed: !!s.completed, reps: s.reps, targetReps: s.target_reps })),
      });
      await app.applyAdaptation({ profile: out.profile, progress: out.progress });

      let sched = app.sched;
      if (!early) { sched = completeSession(sched, dateStr(), app.plan.sessions.length); await app.setSched(sched); }
      const nb = parseFloat(bw.replace(',', '.'));
      if (nb >= 30 && nb <= 250) { await addWeight(dateStr(), nb); await app.updateProfile({ weightKg: nb }, false); }

      await saveFeedback(workoutId, { status: early ? 'partial' : 'completed', difficulty, energy, pain: painObj.has ? painObj : null, notes });
      const workouts = await app.refreshWorkouts();
      const streak = computeStreak(workouts, app.profile, sched);
      const prs = await newPRs(workoutId);
      const summary = { completedSets: done.length, plannedSets: plannedTotal || main.length, durationSec: w?.duration_sec || 0, difficulty, pain: painObj.has };
      let text = localFeedback({ profile: app.profile, summary, notes: out.notes, streak, prs, tone: app.settings.tone });
      try {
        text = await aiCoach('workout_feedback', {
          profile: { name: app.profile.name, goal: app.profile.goal, experience: app.profile.experience },
          session: w?.session_name, summary, feedback: { difficulty, energy, pain: painObj }, prs, streak, planChanges: out.notes, tone: app.settings.tone,
        });
      } catch { /* offline: local feedback is used */ }
      await setWorkoutFeedback(workoutId, text);
      setResult({ text, notes: out.notes, prs, streak, summary });
    } catch (e) {
      Alert.alert('Could not save feedback', String(e?.message || e));
    }
    setBusy(false);
  };

  if (result) {
    return (
      <Screen>
        <H1>Workout complete 🎉</H1>
        <Row style={{ gap: 10, marginBottom: 14 }}>
          <Stat label="Sets" value={`${result.summary.completedSets}/${result.summary.plannedSets}`} />
          <Stat label="Time" value={fmtMin(result.summary.durationSec)} />
          <Stat label="Streak" value={`🔥 ${result.streak}`} />
        </Row>
        {result.prs.length > 0 && <Card style={{ borderColor: C.gold }}><Txt bold color={C.gold}>🏆 New personal record</Txt>{result.prs.map((p) => <Txt key={p}>{p}</Txt>)}</Card>}
        <Card style={{ borderColor: C.accent }}><Txt small dim>YOUR COACH SAYS</Txt><Txt>{result.text}</Txt></Card>
        <H2>How your plan changes</H2>
        <Card>{result.notes.length ? result.notes.map((n, i) => <Txt key={i} style={{ marginBottom: 6 }}>• {n}</Txt>) : <Txt dim>No changes. Keep building consistency.</Txt>}</Card>
        <Btn title="Done" onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })} />
      </Screen>
    );
  }

  return (
    <Screen>
      <H1>{early ? 'Workout ended' : 'Nice work!'} 💪</H1>
      <Txt dim style={{ marginBottom: 12 }}>{done.length} of {plannedTotal || main.length} main sets completed{w ? ` · ${fmtMin(w.duration_sec)}` : ''}. A few quick questions so I can tune your next session.</Txt>

      <Card>
        <Txt dim small>REPS YOU LOGGED</Txt>
        {main.length === 0 ? <Txt dim>No main sets logged.</Txt> : main.map((s) => (
          <Row key={s.id} style={{ justifyContent: 'space-between' }}>
            <Txt small style={{ flex: 1 }}>{s.exercise_name} · set {s.set_no}</Txt>
            <Txt small color={s.completed ? C.accent : C.warm}>{s.weight_kg ? `${s.weight_kg}kg × ` : ''}{s.reps}{s.unit === 'sec' ? 's' : ''}{s.completed ? '' : ' (partial)'}</Txt>
          </Row>
        ))}
      </Card>

      <H2>How difficult was today's workout?</H2>
      <Wrap>{[[1, 'Very easy'], [2, 'Easy'], [3, 'Just right'], [4, 'Hard'], [5, 'Too hard']].map(([k, l]) => <Chip key={k} label={l} active={difficulty === k} onPress={() => setDifficulty(k)} />)}</Wrap>

      <H2>How was your energy?</H2>
      <Wrap>{[[1, 'Drained'], [2, 'Low'], [3, 'Okay'], [4, 'Good'], [5, 'Great']].map(([k, l]) => <Chip key={k} label={l} active={energy === k} onPress={() => setEnergy(k)} />)}</Wrap>

      <H2>Any pain or discomfort?</H2>
      <Wrap>{[['none', 'None'], ['mild', 'Mild discomfort'], ['sharp', 'Sharp pain']].map(([k, l]) => <Chip key={k} label={l} active={pain === k} onPress={() => setPain(k)} />)}</Wrap>
      {pain !== 'none' && (<>
        <Txt dim small style={{ marginTop: 10, marginBottom: 6 }}>Where?</Txt>
        <Wrap>{AREAS.map((a) => <Chip key={a} label={a} active={area === a} onPress={() => setArea(a)} />)}</Wrap>
        {pain === 'sharp' && <Card style={{ borderColor: C.danger, marginTop: 12 }}><Txt small>Sharp pain is a signal to stop. I'll remove exercises that load that area. If it lingers, please see a doctor or physio.</Txt></Card>}
      </>)}

      <View style={{ height: 14 }} />
      <Field label="Body weight today (optional)" value={bw} onChangeText={setBw} keyboardType="numeric" suffix="kg" />
      <Field label="Notes (optional)" value={notes} onChangeText={setNotes} multiline />
      <Btn title={busy ? 'Your coach is reviewing…' : 'Save & update my plan'} disabled={busy} onPress={submit} />
    </Screen>
  );
}
