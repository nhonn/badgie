import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativePurchases'

export type LogLevel = 'verbose' | 'debug' | 'info' | 'warn' | 'error'

export type PackageType =
  'unknown' | 'custom' | 'lifetime' | 'annual' | 'sixMonth' | 'threeMonth' | 'twoMonth' | 'monthly' | 'weekly'

/** Dates are milliseconds since the Unix epoch. */
export interface EntitlementInfo {
  identifier: string
  isActive: boolean
  willRenew: boolean
  productIdentifier: string
  isSandbox: boolean
  latestPurchaseDate?: number
  expirationDate?: number
}

export interface CustomerInfo {
  originalAppUserId: string
  /** Every entitlement the customer has had, active or not. */
  entitlements: EntitlementInfo[]
  activeSubscriptions: string[]
  allPurchasedProductIdentifiers: string[]
  latestExpirationDate?: number
  managementUrl?: string
}

export interface StoreProduct {
  identifier: string
  title: string
  description: string
  price: number
  /** Price formatted in the store's currency and locale. */
  priceString: string
  currencyCode?: string
  /** ISO 8601 duration, e.g. `P1M`. Undefined for non-subscription products. */
  subscriptionPeriod?: string
}

export interface Package {
  identifier: string
  offeringIdentifier: string
  packageType: PackageType
  product: StoreProduct
}

export interface Offering {
  identifier: string
  serverDescription: string
  packages: Package[]
}

export interface Offerings {
  current?: Offering
  all: Offering[]
}

export interface LogInResult {
  customerInfo: CustomerInfo
  /** Whether RevenueCat created a new customer for this app user ID. */
  created: boolean
}

export type PaywallResult = 'purchased' | 'restored' | 'cancelled' | 'error' | 'notPresented'

@iOS({ language: 'swift', implementation: { className: 'HybridNativePurchases' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativePurchases' } })
export declare class NativePurchases extends HybridObject {
  static readonly isConfigured: boolean
  static configure(apiKey: string, appUserId?: string): void
  static setLogLevel(level: LogLevel): void
  static getAppUserId(): string
  static getCustomerInfo(): Promise<CustomerInfo>
  static getOfferings(): Promise<Offerings>
  /** Resolves `undefined` when the user cancels. */
  static purchasePackage(offeringIdentifier: string, packageIdentifier: string): Promise<CustomerInfo | undefined>
  static restorePurchases(): Promise<CustomerInfo>
  static logIn(appUserId: string): Promise<LogInResult>
  static logOut(): Promise<CustomerInfo>
  static setCustomerInfoListener(listener: ((customerInfo: CustomerInfo) => void) | undefined): void
  /**
   * Presents RevenueCat's paywall for the placement's offering (falling back to the offering with that
   * identifier, then the current offering). Resolves `notPresented` when there is no offering.
   */
  static presentPaywall(placementIdentifier: string): Promise<PaywallResult>
}
