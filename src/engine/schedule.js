import { addDays, dateStr, daysBetween } from '../util';

// sched = { skipped: ['YYYY-MM-DD'], extra: ['YYYY-MM-DD'], pointer: next session index, doneDate: last day a session finished }
export const emptySched = () => ({ skipped: [], extra: [], pointer: 0, doneDate: null });

export function isTrainingDay(date, profile, sched) {
  const s = dateStr(date);
  if (sched.extra.includes(s)) return true;
  if (sched.skipped.includes(s)) return false;
  return (profile.days || []).includes(date.getDay());
}

// which session index is scheduled on `date` (training days count forward from today)
export function sessionIndexFor(date, today, profile, sched, nSessions) {
  const diff = daysBetween(today, date);
  if (diff < 0) return null;
  let n = 0;
  const todayConsumed = sched.doneDate === dateStr(today); // today's session already finished -> pointer advanced
  for (let i = todayConsumed ? 1 : 0; i < diff; i++) if (isTrainingDay(addDays(today, i), profile, sched)) n++;
  return (sched.pointer + n) % nSessions;
}

export function upcomingDays(count, profile, sched, nSessions, today = new Date()) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const d = addDays(today, i);
    const train = isTrainingDay(d, profile, sched);
    out.push({ date: d, dateStr: dateStr(d), train, sessionIdx: train ? sessionIndexFor(d, today, profile, sched, nSessions) : null });
  }
  return out;
}

export function nextTrainingDay(from, profile, sched, nSessions, includeToday = true) {
  for (let i = includeToday ? 0 : 1; i < 21; i++) {
    const d = addDays(from, i);
    if (isTrainingDay(d, profile, sched)) return { date: d, sessionIdx: sessionIndexFor(d, from, profile, sched, nSessions) };
  }
  return null;
}

// Guilt-free skip: remove the day, optionally add another.
export function skipDay(sched, day, moveTo = null) {
  const s = { ...sched, skipped: [...new Set([...sched.skipped, day])], extra: sched.extra.filter((d) => d !== day) };
  if (moveTo) s.extra = [...new Set([...s.extra, moveTo])];
  return s;
}

export function computeStreak(workouts, profile, sched, today = new Date()) {
  const done = new Set(workouts.filter((w) => w.status === 'completed').map((w) => w.date));
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const d = addDays(today, -i);
    const s = dateStr(d);
    if (done.has(s)) streak++;
    else if (i === 0) continue; // today still open
    else if (isTrainingDay(d, profile, sched)) break; // a planned day was missed
    // else: rest day, streak continues
  }
  return streak;
}

export const completeSession = (sched, day, nSessions) => ({ ...sched, pointer: (sched.pointer + 1) % nSessions, doneDate: day });
