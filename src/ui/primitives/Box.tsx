import { useMemo, type Ref } from 'react'
import { View, type StyleProps, type ViewProps, type ViewRef } from 'nitro-ui-renderer'

import { BorderRadius } from '../../theme/constants/border-radius'
import { Spacing } from '../../theme/constants/spacing'
import { useColors, type ColorKey } from '../colors'
import { compose, type Layout } from '../compose'

export type SpaceToken = keyof typeof Spacing
export type RadiusToken = keyof typeof BorderRadius

export type BoxProps = Omit<ViewProps, 'layout' | 'style'> & {
  ref?: Ref<ViewRef>
  flex?: number
  direction?: Layout['flexDirection']
  align?: Layout['alignItems']
  justify?: Layout['justifyContent']
  wrap?: boolean
  /** Steps of the spacing scale: `4` is 16 points, as Tailwind's `gap-4`. */
  gap?: SpaceToken
  padding?: SpaceToken
  paddingX?: SpaceToken
  paddingY?: SpaceToken
  background?: ColorKey
  borderColor?: ColorKey
  borderWidth?: number
  radius?: RadiusToken
  /** Raw layout merged last. */
  layout?: Layout
  /** Raw style merged last. */
  style?: StyleProps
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
  layout,
  style,
  children,
  ...rest
}: BoxProps) {
  const colors = useColors()

  const tokenLayout = useMemo<Layout | undefined>(() => {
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
      borderWidth === undefined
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
    }
  }, [flex, direction, align, justify, wrap, gap, padding, paddingX, paddingY, borderWidth])

  const tokenStyle = useMemo<StyleProps | undefined>(() => {
    if (background === undefined && radius === undefined && borderColor === undefined) return undefined
    return {
      background: background === undefined ? undefined : colors[background],
      cornerRadius: radius === undefined ? undefined : BorderRadius[radius],
      borderColor: borderColor === undefined ? undefined : colors[borderColor],
    }
  }, [colors, background, radius, borderColor])

  return (
    <View {...rest} layout={compose(tokenLayout, layout)} style={compose(tokenStyle, style)}>
      {children}
    </View>
  )
}
