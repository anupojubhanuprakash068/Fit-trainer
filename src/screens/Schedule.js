import React, { useMemo } from 'react';
import { Alert } from 'react-native';
import { Screen, H1, H2, Txt, Card, Row, Btn } from '../components/ui';
import { useApp } from '../store';
import { upcomingDays, skipDay } from '../engine/schedule';
import { DAY_NAMES, fmtTime12, prettyDate } from '../util';
import { C } from '../theme';

export default function Schedule({ navigation }) {
  const { profile, plan, sched, settings, setSched } = useApp();
  const days = useMemo(() => upcomingDays(14, profile, sched, plan.sessions.length), [profile, plan, sched]);

  const onDay = (d, i) => {
    if (d.train) {
      Alert.alert(prettyDate(d.dateStr), 'Need a different day? Skipping is always fine.', [
        { text: 'Keep it', style: 'cancel' },
        { text: 'Rest this day', onPress: () => setSched(skipDay(sched, d.dateStr)) },
      ]);
    } else {
      Alert.alert(prettyDate(d.dateStr), 'Add a workout on this recovery day?', [
        { text: 'No', style: 'cancel' },
        { text: 'Train this day', onPress: () => setSched({ ...sched, skipped: sched.skipped.filter((x) => x !== d.dateStr), extra: [...new Set([...sched.extra, d.dateStr])] }) },
      ]);
    }
  };

  return (
    <Screen>
      <H1>Schedule</H1>
      <Txt dim style={{ marginBottom: 14 }}>Tap a day to move or add a workout. Sessions rotate in order so you never miss a muscle group.</Txt>
      {days.map((d, i) => {
        const a = settings.alarms?.[d.date.getDay()];
        const sess = d.train ? plan.sessions[d.sessionIdx] : null;
        return (
          <Card key={d.dateStr} onPress={() => onDay(d, i)} style={{ borderColor: i === 0 ? C.accent : C.border, opacity: d.train ? 1 : 0.8 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt bold>{i === 0 ? 'Today' : prettyDate(d.dateStr)}</Txt>
              {a?.on && d.train && <Txt small color={C.accent}>⏰ {fmtTime12(a.time)}</Txt>}
            </Row>
            <Txt color={d.train ? C.text : C.dim}>{sess ? `${sess.name} · ~${sess.estMin} min` : 'Recovery day 🧘'}</Txt>
          </Card>
        );
      })}
      <Btn kind="ghost" title="Edit alarm times" onPress={() => navigation.navigate('Settings')} />
    </Screen>
  );
}
