package com.margelo.nitro.app.viewfx

import android.content.res.ColorStateList
import android.view.View
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView

/** The Android view behind a renderer hybrid view. */
internal val HybridViewSpec.androidView: View
  get() = (this as? NativeView)?.nativeState?.view ?: error("$this is not a NitroUI native view.")

/** 0xRRGGBBAA (the renderer's color format) to Android's 0xAARRGGBB. */
internal fun rgbaToArgb(color: Double): Int {
  val rgba = color.toLong() and 0xffffffffL
  return (((rgba and 0xff) shl 24) or (rgba shr 8)).toInt()
}

internal fun checkedColors(checked: Int, unchecked: Int) =
  ColorStateList(
    arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf()),
    intArrayOf(checked, unchecked),
  )
