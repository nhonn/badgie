import { Image, StyleSheet } from 'unistyles'

import camera from '../../assets/icons/ui/camera.svg'
import chevronLeft from '../../assets/icons/ui/chevron-left.svg'
import grid from '../../assets/icons/ui/grid.svg'
import more from '../../assets/icons/ui/more.svg'
import plus from '../../assets/icons/ui/plus.svg'
import qr from '../../assets/icons/ui/qr.svg'
import shuffle from '../../assets/icons/ui/shuffle.svg'
import trash from '../../assets/icons/ui/trash.svg'
import x from '../../assets/icons/ui/x.svg'

const ICONS = {
  camera,
  'chevron-left': chevronLeft,
  grid,
  more,
  plus,
  qr,
  shuffle,
  trash,
  x,
} as const

export type IconName = keyof typeof ICONS

export interface IconProps {
  name: IconName
  size?: number
  color?: string
}

/**
 * One of the `ui` glyphs in `src/assets/icons/ui`, tinted. The glyphs are Kubai two-tone icons
 * (icons.kubai.design) flattened to a 40% body and an opaque accent, so one tint keeps both tones.
 */
export function Icon({ name, size = 24, color }: IconProps) {
  return (
    <Image
      image={ICONS[name]}
      isUserInteractionEnabled={false}
      resizeMode="contain"
      style={styles.icon(size, color)}
    />
  )
}

const styles = StyleSheet.create({
  icon: (size: number, color: string | undefined) => ({ width: size, height: size, tintColor: color }),
})
