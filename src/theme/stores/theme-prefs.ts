/**
 * Theme preferences
 * Persisted choice between following the system scheme and a fixed theme. Unistyles owns the active theme.
 */

import { Appearance } from 'nitro-ui-renderer'
import { UnistylesRuntime } from 'unistyles'

import { createStore, persist, useStore } from '../../stores/create-store'
import { storage } from '../../utils/storage'
import type { ThemeConfig, ThemeMode } from '../types'

export interface ThemePrefs {
  followSystemTheme: boolean
  defaultMode: ThemeMode
}

export const themePrefsStore = createStore<ThemePrefs>({
  followSystemTheme: true,
  defaultMode: 'light',
})

persist(themePrefsStore, storage, {
  name: 'theme-store',
  fromStored: (stored) => {
    const { followSystemTheme, defaultMode } = stored as ThemePrefs
    return { followSystemTheme, defaultMode }
  },
})

/** Native chrome (keyboards, alerts, sheets, the status bar) follows the in-app theme choice. */
export function applyNativeColorScheme(): void {
  const { followSystemTheme, defaultMode } = themePrefsStore.get()
  Appearance.setColorScheme(followSystemTheme ? 'auto' : defaultMode)
}

/** Follows the system scheme, or switches to the chosen theme. Styles update without a render. */
export function setThemeConfig(config: Partial<ThemeConfig>): void {
  const current = themePrefsStore.get()
  const followSystemTheme = config.followSystemTheme ?? current.followSystemTheme
  const defaultMode = config.defaultMode ?? current.defaultMode

  themePrefsStore.set({ followSystemTheme, defaultMode })
  applyNativeColorScheme()
  UnistylesRuntime.setAdaptiveThemes(followSystemTheme)
  if (!followSystemTheme) UnistylesRuntime.setTheme(defaultMode)
}

export function useThemePrefs<T>(selector: (prefs: ThemePrefs) => T): T {
  return useStore(themePrefsStore, selector)
}
