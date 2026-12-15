# AI Fit Trainer (Android, Expo + native alarm module)

Personal trainer app built around **one loaded bar + bodyweight**. Offline-first: alarms, timers, voice, workout
tracking and plan adaptation run on the phone. The AI coach is an optional extra via your own proxy.

## What's in here
| Area | Where |
|---|---|
| 10 screens (onboarding, home, schedule, plan, exercise, live trainer + rest timer, completion, progress, settings/alarms) + alarm-ring + workout detail | `src/screens` |
| Exercise library (51 moves, technique/mistakes/safety/easier/harder) and difficulty ladders | `src/data/exercises.js` |
| Planner, gradual progressive overload, adaptation rules | `src/engine/planner.js` |
| Guilt-free scheduling / skip / reschedule, streaks | `src/engine/schedule.js` |
| Motivation engine (3 tones, no immediate repeats, driven by real stats) | `src/engine/coach.js` |
| SQLite storage (workouts, sets, body weight, plan, settings) | `src/services/db.js` |
| Voice coaching (expo-speech) | `src/services/voice.js` |
| **Native alarm** (Kotlin: `AlarmManager.setAlarmClock`, full-screen intent, insistent alarm sound + vibration, snooze/dismiss actions, boot/time-change rescheduling) | `modules/fit-alarm` |
| AI proxy (holds the API key, token-protected, rate-limited, plus a simple JSON backup endpoint) | `server/` |

## Setup
Requires Node 18+, JDK 17, Android SDK (or use EAS Build). Network access is needed for the first install.

```bash
npm install
npx expo install --fix          # aligns package versions with your Expo SDK
npx expo prebuild --platform android
npx expo run:android            # builds the dev client with the native alarm module on a USB-connected phone
npm run check && npm run test:engine
```
Expo Go will NOT work (custom native code). Without the native module the app falls back to notification alarms.
For a release APK: `npx eas build -p android --profile preview`.

### First run on the phone
1. Complete onboarding (it asks everything in your brief before building the plan).
2. Allow notifications. On Android 14+ also allow "full-screen notifications" (Settings → Check alarm permissions).
3. On Xiaomi/Oppo/Vivo/Samsung: set battery to "Unrestricted" for the app.
4. Settings → Alarms → **Test (10 s)**, lock the phone, confirm it rings and opens the alarm screen.

### Optional AI coach
```bash
cd server
ANTHROPIC_API_KEY=sk-ant-... APP_TOKEN=$(openssl rand -hex 24) node index.js
```
Deploy it behind HTTPS, then enter the URL and token in Settings → AI coach. **The key never ships in the app.**
The AI only writes coaching text (morning message, post-workout feedback, plan explanation). Plan changes come from the
deterministic rules in `planner.js`, so a model can never prescribe unsafe loads or unavailable equipment.

## Safety & design decisions
- Bar exercises are gated by the reps you report; under 5 comfortable reps → bodyweight alternative. Load is never auto-raised:
  with an adjustable bar the app only *suggests* +2.5 kg after you've maxed a rep range and asks you to accept.
- Progression needs **two comfortable sessions in a row**, then reps → sets → harder variation. Struggle/low energy eases things.
- Sharp pain removes exercises loading that area until reset; mild discomfort eases them.
- Skipping never counts against you; rest days don't break streaks.

## Testing status — please read
Verified in the build sandbox: all 31 JS files parse, all imports resolve, the proxy server was exercised (auth, backup round-trip),
and `scripts/simulate.mjs` runs the engine through plan → schedule → workout → feedback → adaptation with 20+ assertions.
**Not verified:** the Android build itself, the Kotlin module, and on-device behaviour (TTS, alarm over the lock screen, OEM battery
killers) — the sandbox has no network, Android SDK or device, so the app could not be compiled. Expect to fix small version/API
mismatches on first build (`npx expo install --fix` handles most), and run the on-device checklist above before relying on the alarm.
Backups are stored as plain JSON on your proxy; put it on storage you trust.
