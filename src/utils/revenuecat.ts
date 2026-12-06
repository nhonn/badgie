import { hasActiveEntitlement, Purchases, type CustomerInfo } from 'app-purchases'
import { Platform } from 'nitro-ui-core'

import { useSettingsStore } from '../stores/settings'
import { logger } from './logger'

export const PREMIUM_ENTITLEMENT_ID = 'badgie_gold'
export const PAYWALL_PLACEMENTS = {
  limit: 'settings',
  subscription: 'settings',
} as const

type PurchaseActionSuccess = { success: true; customerInfo: CustomerInfo }
type PurchaseActionFailure = { success: false; error: string }
type PurchaseActionResult = PurchaseActionSuccess | PurchaseActionFailure

const getPlatformApiKey = () => {
  // Test Store serves the offering's test products, so dev builds can buy without store products.
  const testStoreKey = __DEV__ ? (process.env.NITRO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY?.trim() ?? '') : ''
  if (testStoreKey) {
    return testStoreKey
  }

  if (Platform.OS === 'android') {
    return process.env.NITRO_PUBLIC_REVENUECAT_ANDROID_API_KEY?.trim() ?? ''
  }

  return process.env.NITRO_PUBLIC_REVENUECAT_IOS_API_KEY?.trim() ?? ''
}

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback

const syncPremium = (customerInfo: CustomerInfo) => {
  const hasPremiumAccess = hasActiveEntitlement(customerInfo, PREMIUM_ENTITLEMENT_ID)
  useSettingsStore.getState().setIsPremium(hasPremiumAccess)
  return hasPremiumAccess
}

export const isRevenueCatConfigured = (): boolean => Purchases.isConfigured || getPlatformApiKey().length > 0

export const initializeRevenueCat = async () => {
  const apiKey = getPlatformApiKey()
  if (!apiKey) {
    logger.warn('Skipping RevenueCat initialization because the platform API key is missing.')
    return
  }

  if (!Purchases.isConfigured) {
    if (__DEV__) {
      Purchases.setLogLevel('debug')
    }
    Purchases.configure(apiKey)
  }
  Purchases.addCustomerInfoListener((customerInfo) => {
    syncPremium(customerInfo)
  })

  await refreshPremiumStatus()
}

export const restorePurchases = async (): Promise<PurchaseActionResult> => {
  try {
    const customerInfo = await Purchases.restorePurchases()
    syncPremium(customerInfo)
    return { success: true, customerInfo }
  } catch (error: unknown) {
    return { success: false, error: getErrorMessage(error, 'Restore failed') }
  }
}

export const refreshPremiumStatus = async (): Promise<boolean> => {
  try {
    const customerInfo = await Purchases.getCustomerInfo()
    return syncPremium(customerInfo)
  } catch (error) {
    logger.error('Error checking subscription status:', error)
    useSettingsStore.getState().setIsPremium(false)
    return false
  }
}

export const presentPaywall = async (
  placementId: string = PAYWALL_PLACEMENTS.subscription,
): Promise<PurchaseActionResult> => {
  const failedMessage = 'Failed to present paywall'
  try {
    const paywallResult = await Purchases.presentPaywall(placementId)
    const customerInfo = await Purchases.getCustomerInfo()
    syncPremium(customerInfo)

    if (paywallResult === 'purchased' || paywallResult === 'restored') {
      return { success: true, customerInfo }
    }

    if (paywallResult === 'cancelled') {
      return { success: false, error: 'User cancelled paywall' }
    }

    return { success: false, error: failedMessage }
  } catch (error: unknown) {
    logger.error(failedMessage, error)
    return { success: false, error: getErrorMessage(error, failedMessage) }
  }
}
