import React, { useState } from 'react';
import { Alert, Switch, View, Platform } from 'react-native';
import { Screen, H1, H2, Txt, Card, Btn, Chip, Wrap, Row, Field, Stepper } from '../components/ui';
import { useApp } from '../store';
import { DAY_NAMES, DAY_SHORT, parseTime, fmtTime12 } from '../util';
import { requestPermissions, testAlarm, hasNativeAlarm, openFullScreenSettings } from '../services/alarm';
import { speak } from '../services/voice';
import { aiConfigured, backupUpload, backupDownload, aiCoach } from '../services/ai';
import { exportAll, importAll } from '../services/db';
import { C } from '../theme';

const p2 = (n) => String(n).padStart(2, '0');

function TimePick({ value, onChange }) {
  const { h, m } = parseTime(value);
  const set = (nh, nm) => onChange(`${p2((nh + 24) % 24)}:${p2((nm + 60) % 60)}`);
  const Btn2 = ({ t, on }) => <Btn small kind="ghost" title={t} onPress={on} style={{ paddingHorizontal: 12, paddingVertical: 6 }} />;
  return (
    <Row style={{ gap: 4 }}>
      <Btn2 t="−" on={() => set(h - 1, m)} /><Txt bold style={{ width: 26, textAlign: 'center' }}>{p2(h)}</Txt><Btn2 t="+" on={() => set(h + 1, m)} />
      <Txt>:</Txt>
      <Btn2 t="−" on={() => set(h, m - 5)} /><Txt bold style={{ width: 26, textAlign: 'center' }}>{p2(m)}</Txt><Btn2 t="+" on={() => set(h, m + 5)} />
    </Row>
  );
}

export default function Settings() {
  const app = useApp();
  const { settings, profile, updateSettings, updateProfile } = app;
  const [busy, setBusy] = useState('');
  const alarms = settings.alarms || {};
  const setAlarm = (d, patch) => updateSettings({ alarms: { ...alarms, [d]: { ...(alarms[d] || { on: false, time: '06:30' }), ...patch } } });
  const applyAll = () => {
    const t = alarms[profile.days[0]]?.time || '06:30';
    const next = {}; for (let d = 0; d < 7; d++) next[d] = { ...(alarms[d] || {}), time: t, on: alarms[d]?.on ?? false };
    updateSettings({ alarms: next });
  };
  const toggleDay = (d) => {
    const days = profile.days.includes(d) ? profile.days.filter((x) => x !== d) : [...profile.days, d].sort();
    if (!days.length) return Alert.alert('Keep at least one training day.');
    updateProfile({ days });
    setAlarm(d, { on: days.includes(d) });
  };

  const perms = async () => {
    const p = await requestPermissions();
    if (!p.notifications) return Alert.alert('Notifications are off', 'Allow notifications for this app in Android settings, otherwise the alarm cannot ring.');
    if (!p.fullScreen) Alert.alert('Allow full-screen alarms', 'On Android 14+ you need to allow "full-screen notifications" so the alarm can wake your screen.', [{ text: 'Later' }, { text: 'Open settings', onPress: openFullScreenSettings }]);
    else Alert.alert('All set', 'Alarm permissions are in place.');
  };

  const run = async (name, fn) => { setBusy(name); try { await fn(); } catch (e) { Alert.alert('Failed', String(e?.message || e)); } setBusy(''); };

  return (
    <Screen>
      <H1>Settings</H1>

      <H2>⏰ Alarms</H2>
      <Card>
        <Txt dim small style={{ marginBottom: 8 }}>{hasNativeAlarm ? 'Using native Android alarm clock (works in Doze and after reboot).' : 'Native alarm module not installed in this build: using notification-based alarms. Build the dev client for the most reliable alarm.'}</Txt>
        {DAY_NAMES.map((n, d) => {
          const a = alarms[d] || { on: false, time: '06:30' };
          return (
            <View key={d} style={{ paddingVertical: 8, borderBottomWidth: d < 6 ? 1 : 0, borderBottomColor: C.border }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View>
                  <Txt bold>{n}</Txt>
                  <Txt dim small>{profile.days.includes(d) ? 'Training day' : 'Recovery day'}{a.on ? ` · ${fmtTime12(a.time)}` : ' · alarm off'}</Txt>
                </View>
                <Switch value={!!a.on} onValueChange={(v) => setAlarm(d, { on: v })} trackColor={{ true: C.accent, false: C.card2 }} />
              </Row>
              {a.on && <View style={{ marginTop: 6 }}><TimePick value={a.time} onChange={(t) => setAlarm(d, { time: t })} /></View>}
            </View>
          );
        })}
        <View style={{ height: 10 }} />
        <Row style={{ gap: 8 }}>
          <Btn kind="ghost" small title="Same time for all" onPress={applyAll} style={{ flex: 1 }} />
          <Btn kind="ghost" small title="Test (10 s)" onPress={async () => { const p = await requestPermissions(); if (p.notifications) { await testAlarm(10); Alert.alert('Test alarm in 10 seconds', 'Lock your phone to see how it behaves.'); } else perms(); }} style={{ flex: 1 }} />
        </Row>
        <View style={{ height: 8 }} />
        <Btn kind="ghost" small title="Check alarm permissions" onPress={perms} />
        <Txt dim small style={{ marginTop: 8 }}>Tip: on some phones (Xiaomi, Oppo, Vivo, Samsung) also set Battery → "Unrestricted" for this app.</Txt>
      </Card>

      <H2>Training days</H2>
      <Wrap style={{ marginBottom: 14 }}>{DAY_SHORT.map((d, i) => <Chip key={d} label={d} active={profile.days.includes(i)} onPress={() => toggleDay(i)} />)}</Wrap>
      <Wrap style={{ marginBottom: 14 }}>{[20, 30, 40, 50, 60].map((m) => <Chip key={m} label={`${m} min`} active={profile.durationMin === m} onPress={() => updateProfile({ durationMin: m })} />)}</Wrap>

      <H2>🏋️ Bar</H2>
      <Card>
        <Stepper label={profile.barAdjustable ? 'Weight in use' : 'Bar weight'} value={profile.barKg} onChange={(v) => updateProfile({ barKg: v })} min={2.5} max={80} step={2.5} unit=" kg" />
        <Txt dim small>Changing this updates your plan. Exercises you can't yet do safely with the bar stay bodyweight.</Txt>
      </Card>

      <H2>🎙 Coaching</H2>
      <Card>
        <Txt dim small style={{ marginBottom: 6 }}>Tone</Txt>
        <Wrap style={{ marginBottom: 12 }}>{[['friendly', 'Friendly'], ['drill', 'Drill coach'], ['calm', 'Calm']].map(([k, l]) => <Chip key={k} label={l} active={settings.tone === k} onPress={() => updateSettings({ tone: k })} />)}</Wrap>
        <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <Txt>Voice guidance</Txt>
          <Switch value={settings.voice} onValueChange={(v) => updateSettings({ voice: v })} trackColor={{ true: C.accent, false: C.card2 }} />
        </Row>
        <Stepper label="Voice speed" value={settings.voiceRate} onChange={(v) => updateSettings({ voiceRate: v })} min={0.6} max={1.3} step={0.05} />
        <Stepper label="Countdown before each set" value={settings.countdownSec} onChange={(v) => updateSettings({ countdownSec: v })} min={1} max={10} unit=" s" />
        <Stepper label="Snooze length" value={settings.snoozeMin || 10} onChange={(v) => updateSettings({ snoozeMin: v })} min={5} max={30} step={5} unit=" min" />
        <Btn kind="ghost" small title="Hear a sample" onPress={() => speak(`Good morning ${profile.name}! Today is your strength training day. Let's begin!`, { interrupt: true })} />
      </Card>

      <H2>☁️ AI coach & backup</H2>
      <Card>
        <Txt dim small style={{ marginBottom: 10 }}>The app never stores an AI key. Point it at your own proxy server (see /server in the project) which holds the key. Everything core works without it.</Txt>
        <Field label="Proxy URL" value={settings.proxyUrl} onChangeText={(v) => updateSettings({ proxyUrl: v.trim() })} placeholder="https://your-proxy.example.com" />
        <Field label="App token (shared secret with your proxy)" value={settings.proxyToken} onChangeText={(v) => updateSettings({ proxyToken: v.trim() })} secure />
        <Row style={{ gap: 8 }}>
          <Btn kind="ghost" small disabled={!!busy} title="Test AI" onPress={() => run('test', async () => { if (!(await aiConfigured())) throw new Error('Enter your proxy URL first.'); const t = await aiCoach('morning', { name: profile.name, goal: profile.goal, tone: settings.tone }); Alert.alert('AI coach says', t); })} style={{ flex: 1 }} />
          <Btn kind="ghost" small disabled={!!busy} title="Back up" onPress={() => run('up', async () => { await backupUpload(await exportAll()); Alert.alert('Backup saved'); })} style={{ flex: 1 }} />
          <Btn kind="ghost" small disabled={!!busy} title="Restore" onPress={() => Alert.alert('Restore backup?', 'This replaces everything on this phone with your last backup.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Restore', style: 'destructive', onPress: () => run('down', async () => { await importAll(await backupDownload()); await app.reloadAfterRestore(); Alert.alert('Restored'); }) }])} style={{ flex: 1 }} />
        </Row>
      </Card>

      <H2>Data</H2>
      <Btn kind="danger" title="Reset app & start over" onPress={() => Alert.alert('Erase everything?', 'All workouts, plans and settings on this phone will be deleted.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Erase', style: 'destructive', onPress: () => app.resetEverything() }])} />
      <Txt dim small style={{ marginTop: 14 }}>This app gives general fitness guidance and is not medical advice. Stop any exercise that causes sharp pain.</Txt>
    </Screen>
  );
}
