import { useThemeStore } from '../stores/useThemeStore'

/** The resolved theme and its mode actions. */
export function useTheme() {
  const store = useThemeStore()

  return {
    theme: store.theme,
    mode: store.mode,
    isDark: store.mode === 'dark',
    setMode: store.setMode,
    toggleMode: store.toggleMode,
    resetMode: store.resetMode,
    setConfig: store.setConfig,
  }
}
