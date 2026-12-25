// Alarm scheduling. Primary: custom native module (AlarmManager.setAlarmClock + full-screen intent
// + boot rescheduling). Fallback (Expo Go/dev without native build): expo-notifications weekly triggers.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { nextOccurrence } from '../util';

let Native = null;
try { Native = require('../../modules/fit-alarm').default; } catch { Native = null; }
export const hasNativeAlarm = !!Native;

const ID_BASE = 100; // alarm id = ID_BASE + weekday
const SNOOZE_ID = 199;

export async function setupNotifications() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('workout-alarm', {
    name: 'Workout alarm', importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 600, 400, 600, 400, 600], sound: 'default', bypassDnd: true,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function requestPermissions() {
  const cur = await Notifications.getPermissionsAsync();
  let granted = cur.granted;
  if (!granted) granted = (await Notifications.requestPermissionsAsync()).granted;
  return { notifications: granted, fullScreen: Native ? Native.canUseFullScreenIntent() : true };
}
export const openFullScreenSettings = () => Native?.openFullScreenIntentSettings?.();

/** alarms: { 0..6: { on: bool, time: 'HH:MM' } } */
export async function scheduleAll(alarms, title, body) {
  for (let wd = 0; wd < 7; wd++) {
    const a = alarms?.[wd];
    const id = ID_BASE + wd;
    if (Native) {
      try { Native.cancel(id); } catch {}
      if (a?.on) {
        const at = nextOccurrence(wd, a.time);
        if (at) Native.schedule(id, at, title, body, true);
      }
    }
  }
  if (!Native) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (let wd = 0; wd < 7; wd++) {
      const a = alarms?.[wd];
      if (!a?.on) continue;
      const [h, m] = a.time.split(':').map(Number);
      await Notifications.scheduleNotificationAsync({
        content: { title, body, sound: true, priority: Notifications.AndroidNotificationPriority.MAX, data: { alarm: true } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes?.WEEKLY ?? 'weekly', weekday: wd + 1, hour: h, minute: m, channelId: 'workout-alarm' },
      });
    }
  }
}

export function stopRinging() { try { Native?.stop(); } catch {} Notifications.dismissAllNotificationsAsync().catch(() => {}); }

export async function snooze(minutes = 10) {
  stopRinging();
  if (Native) Native.schedule(SNOOZE_ID, Date.now() + minutes * 60000, 'Snooze is over', 'Your trainer is ready when you are.', false);
  else await Notifications.scheduleNotificationAsync({
    content: { title: 'Snooze is over', body: 'Your trainer is ready when you are.', sound: true, data: { alarm: true } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL ?? 'timeInterval', seconds: minutes * 60, channelId: 'workout-alarm' },
  });
}

export async function testAlarm(seconds = 10) {
  if (Native) Native.schedule(198, Date.now() + seconds * 1000, 'Test alarm', 'This is how your workout alarm will look.', false);
  else await Notifications.scheduleNotificationAsync({
    content: { title: 'Test alarm', body: 'This is how your workout alarm will look.', sound: true, data: { alarm: true } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL ?? 'timeInterval', seconds, channelId: 'workout-alarm' },
  });
}
