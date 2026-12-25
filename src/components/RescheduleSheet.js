import React from 'react';
import { Modal, View, TouchableOpacity } from 'react-native';
import { Btn, H2, Txt, Card } from './ui';
import { C } from '../theme';
import { addDays, dateStr, prettyDate } from '../util';
import { isTrainingDay, skipDay } from '../engine/schedule';
import { useApp } from '../store';

// Guilt-free rescheduling: skipping never counts against you.
export default function RescheduleSheet({ visible, onClose, onDone }) {
  const { profile, sched, setSched } = useApp();
  const today = new Date();
  const opts = [];
  for (let i = 1; i <= 6; i++) {
    const d = addDays(today, i);
    if (!isTrainingDay(d, profile, sched)) opts.push(d);
  }
  const choose = async (moveTo) => {
    await setSched(skipDay(sched, dateStr(today), moveTo ? dateStr(moveTo) : null));
    onDone?.(moveTo);
    onClose();
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000A', justifyContent: 'flex-end' }}>
        <Card style={{ margin: 0, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: 28 }}>
          <H2>No problem. Let's find a better time.</H2>
          <Txt dim style={{ marginBottom: 12 }}>Rest is part of training. Pick what suits you. Nothing here counts against you.</Txt>
          {opts.slice(0, 4).map((d) => (
            <Btn key={d.toISOString()} kind="ghost" small title={`Move it to ${prettyDate(dateStr(d))}`} onPress={() => choose(d)} style={{ marginBottom: 8 }} />
          ))}
          <Btn kind="ghost" small title="Just rest today. Pick up at the next scheduled day" onPress={() => choose(null)} style={{ marginBottom: 8 }} />
          <TouchableOpacity onPress={onClose} style={{ alignItems: 'center', padding: 10 }}><Txt color={C.dim}>Cancel</Txt></TouchableOpacity>
        </Card>
      </View>
    </Modal>
  );
}
