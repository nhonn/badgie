package com.margelo.nitro.app.device

import android.content.ActivityNotFoundException
import android.content.Intent
import android.database.ContentObserver
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import java.util.Locale
import java.util.UUID

class HybridNativeApp : HybridNativeAppSpec() {
  companion object : HybridNativeAppSpec.Companion {
    private var appStateListener: Callback<(state: AppStateStatus) -> Unit>? = null
    private var reduceMotionListener: Callback<(enabled: Boolean) -> Unit>? = null
    private var observing = false

    private val context
      get() = AndroidHost.context.applicationContext

    private val packageInfo
      get() = context.packageManager.getPackageInfo(context.packageName, 0)

    override val version: String
      get() = packageInfo.versionName ?: ""

    override val buildNumber: String
      get() =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) packageInfo.longVersionCode.toString()
        else @Suppress("DEPRECATION") packageInfo.versionCode.toString()

    override val languageCode: String
      get() = Locale.getDefault().language

    override fun randomUUID(): String = UUID.randomUUID().toString()

    override val appState: AppStateStatus
      get() {
        val state = ProcessLifecycleOwner.get().lifecycle.currentState
        return when {
          state.isAtLeast(Lifecycle.State.RESUMED) -> AppStateStatus.ACTIVE
          state.isAtLeast(Lifecycle.State.STARTED) -> AppStateStatus.INACTIVE
          else -> AppStateStatus.BACKGROUND
        }
      }

    override fun setAppStateListener(listener: Callback<(state: AppStateStatus) -> Unit>?) {
      appStateListener = listener
      observeIfNeeded()
    }

    override val isReduceMotionEnabled: Boolean
      get() = Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f

    override fun setReduceMotionListener(listener: Callback<(enabled: Boolean) -> Unit>?) {
      reduceMotionListener = listener
      observeIfNeeded()
    }

    override fun takeInitialURL(): String? = IncomingLinks.takeInitial()

    override fun setURLListener(listener: Callback<(url: String) -> Unit>?) {
      IncomingLinks.listener = listener?.let { callback -> { url: String -> callback.callAndForget(url) } }
    }

    override fun openURL(url: String): Promise<Unit> {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url).normalizeScheme())
      // The application context has no task of its own to open the other app in.
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      return try {
        context.startActivity(intent)
        Promise.resolved(Unit)
      } catch (error: ActivityNotFoundException) {
        Promise.rejected(IllegalArgumentException("No app could open $url.", error))
      }
    }

    private fun observeIfNeeded() {
      if (observing) return
      observing = true
      onMain {
        ProcessLifecycleOwner.get()
          .lifecycle
          .addObserver(
            object : DefaultLifecycleObserver {
              override fun onResume(owner: LifecycleOwner) {
                appStateListener?.callAndForget(AppStateStatus.ACTIVE)
              }

              override fun onPause(owner: LifecycleOwner) {
                appStateListener?.callAndForget(AppStateStatus.INACTIVE)
              }

              override fun onStop(owner: LifecycleOwner) {
                appStateListener?.callAndForget(AppStateStatus.BACKGROUND)
              }
            }
          )
        context.contentResolver.registerContentObserver(
          Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE),
          false,
          object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean, uri: Uri?) {
              reduceMotionListener?.callAndForget(isReduceMotionEnabled)
            }
          },
        )
      }
    }
  }
}

/** Deep links handed over by the app's activity. */
object IncomingLinks {
  private var initial: String? = null
  private var initialTaken = false
  internal var listener: ((String) -> Unit)? = null

  /** Call from `onCreate` and `onNewIntent` with `intent.data`, on the main thread. */
  @JvmStatic
  fun receive(uri: Uri?) {
    val value = uri?.toString() ?: return
    if (!initialTaken && initial == null) {
      initial = value
      return
    }
    listener?.invoke(value)
  }

  internal fun takeInitial(): String? {
    initialTaken = true
    return initial.also { initial = null }
  }
}
