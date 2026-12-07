/**
 * Theme factory
 * Builds the resolved Theme object for a mode from the design constants. Registered with Unistyles in `src/unistyles.ts`.
 */

import { BorderRadius } from './constants/border-radius'
import { Opacity } from './constants/opacity'
import { Shadows } from './constants/shadows'
import { Spacing } from './constants/spacing'
import { Typography } from './constants/typography'
import { flattenColors } from './palette'
import { darkColorScheme } from './themes/dark'
import { lightColorScheme } from './themes/light'
import type { ColorScheme, Theme, ThemeMode } from './types'

export const createTheme = (mode: ThemeMode): Theme => {
  const colorScheme: ColorScheme = mode === 'dark' ? darkColorScheme : lightColorScheme

  return {
    mode,
    colors: colorScheme,
    /** `colors` by flat token name (`textPrimary`), for the `Box`/`Text` color props. */
    palette: flattenColors(colorScheme),
    typography: Typography,
    spacing: Spacing,
    borderRadius: BorderRadius,
    shadows: Shadows,
    opacity: Opacity,
  }
}
