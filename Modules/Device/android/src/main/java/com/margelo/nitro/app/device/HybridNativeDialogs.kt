package com.margelo.nitro.app.device

import android.app.AlertDialog
import android.content.DialogInterface
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost

class HybridNativeDialogs : HybridNativeDialogsSpec() {
  companion object : HybridNativeDialogsSpec.Companion {
    /** Same button mapping as React Native's Alert: last → positive, previous → negative, previous → neutral. */
    override fun alert(title: String, message: String?, buttons: Array<AlertButton>, cancelable: Boolean): Promise<Double> {
      val promise = Promise<Double>()
      val activity = AndroidHost.activity
      onMain {
        var settled = false
        fun settle(index: Int) {
          if (settled) return
          settled = true
          promise.resolve(index.toDouble())
        }
        val entries = if (buttons.isEmpty()) arrayOf(AlertButton("OK", null)) else buttons.takeLast(3).toTypedArray()
        val offset = buttons.size - entries.size
        val builder = AlertDialog.Builder(activity).setTitle(title).setCancelable(cancelable)
        if (message != null) builder.setMessage(message)
        val slots = listOf(DialogInterface.BUTTON_POSITIVE, DialogInterface.BUTTON_NEGATIVE, DialogInterface.BUTTON_NEUTRAL)
        entries.reversed().forEachIndexed { reversedIndex, button ->
          val index = offset + entries.size - 1 - reversedIndex
          val listener = DialogInterface.OnClickListener { _, _ -> settle(index) }
          when (slots[reversedIndex]) {
            DialogInterface.BUTTON_POSITIVE -> builder.setPositiveButton(button.text, listener)
            DialogInterface.BUTTON_NEGATIVE -> builder.setNegativeButton(button.text, listener)
            else -> builder.setNeutralButton(button.text, listener)
          }
        }
        builder.setOnDismissListener { settle(-1) }
        builder.show()
      }
      return promise
    }
  }
}
