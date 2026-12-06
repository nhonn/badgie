import type { ReactElement } from 'react'
import { Group, Rect, RoundedRect } from 'nitro-ui-tgfx'

import { Colors } from '../../theme/constants/colors'
import type { QrModules } from '../../utils/qr-modules'
import { CARD_QR_INK } from './card-styles'

/** Share of the plate left white on each side of the code: the quiet zone scanners need. */
const QUIET = 0.06

/** Canvas nodes for a code on a white plate `size` points square, with its top left corner at `x`, `y`. */
export function renderQrPlate(qr: QrModules, x: number, y: number, size: number): ReactElement {
  const margin = size * QUIET
  const module = (size - margin * 2) / qr.size
  const cells: ReactElement[] = []

  for (let row = 0; row < qr.size; row += 1) {
    for (let column = 0; column < qr.size; column += 1) {
      if (!qr.dark(column, row)) {
        continue
      }
      cells.push(
        <Rect
          color={CARD_QR_INK}
          // Half a point of overlap closes the hairlines between neighbouring modules.
          height={module + 0.5}
          key={`${column}-${row}`}
          width={module + 0.5}
          x={x + margin + column * module}
          y={y + margin + row * module}
        />,
      )
    }
  }

  return (
    <Group>
      <RoundedRect color={Colors.white} height={size} r={size * 0.08} width={size} x={x} y={y} />
      {cells}
    </Group>
  )
}
