import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { Screen, H1, H2, Txt, Btn, Chip, Wrap, Field, Stepper, Card, Row, Bar } from '../components/ui';
import { useApp } from '../store';
import { GOALS } from '../engine/planner';
import { DAY_SHORT } from '../util';
import { requestPermissions } from '../services/alarm';
import { C } from '../theme';

const STEPS = ['Welcome', 'About you', 'Goal & level', 'Health', 'Schedule', 'Equipment', 'Your numbers', 'Review'];
const INJ = ['knee', 'back', 'shoulder', 'wrist', 'elbow', 'ankle', 'neck'];
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };

export default function Onboarding() {
  const { finishOnboarding } = useApp();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    name: '', age: '', heightCm: '', weightKg: '', goal: 'general', experience: 'beginner', level: 2,
    injuries: [], injuryNotes: '', days: [1, 3, 5], durationMin: 40,
    barAdjustable: false, barKg: 30, barAttachment: 'fixed', barNotes: '',
    maxPushups: 5, maxSquats: 15, barHinge: 0, barRow: 0, barPress: 0, barCurl: 0, tone: 'friendly',
  });
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const toggle = (k, v) => setF((o) => ({ ...o, [k]: o[k].includes(v) ? o[k].filter((x) => x !== v) : [...o[k], v] }));

  const validate = () => {
    if (step === 1) {
      const a = num(f.age), h = num(f.heightCm), w = num(f.weightKg);
      if (!(a >= 10 && a <= 90)) return 'Please enter a valid age (10 to 90).';
      if (!(h >= 100 && h <= 230)) return 'Please enter your height in cm (100 to 230).';
      if (!(w >= 30 && w <= 250)) return 'Please enter your weight in kg (30 to 250).';
    }
    if (step === 4 && f.days.length === 0) return 'Choose at least one training day.';
    return null;
  };
  const next = () => { const e = validate(); if (e) return Alert.alert('One moment', e); setStep(step + 1); };

  const finish = async () => {
    const profile = {
      name: f.name.trim() || 'Champ', age: num(f.age), heightCm: num(f.heightCm), weightKg: num(f.weightKg),
      goal: f.goal, experience: f.experience, level: f.level, injuries: f.injuries, injuryNotes: f.injuryNotes,
      days: [...f.days].sort(), durationMin: f.durationMin,
      barAdjustable: f.barAdjustable, barKg: f.barKg, barAttachment: f.barAttachment, barNotes: f.barNotes,
      maxPushups: f.maxPushups, maxSquats: f.maxSquats,
      barReps: { hinge: f.barHinge, row: f.barRow, press: f.barPress, curl: f.barCurl },
      tone: f.tone, createdAt: Date.now(),
    };
    try {
      await finishOnboarding(profile);
      const p = await requestPermissions();
      if (!p.notifications) Alert.alert('Alarms need notifications', 'Enable notifications for this app in Android settings so your workout alarm can ring.');
    } catch (e) { Alert.alert('Something went wrong', String(e?.message || e)); }
  };

  const advisory = num(f.age) < 16 || num(f.age) > 65 || f.injuries.length > 0;

  return (
    <Screen>
      <Bar pct={((step + 1) / STEPS.length) * 100} />
      <Txt dim small style={{ marginTop: 6, marginBottom: 14 }}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Txt>

      {step === 0 && (<>
        <H1>Meet your trainer 💪</H1>
        <Txt dim style={{ marginBottom: 16 }}>A few quick questions so I can build workouts around your body, your schedule and the equipment you actually own: a loaded bar and your bodyweight. No gym needed.</Txt>
        <Field label="What should I call you?" value={f.name} onChangeText={(v) => set('name', v)} placeholder="Your name" />
        <H2>Coaching style</H2>
        <Wrap>
          {[['friendly', 'Friendly'], ['drill', 'Drill coach'], ['calm', 'Calm']].map(([k, l]) => <Chip key={k} label={l} active={f.tone === k} onPress={() => set('tone', k)} />)}
        </Wrap>
      </>)}

      {step === 1 && (<>
        <H1>About you</H1>
        <Field label="Age" value={f.age} onChangeText={(v) => set('age', v)} keyboardType="numeric" suffix="years" />
        <Field label="Height" value={f.heightCm} onChangeText={(v) => set('heightCm', v)} keyboardType="numeric" suffix="cm" />
        <Field label="Current body weight" value={f.weightKg} onChangeText={(v) => set('weightKg', v)} keyboardType="numeric" suffix="kg" />
      </>)}

      {step === 2 && (<>
        <H1>Goal & experience</H1>
        <H2>Main goal</H2>
        <Wrap>{Object.entries(GOALS).map(([k, g]) => <Chip key={k} label={g.label} active={f.goal === k} onPress={() => set('goal', k)} />)}</Wrap>
        <H2>Workout experience</H2>
        <Wrap>{[['beginner', 'Beginner (< 6 months)'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced (2+ years)']].map(([k, l]) => <Chip key={k} label={l} active={f.experience === k} onPress={() => set('experience', k)} />)}</Wrap>
        <H2>Current fitness level</H2>
        <Wrap>{[[1, '1 · Out of shape'], [2, '2 · Below average'], [3, '3 · Average'], [4, '4 · Fit'], [5, '5 · Very fit']].map(([k, l]) => <Chip key={k} label={l} active={f.level === k} onPress={() => set('level', k)} />)}</Wrap>
      </>)}

      {step === 3 && (<>
        <H1>Injuries & limitations</H1>
        <Txt dim style={{ marginBottom: 10 }}>Tap anything that bothers you. I'll avoid exercises that load those areas.</Txt>
        <Wrap>{INJ.map((k) => <Chip key={k} label={k} active={f.injuries.includes(k)} onPress={() => toggle('injuries', k)} />)}</Wrap>
        <View style={{ height: 14 }} />
        <Field label="Anything else I should know? (optional)" value={f.injuryNotes} onChangeText={(v) => set('injuryNotes', v)} multiline placeholder="e.g. past surgery, asthma, high blood pressure" />
        {advisory && <Card style={{ borderColor: C.warm }}><Txt small>Because of your age or the limitations you listed, please check with a doctor before starting a new program. I'll keep things conservative.</Txt></Card>}
      </>)}

      {step === 4 && (<>
        <H1>Schedule</H1>
        <H2>Training days</H2>
        <Wrap>{DAY_SHORT.map((d, i) => <Chip key={d} label={d} active={f.days.includes(i)} onPress={() => toggle('days', i)} />)}</Wrap>
        <Txt dim small style={{ marginTop: 8 }}>Other days are recovery days. Alarms can be changed per day in Settings later.</Txt>
        <H2>Time per workout</H2>
        <Wrap>{[20, 30, 40, 50, 60].map((m) => <Chip key={m} label={`${m} min`} active={f.durationMin === m} onPress={() => set('durationMin', m)} />)}</Wrap>
      </>)}

      {step === 5 && (<>
        <H1>Your bar</H1>
        <Txt dim style={{ marginBottom: 12 }}>I'll only prescribe what you can do with this bar and your bodyweight, and I won't assume 30 kg suits every exercise.</Txt>
        <H2>Can the weight be changed?</H2>
        <Wrap>
          <Chip label="Fixed (can't change)" active={!f.barAdjustable} onPress={() => set('barAdjustable', false)} />
          <Chip label="Adjustable" active={f.barAdjustable} onPress={() => set('barAdjustable', true)} />
        </Wrap>
        <View style={{ height: 14 }} />
        <Stepper label={f.barAdjustable ? 'Weight you can use right now' : 'Total weight of the bar'} value={f.barKg} onChange={(v) => set('barKg', v)} min={2.5} max={80} step={2.5} unit=" kg" />
        <H2>How is the weight attached?</H2>
        <Wrap>{[['fixed', 'Welded / permanent'], ['concrete', 'Cement / sand filled'], ['collars', 'Plates with collars'], ['other', 'Other']].map(([k, l]) => <Chip key={k} label={l} active={f.barAttachment === k} onPress={() => set('barAttachment', k)} />)}</Wrap>
        <View style={{ height: 10 }} />
        <Field label="Notes (grip, thickness, anything loose?)" value={f.barNotes} onChangeText={(v) => set('barNotes', v)} multiline />
        {f.barAttachment === 'collars' && <Card style={{ borderColor: C.warm }}><Txt small>Always check collars are tight before every set.</Txt></Card>}
      </>)}

      {step === 6 && (<>
        <H1>Your current numbers</H1>
        <Txt dim style={{ marginBottom: 12 }}>Rough is fine. Give your comfortable maximum with good form (not to failure). Enter 0 if you can't do it or haven't tried.</Txt>
        <Stepper label="Max comfortable push-ups (floor, full)" value={f.maxPushups} onChange={(v) => set('maxPushups', v)} max={100} />
        <Stepper label="Max comfortable bodyweight squats" value={f.maxSquats} onChange={(v) => set('maxSquats', v)} max={150} />
        <H2>With the bar</H2>
        <Stepper label="Deadlifts (bar from the floor)" value={f.barHinge} onChange={(v) => set('barHinge', v)} max={50} />
        <Stepper label="Bent-over rows" value={f.barRow} onChange={(v) => set('barRow', v)} max={50} />
        <Stepper label="Overhead presses" value={f.barPress} onChange={(v) => set('barPress', v)} max={50} />
        <Stepper label="Curls" value={f.barCurl} onChange={(v) => set('barCurl', v)} max={50} />
        <Txt dim small>Anything under 5 reps means I'll use a bodyweight alternative for that movement until you're ready.</Txt>
      </>)}

      {step === 7 && (<>
        <H1>Ready, {f.name || 'champ'}?</H1>
        <Card>
          <Txt>Goal: <Txt bold>{GOALS[f.goal].label}</Txt></Txt>
          <Txt>Days: <Txt bold>{[...f.days].sort().map((d) => DAY_SHORT[d]).join(', ')}</Txt> · {f.durationMin} min</Txt>
          <Txt>Bar: <Txt bold>{f.barKg} kg {f.barAdjustable ? '(adjustable)' : '(fixed)'}</Txt></Txt>
          <Txt>Limitations: <Txt bold>{f.injuries.length ? f.injuries.join(', ') : 'none'}</Txt></Txt>
        </Card>
        <Txt dim>I'll build your plan, set default alarms on your training days (change them anytime), and ask for notification permission so the alarm can wake you.</Txt>
      </>)}

      <View style={{ height: 20 }} />
      <Row style={{ gap: 10 }}>
        {step > 0 && <Btn kind="ghost" title="Back" onPress={() => setStep(step - 1)} style={{ flex: 1 }} />}
        {step < STEPS.length - 1
          ? <Btn title="Next" onPress={next} style={{ flex: 2 }} />
          : <Btn title="Build my plan" onPress={finish} style={{ flex: 2 }} />}
      </Row>
    </Screen>
  );
}
