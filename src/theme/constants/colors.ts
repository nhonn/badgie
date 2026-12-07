/**
 * Color Palette Constants
 * Semantic color definitions for the design system
 */

export const Colors = {
  // Base colors
  white: '#FFFFFF',
  black: '#000000',

  // Gray scale
  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    200: '#E5E7EB',
    300: '#D1D5DB',
    400: '#9CA3AF',
    500: '#6B7280',
    600: '#4B5563',
    700: '#374151',
    800: '#1F2937',
    900: '#111827',
    950: '#030712',
  },

  // Brand colors
  primary: {
    50: '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
    950: '#172554',
  },

  // Semantic colors
  success: {
    50: '#F0FDF4',
    100: '#DCFCE7',
    200: '#BBF7D0',
    300: '#86EFAC',
    400: '#4ADE80',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
    800: '#166534',
    900: '#14532D',
    950: '#052E16',
  },

  warning: {
    50: '#FFFBEB',
    100: '#FEF3C7',
    200: '#FDE68A',
    300: '#FCD34D',
    400: '#FBBF24',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
    800: '#92400E',
    900: '#78350F',
    950: '#451A03',
  },

  error: {
    50: '#FEF2F2',
    100: '#FEE2E2',
    200: '#FECACA',
    300: '#FCA5A5',
    400: '#F87171',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
    800: '#991B1B',
    900: '#7F1D1D',
    950: '#450A0A',
  },

  info: {
    50: '#F0F9FF',
    100: '#E0F2FE',
    200: '#BAE6FD',
    300: '#7DD3FC',
    400: '#38BDF8',
    500: '#0EA5E9',
    600: '#0284C7',
    700: '#0369A1',
    800: '#075985',
    900: '#0C4A6E',
    950: '#082F49',
  },
} as const

/** The three brand colors every theme and shader derives from. */
export const Brand = {
  ink: '#0C0C0C',
  lavender: '#E1D2F3',
  lime: '#DCFC73',
  /** Deep plum tint for selected chrome on lavender (6:1 on lavender); lime cannot be seen there. */
  plum: '#5B3A8C',
} as const

/** Translucent white chrome drawn on a saturated brand-colored plate (the Pro card). */
export const OnBrand = {
  fill: '#FFFFFF33',
  textMuted: '#FFFFFFD9',
} as const

/** Saturated plates behind the icons of the settings rows. */
export const TileTints = {
  ocean: '#2F6FDE',
  grape: '#7B4DD8',
  sun: '#F2B33D',
  fern: '#3F7F4E',
  ember: '#E0603A',
  neutral: '#3A4150',
} as const

/** The always-dark card canvas (editor, show). Identical in light and dark themes; `fog` also tints the dark home ring. */
export const CanvasColors = {
  background: Brand.ink,
  /** One step up from the background; the top of the fallback gradient. */
  raised: '#1C1B20',
  /** Plum haze the far side of the home ring sinks into. */
  fog: '#17121F',
  text: Brand.lavender,
  textMuted: '#E1D2F399',
  inverse: Brand.ink,
  accent: Brand.lime,
  fill: '#E1D2F31F',
  border: '#E1D2F324',
  scrim: '#00000066',
  error: '#FF8A80',
} as const

export type ColorValue = (typeof Colors)[keyof typeof Colors] | string
