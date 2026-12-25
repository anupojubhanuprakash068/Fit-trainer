// The mobile app NEVER holds an AI API key. It talks to your own proxy (see /server),
// which holds the key. Every call here is optional: the app falls back to local logic.
import { kvGet } from './db';

async function cfg() {
  const s = await kvGet('settings', {});
  return { url: (s.proxyUrl || '').replace(/\/+$/, ''), token: s.proxyToken || '' };
}

async function post(path, body, timeoutMs = 9000) {
  const { url, token } = await cfg();
  if (!url) throw new Error('AI proxy not configured');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${url}${path}`, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`AI proxy ${res.status}`);
    return await res.json();
  } finally { clearTimeout(t); }
}

export const aiConfigured = async () => !!(await cfg()).url;

/** kind: 'plan_notes' | 'workout_feedback' | 'morning' */
export async function aiCoach(kind, context) {
  const r = await post('/coach', { kind, context });
  if (!r?.text) throw new Error('Empty AI reply');
  return String(r.text).slice(0, 1200);
}

export const backupUpload = (data) => post('/backup', { data }, 30000);
export const backupDownload = async () => {
  const { url, token } = await cfg();
  if (!url) throw new Error('AI proxy not configured');
  const res = await fetch(`${url}/backup`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error(`Backup server ${res.status}`);
  return (await res.json()).data;
};
