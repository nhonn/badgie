import {
  NativePurchases,
  type CustomerInfo,
  type LogLevel,
  type Package,
  type PaywallResult,
} from './NativePurchases.nitro'

type CustomerInfoListener = (customerInfo: CustomerInfo) => void

const listeners = new Set<CustomerInfoListener>()

function emit(customerInfo: CustomerInfo) {
  for (const listener of listeners) listener(customerInfo)
}

/** RevenueCat in-app purchases. Call `configure` once before anything else. */
export const Purchases = {
  get isConfigured(): boolean {
    return NativePurchases.isConfigured
  },
  /** Configures the SDK with a public RevenueCat API key. Later calls are ignored; use `logIn` to switch users. */
  configure(apiKey: string, appUserId?: string): void {
    NativePurchases.configure(apiKey, appUserId)
  },
  setLogLevel(level: LogLevel): void {
    NativePurchases.setLogLevel(level)
  },
  getAppUserId(): string {
    return NativePurchases.getAppUserId()
  },
  getCustomerInfo(): Promise<CustomerInfo> {
    return NativePurchases.getCustomerInfo()
  },
  getOfferings() {
    return NativePurchases.getOfferings()
  },
  /** Resolves the updated customer info, or `undefined` when the user cancels. */
  purchasePackage(pkg: Package): Promise<CustomerInfo | undefined> {
    return NativePurchases.purchasePackage(pkg.offeringIdentifier, pkg.identifier)
  },
  restorePurchases(): Promise<CustomerInfo> {
    return NativePurchases.restorePurchases()
  },
  logIn(appUserId: string) {
    return NativePurchases.logIn(appUserId)
  },
  logOut(): Promise<CustomerInfo> {
    return NativePurchases.logOut()
  },
  /** Presents the RevenueCat paywall for a placement; resolves how it closed. */
  presentPaywall(placementIdentifier: string): Promise<PaywallResult> {
    return NativePurchases.presentPaywall(placementIdentifier)
  },
  /** Calls `listener` whenever RevenueCat receives new customer info. Returns a function that removes it. */
  addCustomerInfoListener(listener: CustomerInfoListener): () => void {
    if (listeners.size === 0) NativePurchases.setCustomerInfoListener(emit)
    listeners.add(listener)
    return () => {
      if (!listeners.delete(listener) || listeners.size > 0) return
      NativePurchases.setCustomerInfoListener(undefined)
    }
  },
}

export function hasActiveEntitlement(customerInfo: CustomerInfo, identifier: string): boolean {
  return customerInfo.entitlements.some((entitlement) => entitlement.identifier === identifier && entitlement.isActive)
}
