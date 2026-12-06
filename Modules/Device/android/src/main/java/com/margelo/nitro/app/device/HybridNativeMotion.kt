package com.margelo.nitro.app.device

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost

/** Same axes as expo-sensors on Android, so the source app's arithmetic carries over. */
class HybridNativeMotion : HybridNativeMotionSpec() {
  companion object : HybridNativeMotionSpec.Companion {
    private val handler = Handler(Looper.getMainLooper())
    private var motionListener: SensorEventListener? = null
    private var accelerometerListener: SensorEventListener? = null

    private val sensors: SensorManager
      get() = AndroidHost.context.applicationContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager

    override val isDeviceMotionAvailable: Boolean
      get() = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) != null

    override val isAccelerometerAvailable: Boolean
      get() = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null

    override fun setDeviceMotionListener(intervalMs: Double, listener: Callback<(beta: Double, gamma: Double) -> Unit>?) {
      motionListener?.let(sensors::unregisterListener)
      motionListener = null
      val sensor = sensors.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) ?: return
      listener ?: return
      val matrix = FloatArray(9)
      val orientation = FloatArray(3)
      val next =
        object : SensorEventListener {
          override fun onSensorChanged(event: SensorEvent) {
            SensorManager.getRotationMatrixFromVector(matrix, event.values)
            SensorManager.getOrientation(matrix, orientation)
            listener.callAndForget(-orientation[1].toDouble(), orientation[2].toDouble())
          }

          override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) = Unit
        }
      motionListener = next
      sensors.registerListener(next, sensor, (intervalMs * 1000).toInt(), handler)
    }

    override fun setAccelerometerListener(intervalMs: Double, listener: Callback<(x: Double, y: Double) -> Unit>?) {
      accelerometerListener?.let(sensors::unregisterListener)
      accelerometerListener = null
      val sensor = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return
      listener ?: return
      val next =
        object : SensorEventListener {
          override fun onSensorChanged(event: SensorEvent) {
            // Android reports +y upright; iOS (and the source app's math) expects -1 g.
            listener.callAndForget(
              -event.values[0].toDouble() / SensorManager.GRAVITY_EARTH,
              -event.values[1].toDouble() / SensorManager.GRAVITY_EARTH,
            )
          }

          override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) = Unit
        }
      accelerometerListener = next
      sensors.registerListener(next, sensor, (intervalMs * 1000).toInt(), handler)
    }
  }
}
