import React from 'react';
import { View } from 'react-native';
import { Screen, H1, H2, Txt, Card, Row, Chip, Wrap, Btn } from '../components/ui';
import { getExercise } from '../data/exercises';
import { C } from '../theme';

const List = ({ items, color }) => items.map((t, i) => (
  <Row key={i} style={{ alignItems: 'flex-start', marginBottom: 6 }}>
    <Txt color={color || C.accent} style={{ width: 22 }}>{color ? '•' : `${i + 1}.`}</Txt>
    <Txt style={{ flex: 1 }}>{t}</Txt>
  </Row>
));

export default function ExerciseDetail({ route, navigation }) {
  const { exId, item } = route.params;
  const ex = getExercise(exId);
  const easier = ex.easierId && getExercise(ex.easierId);
  const harder = ex.harderId && getExercise(ex.harderId);
  return (
    <Screen>
      <H1>{ex.name}</H1>
      <Wrap style={{ marginBottom: 12 }}>{ex.muscles.map((m) => <Chip key={m} label={m} active />)}</Wrap>

      {item && (
        <Card style={{ borderColor: C.accent }}>
          <Txt dim small>YOUR PRESCRIPTION</Txt>
          <Txt bold style={{ fontSize: 20 }}>{item.sets} sets × {item.reps}{item.unit === 'sec' ? ' seconds' : ' reps'}</Txt>
          <Txt dim>Rest {item.rest} seconds{item.kg ? ` · load: ${item.kg} kg` : ''}</Txt>
        </Card>
      )}
      {ex.bar && (
        <Card style={{ borderColor: C.warm }}>
          <Txt small>Uses your bar. The weight is never assumed to suit you: if form breaks, put the bar down and use the easier variation.</Txt>
        </Card>
      )}

      <H2>Technique</H2><Card><List items={ex.technique} /></Card>
      <H2>Common mistakes</H2><Card><List items={ex.mistakes} color={C.warm} /></Card>
      <H2>Safety</H2><Card><List items={ex.safety} color={C.danger} /></Card>

      <H2>Variations</H2>
      <Card>
        <Txt bold>Easier</Txt>
        <Txt dim style={{ marginBottom: 8 }}>{easier ? `${easier.name}. ` : ''}{ex.easierText}</Txt>
        {easier && <Btn small kind="ghost" title={`See ${easier.name}`} onPress={() => navigation.push('ExerciseDetail', { exId: easier.id })} />}
        <View style={{ height: 10 }} />
        <Txt bold>Harder</Txt>
        <Txt dim style={{ marginBottom: 8 }}>{harder ? `${harder.name}. ` : ''}{ex.harderText || 'Slow the lowering phase to 3 seconds or add a pause.'}</Txt>
        {harder && <Btn small kind="ghost" title={`See ${harder.name}`} onPress={() => navigation.push('ExerciseDetail', { exId: harder.id })} />}
      </Card>
    </Screen>
  );
}
