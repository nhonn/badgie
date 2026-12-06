package com.margelo.nitro.app.device

import android.os.Handler
import android.os.Looper

private val mainHandler = Handler(Looper.getMainLooper())

/** Runs [block] now when called on the main thread, otherwise posts it there. */
internal fun onMain(block: () -> Unit) {
  if (Looper.myLooper() == Looper.getMainLooper()) block() else mainHandler.post(block)
}
