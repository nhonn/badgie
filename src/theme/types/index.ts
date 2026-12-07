/**
 * Theme System Types
 * Type definitions for the design system
 */

import type { BorderRadius } from '../constants/border-radius'
import type { Opacity } from '../constants/opacity'
import type { Shadows } from '../constants/shadows'
import type { Spacing } from '../constants/spacing'
import type { Typography } from '../constants/typography'
import type { Palette } from '../palette'

// Base theme mode
export type ThemeMode = 'light' | 'dark'

// Re-export typography types for convenience
export type { DeviceType, FontSize } from '../constants/typography'

// Text size preference for accessibility
export type TextSizePreference = 'smaller' | 'default' | 'bigger'

// Color scheme interface
export interface ColorScheme {
  background: {
    primary: string
    secondary: string
    tertiary: string
    inverse: string
  }
  surface: {
    primary: string
    secondary: string
    tertiary: string
    elevated: string
    overlay: string
  }
  text: {
    primary: string
    secondary: string
    tertiary: string
    inverse: string
    /** Accent-colored text and icons; not the accent fill (see `interactive.primary`). */
    accent: string
    disabled: string
    placeholder: string
  }
  border: {
    primary: string
    secondary: string
    focus: string
    error: string
    success: string
    warning: string
    chrome: string
  }
  interactive: {
    primary: string
    primaryHover: string
    primaryPressed: string
    /** Text and icons on top of `primary`. */
    onPrimary: string
    secondary: string
    secondaryHover: string
    secondaryPressed: string
    disabled: string
  }
  semantic: {
    success: string
    successBackground: string
    successBorder: string
    error: string
    errorBackground: string
    errorBorder: string
    warning: string
    warningBackground: string
    warningBorder: string
    info: string
    infoBackground: string
    infoBorder: string
  }
  status: {
    online: string
    offline: string
    away: string
    busy: string
  }
  canvas: {
    background: string
    raised: string
    text: string
    textMuted: string
    inverse: string
    accent: string
    fill: string
    border: string
    scrim: string
    error: string
  }
}

// Complete theme interface
export interface Theme {
  mode: ThemeMode
  colors: ColorScheme
  palette: Palette
  typography: typeof Typography
  spacing: typeof Spacing
  borderRadius: typeof BorderRadius
  shadows: typeof Shadows
  opacity: typeof Opacity
}

// Theme configuration options
export interface ThemeConfig {
  defaultMode?: ThemeMode
  followSystemTheme?: boolean
}
