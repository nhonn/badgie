import type { ReactNode } from 'react'
import { StyleSheet } from 'unistyles'

import { TactilePressable } from './tactile-pressable'

interface IconButtonProps {
  onPress: () => void
  children: ReactNode
}

/**
 * Bare icon press target used in layout chrome. Keeps the 24pt glyph footprint
 * of the native text button it replaces while extending the touch target.
 */
export function IconButton({ onPress, children }: IconButtonProps) {
  return (
    <TactilePressable onPress={onPress} style={styles.target}>
      {children}
    </TactilePressable>
  )
}

const styles = StyleSheet.create({
  // A 48-point target around the 24-point glyph; the negative margin keeps the glyph's footprint (`hitSlop: 12`).
  target: {
    width: 48,
    height: 48,
    margin: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
