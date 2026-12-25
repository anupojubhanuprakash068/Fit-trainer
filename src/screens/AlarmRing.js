import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Vibration, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Txt, Card, H2 } from '../components/ui';
import { useApp } from '../store';
import { todayInfo } from '../engine/today';
import { computeStats } from '../engine/stats';
import { wakeMessage } from '../engine/coach';
import { stopRinging, snooze } from '../services/alarm';
import RescheduleSheet from '../components/RescheduleSheet';
import { fmtTime12 } from '../util';
import { C } from '../theme';

export default function AlarmRing({ navigation }) {
  const { profile, plan, sched, workouts, settings, streak } = useApp();
  const [stage, setStage] = useState('ring'); // ring -> confirm
  const [sheet, setSheet] = useState(false);
  const [now, setNow] = useState(new Date());
  const t = useMemo(() => todayInfo(plan, profile, sched, workouts), [plan, profile, sched, workouts]);
  const st = useMemo(() => computeStats(workouts, profile, sched), [workouts, profile, sched]);
  const msg = useMemo(() => wakeMessage({ name: profile.name, goal: profile.goal, streak, daysSince: st.daysSince, totalDone: st.total, session: t.session?.name }, settings.tone), []);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => { clearInterval(id); };
  }, []);
  const leave = () => { stopRinging(); Vibration.cancel(); navigation.canGoBack() ? navigation.goBack() : navigation.reset({ index: 0, routes: [{ name: 'Main' }] }); };

  const onSnooze = async () => { await snooze(settings.snoozeMin || 10); leave(); };
  const onUp = () => { stopRinging(); Vibration.cancel(); setStage('confirm'); };

  return (
    <SafeAreaView style={s.wrap}>
      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View style={{ alignItems: 'center', marginTop: 30 }}>
          <Text style={s.time}>{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</Text>
          <Txt dim>{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</Txt>
        </View>

        <View>
          <Card style={{ backgroundColor: C.accentDark, borderColor: C.accent }}><Txt style={{ fontSize: 18 }}>{msg}</Txt></Card>
          <Card>
            <Txt dim small>TODAY</Txt>
            {t.isTraining && t.session && !t.doneToday ? (<>
              <H2>{t.session.name} · ~{t.session.estMin} min</H2>
              {t.session.items.filter((i) => i.role === 'main').slice(0, 6).map((i) => <Txt key={i.slot} dim small>• {i.name} {i.sets}×{i.reps}{i.unit === 'sec' ? 's' : ''}</Txt>)}
            </>) : <H2>{t.doneToday ? 'Workout already done ✅' : 'Recovery day 🧘'}</H2>}
          </Card>
        </View>

        {stage === 'ring' ? (
          <View style={{ gap: 10 }}>
            <Btn title="I'm up. Let's go!" onPress={onUp} style={{ paddingVertical: 20 }} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn kind="ghost" title={`Snooze ${settings.snoozeMin || 10} min`} onPress={onSnooze} style={{ flex: 1 }} />
              <Btn kind="ghost" title="Dismiss" onPress={leave} style={{ flex: 1 }} />
            </View>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            <Txt center bold style={{ fontSize: 18 }}>Ready to start exercising?</Txt>
            {t.isTraining && !t.doneToday ? (
              <Btn title="Yes, start my workout" onPress={() => navigation.replace('Trainer', { sessionIdx: t.sessionIdx })} style={{ paddingVertical: 20 }} />
            ) : <Btn title="Okay, take it easy today" onPress={leave} />}
            <Btn kind="ghost" title="Give me 5 more minutes" onPress={async () => { await snooze(5); leave(); }} />
            {t.isTraining && !t.doneToday && <Btn kind="ghost" title="Not today. Help me reschedule" onPress={() => setSheet(true)} />}
          </View>
        )}
      </View>
      <RescheduleSheet visible={sheet} onClose={() => setSheet(false)} onDone={leave} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  time: { color: C.text, fontSize: 72, fontWeight: '800' },
});
