package expo.modules.fitalarm

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import org.json.JSONObject

object AlarmScheduler {
  const val ACTION_FIRE = "expo.modules.fitalarm.FIRE"
  const val ACTION_SNOOZE = "expo.modules.fitalarm.SNOOZE"
  const val ACTION_DISMISS = "expo.modules.fitalarm.DISMISS"
  const val NOTIF_ID = 4242
  const val SNOOZE_ALARM_ID = 199
  private const val PREFS = "fitalarm_store"
  private const val WEEK_MS = 7L * 24 * 60 * 60 * 1000

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun launchIntent(ctx: Context, id: Int): Intent =
    Intent(Intent.ACTION_VIEW, Uri.parse("aifit://alarm?id=$id")).apply {
      setPackage(ctx.packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    }

  private fun fireIntent(ctx: Context, id: Int): PendingIntent =
    PendingIntent.getBroadcast(
      ctx, id,
      Intent(ctx, AlarmReceiver::class.java).setAction(ACTION_FIRE).putExtra("id", id),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

  fun schedule(ctx: Context, id: Int, at: Long, title: String, body: String, repeat: Boolean) {
    val o = JSONObject().put("at", at).put("title", title).put("body", body).put("repeat", repeat)
    prefs(ctx).edit().putString(id.toString(), o.toString()).apply()
    arm(ctx, id, at)
  }

  /** setAlarmClock is exempt from Doze and does not need the exact-alarm permission. */
  private fun arm(ctx: Context, id: Int, at: Long) {
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val show = PendingIntent.getActivity(
      ctx, id, launchIntent(ctx, id), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    am.setAlarmClock(AlarmManager.AlarmClockInfo(at, show), fireIntent(ctx, id))
  }

  fun cancel(ctx: Context, id: Int) {
    prefs(ctx).edit().remove(id.toString()).apply()
    (ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(fireIntent(ctx, id))
  }

  fun get(ctx: Context, id: Int): JSONObject? =
    prefs(ctx).getString(id.toString(), null)?.let { runCatching { JSONObject(it) }.getOrNull() }

  /** After firing: repeating alarms move one week ahead, one-shot alarms are forgotten. */
  fun afterFire(ctx: Context, id: Int) {
    val o = get(ctx, id) ?: return
    if (o.optBoolean("repeat")) {
      var next = o.getLong("at") + WEEK_MS
      while (next <= System.currentTimeMillis()) next += WEEK_MS
      o.put("at", next)
      prefs(ctx).edit().putString(id.toString(), o.toString()).apply()
      arm(ctx, id, next)
    } else {
      prefs(ctx).edit().remove(id.toString()).apply()
    }
  }

  fun rescheduleAll(ctx: Context) {
    val now = System.currentTimeMillis()
    for ((k, v) in prefs(ctx).all) {
      val id = k.toIntOrNull() ?: continue
      val o = runCatching { JSONObject(v as String) }.getOrNull() ?: continue
      var at = o.getLong("at")
      if (at <= now) {
        if (!o.optBoolean("repeat")) { prefs(ctx).edit().remove(k).apply(); continue }
        while (at <= now) at += WEEK_MS
        o.put("at", at)
        prefs(ctx).edit().putString(k, o.toString()).apply()
      }
      arm(ctx, id, at)
    }
  }

  fun stopRinging(ctx: Context) {
    (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).cancel(NOTIF_ID)
  }

  fun canUseFullScreen(ctx: Context): Boolean =
    if (Build.VERSION.SDK_INT >= 34)
      (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).canUseFullScreenIntent()
    else true
}
