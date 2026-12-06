import { View } from 'nitro-ui-renderer'

import { Colors } from '../../theme/constants/colors'
import { CARD_DESIGN_WIDTH } from './card-face'
import { CARD_PANEL_INK } from './card-styles'

/**
 * The lanyard slot near the top of a card, in the place CardFace draws its own. An overlay for screens
 * that need the slot to come and go apart from the card art. `k` is the card's scale from design units.
 */
export function CardSlot({ k }: { k: number }) {
  const layout = {
    position: 'absolute',
    top: 16 * k,
    left: ((CARD_DESIGN_WIDTH - 64) * k) / 2,
    width: 64 * k,
    height: 8 * k,
  } as const

  return (
    <>
      <View
        isUserInteractionEnabled={false}
        layout={layout}
        style={{ background: CARD_PANEL_INK, cornerRadius: 4 * k, opacity: 0.85 }}
      />
      <View
        isUserInteractionEnabled={false}
        layout={{ ...layout, borderWidth: 1 }}
        style={{ borderColor: Colors.white, cornerRadius: 4 * k, opacity: 0.35 }}
      />
    </>
  )
}
