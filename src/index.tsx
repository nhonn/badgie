import './unistyles'
import { Application, ViewController, Window } from 'nitro-ui-renderer'
import { renderRoot } from 'unistyles'

import { App } from './App'
import { startErrorReporting } from './errorReporting'
import { getStoredLanguagePreference, initializeI18n } from './i18n'
import { settingsStore } from './stores/settings'
import { applyNativeColorScheme } from './theme'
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
  // Native chrome follows the in-app theme choice before the first frame; Unistyles follows the system scheme itself.
  applyNativeColorScheme()
  renderRoot(<App />, controller)
  return window
})
