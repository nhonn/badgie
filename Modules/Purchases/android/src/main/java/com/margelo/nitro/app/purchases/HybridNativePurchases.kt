package com.margelo.nitro.app.purchases

import android.os.Handler
import android.os.Looper
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import com.revenuecat.purchases.PurchaseParams
import com.revenuecat.purchases.PurchasesConfiguration
import com.revenuecat.purchases.PurchasesException
import com.revenuecat.purchases.PurchasesTransactionException
import com.revenuecat.purchases.awaitCustomerInfo
import com.revenuecat.purchases.awaitLogIn
import com.revenuecat.purchases.awaitLogOut
import com.revenuecat.purchases.awaitOfferings
import com.revenuecat.purchases.awaitPurchase
import com.revenuecat.purchases.awaitRestore
import com.revenuecat.purchases.getOfferingsWith
import com.revenuecat.purchases.interfaces.UpdatedCustomerInfoListener
import java.util.Date
import com.revenuecat.purchases.CustomerInfo as RCCustomerInfo
import com.revenuecat.purchases.EntitlementInfo as RCEntitlementInfo
import com.revenuecat.purchases.LogLevel as RCLogLevel
import com.revenuecat.purchases.Offering as RCOffering
import com.revenuecat.purchases.Offerings as RCOfferings
import com.revenuecat.purchases.Package as RCPackage
import com.revenuecat.purchases.PackageType as RCPackageType
import com.revenuecat.purchases.Purchases as RCPurchases
import com.revenuecat.purchases.models.StoreProduct as RCStoreProduct

// This module's generated structs share names with RevenueCat's types, so RevenueCat's are imported with an RC prefix.
class HybridNativePurchases : HybridNativePurchasesSpec() {
  companion object : HybridNativePurchasesSpec.Companion {
    private var listener: Callback<(customerInfo: CustomerInfo) -> Unit>? = null

    override val isConfigured: Boolean
      get() = RCPurchases.isConfigured

    override fun configure(apiKey: String, appUserId: String?) {
      // A JS reload runs configure again; the SDK must only be configured once per process.
      if (RCPurchases.isConfigured) return
      val context = AndroidHost.context.applicationContext
      val configuration = PurchasesConfiguration.Builder(context, apiKey).appUserID(appUserId).build()
      val purchases = RCPurchases.configure(configuration)
      purchases.updatedCustomerInfoListener = UpdatedCustomerInfoListener { info ->
        listener?.callAndForget(info.toNitro())
      }
    }

    override fun setLogLevel(level: LogLevel) {
      RCPurchases.logLevel =
        when (level) {
          LogLevel.VERBOSE -> RCLogLevel.VERBOSE
          LogLevel.DEBUG -> RCLogLevel.DEBUG
          LogLevel.INFO -> RCLogLevel.INFO
          LogLevel.WARN -> RCLogLevel.WARN
          LogLevel.ERROR -> RCLogLevel.ERROR
        }
    }

    override fun getAppUserId(): String = shared().appUserID

    override fun getCustomerInfo(): Promise<CustomerInfo> {
      val purchases = shared()
      return Promise.async { purchases.awaitCustomerInfo().toNitro() }
    }

    override fun getOfferings(): Promise<Offerings> {
      val purchases = shared()
      return Promise.async { purchases.awaitOfferings().toNitro() }
    }

    override fun purchasePackage(offeringIdentifier: String, packageIdentifier: String): Promise<CustomerInfo?> {
      val purchases = shared()
      val activity = AndroidHost.activity
      return Promise.async {
        val offering =
          purchases.awaitOfferings().all[offeringIdentifier]
            ?: throw IllegalArgumentException("No offering $offeringIdentifier.")
        val pkg =
          offering.availablePackages.find { it.identifier == packageIdentifier }
            ?: throw IllegalArgumentException("No package $packageIdentifier in offering $offeringIdentifier.")
        try {
          purchases.awaitPurchase(PurchaseParams.Builder(activity, pkg).build()).customerInfo.toNitro()
        } catch (error: PurchasesTransactionException) {
          if (error.userCancelled) null else throw error
        }
      }
    }

    override fun restorePurchases(): Promise<CustomerInfo> {
      val purchases = shared()
      return Promise.async { purchases.awaitRestore().toNitro() }
    }

    override fun logIn(appUserId: String): Promise<LogInResult> {
      val purchases = shared()
      return Promise.async {
        val result = purchases.awaitLogIn(appUserId)
        LogInResult(result.customerInfo.toNitro(), result.created)
      }
    }

    override fun logOut(): Promise<CustomerInfo> {
      val purchases = shared()
      return Promise.async { purchases.awaitLogOut().toNitro() }
    }

    override fun setCustomerInfoListener(listener: Callback<(customerInfo: CustomerInfo) -> Unit>?) {
      this.listener = listener
    }

    override fun presentPaywall(placementIdentifier: String): Promise<PaywallResult> {
      val purchases = shared()
      val promise = Promise<PaywallResult>()
      purchases.getOfferingsWith(
        onError = { error -> promise.reject(PurchasesException(error)) },
        onSuccess = { offerings ->
          val offering =
            offerings.getCurrentOfferingForPlacement(placementIdentifier)
              ?: offerings.all[placementIdentifier]
              ?: offerings.current
          if (offering == null) {
            promise.resolve(PaywallResult.NOTPRESENTED)
          } else {
            Handler(Looper.getMainLooper()).post {
              PaywallLauncher.launch(offering) { result -> promise.resolve(result) }
            }
          }
        },
      )
      return promise
    }

    private fun shared(): RCPurchases {
      check(RCPurchases.isConfigured) { "Call Purchases.configure before using RevenueCat." }
      return RCPurchases.sharedInstance
    }
  }
}

private fun Date?.toMilliseconds(): Double? = this?.time?.toDouble()

private fun RCCustomerInfo.toNitro() =
  CustomerInfo(
    originalAppUserId = originalAppUserId,
    entitlements = entitlements.all.values.sortedBy { it.identifier }.map { it.toNitro() }.toTypedArray(),
    activeSubscriptions = activeSubscriptions.sorted().toTypedArray(),
    allPurchasedProductIdentifiers = allPurchasedProductIds.sorted().toTypedArray(),
    latestExpirationDate = latestExpirationDate.toMilliseconds(),
    managementUrl = managementURL?.toString(),
  )

private fun RCEntitlementInfo.toNitro() =
  EntitlementInfo(
    identifier = identifier,
    isActive = isActive,
    willRenew = willRenew,
    productIdentifier = productIdentifier,
    isSandbox = isSandbox,
    latestPurchaseDate = latestPurchaseDate.toMilliseconds(),
    expirationDate = expirationDate.toMilliseconds(),
  )

private fun RCOfferings.toNitro() =
  Offerings(
    current = current?.toNitro(),
    all = all.values.sortedBy { it.identifier }.map { it.toNitro() }.toTypedArray(),
  )

private fun RCOffering.toNitro() =
  Offering(
    identifier = identifier,
    serverDescription = serverDescription,
    packages = availablePackages.map { it.toNitro() }.toTypedArray(),
  )

private fun RCPackage.toNitro() =
  Package(
    identifier = identifier,
    offeringIdentifier = presentedOfferingContext.offeringIdentifier,
    packageType = packageType.toNitro(),
    product = product.toNitro(),
  )

private fun RCPackageType.toNitro() =
  when (this) {
    RCPackageType.UNKNOWN -> PackageType.UNKNOWN
    RCPackageType.CUSTOM -> PackageType.CUSTOM
    RCPackageType.LIFETIME -> PackageType.LIFETIME
    RCPackageType.ANNUAL -> PackageType.ANNUAL
    RCPackageType.SIX_MONTH -> PackageType.SIXMONTH
    RCPackageType.THREE_MONTH -> PackageType.THREEMONTH
    RCPackageType.TWO_MONTH -> PackageType.TWOMONTH
    RCPackageType.MONTHLY -> PackageType.MONTHLY
    RCPackageType.WEEKLY -> PackageType.WEEKLY
  }

private fun RCStoreProduct.toNitro() =
  StoreProduct(
    identifier = id,
    title = title,
    description = description,
    price = price.amountMicros / 1_000_000.0,
    priceString = price.formatted,
    currencyCode = price.currencyCode,
    subscriptionPeriod = period?.iso8601,
  )
