package com.margelo.nitro.app.purchases

import com.margelo.nitroui.runtime.NitroActivity
import com.margelo.nitroui.runtime.NitroActivityInitializer
import com.revenuecat.purchases.ui.revenuecatui.activity.PaywallActivityLauncher
import com.revenuecat.purchases.ui.revenuecatui.activity.PaywallResultHandler
import com.revenuecat.purchases.ui.revenuecatui.activity.PaywallResult as RCPaywallResult

/**
 * Registers the paywall launcher while each activity is created; activity-result launchers cannot be
 * registered once the activity has started.
 */
object PaywallLauncher : NitroActivityInitializer {
  private var launcher: PaywallActivityLauncher? = null
  private var pending: ((PaywallResult) -> Unit)? = null

  override fun onCreate(activity: NitroActivity) {
    launcher =
      PaywallActivityLauncher(
        activity,
        object : PaywallResultHandler {
          override fun onActivityResult(result: RCPaywallResult) {
            val mapped =
              when (result) {
                is RCPaywallResult.Purchased -> PaywallResult.PURCHASED
                is RCPaywallResult.Restored -> PaywallResult.RESTORED
                is RCPaywallResult.Cancelled -> PaywallResult.CANCELLED
                else -> PaywallResult.ERROR
              }
            val finish = pending
            pending = null
            finish?.invoke(mapped)
          }
        },
      )
  }

  /** Launches the paywall on the main thread; [finish] receives how it closed. */
  fun launch(offering: com.revenuecat.purchases.Offering, finish: (PaywallResult) -> Unit) {
    val current = launcher
    if (current == null) {
      finish(PaywallResult.NOTPRESENTED)
      return
    }
    pending?.invoke(PaywallResult.CANCELLED)
    pending = finish
    current.launch(offering)
  }
}
