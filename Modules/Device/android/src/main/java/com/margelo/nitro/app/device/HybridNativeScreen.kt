package com.margelo.nitro.app.device

import android.content.res.Configuration
import android.provider.Settings
import android.view.WindowManager
import androidx.core.view.WindowCompat
import com.margelo.nitro.renderer.AndroidHost

class HybridNativeScreen : HybridNativeScreenSpec() {
  companion object : HybridNativeScreenSpec.Companion {
    override fun getBrightness(): Double {
      val activity = AndroidHost.activity
      val value = activity.window.attributes.screenBrightness
      if (value >= 0) return value.toDouble()
      return try {
        Settings.System.getInt(activity.contentResolver, Settings.System.SCREEN_BRIGHTNESS) / 255.0
      } catch (_: Settings.SettingNotFoundException) {
        1.0
      }
    }

    override fun setBrightness(value: Double) {
      val window = AndroidHost.activity.window
      onMain {
        val attributes = window.attributes
        attributes.screenBrightness = value.coerceIn(0.0, 1.0).toFloat()
        window.attributes = attributes
      }
    }

    override fun setKeepAwake(enabled: Boolean) {
      val window = AndroidHost.activity.window
      onMain {
        if (enabled) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      }
    }

    override fun setStatusBarStyle(style: StatusBarStyle) {
      val activity = AndroidHost.activity
      onMain {
        val night =
          activity.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK ==
            Configuration.UI_MODE_NIGHT_YES
        val lightBars =
          when (style) {
            StatusBarStyle.AUTO -> !night
            StatusBarStyle.LIGHT -> false
            StatusBarStyle.DARK -> true
          }
        WindowCompat.getInsetsController(activity.window, activity.window.decorView).isAppearanceLightStatusBars =
          lightBars
      }
    }
  }
}
