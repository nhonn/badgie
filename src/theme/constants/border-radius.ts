/**
 * Border Radius Constants
 * Consistent border radius values for rounded corners
 */

export const BorderRadius = {
  zero: 0,
  xs: 2,
  sm: 4,
  base: 6,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  '3xl': 24,
  // Material 3 extra-large steps: hero cards, sheets, full-bleed containers.
  '4xl': 28,
  '5xl': 32,
  '6xl': 48,
  full: 9999,
} as const

export type BorderRadiusValue = keyof typeof BorderRadius
