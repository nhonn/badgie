import { StyleSheet, View } from 'unistyles'

import { Colors } from '../../theme/constants/colors'
import { CARD_DESIGN_WIDTH } from './card-face'
import { CARD_PANEL_INK } from './card-styles'

/**
 * The lanyard slot near the top of a card, in the place CardFace draws its own. An overlay for screens
 * that need the slot to come and go apart from the card art. `k` is the card's scale from design units.
 */
export function CardSlot({ k }: { k: number }) {
  return (
    <>
      <View isUserInteractionEnabled={false} style={[styles.slot(k), styles.plate(k)]} />
      <View isUserInteractionEnabled={false} style={[styles.slot(k), styles.rim(k)]} />
    </>
  )
}

const styles = StyleSheet.create({
  slot: (k: number) => ({
    position: 'absolute',
    top: 16 * k,
    left: ((CARD_DESIGN_WIDTH - 64) * k) / 2,
    width: 64 * k,
    height: 8 * k,
  }),
  plate: (k: number) => ({ background: CARD_PANEL_INK, cornerRadius: 4 * k, opacity: 0.85 }),
  rim: (k: number) => ({ borderWidth: 1, borderColor: Colors.white, cornerRadius: 4 * k, opacity: 0.35 }),
})
