import { addDays, dateStr, parseDate, startOfWeek, clamp } from '../util';
import { isTrainingDay } from './schedule';

export function computeStats(workouts, profile, sched, now = new Date()) {
  const done = workouts.filter((w) => w.status === 'completed');
  const wk0 = dateStr(startOfWeek(now));
  const weekSec = done.filter((w) => w.date >= wk0).reduce((t, w) => t + (w.duration_sec || 0), 0);

  // completion over the last 28 days, never counting before the user started or skipped days
  const start = profile?.createdAt ? new Date(profile.createdAt) : addDays(now, -28);
  let scheduled = 0, completed = 0;
  for (let i = 0; i < 28; i++) {
    const d = addDays(now, -i);
    if (dateStr(d) < dateStr(start)) break;
    const ds = dateStr(d);
    const did = done.some((w) => w.date === ds);
    if (did) { completed++; scheduled++; }
    else if (i > 0 && isTrainingDay(d, profile, sched)) scheduled++;
  }
  const completionPct = scheduled ? clamp(Math.round((completed / scheduled) * 100), 0, 100) : 0;

  const weeks = [];
  for (let i = 5; i >= 0; i--) {
    const s = startOfWeek(addDays(now, -7 * i));
    const a = dateStr(s), b = dateStr(addDays(s, 6));
    const ws = done.filter((w) => w.date >= a && w.date <= b);
    weeks.push({
      label: `${s.getDate()}/${s.getMonth() + 1}`,
      count: ws.length, minutes: Math.round(ws.reduce((t, w) => t + (w.duration_sec || 0), 0) / 60),
    });
  }
  const lastDone = done[0]?.date;
  const daysSince = lastDone ? Math.round((parseDate(dateStr(now)) - parseDate(lastDone)) / 86400000) : null;
  return { total: done.length, weekSec, completionPct, weeks, daysSince };
}
