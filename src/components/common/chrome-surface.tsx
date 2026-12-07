import type { ReactNode } from 'react'

import { Box, type BoxProps } from '../../ui'

const VARIANTS = {
  /** Over a shader or card canvas (always dark). */
  canvas: { borderColor: 'canvasBorder', background: 'canvasFill' },
  /** On themed (light/dark) screens. */
  themed: { borderColor: 'borderChrome', background: 'surfaceSecondary' },
} as const

/**
 * Whisper-quiet container: a subtle fill and a 1px translucent border, no blur.
 * Box props (padding, gap, radius, style…) are applied over the defaults.
 */
export function ChromeSurface({
  children,
  variant = 'canvas',
  ...box
}: Omit<BoxProps, 'children'> & {
  children: ReactNode
  variant?: keyof typeof VARIANTS
}) {
  return (
    <Box borderWidth={1} radius="3xl" {...VARIANTS[variant]} {...box}>
      {children}
    </Box>
  )
}
