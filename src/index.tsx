import { Application, renderRoot, ViewController, Window } from 'nitro-ui-renderer'

import { App } from './App'
import { startErrorReporting } from './errorReporting'
import { getStoredLanguagePreference, initializeI18n } from './i18n'
import { settingsStore } from './stores/settings'
import { applyNativeColorScheme, useThemeStore } from './theme'
import { logger } from './utils/logger'
import { initializeRevenueCat } from './utils/revenuecat'
import { setDisplayScale } from './utils/screen'

// Before the first render: crash reporting (release builds only, as the React Native build), copy and purchases.
if (!__DEV__) startErrorReporting()
initializeI18n()
settingsStore.set((settings) => ({ ...settings, language: getStoredLanguagePreference() }))
initializeRevenueCat().catch((error: unknown) => logger.error('RevenueCat initialization failed:', error))

Application.registerRoot((scene) => {
  const controller = new ViewController()
  const window = new Window(scene, controller)
  setDisplayScale(window.screen.displayScale)
  // Follows the system scheme before the first frame. UIKit may only report it once the window is visible;
  // `useSystemThemeTracking` applies it after mount in that case.
  applyNativeColorScheme()
  try {
    useThemeStore.getState().updateTheme()
  } catch (error) {
    logger.warn('System color scheme not available yet:', error)
  }
  renderRoot(<App />, controller)
  return window
})
