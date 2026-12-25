import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen, H1, H2, Txt, Card, Btn, Row, Stat, Bar, BarChart } from '../components/ui';
import { useApp } from '../store';
import { todayInfo } from '../engine/today';
import { computeStats } from '../engine/stats';
import { wakeMessage } from '../engine/coach';
import { aiCoach } from '../services/ai';
import RescheduleSheet from '../components/RescheduleSheet';
import { C } from '../theme';
import { fmtMin, prettyDate, dateStr } from '../util';

export default function Home({ navigation }) {
  const app = useApp();
  const { profile, plan, sched, workouts, streak, settings } = app;
  const [sheet, setSheet] = useState(false);
  const [aiMsg, setAiMsg] = useState(null);
  useFocusEffect(useCallback(() => { app.refreshWorkouts(); }, []));

  const t = useMemo(() => todayInfo(plan, profile, sched, workouts), [plan, profile, sched, workouts]);
  const st = useMemo(() => computeStats(workouts, profile, sched), [workouts, profile, sched]);
  const msg = useMemo(() => wakeMessage({ name: profile.name, goal: profile.goal, streak, daysSince: st.daysSince, totalDone: st.total, session: t.session?.name }, settings.tone),
    [profile.name, streak, st.total, t.session?.name, settings.tone]);

  useFocusEffect(useCallback(() => {
    let live = true;
    aiCoach('morning', { name: profile.name, goal: profile.goal, streak, daysSince: st.daysSince, totalDone: st.total, session: t.session?.name, tone: settings.tone })
      .then((x) => live && setAiMsg(x)).catch(() => {});
    return () => { live = false; };
  }, [streak, st.total, t.session?.name]));

  const hr = new Date().getHours();
  const hello = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <Screen>
      <H1>{hello}, {profile.name} 👋</H1>
      <Card style={{ backgroundColor: C.accentDark, borderColor: C.accent }}>
        <Txt>{aiMsg || msg}</Txt>
      </Card>

      <Card>
        <Txt dim small>TODAY</Txt>
        {t.doneToday ? (
          <>
            <H2>Workout complete ✅</H2>
            <Txt dim>Great job today. Recover well: hydrate, eat, sleep.</Txt>
          </>
        ) : t.isTraining && t.session ? (
          <>
            <H2>{t.session.name}</H2>
            <Txt dim>{t.session.items.filter((i) => i.role === 'main').length} exercises · about {t.session.estMin} min</Txt>
            <View style={{ height: 12 }} />
            <Btn title="▶  Start workout" onPress={() => navigation.navigate('Trainer', { sessionIdx: t.sessionIdx })} />
            <View style={{ height: 8 }} />
            <Row style={{ gap: 8 }}>
              <Btn kind="ghost" small title="Preview" onPress={() => navigation.navigate('Plan')} style={{ flex: 1 }} />
              <Btn kind="ghost" small title="Not today" onPress={() => setSheet(true)} style={{ flex: 1 }} />
            </Row>
          </>
        ) : (
          <>
            <H2>Recovery day 🧘</H2>
            <Txt dim>Muscles grow while you rest. A short walk or light stretching is plenty.</Txt>
            <View style={{ height: 10 }} />
            <Btn kind="ghost" small title="Feeling great? Train anyway" onPress={() => navigation.navigate('Trainer', { sessionIdx: t.next ? plan.sessions.indexOf(t.next.session) : 0 })} />
          </>
        )}
      </Card>

      {t.next && (
        <Card onPress={() => navigation.navigate('Plan')}>
          <Txt dim small>UPCOMING</Txt>
          <H2>{t.next.session.name}</H2>
          <Txt dim>{prettyDate(dateStr(t.next.date))} · about {t.next.session.estMin} min</Txt>
        </Card>
      )}

      <Row style={{ gap: 10, marginBottom: 14 }}>
        <Stat label="Streak" value={`🔥 ${streak}`} sub="days" />
        <Stat label="Workouts" value={st.total} sub="total" />
        <Stat label="This week" value={fmtMin(st.weekSec)} sub="training" />
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2 style={{ marginBottom: 6 }}>Completion</H2>
          <Txt bold color={C.accent}>{st.completionPct}%</Txt>
        </Row>
        <Bar pct={st.completionPct} />
        <Txt dim small style={{ marginTop: 6 }}>Planned sessions completed over the last 4 weeks. Skipped days you rescheduled don't count against you.</Txt>
      </Card>

      <Card>
        <H2>Workouts per week</H2>
        <BarChart data={st.weeks.map((w) => ({ label: w.label, value: w.count }))} />
      </Card>

      <RescheduleSheet visible={sheet} onClose={() => setSheet(false)} />
    </Screen>
  );
}
