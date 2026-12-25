import React, { useEffect, useState } from 'react';
import { Screen, H1, H2, Txt, Card, Row } from '../components/ui';
import { getWorkout, workoutSets, listWorkouts } from '../services/db';
import { fmtMin, prettyDate } from '../util';
import { C } from '../theme';

const score = (s) => (s.weight_kg > 0 ? s.weight_kg * s.reps : s.reps);

export default function WorkoutDetail({ route }) {
  const [w, setW] = useState(null);
  const [byEx, setByEx] = useState([]);
  const [prevDate, setPrevDate] = useState(null);

  useEffect(() => {
    (async () => {
      const cur = await getWorkout(route.params.id);
      setW(cur);
      const sets = (await workoutSets(cur.id)).filter((s) => !/^[wcr]_/.test(s.slot));
      const all = await listWorkouts(400);
      const prev = all.find((x) => x.session_key === cur.session_key && x.started_at < cur.started_at && x.status === 'completed');
      const prevSets = prev ? await workoutSets(prev.id) : [];
      setPrevDate(prev?.date || null);
      const groups = {};
      sets.forEach((s) => { (groups[s.exercise_id] ||= { name: s.exercise_name, sets: [] }).sets.push(s); });
      setByEx(Object.entries(groups).map(([id, g]) => {
        const p = prevSets.filter((s) => s.exercise_id === id && s.completed);
        const best = Math.max(0, ...g.sets.filter((s) => s.completed).map(score));
        const pbest = p.length ? Math.max(...p.map(score)) : null;
        return { id, ...g, delta: pbest == null ? null : best - pbest };
      }));
    })();
  }, []);

  if (!w) return <Screen><Txt dim>Loading…</Txt></Screen>;
  return (
    <Screen>
      <H1>{w.session_name}</H1>
      <Txt dim style={{ marginBottom: 10 }}>{prettyDate(w.date)} · {fmtMin(w.duration_sec)} active · {fmtMin(w.rest_sec)} resting{w.difficulty ? ` · difficulty ${w.difficulty}/5` : ''}{w.energy ? ` · energy ${w.energy}/5` : ''}</Txt>
      {!!w.ai_feedback && <Card style={{ borderColor: C.accent }}><Txt small dim>COACH FEEDBACK</Txt><Txt>{w.ai_feedback}</Txt></Card>}
      {prevDate && <Txt dim small style={{ marginBottom: 8 }}>Compared with your previous {w.session_name} on {prettyDate(prevDate)}</Txt>}
      {byEx.map((g) => (
        <Card key={g.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2 style={{ marginBottom: 4, flex: 1 }}>{g.name}</H2>
            {g.delta != null && <Txt bold color={g.delta > 0 ? C.accent : g.delta < 0 ? C.warm : C.dim}>{g.delta > 0 ? '▲' : g.delta < 0 ? '▼' : '='} {Math.abs(g.delta)}</Txt>}
          </Row>
          {g.sets.map((s) => (
            <Txt key={s.id} dim small>Set {s.set_no}: {s.weight_kg ? `${s.weight_kg} kg × ` : ''}{s.reps}{s.unit === 'sec' ? 's' : ' reps'} (target {s.target_reps}){s.rpe ? ` · RPE ${s.rpe}` : ''}{s.completed ? '' : ' · partial'}</Txt>
          ))}
        </Card>
      ))}
    </Screen>
  );
}
