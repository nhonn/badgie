/**
 * Theme Store
 * Persisted theme preferences and the theme built from them.
 */

import { useEffect } from 'react'
import { Appearance, useColorScheme } from 'nitro-ui-renderer'

import { createStore, persist, useStore } from '../../stores/create-store'
import { storage } from '../../utils/storage'
import { createTheme } from '../create-theme'
import type { Theme, ThemeConfig, ThemeMode } from '../types'

interface ThemePrefs {
  mode: ThemeMode
  followSystemTheme: boolean
  defaultMode: ThemeMode
}

interface ThemeStoreState extends ThemePrefs {
  theme: Theme
}

interface ThemeStoreActions {
  setMode: (mode: ThemeMode) => void
  toggleMode: () => void
  resetMode: () => void
  setConfig: (config: Partial<ThemeConfig>) => void
  updateTheme: () => void
}

type ThemeStore = ThemeStoreState & ThemeStoreActions

const systemMode = (): ThemeMode => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light')

const getInitialMode = (followSystemTheme: boolean, defaultMode: ThemeMode): ThemeMode =>
  followSystemTheme ? systemMode() : defaultMode

export const themePrefsStore = createStore<ThemePrefs>({
  // The system scheme is unknown until the first window exists, so the theme follows it in `useSystemThemeTracking`.
  mode: 'light',
  followSystemTheme: true,
  defaultMode: 'light',
})

persist(themePrefsStore, storage, { name: 'theme-store' })

const themes = { light: createTheme('light'), dark: createTheme('dark') }

const setPrefs = (patch: Partial<ThemePrefs>) => themePrefsStore.set((prefs) => ({ ...prefs, ...patch }))

const applyMode = (mode: ThemeMode) => setPrefs({ mode })

/** Native chrome (keyboards, alerts, sheets, the status bar) follows the in-app theme choice. */
export function applyNativeColorScheme(): void {
  const { followSystemTheme, defaultMode } = themePrefsStore.get()
  Appearance.setColorScheme(followSystemTheme ? 'auto' : defaultMode)
}

const themeActions: ThemeStoreActions = {
  setMode: (mode) => {
    applyMode(mode)
  },

  toggleMode: () => {
    applyMode(themePrefsStore.get().mode === 'light' ? 'dark' : 'light')
  },

  resetMode: () => {
    const { followSystemTheme, defaultMode } = themePrefsStore.get()
    applyMode(followSystemTheme ? getInitialMode(followSystemTheme, defaultMode) : defaultMode)
  },

  setConfig: (config) => {
    const current = themePrefsStore.get()
    const followSystemTheme = config.followSystemTheme ?? current.followSystemTheme
    const defaultMode = config.defaultMode ?? current.defaultMode
    const shouldRecalculateMode = config.followSystemTheme !== undefined || config.defaultMode !== undefined

    setPrefs({ followSystemTheme, defaultMode })
    applyNativeColorScheme()

    if (shouldRecalculateMode) {
      applyMode(getInitialMode(followSystemTheme, defaultMode))
    }
  },

  updateTheme: () => {
    if (!themePrefsStore.get().followSystemTheme) {
      return
    }

    const mode = systemMode()
    if (mode !== themePrefsStore.get().mode) {
      applyMode(mode)
    }
  },
}

let cachedPrefs: ThemePrefs | null = null
let cachedState: ThemeStore | null = null

const getThemeState = (): ThemeStore => {
  const prefs = themePrefsStore.get()
  if (prefs !== cachedPrefs || !cachedState) {
    cachedPrefs = prefs
    cachedState = { ...prefs, theme: themes[prefs.mode], ...themeActions }
  }
  return cachedState
}

const identity = (state: ThemeStore) => state

type ThemeStoreHook = {
  (): ThemeStore
  <T>(selector: (state: ThemeStore) => T): T
  getState: () => ThemeStore
  setState: (partial: Partial<ThemePrefs>) => void
}

export const useThemeStore = Object.assign(
  function useThemeStore<T = ThemeStore>(selector?: (state: ThemeStore) => T) {
    return useStore(themePrefsStore, () => (selector ?? identity)(getThemeState()) as T)
  },
  {
    getState: getThemeState,
    setState: (partial: Partial<ThemePrefs>) => {
      const { mode, ...rest } = partial
      if (rest.followSystemTheme !== undefined || rest.defaultMode !== undefined) setPrefs(rest)
      if (mode !== undefined) applyMode(mode)
    },
  },
) as ThemeStoreHook

/** Keeps the theme on the system scheme while it follows the system, and native chrome on the in-app choice. */
export function useSystemThemeTracking() {
  const systemColorScheme = useColorScheme()
  const followSystemTheme = useStore(themePrefsStore, (prefs) => prefs.followSystemTheme)

  useEffect(() => {
    applyNativeColorScheme()
  }, [followSystemTheme])

  useEffect(() => {
    if (followSystemTheme) {
      themeActions.updateTheme()
    }
  }, [followSystemTheme, systemColorScheme])
}
