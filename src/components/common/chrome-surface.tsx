import type { ReactNode } from 'react'
import type { StyleProps } from 'nitro-ui-renderer'

import { Box, type BoxProps, type Layout } from '../../ui'

const VARIANTS = {
  /** Over a shader or card canvas (always dark). */
  canvas: { borderColor: 'canvasBorder', background: 'canvasFill' },
  /** On themed (light/dark) screens. */
  themed: { borderColor: 'borderChrome', background: 'surfaceSecondary' },
} as const

/**
 * Whisper-quiet container: a subtle fill and a 1px translucent border, no blur.
 * Box props (padding, gap, radius…) are applied over the defaults.
 */
export function ChromeSurface({
  children,
  variant = 'canvas',
  layout,
  style,
  ...box
}: Omit<BoxProps, 'children' | 'layout' | 'style'> & {
  children: ReactNode
  variant?: keyof typeof VARIANTS
  layout?: Layout
  /** Per-use values the tokens cannot carry: palette tints, radius, position. */
  style?: StyleProps
}) {
  return (
    <Box borderWidth={1} radius="3xl" {...VARIANTS[variant]} {...box} layout={layout} style={style}>
      {children}
    </Box>
  )
}
