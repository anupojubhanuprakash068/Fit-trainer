import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen, H1, H2, Txt, Card, Row, Stat, BarChart, LineChart, Chip, Wrap, Field, Btn } from '../components/ui';
import { useApp } from '../store';
import { computeStats } from '../engine/stats';
import { exerciseHistory, trackedExercises, personalRecords, listWeights, addWeight } from '../services/db';
import { fmtMin, dateStr, prettyDate } from '../util';
import { C } from '../theme';

const short = (s) => { const [, m, d] = s.split('-'); return `${+d}/${+m}`; };

export default function Progress({ navigation }) {
  const app = useApp();
  const { profile, sched, workouts, streak } = app;
  const st = useMemo(() => computeStats(workouts, profile, sched), [workouts, profile, sched]);
  const [tracked, setTracked] = useState([]);
  const [sel, setSel] = useState(null);
  const [hist, setHist] = useState([]);
  const [prs, setPrs] = useState([]);
  const [weights, setWeights] = useState([]);
  const [bw, setBw] = useState('');

  const load = useCallback(async () => {
    await app.refreshWorkouts();
    const t = await trackedExercises(); setTracked(t);
    setSel((s) => s || t[0]?.id || null);
    setPrs(await personalRecords());
    setWeights(await listWeights());
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { if (sel) exerciseHistory(sel).then(setHist); }, [sel, workouts.length]);

  const selName = tracked.find((t) => t.id === sel)?.name;
  const unit = hist[0]?.unit === 'sec' ? 's' : hist[0]?.kg > 0 ? ' kg·reps' : ' reps';
  const addBw = async () => {
    const v = parseFloat(bw.replace(',', '.'));
    if (!(v >= 30 && v <= 250)) return;
    await addWeight(dateStr(), v); await app.updateProfile({ weightKg: v }, false); setBw(''); setWeights(await listWeights());
  };

  return (
    <Screen>
      <H1>Progress</H1>
      <Row style={{ gap: 10, marginBottom: 14 }}>
        <Stat label="Workouts" value={st.total} />
        <Stat label="Streak" value={`🔥 ${streak}`} />
        <Stat label="Completion" value={`${st.completionPct}%`} color={C.accent} />
      </Row>

      <Card><H2>Monthly view · sessions per week</H2><BarChart data={st.weeks.map((w) => ({ label: w.label, value: w.count }))} /></Card>
      <Card><H2>Training minutes per week</H2><BarChart color={C.info} data={st.weeks.map((w) => ({ label: w.label, value: w.minutes }))} /></Card>

      <Card>
        <H2>Strength progression</H2>
        {tracked.length === 0 ? <Txt dim>Complete a workout to see your progress here.</Txt> : (<>
          <Wrap style={{ marginBottom: 12 }}>{tracked.slice(0, 8).map((t) => <Chip key={t.id} label={t.name} active={sel === t.id} onPress={() => setSel(t.id)} />)}</Wrap>
          <Txt dim small style={{ marginBottom: 4 }}>{selName} · best set per workout{hist[0]?.kg > 0 ? ' (weight × reps)' : ''}</Txt>
          <LineChart data={hist.map((h) => ({ label: short(h.date), value: h.score }))} color={C.accent} />
          <Txt dim small style={{ marginTop: 4 }}>Unit:{unit}</Txt>
        </>)}
      </Card>

      <Card>
        <H2>Body weight</H2>
        <LineChart data={weights.map((x) => ({ label: short(x.date), value: x.kg }))} color={C.warm} format={(v) => v.toFixed(1)} />
        <View style={{ height: 12 }} />
        <Row style={{ gap: 10 }}>
          <View style={{ flex: 1 }}><Field value={bw} onChangeText={setBw} keyboardType="numeric" placeholder={`Today (${profile.weightKg} kg)`} suffix="kg" /></View>
          <Btn small title="Add" onPress={addBw} style={{ marginBottom: 14 }} />
        </Row>
      </Card>

      <Card>
        <H2>🏆 Personal records</H2>
        {prs.length === 0 ? <Txt dim>Your records will appear here.</Txt> : prs.slice(0, 10).map((p) => (
          <Row key={p.id} style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <Txt style={{ flex: 1 }}>{p.name}</Txt>
            <Txt color={C.gold} bold>{p.kg > 0 ? `${p.kg} kg × ${p.reps}` : p.unit === 'sec' ? `${p.reps}s` : `${p.reps} reps`}</Txt>
          </Row>
        ))}
      </Card>

      <H2>History</H2>
      {workouts.length === 0 && <Txt dim>No workouts yet. Your first one is waiting.</Txt>}
      {workouts.slice(0, 30).map((w) => (
        <Card key={w.id} onPress={() => navigation.navigate('WorkoutDetail', { id: w.id })}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt bold>{w.session_name}</Txt>
            <Txt small color={w.status === 'completed' ? C.accent : C.warm}>{w.status === 'completed' ? 'Completed' : 'Partial'}</Txt>
          </Row>
          <Txt dim small>{prettyDate(w.date)} · {fmtMin(w.duration_sec)}{w.difficulty ? ` · difficulty ${w.difficulty}/5` : ''}</Txt>
        </Card>
      ))}
    </Screen>
  );
}
