import { logScreenView } from 'nanalytics'
import { recordScreenChange } from './errorReporting'

let currentScreen: string | undefined

/** Logs a GA4 `screen_view` and an error-reporting breadcrumb when the focused screen changes. */
export function trackScreen(name: string | undefined) {
  if (name === undefined || name === currentScreen) return
  logScreenView(name)
  recordScreenChange(currentScreen, name)
  currentScreen = name
}
