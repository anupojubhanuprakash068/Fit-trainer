import { addDays, dateStr } from '../util';
import { isTrainingDay, sessionIndexFor, nextTrainingDay } from './schedule';

export function todayInfo(plan, profile, sched, workouts, now = new Date()) {
  const ds = dateStr(now);
  const n = plan.sessions.length;
  const doneToday = workouts.some((w) => w.date === ds && w.status === 'completed');
  const isTraining = isTrainingDay(now, profile, sched);
  // before today's workout is done the pointer still points at today's session; after, at the next one
  const idx = isTraining ? (doneToday ? (sched.pointer + n - 1) % n : sessionIndexFor(now, now, profile, sched, n)) : null;
  const nt = nextTrainingDay(addDays(now, 1), profile, sched, n, true);
  let next = null;
  if (nt) next = { date: nt.date, session: plan.sessions[sessionIndexFor(nt.date, now, profile, sched, n)] };
  return { dateStr: ds, doneToday, isTraining, session: idx != null ? plan.sessions[idx] : null, sessionIdx: idx, next };
}
