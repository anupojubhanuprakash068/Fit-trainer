import { EXERCISES, LADDERS, BAR_GATE, WARMUPS, COOLDOWNS, getExercise } from '../data/exercises';
import { clamp } from '../util';

export const GOALS = {
  strength: { label: 'Strength', reps: [5, 8], sets: 4, rest: 90 },
  muscle: { label: 'Muscle gain', reps: [8, 12], sets: 3, rest: 75 },
  fatloss: { label: 'Fat loss', reps: [12, 15], sets: 3, rest: 40 },
  endurance: { label: 'Endurance', reps: [15, 25], sets: 3, rest: 30 },
  general: { label: 'General fitness', reps: [10, 12], sets: 3, rest: 60 },
};

// ---- templates -----------------------------------------------------------
const S = (k, o = {}) => ({ k, ...o });
export const TEMPLATES = {
  fullA: { name: 'Full Body A', focus: 'full', slots: [S('squat'), S('push'), S('hinge'), S('row'), S('core1'), S('cardio', { goals: ['fatloss', 'endurance'] })] },
  fullB: { name: 'Full Body B', focus: 'full', slots: [S('lunge'), S('vpress'), S('bridge'), S('row'), S('tri'), S('core2'), S('cardio', { goals: ['fatloss', 'endurance'] })] },
  upper: { name: 'Upper Body', focus: 'upper', slots: [S('push'), S('row'), S('vpress'), S('curl'), S('tri'), S('core1')] },
  lower: { name: 'Lower Body', focus: 'lower', slots: [S('squat'), S('hinge'), S('lunge'), S('bridge'), S('calf'), S('core2')] },
  pushD: { name: 'Push Day', focus: 'upper', slots: [S('push'), S('vpress'), S('tri'), S('core1'), S('cardio', { goals: ['fatloss', 'endurance'] })] },
  pullD: { name: 'Pull Day', focus: 'full', slots: [S('row'), S('hinge'), S('curl'), S('bridge'), S('core2')] },
  legsD: { name: 'Leg Day', focus: 'lower', slots: [S('squat'), S('lunge'), S('hinge'), S('bridge'), S('calf'), S('core1')] },
  recovery: { name: 'Active Recovery', focus: 'recovery', recovery: true, slots: [] },
};

export function templatesForDays(n) {
  if (n <= 3) return ['fullA', 'fullB'];
  if (n === 4) return ['upper', 'lower'];
  if (n === 5) return ['pushD', 'pullD', 'legsD'];
  return ['pushD', 'pullD', 'legsD', 'recovery'];
}

// ---- eligibility ----------------------------------------------------------
export function barGateOk(profile, exId) {
  const ex = getExercise(exId);
  if (!ex.bar) return true;
  const r = profile.barReps || {};
  const gate = BAR_GATE[exId];
  const hingeOk = (r.hinge || 0) >= 5;
  switch (gate) {
    case 'hinge': return hingeOk;
    case 'squat': return hingeOk && (profile.maxSquats || 0) >= 15;
    case 'press': return (r.press || 0) >= 5;
    case 'row': return (r.row || 0) >= 5;
    case 'curl': return (r.curl || 0) >= 5;
    default: return false;
  }
}
export function injuryBlocked(profile, exId) {
  const inj = profile.injuries || [];
  return getExercise(exId).avoid.some((a) => inj.includes(a));
}
export const rungOk = (profile, key, i) => {
  const id = LADDERS[key][i];
  return !!id && barGateOk(profile, id) && !injuryBlocked(profile, id);
};
// nearest allowed rung at/below `i`, else nearest above, else -1
export function nearestRung(profile, key, i) {
  const n = LADDERS[key].length;
  for (let j = Math.min(i, n - 1); j >= 0; j--) if (rungOk(profile, key, j)) return j;
  for (let j = i + 1; j < n; j++) if (rungOk(profile, key, j)) return j;
  return -1;
}

function startRung(profile, key) {
  const exp = { beginner: 0, intermediate: 1, advanced: 2 }[profile.experience] ?? 0;
  const byThreshold = (v, th) => th.filter((t) => v >= t).length;
  let i;
  if (key === 'push') i = byThreshold(profile.maxPushups || 0, [3, 8, 20, 30]);
  else if (key === 'squat') i = byThreshold(profile.maxSquats || 0, [8, 25, 40]);
  else i = exp;
  // someone who reports 6+ comfortable bar reps for a movement starts on the bar version
  const gate = { row: 'row', hinge: 'hinge', vpress: 'press', curl: 'curl' }[key];
  if (gate && (profile.barReps?.[gate] || 0) >= 6) {
    const barIdx = LADDERS[key].findIndex((id) => getExercise(id).bar);
    if (barIdx >= 0 && rungOk(profile, key, barIdx) && barIdx - i <= 1) i = barIdx;
  }
  return nearestRung(profile, key, Math.min(i, LADDERS[key].length - 1));
}

export function baseSets(profile) {
  const g = GOALS[profile.goal] || GOALS.general;
  return profile.experience === 'beginner' ? Math.max(2, g.sets - 1) : g.sets;
}
export function repRange(profile, exId) {
  const ex = getExercise(exId);
  if (ex.unit === 'sec') return [20, 60];
  const g = GOALS[profile.goal] || GOALS.general;
  return ex.bar ? [Math.max(5, g.reps[0]), Math.max(g.reps[1], 8)] : g.reps;
}

function initialEntry(profile, key) {
  const rung = startRung(profile, key);
  if (rung < 0) return null;
  const exId = LADDERS[key][rung];
  const ex = getExercise(exId);
  const [lo, hi] = repRange(profile, exId);
  let reps = lo;
  if (ex.unit === 'sec') reps = profile.experience === 'beginner' ? 20 : 30;
  else if (key === 'push' && profile.maxPushups) reps = clamp(Math.round(profile.maxPushups * 0.6), lo, hi);
  else if (key === 'squat' && !ex.bar && profile.maxSquats) reps = clamp(Math.round(profile.maxSquats * 0.5), lo, hi);
  else if (ex.bar) {
    const gate = BAR_GATE[exId];
    const m = gate === 'squat' ? profile.barReps?.hinge : profile.barReps?.[gate];
    if (m) reps = clamp(Math.round(m * 0.6), lo, hi);
  }
  return { rung, sets: baseSets(profile), reps, kg: ex.bar ? profile.barKg || 0 : 0, streak: 0 };
}

export function getEntry(profile, progress, key) {
  let e = progress?.[key];
  if (e && !rungOk(profile, key, e.rung)) {
    const r = nearestRung(profile, key, e.rung);
    if (r < 0) return null;
    const [lo] = repRange(profile, LADDERS[key][r]);
    e = { ...e, rung: r, reps: lo, streak: 0 };
  }
  return e || initialEntry(profile, key);
}

// ---- session builder ------------------------------------------------------
const workSec = (item) => (item.unit === 'sec' ? item.reps : item.reps * 3.5 + 10);
export const estimateSeconds = (session) =>
  session.items.reduce((t, it) => t + it.sets * (workSec(it) + it.rest) - it.rest, 0);

function mkItem(slot, role, exId, sets, reps, rest, kg = 0) {
  const ex = getExercise(exId);
  return { slot, role, exId, name: ex.name, unit: ex.unit, sets, reps, rest, kg };
}

export function buildSession(profile, progress, tplKey, idx) {
  const tpl = TEMPLATES[tplKey];
  const g = GOALS[profile.goal] || GOALS.general;
  const dur = profile.durationMin || 40;
  const nWarm = dur >= 40 ? 4 : 3;
  const warmIds = WARMUPS[tpl.focus].slice(0, nWarm);
  const coolIds = COOLDOWNS[tpl.focus].slice(0, dur >= 40 ? 4 : 3).filter((id) => !injuryBlocked(profile, id));
  const warmup = warmIds.filter((id) => !injuryBlocked(profile, id)).map((id) =>
    mkItem(`w_${id}`, 'warmup', id, 1, getExercise(id).unit === 'sec' ? 30 : 8, 8));
  const cooldown = coolIds.map((id) => mkItem(`c_${id}`, 'cooldown', id, 1, 30, 5));

  let main = [];
  if (tpl.recovery) {
    main = ['cat_cow', 'hip_circles', 'leg_swings', 'arm_circles'].filter((id) => !injuryBlocked(profile, id))
      .map((id) => mkItem(`r_${id}`, 'main', id, 2, getExercise(id).unit === 'sec' ? 40 : 10, 15));
  } else {
    for (const s of tpl.slots) {
      if (s.goals && !s.goals.includes(profile.goal)) continue;
      const e = getEntry(profile, progress, s.k);
      if (!e) continue;
      const exId = LADDERS[s.k][e.rung];
      const ex = getExercise(exId);
      const timed = ex.unit === 'sec';
      const rest = timed ? Math.min(g.rest, 40) : ex.bar ? g.rest + 15 : g.rest;
      main.push(mkItem(s.k, 'main', exId, e.sets, e.reps, rest, e.kg || 0));
    }
    // fit the time budget (keep at least 3 exercises)
    const budget = Math.max(10, dur - 1.0 * (warmup.length + cooldown.length) * 0.8) * 60;
    const total = () => main.reduce((t, it) => t + it.sets * (workSec(it) + it.rest), 0);
    while (main.length > 3 && total() > budget) main.pop();
    while (total() > budget && main.some((m) => m.sets > 2)) {
      const m = [...main].reverse().find((x) => x.sets > 2);
      m.sets -= 1;
    }
  }
  const session = { key: `S${idx}`, tpl: tplKey, name: tpl.name, focus: tpl.focus, items: [...warmup, ...main, ...cooldown] };
  session.estMin = Math.round((estimateSeconds(session) + 30 * session.items.length) / 60);
  return session;
}

export function buildPlan(profile, progress = {}) {
  const tpls = templatesForDays((profile.days || []).length || 3);
  return {
    createdAt: Date.now(),
    goal: profile.goal,
    sessions: tpls.map((t, i) => buildSession(profile, progress, t, i)),
  };
}

// ---- adaptation ------------------------------------------------------------
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);

function regress(profile, key, e) {
  const ladder = LADDERS[key];
  const lower = (() => { for (let j = e.rung - 1; j >= 0; j--) if (rungOk(profile, key, j)) return j; return -1; })();
  const exId = ladder[e.rung];
  const [lo] = repRange(profile, exId);
  const timed = getExercise(exId).unit === 'sec';
  const minReps = timed ? 15 : Math.max(4, lo - 3);
  if (e.reps > (timed ? 20 : lo)) return { ...e, reps: Math.max(minReps, e.reps - (timed ? 5 : 2)), streak: 0, msg: `${getExercise(exId).name}: easing reps back a little so every rep stays clean.` };
  if (e.sets > 2) return { ...e, sets: e.sets - 1, streak: 0, msg: `${getExercise(exId).name}: one set fewer next time while you recover.` };
  if (lower >= 0) {
    const nid = ladder[lower];
    const [nlo, nhi] = repRange(profile, nid);
    return { ...e, rung: lower, reps: clamp(Math.round((nlo + nhi) / 2), nlo, nhi), sets: baseSets(profile), kg: getExercise(nid).bar ? e.kg : 0, streak: 0, msg: `${getExercise(exId).name} was too hard right now, so we're moving to ${getExercise(nid).name}. That's smart training, not a step back.` };
  }
  return { ...e, reps: Math.max(minReps, e.reps - 1), streak: 0, msg: `${getExercise(exId).name}: holding at the easiest version for now.` };
}

function progressUp(profile, key, e) {
  const ladder = LADDERS[key];
  const exId = ladder[e.rung];
  const ex = getExercise(exId);
  const [lo, hi] = repRange(profile, exId);
  const timed = ex.unit === 'sec';
  const maxSets = baseSets(profile) + 1;
  if (e.reps < hi) {
    const step = timed ? 5 : e.reps + 2 <= hi && !ex.bar ? 2 : 1;
    return { ...e, reps: Math.min(hi, e.reps + step), streak: 0, msg: `${ex.name}: +${Math.min(hi, e.reps + step) - e.reps} ${timed ? 'sec' : Math.min(hi, e.reps + step) - e.reps > 1 ? 'reps' : 'rep'} next time.` };
  }
  if (e.sets < maxSets) return { ...e, sets: e.sets + 1, reps: Math.max(lo, hi - 2), streak: 0, msg: `${ex.name}: adding a set.` };
  for (let j = e.rung + 1; j < ladder.length; j++) {
    if (rungOk(profile, key, j)) {
      const nid = ladder[j];
      const [nlo] = repRange(profile, nid);
      const nex = getExercise(nid);
      return { ...e, rung: j, reps: nlo, sets: baseSets(profile), kg: nex.bar ? e.kg || profile.barKg || 0 : 0, streak: 0, msg: `Level up! ${ex.name} → ${nex.name}.` };
    }
  }
  if (ex.bar && profile.barAdjustable) {
    return { ...e, streak: 0, suggestKg: (e.kg || 0) + 2.5, msg: `${ex.name}: you've maxed this range. You can add 2.5 kg if the form stays perfect. It's your call in the plan screen.` };
  }
  return { ...e, streak: 0, msg: `${ex.name}: top of this ladder. Try slowing the lowering to 3 seconds for extra challenge.` };
}

/**
 * result: { difficulty 1-5, energy 1-5, pain:{has,area,severity}, sets:[{slot,completed,reps,targetReps}], planned:{slot:n} }
 * Returns { progress, profile, notes[] } without mutating inputs.
 */
export function adapt(profile, progress, result) {
  const next = { ...progress };
  const p = { ...profile, injuries: [...(profile.injuries || [])] };
  const notes = [];
  const bySlot = {};
  for (const s of result.sets) (bySlot[s.slot] ||= []).push(s);
  const struggleGlobal = (result.difficulty >= 4 ? 1 : 0) + (result.energy <= 2 ? 1 : 0);

  if (result.pain?.has && result.pain.severity === 'sharp' && result.pain.area && result.pain.area !== 'other') {
    if (!p.injuries.includes(result.pain.area)) {
      p.injuries.push(result.pain.area);
      notes.push(`Sharp ${result.pain.area} pain noted. Exercises that load it are removed from your plan until you tell us it's better. If it persists, please see a clinician.`);
    }
  }

  for (const key of Object.keys(bySlot)) {
    if (!LADDERS[key]) continue; // warmups/cooldowns/recovery
    const e = getEntry(p, next, key);
    if (!e) continue;
    const logs = bySlot[key];
    const planned = result.planned?.[key] || logs.length;
    const done = logs.filter((l) => l.completed);
    const ratio = done.length / planned;
    const repRatio = avg(done.map((l) => (l.targetReps ? l.reps / l.targetReps : 1)));
    const exId = LADDERS[key][e.rung];
    const painHere = result.pain?.has && getExercise(exId).avoid.includes(result.pain.area);

    let out = { ...e };
    if (painHere && result.pain.severity !== 'sharp') {
      out = regress(p, key, e);
      out.msg = `${getExercise(exId).name}: you felt ${result.pain.area} discomfort, so we're easing it. ${out.msg.split(': ')[1] || ''}`.trim();
    } else {
      const struggle = (ratio < 0.8 ? 1 : 0) + (repRatio < 0.85 ? 1 : 0) + struggleGlobal;
      const comfortable = result.difficulty <= 2 && ratio === 1 && repRatio >= 1 && result.energy >= 3 && !result.pain?.has;
      if (struggle >= 2 || ratio < 0.6) out = regress(p, key, e);
      else if (comfortable) {
        out = { ...e, streak: (e.streak || 0) + 1 };
        if (out.streak >= 2) out = progressUp(p, key, out); // two comfortable sessions in a row
        else out.msg = `${getExercise(exId).name}: feeling strong. One more comfortable session and we'll progress it.`;
      } else out = { ...e, msg: `${getExercise(exId).name}: holding steady. Consistency first.` };
    }
    if (out.msg) notes.push(out.msg);
    const { msg, ...clean } = out;
    next[key] = clean;
  }
  return { progress: next, profile: p, notes };
}

export function applyKgSuggestion(progress, key) {
  const e = progress[key];
  if (!e?.suggestKg) return progress;
  const { suggestKg, ...rest } = e;
  return { ...progress, [key]: { ...rest, kg: suggestKg } };
}
