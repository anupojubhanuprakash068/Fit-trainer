export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const p2 = (n) => String(n).padStart(2, '0');

export const dateStr = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
export const daysBetween = (a, b) => Math.round((parseDate(dateStr(b)) - parseDate(dateStr(a))) / 86400000);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const fmtClock = (sec) => `${Math.floor(sec / 60)}:${p2(Math.floor(sec % 60))}`;
export const fmtMin = (sec) => `${Math.round(sec / 60)} min`;
export const parseTime = (s) => { const [h, m] = (s || '06:30').split(':').map(Number); return { h: h || 0, m: m || 0 }; };
export const fmtTime12 = (s) => { const { h, m } = parseTime(s); return `${((h + 11) % 12) + 1}:${p2(m)} ${h < 12 ? 'AM' : 'PM'}`; };
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const startOfWeek = (d = new Date()) => addDays(d, -((d.getDay() + 6) % 7)); // Monday
export const prettyDate = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

// next occurrence (ms) of weekday (0=Sun) at HH:MM strictly after `now`
export function nextOccurrence(weekday, time, now = new Date()) {
  const { h, m } = parseTime(time);
  for (let i = 0; i < 8; i++) {
    const d = addDays(now, i);
    if (d.getDay() !== weekday) continue;
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0);
    if (t.getTime() > now.getTime() + 1000) return t.getTime();
  }
  return null;
}
