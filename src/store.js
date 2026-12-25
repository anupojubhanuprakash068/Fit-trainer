import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { initDb, kvGet, kvSet, listWorkouts } from './services/db';
import { buildPlan } from './engine/planner';
import { emptySched, computeStreak } from './engine/schedule';
import { scheduleAll, setupNotifications } from './services/alarm';
import { configureVoice } from './services/voice';
import { aiCoach } from './services/ai';

export const DEFAULT_SETTINGS = { voice: true, voiceRate: 0.95, tone: 'friendly', countdownSec: 3, alarms: {}, proxyUrl: '', proxyToken: '', snoozeMin: 10 };
export const defaultAlarms = (days, time = '06:30') => {
  const a = {};
  for (let d = 0; d < 7; d++) a[d] = { on: (days || []).includes(d), time };
  return a;
};

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [st, setSt] = useState({ ready: false, error: null, profile: null, plan: null, progress: {}, sched: emptySched(), settings: DEFAULT_SETTINGS, planNotes: '', workouts: [] });
  const ref = useRef(st);
  ref.current = st;

  const put = useCallback(async (patch) => {
    for (const [k, v] of Object.entries(patch)) await kvSet(k, v);
    setSt((s) => ({ ...s, ...patch }));
  }, []);

  const syncAlarms = useCallback(async (alarms) => {
    try { await scheduleAll(alarms, 'Time to train 💪', 'Your trainer is ready. Tap to start.'); } catch (e) { console.warn('alarm sync failed', e); }
  }, []);

  const refreshWorkouts = useCallback(async () => {
    const workouts = await listWorkouts(400);
    setSt((s) => ({ ...s, workouts }));
    return workouts;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await initDb();
        await setupNotifications().catch(() => {});
        const profile = await kvGet('profile');
        const settings = { ...DEFAULT_SETTINGS, ...(await kvGet('settings', {})) };
        const progress = await kvGet('progress', {});
        const sched = await kvGet('sched', emptySched());
        const planNotes = await kvGet('planNotes', '');
        let plan = await kvGet('plan');
        if (profile && !plan) plan = buildPlan(profile, progress);
        configureVoice(settings);
        const workouts = await listWorkouts(400);
        setSt({ ready: true, error: null, profile, plan, progress, sched, settings, planNotes, workouts });
        if (profile) syncAlarms(settings.alarms); // keeps next-week alarms armed
      } catch (e) {
        setSt((s) => ({ ...s, ready: true, error: String(e?.message || e) }));
      }
    })();
  }, [syncAlarms]);

  const api = useMemo(() => ({
    refreshWorkouts,
    async finishOnboarding(profile) {
      const progress = {};
      const plan = buildPlan(profile, progress);
      const alarms = defaultAlarms(profile.days);
      const settings = { ...ref.current.settings, alarms, tone: profile.tone || ref.current.settings.tone };
      configureVoice(settings);
      await put({ profile, plan, progress, sched: emptySched(), settings, planNotes: '' });
      syncAlarms(alarms);
      // optional AI explanation; plan itself is deterministic so it works offline
      aiCoach('plan_notes', { profile, plan: summarisePlan(plan) }).then((t) => put({ planNotes: t })).catch(() => {});
    },
    async updateSettings(patch) {
      const settings = { ...ref.current.settings, ...patch };
      configureVoice(settings);
      await put({ settings });
      if (patch.alarms) await syncAlarms(settings.alarms);
    },
    async updateProfile(patch, rebuild = true) {
      const profile = { ...ref.current.profile, ...patch };
      const plan = rebuild ? buildPlan(profile, ref.current.progress) : ref.current.plan;
      await put({ profile, plan });
    },
    async applyAdaptation({ profile, progress }) {
      await put({ profile, progress, plan: buildPlan(profile, progress) });
    },
    async setProgress(progress) { await put({ progress, plan: buildPlan(ref.current.profile, progress) }); },
    async setSched(sched) { await put({ sched }); },
    async regenerate() { await put({ plan: buildPlan(ref.current.profile, ref.current.progress) }); },
    async resetEverything() {
      const { resetAll } = require('./services/db');
      await resetAll();
      await syncAlarms({});
      setSt((s) => ({ ...s, profile: null, plan: null, progress: {}, sched: emptySched(), settings: DEFAULT_SETTINGS, planNotes: '', workouts: [] }));
    },
    async reloadAfterRestore() {
      const profile = await kvGet('profile');
      const settings = { ...DEFAULT_SETTINGS, ...(await kvGet('settings', {})) };
      const progress = await kvGet('progress', {});
      const sched = await kvGet('sched', emptySched());
      const plan = (await kvGet('plan')) || (profile ? buildPlan(profile, progress) : null);
      const workouts = await listWorkouts(400);
      setSt((s) => ({ ...s, profile, settings, progress, sched, plan, workouts }));
      syncAlarms(settings.alarms);
    },
  }), [put, refreshWorkouts, syncAlarms]);

  const streak = useMemo(() => (st.profile ? computeStreak(st.workouts, st.profile, st.sched) : 0), [st.workouts, st.profile, st.sched]);
  return <Ctx.Provider value={{ ...st, streak, ...api }}>{children}</Ctx.Provider>;
}

export function summarisePlan(plan) {
  return plan.sessions.map((s) => ({ name: s.name, estMin: s.estMin, exercises: s.items.filter((i) => i.role === 'main').map((i) => `${i.name} ${i.sets}x${i.reps}${i.unit === 'sec' ? 's' : ''}${i.kg ? ` @${i.kg}kg` : ''}`) }));
}
