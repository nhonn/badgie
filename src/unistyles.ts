import { StyleSheet } from 'unistyles'

import { Breakpoints } from './theme/constants/breakpoints'
import { createTheme } from './theme/create-theme'
import { themePrefsStore } from './theme/stores/theme-prefs'

const themes = { light: createTheme('light'), dark: createTheme('dark') }

type AppThemes = typeof themes
type AppBreakpoints = typeof Breakpoints

declare module 'unistyles' {
  export interface UnistylesThemes extends AppThemes {}
  export interface UnistylesBreakpoints extends AppBreakpoints {}
}

const { followSystemTheme, defaultMode } = themePrefsStore.get()

// Runs before the first render: `src/index.tsx` imports this module first.
StyleSheet.configure({
  themes,
  breakpoints: Breakpoints,
  settings: followSystemTheme ? { adaptiveThemes: true } : { initialTheme: defaultMode },
})
