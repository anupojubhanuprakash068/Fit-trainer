package expo.modules.fitalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat

class AlarmReceiver : BroadcastReceiver() {
  companion object {
    const val CHANNEL = "fit_alarm_v1"
  }

  override fun onReceive(ctx: Context, intent: Intent) {
    val id = intent.getIntExtra("id", 0)
    when (intent.action) {
      AlarmScheduler.ACTION_FIRE -> fire(ctx, id)
      AlarmScheduler.ACTION_SNOOZE -> {
        AlarmScheduler.stopRinging(ctx)
        AlarmScheduler.schedule(
          ctx, AlarmScheduler.SNOOZE_ALARM_ID, System.currentTimeMillis() + 10 * 60_000L,
          "Snooze is over", "Your trainer is ready when you are.", false
        )
      }
      AlarmScheduler.ACTION_DISMISS -> AlarmScheduler.stopRinging(ctx)
    }
  }

  private fun fire(ctx: Context, id: Int) {
    val info = AlarmScheduler.get(ctx, id)
    val title = info?.optString("title") ?: "Time to train"
    val body = info?.optString("body") ?: "Your trainer is ready."

    // keep the CPU awake long enough to post the notification and light the screen
    runCatching {
      val pm = ctx.getSystemService(Context.POWER_SERVICE) as PowerManager
      @Suppress("DEPRECATION")
      pm.newWakeLock(PowerManager.FULL_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP, "aifit:alarm")
        .acquire(15_000L)
    }

    val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) {
      val ch = NotificationChannel(CHANNEL, "Workout alarm", NotificationManager.IMPORTANCE_HIGH).apply {
        description = "Rings at your workout time"
        setSound(
          RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM),
          AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
        )
        enableVibration(true)
        vibrationPattern = longArrayOf(0, 700, 400, 700, 400, 700)
        lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        setBypassDnd(true)
      }
      nm.createNotificationChannel(ch)
    }

    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    val open = PendingIntent.getActivity(ctx, id, AlarmScheduler.launchIntent(ctx, id), flags)
    fun action(a: String, code: Int) = PendingIntent.getBroadcast(
      ctx, code, Intent(ctx, AlarmReceiver::class.java).setAction(a).putExtra("id", id), flags
    )

    val n = NotificationCompat.Builder(ctx, CHANNEL)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(title).setContentText(body)
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true).setAutoCancel(false)
      .setContentIntent(open)
      .setFullScreenIntent(open, true)
      .addAction(0, "Snooze 10 min", action(AlarmScheduler.ACTION_SNOOZE, 9001))
      .addAction(0, "Dismiss", action(AlarmScheduler.ACTION_DISMISS, 9002))
      .build()
    n.flags = n.flags or Notification.FLAG_INSISTENT // keep ringing/vibrating until handled
    nm.notify(AlarmScheduler.NOTIF_ID, n)

    AlarmScheduler.afterFire(ctx, id)
  }
}
