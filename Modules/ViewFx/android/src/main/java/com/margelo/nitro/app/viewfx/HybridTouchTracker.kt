package com.margelo.nitro.app.viewfx

import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec

class HybridTouchTracker : HybridTouchTrackerSpec(), TouchObserver {
  private var view: View? = null
  private var mapper: ScreenToView? = null
  private var tracking = false

  override var isEnabled: Boolean = true
    set(value) {
      field = value
      if (!value && tracking) {
        tracking = false
      }
    }

  override var onTouch: Callback<(event: TouchEvent) -> Unit>? = null

  override fun attach(view: HybridViewSpec) {
    detach()
    val target = view.androidView
    this.view = target
    mapper = ScreenToView(target)
    TouchHub.add(this)
  }

  override fun detach() {
    TouchHub.remove(this)
    view = null
    mapper = null
    tracking = false
  }

  override fun onWindowTouch(event: MotionEvent) {
    val mapper = mapper ?: return
    val view = view ?: return
    val phase =
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          val (screenX, screenY) = event.centroid(screen = true)
          tracking = isEnabled && mapper.contains(screenX, screenY)
          TouchPhase.BEGAN
        }
        MotionEvent.ACTION_MOVE, MotionEvent.ACTION_POINTER_DOWN, MotionEvent.ACTION_POINTER_UP -> TouchPhase.MOVED
        MotionEvent.ACTION_UP -> TouchPhase.ENDED
        MotionEvent.ACTION_CANCEL -> TouchPhase.CANCELLED
        else -> return
      }
    if (!tracking) return
    val density = view.resources.displayMetrics.density
    val (screenX, screenY) = event.centroid(screen = true)
    val (windowX, windowY) = event.centroid(screen = false)
    val local = mapper.map(screenX, screenY) ?: return
    val ending = phase == TouchPhase.ENDED || phase == TouchPhase.CANCELLED
    val remaining =
      when {
        ending -> 0
        event.actionMasked == MotionEvent.ACTION_POINTER_UP -> event.pointerCount - 1
        else -> event.pointerCount
      }
    onTouch?.callAndForget(
      TouchEvent(
        phase,
        (local[0] / density).toDouble(),
        (local[1] / density).toDouble(),
        (windowX / density).toDouble(),
        (windowY / density).toDouble(),
        event.eventTime.toDouble(),
        remaining.toDouble(),
      )
    )
    if (ending) tracking = false
  }

  companion object : HybridTouchTrackerSpec.Companion {
    override fun constructor() = HybridTouchTracker()
  }
}

class HybridPinchTracker : HybridPinchTrackerSpec(), TouchObserver {
  private var view: View? = null
  private var mapper: ScreenToView? = null
  private var tracking = false
  private var scale = 1.0
  private var screenOffsetX = 0f
  private var screenOffsetY = 0f

  override var isEnabled: Boolean = true
  override var onPinch: Callback<(event: PinchEvent) -> Unit>? = null

  private val detector =
    ScaleGestureDetector(
        AndroidHost.context,
        object : ScaleGestureDetector.OnScaleGestureListener {
          override fun onScaleBegin(detector: ScaleGestureDetector): Boolean {
            scale = 1.0
            emit(TouchPhase.BEGAN, detector)
            return true
          }

          override fun onScale(detector: ScaleGestureDetector): Boolean {
            scale *= detector.scaleFactor
            emit(TouchPhase.MOVED, detector)
            return true
          }

          override fun onScaleEnd(detector: ScaleGestureDetector) {
            emit(TouchPhase.ENDED, detector)
          }
        },
      )
      .apply { isQuickScaleEnabled = false }

  override fun attach(view: HybridViewSpec) {
    detach()
    val target = view.androidView
    this.view = target
    mapper = ScreenToView(target)
    TouchHub.add(this)
  }

  override fun detach() {
    TouchHub.remove(this)
    view = null
    mapper = null
    tracking = false
  }

  override fun onWindowTouch(event: MotionEvent) {
    val mapper = mapper ?: return
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      tracking = isEnabled && mapper.contains(event.rawX, event.rawY)
    }
    if (!tracking) return
    // Window coordinates to screen coordinates, for the focal point.
    screenOffsetX = event.rawX - event.x
    screenOffsetY = event.rawY - event.y
    detector.onTouchEvent(event)
    if (event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL) {
      tracking = false
    }
  }

  private fun emit(phase: TouchPhase, detector: ScaleGestureDetector) {
    val view = view ?: return
    val mapper = mapper ?: return
    val density = view.resources.displayMetrics.density
    val local = mapper.map(detector.focusX + screenOffsetX, detector.focusY + screenOffsetY) ?: return
    onPinch?.callAndForget(
      PinchEvent(phase, scale, (local[0] / density).toDouble(), (local[1] / density).toDouble())
    )
  }

  companion object : HybridPinchTrackerSpec.Companion {
    override fun constructor() = HybridPinchTracker()
  }
}
