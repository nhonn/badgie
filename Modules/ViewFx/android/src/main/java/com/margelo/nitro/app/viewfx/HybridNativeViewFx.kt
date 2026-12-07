package com.margelo.nitro.app.viewfx

import android.graphics.Color
import android.graphics.Typeface
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.TextView
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridTextInputSpec
import com.margelo.nitro.renderer.HybridViewSpec

class HybridNativeViewFx : HybridNativeViewFxSpec() {
  companion object : HybridNativeViewFxSpec.Companion {
    override fun setTransform(view: HybridViewSpec, matrix: DoubleArray) {
      require(matrix.size == 16) { "setTransform expects 16 numbers." }
      MatrixDecomposition.apply(view.androidView, matrix)
    }

    override fun resetTransform(view: HybridViewSpec) {
      MatrixDecomposition.reset(view.androidView)
    }

    override fun setZIndex(view: HybridViewSpec, zIndex: Double) {
      val target = view.androidView
      // Z orders siblings; the outline shadow it would cast is hidden.
      target.outlineAmbientShadowColor = Color.TRANSPARENT
      target.outlineSpotShadowColor = Color.TRANSPARENT
      target.translationZ = zIndex.toFloat()
    }

    override fun setFontWeight(view: HybridViewSpec, weight: FontWeightName) {
      val text = view.androidView as? TextView ?: return
      text.typeface = Typeface.create(Typeface.DEFAULT, weight.numeric, false)
    }

    override fun styleTextInput(input: HybridTextInputSpec, style: TextInputStyle) {
      val edit = input.androidView as? EditText ?: return
      style.fontSize?.let { edit.setTextSize(TypedValue.COMPLEX_UNIT_SP, it.toFloat()) }
      style.fontWeight?.let { edit.typeface = Typeface.create(Typeface.DEFAULT, it.numeric, false) }
      style.color?.let { edit.setTextColor(rgbaToArgb(it)) }
      style.placeholderColor?.let { edit.setHintTextColor(rgbaToArgb(it)) }
      style.selectionColor?.let {
        val color = rgbaToArgb(it)
        edit.textCursorDrawable?.setTint(color)
        edit.highlightColor = (color and 0x00ffffff) or 0x55000000
      }
      style.textAlign?.let {
        val horizontal =
          when (it) {
            InputTextAlign.LEFT -> Gravity.START
            InputTextAlign.CENTER -> Gravity.CENTER_HORIZONTAL
            InputTextAlign.RIGHT -> Gravity.END
          }
        edit.gravity = horizontal or (edit.gravity and Gravity.VERTICAL_GRAVITY_MASK)
      }
      if (style.keyboardType != null || style.autoCapitalize != null || style.autoCorrect != null) {
        val multiline = edit.inputType and InputType.TYPE_TEXT_FLAG_MULTI_LINE
        var type = InputType.TYPE_CLASS_TEXT or multiline
        if (style.keyboardType == InputKeyboardType.URL) type = type or InputType.TYPE_TEXT_VARIATION_URI
        if (style.autoCapitalize != InputAutoCapitalize.NONE) type = type or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
        type =
          if (style.autoCorrect == false) type or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
          else type or InputType.TYPE_TEXT_FLAG_AUTO_CORRECT
        val typeface = edit.typeface
        edit.inputType = type
        edit.typeface = typeface
      }
    }

    override fun styleTabBar(style: TabBarStyle) {
      val root = AndroidHost.activity.findViewById<ViewGroup>(android.R.id.content) ?: return
      val bar = find(root) ?: return
      val inactive = rgbaToArgb(style.inactiveTintColor)
      val colors = checkedColors(rgbaToArgb(style.tintColor), inactive)
      bar.setBackgroundColor(rgbaToArgb(style.backgroundColor))
      bar.itemIconTintList = colors
      bar.itemTextColor = colors
      bar.itemActiveIndicatorColor = colors.withAlpha(0x22)
      // The ripple is otherwise resolved from the theme the bar was created with, which can lag the app's mode.
      bar.itemRippleColor = colors.withAlpha(0x33)
    }

    private fun find(view: View): BottomNavigationView? {
      if (view is BottomNavigationView) return view
      if (view !is ViewGroup) return null
      for (index in 0 until view.childCount) find(view.getChildAt(index))?.let { return it }
      return null
    }
  }
}

internal val FontWeightName.numeric: Int
  get() =
    when (this) {
      FontWeightName.LIGHT -> 300
      FontWeightName.REGULAR -> 400
      FontWeightName.MEDIUM -> 500
      FontWeightName.SEMIBOLD -> 600
      FontWeightName.BOLD -> 700
    }
