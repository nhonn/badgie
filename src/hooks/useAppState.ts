import { useSyncExternalStore } from 'react'
import { App } from 'app-device'

const subscribeAppState = (onChange: () => void) => App.addAppStateListener(onChange)
const subscribeReduceMotion = (onChange: () => void) => App.addReduceMotionListener(onChange)

/** True while the app is in the foreground, as `AppState.currentState === "active"`. */
export function useAppActive(): boolean {
  return useSyncExternalStore(subscribeAppState, () => App.appState === 'active')
}

/** The system Reduce Motion setting (Android: animations turned off). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReduceMotion, () => App.isReduceMotionEnabled)
}
