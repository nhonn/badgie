package com.margelo.nitro.app.viewfx

import android.content.res.ColorStateList
import android.view.ContextThemeWrapper
import android.widget.ProgressBar
import androidx.annotation.Keep
import com.facebook.proguard.annotations.DoNotStrip
import com.google.android.material.materialswitch.MaterialSwitch
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.NativeView
import com.margelo.nitro.renderer.ViewOperations
import com.margelo.nitro.renderer.ViewState

@Keep
@DoNotStrip
class HybridSwitchView private constructor(private val switch: MaterialSwitch, override val nativeState: ViewState) :
  HybridSwitchViewSpec(), NativeView, ViewOperations by nativeState {
  private var applying = false
  private val defaultTrack: ColorStateList? = switch.trackTintList

  init {
    nativeState.bind(this)
    switch.setOnCheckedChangeListener { _, checked ->
      if (!applying) onValueChange?.callAndForget(checked)
    }
  }

  override var value: Boolean
    get() = switch.isChecked
    set(next) {
      if (switch.isChecked == next) return
      applying = true
      switch.isChecked = next
      applying = false
    }

  override var isEnabled: Boolean
    get() = switch.isEnabled
    set(next) {
      switch.isEnabled = next
    }

  override var onTintColor: Double? = null
    set(next) {
      field = next
      switch.trackTintList =
        if (next == null) defaultTrack
        else {
          val unchecked = defaultTrack?.getColorForState(intArrayOf(), defaultTrack.defaultColor) ?: 0
          checkedColors(rgbaToArgb(next), unchecked)
        }
    }

  override var onValueChange: Callback<(value: Boolean) -> Unit>? = null

  companion object : HybridSwitchViewSpec.Companion {
    override fun constructor(): HybridSwitchView {
      val context =
        ContextThemeWrapper(AndroidHost.context, com.google.android.material.R.style.Theme_Material3_DayNight)
      val switch = MaterialSwitch(context)
      return HybridSwitchView(switch, ViewState(switch))
    }
  }
}

@Keep
@DoNotStrip
class HybridSpinnerView private constructor(private val bar: ProgressBar, override val nativeState: ViewState) :
  HybridSpinnerViewSpec(), NativeView, ViewOperations by nativeState {
  init {
    nativeState.bind(this)
    bar.isIndeterminate = true
  }

  override var color: Double? = null
    set(next) {
      field = next
      bar.indeterminateTintList = next?.let { ColorStateList.valueOf(rgbaToArgb(it)) }
    }

  override var large: Boolean = false

  companion object : HybridSpinnerViewSpec.Companion {
    override fun constructor(): HybridSpinnerView {
      val bar = ProgressBar(AndroidHost.context)
      return HybridSpinnerView(bar, ViewState(bar))
    }
  }
}
