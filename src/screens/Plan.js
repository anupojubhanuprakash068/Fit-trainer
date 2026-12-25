import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Screen, H1, H2, Txt, Card, Btn, Row, Chip, Wrap } from '../components/ui';
import { useApp, summarisePlan } from '../store';
import { aiCoach } from '../services/ai';
import { GOALS, applyKgSuggestion } from '../engine/planner';
import { LADDERS } from '../data/exercises';
import { C } from '../theme';

const fmt = (it) => `${it.sets} × ${it.reps}${it.unit === 'sec' ? ' s' : ''}${it.kg ? ` · ${it.kg} kg` : ''}`;

export default function Plan({ navigation }) {
  const { plan, profile, progress, planNotes, regenerate, setProgress } = useApp();
  const [sel, setSel] = useState(0);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState('');
  const s = plan.sessions[sel] || plan.sessions[0];
  const sugg = Object.entries(progress).filter(([, e]) => e.suggestKg);

  const askReview = async () => {
    setBusy(true);
    try { setReview(await aiCoach('plan_notes', { profile, plan: summarisePlan(plan), progress })); }
    catch { Alert.alert('Coach unavailable', 'The AI coach can\'t be reached right now. Your plan works fully offline.'); }
    setBusy(false);
  };

  const groups = [['Warm-up & mobility', 'warmup'], ['Main work', 'main'], ['Cool-down & stretching', 'cooldown']];
  return (
    <Screen>
      <H1>Your plan</H1>
      <Txt dim style={{ marginBottom: 12 }}>{GOALS[profile.goal].label} · {profile.days.length} days/week · {profile.durationMin} min · rest days between hard sessions</Txt>

      {!!(planNotes || review) && <Card style={{ borderColor: C.info }}><Txt small dim>COACH NOTES</Txt><Txt>{review || planNotes}</Txt></Card>}

      {sugg.map(([key, e]) => (
        <Card key={key} style={{ borderColor: C.warm }}>
          <Txt bold>Ready for a heavier bar?</Txt>
          <Txt dim small>You've handled this range well. You may try {e.suggestKg} kg (+2.5). Only if your form stays perfect.</Txt>
          <Row style={{ gap: 8, marginTop: 8 }}>
            <Btn small title={`Use ${e.suggestKg} kg`} onPress={() => setProgress(applyKgSuggestion(progress, key))} style={{ flex: 1 }} />
            <Btn small kind="ghost" title="Not yet" onPress={() => { const { suggestKg, ...rest } = e; setProgress({ ...progress, [key]: rest }); }} style={{ flex: 1 }} />
          </Row>
        </Card>
      ))}

      <Wrap style={{ marginBottom: 12 }}>{plan.sessions.map((x, i) => <Chip key={x.key} label={x.name} active={sel === i} onPress={() => setSel(i)} />)}</Wrap>
      <Txt dim small style={{ marginBottom: 10 }}>~{s.estMin} min · tap any exercise for technique</Txt>

      {groups.map(([title, role]) => {
        const items = s.items.filter((i) => i.role === role);
        if (!items.length) return null;
        return (
          <View key={role}>
            <H2>{title}</H2>
            {items.map((it) => (
              <Card key={it.slot} onPress={() => navigation.navigate('ExerciseDetail', { exId: it.exId, item: it })}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Txt bold style={{ flex: 1 }}>{it.name}</Txt>
                  <Txt color={C.accent} bold>{fmt(it)}</Txt>
                </Row>
                {role === 'main' && <Txt dim small>Rest {it.rest}s between sets</Txt>}
              </Card>
            ))}
          </View>
        );
      })}

      <Row style={{ gap: 10 }}>
        <Btn kind="ghost" small title="Rebuild plan" onPress={regenerate} style={{ flex: 1 }} />
        <Btn kind="ghost" small title={busy ? 'Asking…' : 'Ask AI coach'} disabled={busy} onPress={askReview} style={{ flex: 1 }} />
      </Row>
      <Txt dim small style={{ marginTop: 10 }}>The plan adapts automatically after each workout based on your feedback. Increases are gradual: reps first, then sets, then a harder variation.</Txt>
    </Screen>
  );
}
