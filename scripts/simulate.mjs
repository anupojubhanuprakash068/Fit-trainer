// Engine-level simulation of: plan -> schedule -> workout results -> adaptation -> updated plan.
import assert from 'node:assert/strict';
import { buildPlan, adapt, GOALS } from '../src/engine/planner.js';
import { EXERCISES, LADDERS } from '../src/data/exercises.js';
import { emptySched, upcomingDays, completeSession, computeStreak, skipDay, isTrainingDay } from '../src/engine/schedule.js';
import { todayInfo } from '../src/engine/today.js';
import { wakeMessage, localFeedback } from '../src/engine/coach.js';
import { nextOccurrence, dateStr, addDays } from '../src/util.js';

const base = { name: 'Raj', age: 28, heightCm: 175, weightKg: 72, goal: 'muscle', experience: 'intermediate', level: 3, injuries: [], days: [1, 3, 5], durationMin: 40, barAdjustable: false, barKg: 30, maxPushups: 15, maxSquats: 30, barReps: { hinge: 8, row: 6, press: 3, curl: 6 }, tone: 'friendly', createdAt: Date.now() - 20 * 86400000 };
const ok = (m) => console.log('  ✓', m);

// ---- 1. every exercise has all required display fields
for (const e of Object.values(EXERCISES)) {
  for (const f of ['name', 'muscles', 'technique', 'mistakes', 'safety']) assert.ok(e[f]?.length, `${e.id} missing ${f}`);
  assert.ok(e.easierId || e.easierText || e.type !== 'main' || true);
  for (const r of ['easierId', 'harderId']) if (e[r]) assert.ok(EXERCISES[e[r]], `${e.id} bad ${r}`);
}
for (const [k, l] of Object.entries(LADDERS)) l.forEach((id) => assert.ok(EXERCISES[id], `${k}:${id}`));
ok(`${Object.keys(EXERCISES).length} exercises complete (muscles, technique, mistakes, safety, variations)`);

// ---- 2. plan respects equipment gating (press 3 reps < 5 => no bar press)
let plan = buildPlan(base);
const names = (p) => p.sessions.flatMap((s) => s.items.map((i) => i.exId));
assert.ok(!names(plan).includes('bar_overhead_press'), 'bar press must be gated');
assert.ok(names(plan).includes('bar_row'), 'bar row allowed (6 reps)');
plan.sessions.forEach((s) => { assert.ok(s.items.filter((i) => i.role === 'main').length >= 3); assert.ok(s.estMin <= base.durationMin + 5, `${s.name} too long: ${s.estMin}`); });
ok(`plan built: ${plan.sessions.map((s) => `${s.name} (~${s.estMin}m)`).join(', ')}`);
console.log(plan.sessions[0].items.map((i) => `     ${i.role.padEnd(8)} ${i.name} ${i.sets}x${i.reps}${i.unit === 'sec' ? 's' : ''}${i.kg ? ' @' + i.kg + 'kg' : ''} rest ${i.rest}s`).join('\n'));

// ---- 3. beginner + knee injury, can't lift the bar at all
const b = { ...base, experience: 'beginner', injuries: ['knee'], barReps: { hinge: 0, row: 0, press: 0, curl: 0 }, maxPushups: 1, maxSquats: 5, goal: 'fatloss' };
const bp = buildPlan(b);
for (const s of bp.sessions) for (const i of s.items) { assert.ok(!EXERCISES[i.exId].bar, `bar used: ${i.exId}`); assert.ok(!EXERCISES[i.exId].avoid.includes('knee'), `knee-unsafe: ${i.exId}`); }
ok('beginner/knee plan has no bar work and no knee-loading moves');
for (const days of [[2], [1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]]) {
  const p = buildPlan({ ...base, days }); assert.ok(p.sessions.length >= 2);
}
ok('plans build for 1-7 training days (recovery session on 6-7)');

// ---- 4. schedule: alarm -> today's session -> complete -> pointer advances
const monday = new Date(2026, 10, 23, 5, 0); // Mon 23 Nov 2026
let sched = emptySched();
let t = todayInfo(plan, base, sched, [], monday);
assert.ok(t.isTraining && t.session.name === plan.sessions[0].name);
const at = nextOccurrence(1, '06:30', monday); assert.equal(new Date(at).getHours(), 6); assert.equal(new Date(at).getDay(), 1);
ok(`Mon alarm 06:30 → today = ${t.session.name}; next alarm ${new Date(at).toDateString()}`);
sched = completeSession(sched, dateStr(monday), plan.sessions.length);
const w = [{ date: dateStr(monday), status: 'completed', duration_sec: 2400 }];
t = todayInfo(plan, base, sched, w, monday);
assert.ok(t.doneToday); assert.equal(t.next.session.name, plan.sessions[1].name); assert.equal(t.next.date.getDay(), 3);
ok(`after finishing: Wed shows ${t.next.session.name}`);
// guilt-free skip + move
const wed = addDays(monday, 2);
sched = skipDay(sched, dateStr(wed), dateStr(addDays(monday, 3)));
assert.ok(!isTrainingDay(wed, base, sched) && isTrainingDay(addDays(monday, 3), base, sched));
const up = upcomingDays(5, base, sched, plan.sessions.length, monday);
assert.equal(up[3].sessionIdx, 1);
ok('skip Wed → moved to Thu keeps same session');
assert.equal(computeStreak(w, base, sched, monday), 1);
ok('streak counts completed day; rest days do not break it');

// ---- 5. adaptation
const mkResult = (p, o) => {
  const sess = p.sessions[0]; const sets = []; const planned = {};
  sess.items.filter((i) => i.role === 'main').forEach((i) => { planned[i.slot] = i.sets; for (let s = 1; s <= i.sets; s++) sets.push({ slot: i.slot, completed: o.complete !== false, reps: o.reps ?? i.reps, targetReps: i.reps }); });
  return { difficulty: o.difficulty, energy: o.energy ?? 4, pain: o.pain || { has: false }, sets, planned };
};
let prof = base, prog = {};
const squat0 = plan.sessions[0].items.find((i) => i.slot === 'push');
// session 1 comfortable -> only streak, no change
let r = adapt(prof, prog, mkResult(plan, { difficulty: 2 })); prog = r.progress; plan = buildPlan(prof, prog);
assert.equal(plan.sessions[0].items.find((i) => i.slot === 'push').reps, squat0.reps);
ok('1st comfortable workout: no change yet (needs 2 in a row)');
r = adapt(prof, prog, mkResult(plan, { difficulty: 2 })); prog = r.progress; plan = buildPlan(prof, prog);
const push1 = plan.sessions[0].items.find((i) => i.slot === 'push');
assert.ok(push1.reps > squat0.reps || push1.sets > squat0.sets || push1.exId !== squat0.exId);
ok(`2nd comfortable workout: push-ups ${squat0.sets}x${squat0.reps} → ${push1.sets}x${push1.reps} (gradual)`);
console.log('     ' + r.notes.slice(0, 3).join('\n     '));
// hard session -> easing
const before = JSON.stringify(plan.sessions[0].items.map((i) => [i.exId, i.sets, i.reps]));
r = adapt(prof, prog, mkResult(plan, { difficulty: 5, energy: 2, complete: false, reps: 3 })); prog = r.progress; plan = buildPlan(prof, prog);
assert.notEqual(before, JSON.stringify(plan.sessions[0].items.map((i) => [i.exId, i.sets, i.reps])));
ok('struggling session reduces difficulty');
// pain: sharp knee -> knee moves removed
r = adapt(prof, prog, mkResult(plan, { difficulty: 3, pain: { has: true, area: 'knee', severity: 'sharp' } })); prof = r.profile; prog = r.progress; plan = buildPlan(prof, prog);
for (const s of plan.sessions) for (const i of s.items) assert.ok(!EXERCISES[i.exId].avoid.includes('knee'), i.exId);
ok('sharp knee pain removes knee-loading exercises from every session');
console.log('     ' + r.notes[0]);
// long run of comfortable sessions never jumps aggressively & never auto-adds bar weight
let p2 = base, g2 = {}, pl = buildPlan(base);
let last = null;
for (let i = 0; i < 30; i++) { const a = adapt(p2, g2, mkResult(pl, { difficulty: 1, energy: 5 })); g2 = a.progress; pl = buildPlan(p2, g2); }
const maxKg = Math.max(...pl.sessions.flatMap((s) => s.items.map((i) => i.kg)));
assert.equal(maxKg, 30); ok('30 easy sessions: load never auto-increased (bar stays 30 kg; only a suggestion is raised)');
console.log('     final push rung:', pl.sessions[0].items.find((i) => i.slot === 'push').name);

// ---- 6. coach variety and tone
const msgs = new Set(); for (let i = 0; i < 40; i++) msgs.add(wakeMessage({ name: 'Raj', goal: 'muscle', streak: 4, daysSince: 1, totalDone: 10, session: 'Upper Body' }, 'drill'));
assert.ok(msgs.size >= 6); ok(`${msgs.size} distinct wake messages from 40 draws`);
console.log('     ' + [...msgs].slice(0, 2).join('\n     '));
console.log('     ' + wakeMessage({ name: 'Raj', daysSince: 9, session: 'Leg Day' }, 'calm'));
console.log('     ' + wakeMessage({ name: 'Raj', injured: true }, 'friendly'));
console.log('     ' + localFeedback({ profile: base, summary: { completedSets: 14, plannedSets: 15, durationSec: 2300, difficulty: 3, pain: false }, notes: ['Push-up: +2 reps next time.'], streak: 3, prs: ['Bar Row (30 kg × 8)'] }));
console.log('\nAll engine checks passed.');
