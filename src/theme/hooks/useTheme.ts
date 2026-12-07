import { useUnistyles } from 'unistyles'

/**
 * The current theme, for values a StyleSheet cannot carry (native props, shader colors).
 * Re-renders on a theme change; prefer `StyleSheet.create`, which updates views without a render.
 */
export function useTheme() {
  const { theme } = useUnistyles()
  return { theme, isDark: theme.mode === 'dark' }
}
