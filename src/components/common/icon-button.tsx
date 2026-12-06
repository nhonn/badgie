import type { ReactNode } from 'react'

import { TactilePressable } from './tactile-pressable'

interface IconButtonProps {
  onPress: () => void
  children: ReactNode
}

// A 48-point target around the 24-point glyph; the negative margin keeps the glyph's footprint (`hitSlop: 12`).
const targetLayout = {
  width: 48,
  height: 48,
  margin: -12,
  alignItems: 'center',
  justifyContent: 'center',
} as const

/**
 * Bare icon press target used in layout chrome. Keeps the 24pt glyph footprint
 * of the native text button it replaces while extending the touch target.
 */
export function IconButton({ onPress, children }: IconButtonProps) {
  return (
    <TactilePressable layout={targetLayout} onPress={onPress}>
      {children}
    </TactilePressable>
  )
}
