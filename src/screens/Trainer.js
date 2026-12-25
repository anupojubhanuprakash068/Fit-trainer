import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { Btn, Txt, H2, Card, Row, Bar, Chip, Wrap, Stepper } from '../components/ui';
import { useApp } from '../store';
import { getExercise } from '../data/exercises';
import { speak, stopSpeaking } from '../services/voice';
import { startWorkout, logSet, progressUpdateWorkout, deleteWorkout } from '../services/db';
import { setRestLine, say as coachSay } from '../engine/coach';
import { dateStr, fmtClock } from '../util';
import { C } from '../theme';

const RPE = [[2, 'Easy'], [3, 'Good'], [4, 'Hard'], [5, 'Max']];

export default function Trainer({ route, navigation }) {
  useKeepAwake();
  const { plan, profile, settings, streak } = useApp();
  const session = plan.sessions[route.params.sessionIdx] ?? plan.sessions[0];
  const steps = useMemo(() => { const o = []; session.items.forEach((it, i) => { for (let s = 1; s <= it.sets; s++) o.push({ i, s }); }); return o; }, [session]);
  const firstMain = session.items.findIndex((i) => i.role === 'main');
  const tone = settings.tone;
  const cctx = { name: profile.name, goal: profile.goal, streak };

  const [ui, setUi] = useState({ phase: 'loading', stepIdx: 0, remaining: 0, restTotal: 0, count: 0, elapsed: 0, paused: false, reps: 0, rpe: 3, autoSave: 0, line: '' });
  const patch = (p) => setUi((u) => ({ ...u, ...p }));
  const R = useRef({ epoch: 0, paused: false, pausedAt: 0, timerEnd: 0, activeStart: 0, logDeadline: 0, workoutId: null, activeMs: 0, restMs: 0, lastTick: Date.now(), ended: false, said: new Set(), finished: false, leaving: false, interacted: false, stepIdx: 0, phase: 'loading', log: { reps: 0, rpe: 3 }, completed: 0 }).current;

  const cur = steps[ui.stepIdx];
  const item = cur && session.items[cur.i];
  const ex = item && getExercise(item.exId);
  const nextStep = steps[ui.stepIdx + 1];
  const nextItem = nextStep && session.items[nextStep.i];

  // ---------- helpers that respect pause + cancellation ----------
  const sleepActive = async (ms, my) => {
    let left = ms;
    while (left > 0) {
      if (R.epoch !== my) return false;
      await new Promise((r) => setTimeout(r, 100));
      if (!R.paused) left -= 100;
    }
    return R.epoch === my;
  };
  const say = async (text, my) => { await speak(text); return R.epoch === my; };
  const unitWord = (it) => (it.unit === 'sec' ? 'seconds' : 'reps');
  const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

  // ---------- state machine ----------
  const runStep = async (idx) => {
    if (idx >= steps.length) return finish(false);
    const my = ++R.epoch;
    R.stepIdx = idx; R.phase = 'intro'; R.ended = false; R.said.clear();
    const st = steps[idx]; const it = session.items[st.i]; const e = getExercise(it.exId);
    const first = st.s === 1;
    patch({ phase: 'intro', stepIdx: idx, reps: it.reps, rpe: 3, remaining: 0, line: '' });
    R.log = { reps: it.reps, rpe: 3 };
    stopSpeaking();
    let text = '';
    if (first) {
      const prev = idx > 0 ? session.items[steps[idx - 1].i] : null;
      if (idx === 0) text += `${hello()}, ${profile.name}! Today is ${session.name}. Let's start with a warm-up. `;
      else if (it.role === 'main' && prev?.role === 'warmup') text += 'Warm-up done. Time for the main work. ';
      else if (it.role === 'cooldown' && prev?.role === 'main') text += 'Great work! Now we cool down and stretch. ';
      const lead = it.role === 'main' ? (st.i === firstMain ? 'We are starting with' : 'Next up is') : '';
      if (it.role === 'main') {
        text += `${lead} ${it.name}. ${e.cue} Your target is ${it.sets} sets of ${it.reps} ${unitWord(it)}${it.kg ? `, with ${it.kg} kilograms` : ''}. Let's begin!`;
      } else text += `${it.name}. ${e.cue} ${it.reps} ${unitWord(it)}.`;
    } else {
      text = `Set ${st.s} of ${it.sets}. Target ${it.reps} ${unitWord(it)}. Let's go!`;
    }
    if (!(await say(text, my))) return;
    if (!(await sleepActive(first && it.role === 'main' ? 4000 : 1000, my))) return;
    runCountdown(my, it);
  };

  const runCountdown = async (my, it) => {
    R.phase = 'countdown'; patch({ phase: 'countdown' });
    const n = it.role === 'main' ? settings.countdownSec || 3 : 2;
    for (let c = n; c >= 1; c--) {
      patch({ count: c }); speak(String(c)); Haptics.selectionAsync().catch(() => {});
      if (!(await sleepActive(1000, my))) return;
    }
    speak('Go!'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    startActive(it);
  };

  const startActive = (it) => {
    R.phase = 'active'; R.ended = false; R.said.clear();
    const now = Date.now();
    if (it.unit === 'sec') { R.timerEnd = now + it.reps * 1000; patch({ phase: 'active', remaining: it.reps }); }
    else { R.activeStart = now; patch({ phase: 'active', elapsed: 0 }); }
  };

  const onSetDone = async (fromTimer) => {
    if (R.phase !== 'active') return;
    R.phase = 'log'; const my = ++R.epoch;
    const st = steps[R.stepIdx]; const it = session.items[st.i];
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (it.role !== 'main') {
      await logSet(R.workoutId, { slot: it.slot, exerciseId: it.exId, exerciseName: it.name, setNo: st.s, targetReps: it.reps, reps: it.reps, weightKg: 0, rpe: null, restSec: 0, completed: true, unit: it.unit });
      return startRest(R.stepIdx);
    }
    R.log = { reps: it.reps, rpe: 3 }; R.interacted = false; R.logDeadline = Date.now() + 12000;
    patch({ phase: 'log', reps: it.reps, rpe: 3, autoSave: 12 });
    speak(fromTimer ? 'Time! How did that feel?' : 'Nice. Log your reps.');
  };

  const saveLog = async (completed = true) => {
    if (R.phase !== 'log') return;
    R.phase = 'saving';
    const st = steps[R.stepIdx]; const it = session.items[st.i];
    try {
      await logSet(R.workoutId, { slot: it.slot, exerciseId: it.exId, exerciseName: it.name, setNo: st.s, targetReps: it.reps, reps: R.log.reps, weightKg: it.kg || 0, rpe: R.log.rpe, restSec: it.rest, completed, unit: it.unit });
    } catch (e) { Alert.alert('Could not save set', String(e?.message || e)); }
    if (completed) R.completed += 1;
    startRest(R.stepIdx, R.log.rpe, completed);
  };

  const startRest = (idx, rpe = 3, completed = true) => {
    const my = ++R.epoch;
    const st = steps[idx]; const it = session.items[st.i];
    const next = steps[idx + 1];
    if (!next) return finish(false);
    const restSec = it.role === 'main' ? it.rest : it.role === 'warmup' ? 8 : 5;
    R.phase = 'rest'; R.ended = false; R.said.clear(); R.restSec = restSec; R.timerEnd = Date.now() + restSec * 1000;
    const nIt = session.items[next.i];
    const line = completed ? setRestLine(st.s, it.sets, rpe, cctx, tone) : 'No worries, you gave it a real effort. Stopping at good form is smart training.';
    patch({ phase: 'rest', remaining: restSec, restTotal: restSec, line });
    if (it.role === 'main') {
      const upNext = next.i === st.i ? 'Your next set is coming up.' : `Next up: ${nIt.name}.`;
      speak(`${line} You completed set ${st.s} of ${it.sets}. Take ${restSec} seconds to recover. ${upNext}`);
    }
  };

  const goNext = () => runStep(R.stepIdx + 1);
  const skipRest = () => { if (R.phase === 'rest') goNext(); };
  const addRest = () => { R.timerEnd += 15000; patch({ remaining: ui.remaining + 15, restTotal: ui.restTotal + 15 }); };

  const skipExercise = () => {
    Alert.alert('Skip this exercise?', 'No problem, we\'ll move on to the next one.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Skip', onPress: () => {
        const nextIdx = steps.findIndex((s, i) => i > R.stepIdx && s.i !== steps[R.stepIdx].i);
        if (nextIdx < 0) finish(false); else runStep(nextIdx);
      } },
    ]);
  };

  const pause = () => { if (R.paused) return; R.paused = true; R.pausedAt = Date.now(); stopSpeaking(); patch({ paused: true }); };
  const resume = () => {
    const d = Date.now() - R.pausedAt;
    R.timerEnd += d; R.activeStart += d; R.logDeadline += d; R.lastTick = Date.now();
    R.paused = false; patch({ paused: false }); speak('Resuming. You\'ve got this.');
  };

  const finish = async (early) => {
    if (R.finished) return;
    R.finished = true; R.epoch++; stopSpeaking();
    if (early && R.completed === 0) { try { await deleteWorkout(R.workoutId); } catch {} R.leaving = true; navigation.goBack(); return; }
    try {
      await progressUpdateWorkout(R.workoutId, { status: early ? 'partial' : 'completed', durationSec: Math.round(R.activeMs / 1000), restSec: Math.round(R.restMs / 1000) });
    } catch (e) { Alert.alert('Could not save workout', String(e?.message || e)); }
    const planned = {}; session.items.forEach((it) => { if (it.role === 'main') planned[it.slot] = it.sets; });
    speak(coachSay('finish', cctx, tone));
    R.leaving = true;
    navigation.replace('Complete', { workoutId: R.workoutId, sessionIdx: route.params.sessionIdx, early, planned });
  };

  const stopWorkout = () => {
    pause();
    Alert.alert('End workout?', R.completed ? 'Your completed sets will be saved.' : 'Nothing has been logged yet, so nothing will be saved.', [
      { text: 'Keep going', style: 'cancel', onPress: resume },
      { text: 'End workout', style: 'destructive', onPress: () => finish(true) },
    ]);
  };

  // ---------- lifecycle ----------
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        R.workoutId = await startWorkout({ date: dateStr(), sessionKey: session.key, sessionName: session.name });
        if (alive) runStep(0);
      } catch (e) { Alert.alert('Could not start', String(e?.message || e)); navigation.goBack(); }
    })();
    const sub = navigation.addListener('beforeRemove', (e) => {
      if (R.leaving || R.finished) return;
      e.preventDefault(); stopWorkout();
    });
    const id = setInterval(() => {
      const now = Date.now(); const dt = now - R.lastTick; R.lastTick = now;
      if (R.paused || R.phase === 'loading') return;
      R.activeMs += dt; if (R.phase === 'rest') R.restMs += dt;
      const item = session.items[steps[R.stepIdx]?.i];
      if (R.phase === 'active' && item) {
        if (item.unit === 'sec') {
          const rem = Math.max(0, Math.ceil((R.timerEnd - now) / 1000));
          setUi((u) => (u.remaining === rem ? u : { ...u, remaining: rem }));
          const key = `a${R.stepIdx}`;
          if (item.reps >= 30 && rem === Math.floor(item.reps / 2) && !R.said.has(key + 'h')) { R.said.add(key + 'h'); speak('Halfway there. Stay strong.'); }
          if (rem === 5 && item.reps > 10 && !R.said.has(key + 'f')) { R.said.add(key + 'f'); speak('Five seconds.'); }
          if (rem <= 0 && !R.ended) { R.ended = true; onSetDone(true); }
        } else setUi((u) => ({ ...u, elapsed: Math.floor((now - R.activeStart) / 1000) }));
      } else if (R.phase === 'rest') {
        const rem = Math.max(0, Math.ceil((R.timerEnd - now) / 1000));
        setUi((u) => (u.remaining === rem ? u : { ...u, remaining: rem }));
        if (rem === 10 && !R.said.has('r10')) { R.said.add('r10'); if (R.restSec >= 25) speak('Ten seconds.'); }
        if (rem <= 0 && !R.ended) { R.ended = true; goNext(); }
      } else if (R.phase === 'log' && !R.interacted) {
        const rem = Math.max(0, Math.ceil((R.logDeadline - now) / 1000));
        setUi((u) => (u.autoSave === rem ? u : { ...u, autoSave: rem }));
        if (rem <= 0) saveLog(true);
      }
    }, 250);
    return () => { alive = false; clearInterval(id); sub(); R.epoch++; stopSpeaking(); };
  }, []);

  const touchLog = (p) => { R.interacted = true; R.log = { ...R.log, ...p }; patch({ ...p, autoSave: 0 }); };
  const startNow = () => { if (R.phase !== 'intro') return; stopSpeaking(); const my = ++R.epoch; runCountdown(my, item); };

  // ---------- render ----------
  const showItem = ui.phase === 'rest' && nextItem ? nextItem : item;
  const showEx = showItem && getExercise(showItem.exId);
  const prog = steps.length ? (ui.stepIdx / steps.length) * 100 : 0;
  const timed = item?.unit === 'sec';

  return (
    <SafeAreaView style={st.wrap}>
      <View style={{ padding: 18, flex: 1 }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <Txt dim small>{session.name}</Txt>
          <Txt dim small>{item ? `${item.role === 'main' ? 'Exercise' : item.role === 'warmup' ? 'Warm-up' : 'Cool-down'} · set ${cur.s}/${item.sets}` : ''}</Txt>
        </Row>
        <Bar pct={prog} />

        {!!item && (
          <View style={{ marginTop: 18 }}>
            <Txt dim small>{ui.phase === 'rest' ? 'UP NEXT' : 'NOW'}</Txt>
            <Text style={st.name}>{showItem.name}</Text>
            <Txt dim>{showEx.muscles.join(' · ')} · {showItem.sets} × {showItem.reps}{showItem.unit === 'sec' ? 's' : ''}{showItem.kg ? ` · ${showItem.kg} kg` : ''}</Txt>
          </View>
        )}

        <View style={st.center}>
          {ui.phase === 'intro' && (<>
            <Txt center dim style={{ marginBottom: 10 }}>{ex?.cue}</Txt>
            <Text style={st.huge}>Get ready</Text>
            <Btn title="Start now" onPress={startNow} style={{ marginTop: 18, alignSelf: 'stretch' }} />
          </>)}
          {ui.phase === 'countdown' && <Text style={[st.huge, { fontSize: 140, color: C.accent }]}>{ui.count}</Text>}
          {ui.phase === 'active' && (timed ? (<>
            <Text style={[st.huge, { color: C.accent }]}>{fmtClock(ui.remaining)}</Text>
            <Txt dim>Hold with control</Txt>
          </>) : (<>
            <Text style={[st.huge, { fontSize: 64 }]}>{item.reps} reps</Text>
            <Txt dim style={{ marginBottom: 6 }}>{ex.cue}</Txt>
            <Txt color={C.accent} style={{ fontSize: 22 }}>{fmtClock(ui.elapsed)}</Txt>
            <Btn title="Set done ✓" onPress={() => onSetDone(false)} style={{ marginTop: 20, alignSelf: 'stretch', paddingVertical: 20 }} />
          </>))}
          {ui.phase === 'log' && (
            <View style={{ alignSelf: 'stretch' }}>
              <H2 style={{ textAlign: 'center' }}>Set complete 💪</H2>
              <Stepper label={timed ? 'Seconds you held' : 'Reps you did'} value={ui.reps} onChange={(v) => touchLog({ reps: v })} min={0} max={200} />
              <Txt dim small style={{ marginBottom: 6 }}>How did it feel?</Txt>
              <Wrap style={{ marginBottom: 14 }}>{RPE.map(([v, l]) => <Chip key={v} label={l} active={ui.rpe === v} onPress={() => touchLog({ rpe: v })} />)}</Wrap>
              <Btn title="Save set" onPress={() => saveLog(true)} />
              <View style={{ height: 8 }} />
              <Btn kind="ghost" small title="Couldn't finish the set" onPress={() => saveLog(false)} />
              {ui.autoSave > 0 && <Txt dim small center style={{ marginTop: 8 }}>Auto-saving as shown in {ui.autoSave}s</Txt>}
            </View>
          )}
          {ui.phase === 'rest' && (<>
            <Txt dim>REST</Txt>
            <Text style={[st.huge, { color: C.info }]}>{fmtClock(ui.remaining)}</Text>
            <View style={{ alignSelf: 'stretch', marginVertical: 12 }}><Bar pct={ui.restTotal ? (1 - ui.remaining / ui.restTotal) * 100 : 0} color={C.info} /></View>
            {!!ui.line && <Txt center style={{ marginBottom: 12 }}>{ui.line}</Txt>}
            <Row style={{ gap: 10, alignSelf: 'stretch' }}>
              <Btn kind="ghost" title="+15 s" onPress={addRest} style={{ flex: 1 }} />
              <Btn title="Skip rest" onPress={skipRest} style={{ flex: 1 }} />
            </Row>
          </>)}
          {ui.phase === 'loading' && <Txt dim>Preparing your workout…</Txt>}
        </View>

        <Row style={{ gap: 8 }}>
          <Btn kind="ghost" small title="⏸ Pause" onPress={pause} style={{ flex: 1 }} />
          <Btn kind="ghost" small title="⏭ Skip" onPress={skipExercise} style={{ flex: 1 }} />
          <Btn kind="danger" small title="■ Stop" onPress={stopWorkout} style={{ flex: 1 }} />
        </Row>
      </View>

      {ui.paused && (
        <View style={st.overlay}>
          <Text style={st.huge}>Paused</Text>
          <Txt dim style={{ marginBottom: 20 }}>Take your time.</Txt>
          <Btn title="Resume" onPress={resume} style={{ alignSelf: 'stretch', marginHorizontal: 30 }} />
          <View style={{ height: 10 }} />
          <Btn kind="danger" title="End workout" onPress={stopWorkout} style={{ alignSelf: 'stretch', marginHorizontal: 30 }} />
        </View>
      )}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  name: { color: C.text, fontSize: 30, fontWeight: '800', marginVertical: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  huge: { color: C.text, fontSize: 72, fontWeight: '800' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: '#0B0F14F2', alignItems: 'center', justifyContent: 'center' },
});
