import { pick } from '../util';

// Local, offline motivational engine. Messages depend on real progress context and tone.
// ctx: { name, goal, streak, daysSince, totalDone, session, pr, lastDifficulty, injured, unwell }
const goalText = { strength: 'getting stronger', muscle: 'building muscle', fatloss: 'burning fat', endurance: 'building endurance', general: 'getting fitter' };
const fill = (s, c) => s.replace(/\{name\}/g, c.name || 'champ').replace(/\{goal\}/g, goalText[c.goal] || 'your goals')
  .replace(/\{streak\}/g, c.streak ?? 0).replace(/\{session\}/g, c.session || 'workout').replace(/\{n\}/g, c.totalDone ?? 0);

const T = {
  friendly: {
    wake: ['Good morning, {name}! Today is {session}. Let\'s make it a good one.', 'Rise and shine! Your body will thank you in an hour. {session} awaits.', 'Morning, {name}! Small steps toward {goal}. Ready when you are.', 'Hey {name}, a fresh day and a fresh chance. {session} today.'],
    streak: ['{streak} days strong! Keep the chain going.', 'You\'ve kept it up for {streak} days. That consistency is the real secret.'],
    back: ['Welcome back, {name}. No guilt, only a fresh start. Let\'s ease in.', 'Life happens. Today we simply begin again with {session}.'],
    goal: ['Remember why you started: {goal}. Today is one more brick.', 'Every session moves you closer to {goal}.'],
    milestone: ['That\'s workout number {n}! Look how far you\'ve come.'],
    setDone: ['Nice set!', 'Great work, that was solid.', 'Strong! Shake it out.', 'Well done, clean reps.', 'That\'s the way!'],
    hard: ['That looked tough, and you did it anyway. Breathe.', 'Heavy effort. Take a deep breath, you earned this rest.'],
    last: ['Last set. Give it everything with good form!', 'Final one for this exercise. Make it count!'],
    exDone: ['Exercise complete. Excellent!', 'That\'s one down. Moving on.'],
    mid: ['Halfway there, keep going!', 'Stay with it, you\'re doing great.'],
    finish: ['Workout complete! I\'m proud of you, {name}.', 'Done! You showed up and that\'s what counts.'],
    pr: ['New personal record! Celebrate that one.', 'That\'s a PR! Your hard work is showing.'],
    injured: ['Rest is part of training. Take care of yourself today, {name}.', 'Listen to your body. We\'ll pick up when you feel better.'],
  },
  drill: {
    wake: ['Up, {name}! {session} is waiting. Let\'s go to work.', 'No excuses. Feet on the floor. {session} starts now.', 'Time to earn it! {session} today.', 'The only bad workout is the one that didn\'t happen. Move!'],
    streak: ['{streak} in a row. Don\'t break the chain!', 'Streak: {streak}. Keep the standard high.'],
    back: ['You\'re back. Good. Let\'s get to work, one rep at a time.', 'Past is past. Today, we train.'],
    goal: ['{goal}. That\'s the mission. Execute.', 'You want {goal}? Then this is the work.'],
    milestone: ['Workout {n} in the books. Stack more.'],
    setDone: ['Good. Next!', 'Solid. Stay sharp.', 'That\'s the standard.', 'Done. Don\'t slow down.', 'Clean. Again.'],
    hard: ['That\'s where it counts. Breathe, reset.', 'Hard? Good. That\'s growth.'],
    last: ['Last set. Leave nothing behind!', 'Final set. Dig in!'],
    exDone: ['Exercise done. Next target.', 'Crushed it. Move on.'],
    mid: ['Halfway. Don\'t fade now!', 'Keep pushing, no slowing down.'],
    finish: ['Workout done. You earned today.', 'Finished. Be proud, then get ready for the next one.'],
    pr: ['PR! That\'s what discipline looks like.', 'New record! Now beat it.'],
    injured: ['Injured is not weak. Recover properly, then come back stronger.', 'Not today. Heal, then we go again.'],
  },
  calm: {
    wake: ['Good morning, {name}. Whenever you\'re ready, {session} is here.', 'A gentle start to the day: {session}. One movement at a time.', 'Morning. Take a breath, stretch, and ease into {session}.', 'Good morning. Showing up is already a win.'],
    streak: ['{streak} days of steady effort. Lovely consistency.', 'You\'re building a quiet, strong habit: {streak} days.'],
    back: ['Welcome back. There\'s no rush, we\'ll start gently.', 'It\'s okay to pause. Today is a calm restart.'],
    goal: ['Each session supports {goal}. Steady progress is lasting progress.', 'Stay patient. {goal} happens one session at a time.'],
    milestone: ['{n} workouts completed. Steady and strong.'],
    setDone: ['Nicely done.', 'Good control.', 'Smooth work.', 'Well paced.', 'Lovely set.'],
    hard: ['That was demanding. Slow your breathing.', 'Take your time to recover, you did well.'],
    last: ['One last set. Stay relaxed and controlled.', 'Final set. Focus on form.'],
    exDone: ['That exercise is complete. Well done.', 'Lovely. Let\'s move on.'],
    mid: ['You\'re halfway. Stay with your breath.', 'Steady. You\'re doing well.'],
    finish: ['Session complete. Take a moment to appreciate that.', 'Well done today, {name}. Rest well.'],
    pr: ['A new personal best. Quietly impressive.', 'You\'ve set a new record. Congratulations.'],
    injured: ['Rest well. Your body is doing important work right now.', 'Be gentle with yourself today. We\'ll continue when you\'re ready.'],
  },
};

const recent = [];
function choose(list, c) {
  const fresh = list.filter((m) => !recent.includes(m));
  const m = pick(fresh.length ? fresh : list);
  recent.push(m);
  if (recent.length > 12) recent.shift();
  return fill(m, c);
}
const pool = (tone) => T[tone] || T.friendly;

export function say(kind, ctx = {}, tone = 'friendly') {
  if (ctx.injured || ctx.unwell) return choose(pool(tone).injured, ctx);
  return choose(pool(tone)[kind] || pool(tone).setDone, ctx);
}

// Morning message built from the person's actual progress.
export function wakeMessage(ctx, tone = 'friendly') {
  const p = pool(tone);
  if (ctx.injured || ctx.unwell) return choose(p.injured, ctx);
  const cands = [...p.wake];
  if (ctx.streak >= 3) cands.push(...p.streak, ...p.streak);
  if (ctx.daysSince != null && ctx.daysSince >= 4) cands.push(...p.back, ...p.back, ...p.back);
  if (ctx.totalDone > 0 && ctx.totalDone % 10 === 0) cands.push(...p.milestone, ...p.milestone);
  if (ctx.goal) cands.push(...p.goal);
  return choose(cands, ctx);
}

export function setRestLine(setNo, totalSets, rpe, ctx, tone) {
  const p = pool(tone);
  if (setNo === totalSets - 1 && totalSets > 1) return choose(p.last, ctx);
  if (rpe >= 4) return choose(p.hard, ctx);
  return choose(p.setDone, ctx);
}

// Offline workout feedback built from real numbers.
export function localFeedback({ profile, summary, notes, streak, prs, tone = 'friendly' }) {
  const lines = [];
  lines.push(say('finish', { name: profile.name }, tone));
  lines.push(`You completed ${summary.completedSets} of ${summary.plannedSets} sets in ${Math.round(summary.durationSec / 60)} minutes.`);
  if (prs.length) lines.push(`New personal record${prs.length > 1 ? 's' : ''}: ${prs.join(', ')}.`);
  if (streak >= 2) lines.push(`That's ${streak} days on your streak.`);
  if (summary.pain) lines.push('Thanks for flagging the discomfort. I\'ve made your next sessions gentler on that area.');
  else if (summary.difficulty >= 4) lines.push('That was a tough one, so I\'ll keep your next session manageable.');
  else if (summary.difficulty <= 2) lines.push('That felt comfortable, so we\'ll nudge things up gradually once it feels easy again.');
  if (notes.length) lines.push(`Plan update: ${notes[0]}`);
  return lines.join(' ');
}
