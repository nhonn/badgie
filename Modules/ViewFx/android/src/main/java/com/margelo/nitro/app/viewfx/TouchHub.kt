package com.margelo.nitro.app.viewfx

import android.app.Activity
import android.graphics.Matrix
import android.view.MotionEvent
import android.view.View
import android.view.Window
import com.margelo.nitro.renderer.AndroidHost

/** Receives every touch of the activity window before it is dispatched. Observers must not consume it. */
internal interface TouchObserver {
  fun onWindowTouch(event: MotionEvent)
}

/**
 * Wraps the activity's `Window.Callback` once, so observers see touches without becoming the views' touch
 * listener (the renderer's gesture dispatcher owns that slot).
 */
internal object TouchHub {
  private val observers = LinkedHashSet<TouchObserver>()
  private var installedOn: Activity? = null

  fun add(observer: TouchObserver) {
    observers.add(observer)
    install()
  }

  fun remove(observer: TouchObserver) {
    observers.remove(observer)
  }

  private fun install() {
    val activity = AndroidHost.activity
    if (installedOn === activity && activity.window.callback is ObservingCallback) return
    val window = activity.window
    val current = window.callback
    if (current !is ObservingCallback) window.callback = ObservingCallback(current)
    installedOn = activity
  }

  private fun dispatch(event: MotionEvent) {
    if (observers.isEmpty()) return
    for (observer in observers.toList()) observer.onWindowTouch(event)
  }

  private class ObservingCallback(private val base: Window.Callback) : Window.Callback by base {
    override fun dispatchTouchEvent(event: MotionEvent): Boolean {
      dispatch(event)
      return base.dispatchTouchEvent(event)
    }
  }
}

/** Maps screen points into a view's local, untransformed coordinates. */
internal class ScreenToView(private val view: View) {
  private val matrix = Matrix()
  private val inverse = Matrix()
  private val point = FloatArray(2)

  /** Returns local pixels, or null when the view's transform is not invertible. */
  fun map(screenX: Float, screenY: Float): FloatArray? {
    matrix.reset()
    view.transformMatrixToGlobal(matrix)
    if (!matrix.invert(inverse)) return null
    point[0] = screenX
    point[1] = screenY
    inverse.mapPoints(point)
    return point
  }

  fun contains(screenX: Float, screenY: Float): Boolean {
    if (!view.isAttachedToWindow || !view.isShown) return false
    val local = map(screenX, screenY) ?: return false
    return local[0] >= 0 && local[1] >= 0 && local[0] <= view.width && local[1] <= view.height
  }
}

/** Centroid of the active pointers, skipping the one lifting in a pointer-up event. */
internal fun MotionEvent.centroid(screen: Boolean): Pair<Float, Float> {
  val skip =
    if (actionMasked == MotionEvent.ACTION_POINTER_UP || actionMasked == MotionEvent.ACTION_UP) actionIndex else -1
  var sumX = 0f
  var sumY = 0f
  var count = 0
  for (index in 0 until pointerCount) {
    if (index == skip && pointerCount > 1) continue
    sumX += if (screen) getRawX(index) else getX(index)
    sumY += if (screen) getRawY(index) else getY(index)
    count++
  }
  return Pair(sumX / count, sumY / count)
}
