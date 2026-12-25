package expo.modules.fitalarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Re-arms every saved alarm after reboot, app update, or clock/timezone change. */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(ctx: Context, intent: Intent) {
    AlarmScheduler.rescheduleAll(ctx)
  }
}
