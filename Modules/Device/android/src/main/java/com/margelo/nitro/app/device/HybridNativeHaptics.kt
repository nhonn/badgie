package com.margelo.nitro.app.device

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import com.margelo.nitro.renderer.AndroidHost

/** Waveforms from expo-haptics, so feedback matches the React Native build. */
class HybridNativeHaptics : HybridNativeHapticsSpec() {
  companion object : HybridNativeHapticsSpec.Companion {
    override fun impactLight() = vibrate(longArrayOf(0, 50), intArrayOf(0, 30))

    override fun selection() = vibrate(longArrayOf(0, 50), intArrayOf(0, 30))

    override fun notifySuccess() = vibrate(longArrayOf(0, 40, 100, 40), intArrayOf(0, 50, 0, 60))

    private fun vibrate(timings: LongArray, amplitudes: IntArray) {
      val context = AndroidHost.context.applicationContext
      val vibrator =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
        } else {
          @Suppress("DEPRECATION")
          context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
        }
      if (!vibrator.hasVibrator()) return
      vibrator.vibrate(VibrationEffect.createWaveform(timings, amplitudes, -1))
    }
  }
}
