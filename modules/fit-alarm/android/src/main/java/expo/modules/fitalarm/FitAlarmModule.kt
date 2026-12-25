package expo.modules.fitalarm

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FitAlarmModule : Module() {
  private val ctx get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FitAlarm")

    Function("schedule") { id: Int, atMs: Double, title: String, body: String, repeatWeekly: Boolean ->
      AlarmScheduler.schedule(ctx, id, atMs.toLong(), title, body, repeatWeekly)
    }
    Function("cancel") { id: Int -> AlarmScheduler.cancel(ctx, id) }
    Function("stop") { AlarmScheduler.stopRinging(ctx) }
    Function("canUseFullScreenIntent") { AlarmScheduler.canUseFullScreen(ctx) }
    Function("openFullScreenIntentSettings") {
      if (Build.VERSION.SDK_INT >= 34) {
        ctx.startActivity(
          Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:${ctx.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
      }
    }
  }
}
