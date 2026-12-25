import * as SQLite from 'expo-sqlite';

let db = null;
export async function initDb() {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('trainer.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT);
    CREATE TABLE IF NOT EXISTS workouts (
      id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT, session_key TEXT, session_name TEXT,
      status TEXT, started_at INTEGER, duration_sec INTEGER DEFAULT 0, rest_sec INTEGER DEFAULT 0,
      difficulty INTEGER, energy INTEGER, pain TEXT, notes TEXT, ai_feedback TEXT);
    CREATE TABLE IF NOT EXISTS set_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT, workout_id INTEGER, slot TEXT, exercise_id TEXT,
      exercise_name TEXT, set_no INTEGER, target_reps INTEGER, reps INTEGER, weight_kg REAL,
      rpe INTEGER, rest_sec INTEGER, completed INTEGER, unit TEXT);
    CREATE TABLE IF NOT EXISTS body_weight (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT, kg REAL);
    CREATE INDEX IF NOT EXISTS idx_sets_workout ON set_logs(workout_id);
    CREATE INDEX IF NOT EXISTS idx_sets_ex ON set_logs(exercise_id);
  `);
  return db;
}
const d = () => { if (!db) throw new Error('DB not initialised'); return db; };

export async function kvGet(k, fallback = null) {
  const r = await d().getFirstAsync('SELECT v FROM kv WHERE k = ?', [k]);
  if (!r) return fallback;
  try { return JSON.parse(r.v); } catch { return fallback; }
}
export const kvSet = (k, v) => d().runAsync('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', [k, JSON.stringify(v)]);

export async function startWorkout({ date, sessionKey, sessionName }) {
  const r = await d().runAsync(
    'INSERT INTO workouts (date, session_key, session_name, status, started_at) VALUES (?,?,?,?,?)',
    [date, sessionKey, sessionName, 'in_progress', Date.now()]);
  return r.lastInsertRowId;
}
export const logSet = (w, s) => d().runAsync(
  `INSERT INTO set_logs (workout_id, slot, exercise_id, exercise_name, set_no, target_reps, reps, weight_kg, rpe, rest_sec, completed, unit)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
  [w, s.slot, s.exerciseId, s.exerciseName, s.setNo, s.targetReps, s.reps, s.weightKg || 0, s.rpe ?? null, s.restSec || 0, s.completed ? 1 : 0, s.unit || 'reps']);

export const finishWorkout = (id, f) => d().runAsync(
  `UPDATE workouts SET status=?, duration_sec=?, rest_sec=?, difficulty=?, energy=?, pain=?, notes=?, ai_feedback=? WHERE id=?`,
  [f.status, f.durationSec || 0, f.restSec || 0, f.difficulty ?? null, f.energy ?? null, f.pain ? JSON.stringify(f.pain) : null, f.notes || null, f.aiFeedback || null, id]);
export const setWorkoutFeedback = (id, text) => d().runAsync('UPDATE workouts SET ai_feedback=? WHERE id=?', [text, id]);

export const listWorkouts = (limit = 200) => d().getAllAsync('SELECT * FROM workouts WHERE status != ? ORDER BY started_at DESC LIMIT ?', ['in_progress', limit]);
export const getWorkout = (id) => d().getFirstAsync('SELECT * FROM workouts WHERE id=?', [id]);
export const workoutSets = (id) => d().getAllAsync('SELECT * FROM set_logs WHERE workout_id=? ORDER BY id', [id]);
export const deleteWorkout = async (id) => {
  await d().runAsync('DELETE FROM set_logs WHERE workout_id=?', [id]);
  await d().runAsync('DELETE FROM workouts WHERE id=?', [id]);
};

// per-workout best set for one exercise (strength progression)
export const exerciseHistory = (exerciseId) => d().getAllAsync(
  `SELECT w.date AS date, MAX(CASE WHEN s.weight_kg > 0 THEN s.weight_kg * s.reps ELSE s.reps END) AS score,
          MAX(s.reps) AS reps, MAX(s.weight_kg) AS kg, s.unit AS unit
   FROM set_logs s JOIN workouts w ON w.id = s.workout_id
   WHERE s.exercise_id = ? AND s.completed = 1 AND w.status = 'completed'
   GROUP BY w.id ORDER BY w.started_at`, [exerciseId]);

export const trackedExercises = () => d().getAllAsync(
  `SELECT s.exercise_id AS id, s.exercise_name AS name, COUNT(DISTINCT s.workout_id) AS n
   FROM set_logs s JOIN workouts w ON w.id = s.workout_id
   WHERE s.completed = 1 AND w.status='completed' AND s.slot NOT LIKE 'w\\_%' ESCAPE '\\' AND s.slot NOT LIKE 'c\\_%' ESCAPE '\\'
   GROUP BY s.exercise_id ORDER BY n DESC`);

export const personalRecords = () => d().getAllAsync(
  `SELECT s.exercise_id AS id, s.exercise_name AS name, s.unit AS unit, MAX(s.reps) AS reps, MAX(s.weight_kg) AS kg,
          MAX(CASE WHEN s.weight_kg > 0 THEN s.weight_kg * s.reps ELSE s.reps END) AS score
   FROM set_logs s JOIN workouts w ON w.id = s.workout_id
   WHERE s.completed = 1 AND w.status='completed' AND s.slot NOT LIKE 'w\\_%' ESCAPE '\\' AND s.slot NOT LIKE 'c\\_%' ESCAPE '\\'
   GROUP BY s.exercise_id ORDER BY score DESC`);

// PRs earned in `workoutId` vs everything before it
export async function newPRs(workoutId) {
  const cur = await d().getAllAsync(
    `SELECT exercise_id AS id, exercise_name AS name,
            MAX(CASE WHEN weight_kg > 0 THEN weight_kg * reps ELSE reps END) AS score, MAX(reps) AS reps, MAX(weight_kg) AS kg, unit
     FROM set_logs WHERE workout_id=? AND completed=1 AND slot NOT LIKE 'w\\_%' ESCAPE '\\' AND slot NOT LIKE 'c\\_%' ESCAPE '\\' GROUP BY exercise_id`, [workoutId]);
  const out = [];
  for (const c of cur) {
    const prev = await d().getFirstAsync(
      `SELECT MAX(CASE WHEN weight_kg > 0 THEN weight_kg * reps ELSE reps END) AS score FROM set_logs
       WHERE exercise_id=? AND completed=1 AND workout_id != ?`, [c.id, workoutId]);
    if (prev?.score != null && c.score > prev.score) out.push(`${c.name} (${c.kg > 0 ? `${c.kg} kg × ` : ''}${c.reps}${c.unit === 'sec' ? 's' : ''})`);
  }
  return out;
}

export const addWeight = (date, kg) => d().runAsync('INSERT INTO body_weight (date, kg) VALUES (?,?)', [date, kg]);
export const listWeights = () => d().getAllAsync('SELECT * FROM body_weight ORDER BY date, id');

export async function exportAll() {
  const kv = await d().getAllAsync('SELECT * FROM kv');
  return {
    version: 1, exportedAt: Date.now(), kv,
    workouts: await d().getAllAsync('SELECT * FROM workouts'),
    set_logs: await d().getAllAsync('SELECT * FROM set_logs'),
    body_weight: await d().getAllAsync('SELECT * FROM body_weight'),
  };
}
export async function importAll(data) {
  if (!data || data.version !== 1) throw new Error('Unsupported backup');
  await d().withTransactionAsync(async () => {
    for (const t of ['kv', 'workouts', 'set_logs', 'body_weight']) await d().runAsync(`DELETE FROM ${t}`);
    for (const t of ['kv', 'workouts', 'set_logs', 'body_weight']) {
      for (const row of data[t] || []) {
        const cols = Object.keys(row);
        await d().runAsync(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, cols.map((c) => row[c]));
      }
    }
  });
}
export async function resetAll() {
  for (const t of ['kv', 'workouts', 'set_logs', 'body_weight']) await d().runAsync(`DELETE FROM ${t}`);
}

export const saveFeedback = (id, f) => d().runAsync(
  'UPDATE workouts SET status=?, difficulty=?, energy=?, pain=?, notes=?, ai_feedback=? WHERE id=?',
  [f.status, f.difficulty ?? null, f.energy ?? null, f.pain ? JSON.stringify(f.pain) : null, f.notes || null, f.aiFeedback || null, id]);
export const progressUpdateWorkout = (id, f) => d().runAsync(
  'UPDATE workouts SET status=?, duration_sec=?, rest_sec=? WHERE id=?', [f.status, f.durationSec || 0, f.restSec || 0, id]);
