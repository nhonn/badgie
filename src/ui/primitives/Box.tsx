import { useMemo } from 'react'
import type { View as NitroView } from 'nitro-ui-renderer'
import { StyleSheet, View, type StrictStyle, type StyleProp, type UnistylesProps } from 'unistyles'

import { BorderRadius } from '../../theme/constants/border-radius'
import { Spacing } from '../../theme/constants/spacing'
import type { ColorKey } from '../../theme/palette'

export type SpaceToken = keyof typeof Spacing
export type RadiusToken = keyof typeof BorderRadius

export type BoxProps = Omit<UnistylesProps<typeof NitroView>, 'layout' | 'style'> & {
  flex?: number
  direction?: StrictStyle['flexDirection']
  align?: StrictStyle['alignItems']
  justify?: StrictStyle['justifyContent']
  wrap?: boolean
  /** Steps of the spacing scale: `4` is 16 points, as Tailwind's `gap-4`. */
  gap?: SpaceToken
  padding?: SpaceToken
  paddingX?: SpaceToken
  paddingY?: SpaceToken
  /** A theme color; follows theme changes without a render. */
  background?: ColorKey
  borderColor?: ColorKey
  borderWidth?: number
  radius?: RadiusToken
  /** Unistyles styles applied over the tokens. */
  style?: StyleProp
}

const space = (token: SpaceToken | undefined) => (token === undefined ? undefined : Spacing[token])

/** A view styled with the Badgie tokens: what `<View className=…>` was in the source app. */
export function Box({
  flex,
  direction,
  align,
  justify,
  wrap,
  gap,
  padding,
  paddingX,
  paddingY,
  background,
  borderColor,
  borderWidth,
  radius,
  style,
  children,
  ...rest
}: BoxProps) {
  const tokens = useMemo<StrictStyle | undefined>(() => {
    if (
      flex === undefined &&
      direction === undefined &&
      align === undefined &&
      justify === undefined &&
      wrap === undefined &&
      gap === undefined &&
      padding === undefined &&
      paddingX === undefined &&
      paddingY === undefined &&
      borderWidth === undefined &&
      radius === undefined
    ) {
      return undefined
    }
    return {
      flex,
      flexDirection: direction,
      alignItems: align,
      justifyContent: justify,
      flexWrap: wrap === undefined ? undefined : wrap ? 'wrap' : 'nowrap',
      gap: space(gap),
      padding: space(padding),
      paddingHorizontal: space(paddingX),
      paddingVertical: space(paddingY),
      borderWidth,
      cornerRadius: radius === undefined ? undefined : BorderRadius[radius],
    }
  }, [flex, direction, align, justify, wrap, gap, padding, paddingX, paddingY, borderWidth, radius])

  const colors = background === undefined && borderColor === undefined ? undefined : styles.colors(background, borderColor)

  return (
    <View {...rest} style={[tokens, colors, style]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  colors: (background: ColorKey | undefined, borderColor: ColorKey | undefined) => ({
    background: background === undefined ? undefined : theme.palette[background],
    borderColor: borderColor === undefined ? undefined : theme.palette[borderColor],
  }),
}))
