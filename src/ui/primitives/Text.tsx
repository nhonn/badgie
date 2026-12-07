import { useLayoutEffect, useRef } from 'react'
import { ViewFx } from 'app-viewfx'
import { Text as NativeText, type FontWeight, type TextProps as NativeTextProps } from 'nitro-ui-renderer'
import type { Label } from 'nitro-ui-renderer/hybrids'

import frauncesItalic from '../../assets/fonts/Fraunces_400Regular_Italic.ttf'
import frauncesLight from '../../assets/fonts/Fraunces_300Light.ttf'
import frauncesRegular from '../../assets/fonts/Fraunces_400Regular.ttf'
import { TYPE_ROLE_LINE_HEIGHTS, TYPE_ROLE_SIZES } from '../../theme/constants/typography'
import { useColors, type ColorKey } from '../colors'

export type TextVariant = keyof typeof TYPE_ROLE_SIZES

const FONTS = {
  heading: frauncesRegular,
  headingLight: frauncesLight,
  headingItalic: frauncesItalic,
} as const

// Distributes over the native props' renderer union so `iosRenderer="core-text"` still requires `numberOfLines={1}`.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

export type TextProps = DistributiveOmit<NativeTextProps, 'color' | 'fontSize' | 'fontWeight' | 'lineHeight' | 'font'> & {
  /** `text-display`, `text-title`, `text-body`, `text-label`, `text-caption`. */
  variant?: TextVariant
  /** A theme color; defaults to `textPrimary`. */
  color?: ColorKey
  /** A color outside the theme (card palettes). Wins over `color`. */
  rawColor?: string
  weight?: FontWeight
  /** Fraunces: `font-heading`, with `font-light` or `italic`. */
  font?: keyof typeof FONTS
  /** System font at weight 300 (`font-light` on a sans line). */
  light?: boolean
  /** A size outside the type roles; the line height then follows the font unless given. */
  fontSize?: number
  lineHeight?: number
}

/** Text styled with the Badgie type roles and theme colors: what `<Text className=…>` was in the source app. */
export function Text({
  variant = 'body',
  color = 'textPrimary',
  rawColor,
  weight,
  font,
  light = false,
  fontSize,
  lineHeight,
  ...rest
}: TextProps) {
  const colors = useColors()
  const ref = useRef<Label | null>(null)

  // The renderer has no light system weight; it resets the font on every text update, so this runs after each commit.
  useLayoutEffect(() => {
    if (light && ref.current) ViewFx.setFontWeight(ref.current, 'light')
  })

  return (
    <NativeText
      ref={ref}
      fontSize={fontSize ?? TYPE_ROLE_SIZES[variant]}
      lineHeight={lineHeight ?? (fontSize === undefined ? TYPE_ROLE_LINE_HEIGHTS[variant] : undefined)}
      fontWeight={weight}
      font={font === undefined ? undefined : FONTS[font]}
      color={rawColor ?? colors[color]}
      {...rest}
    />
  )
}
