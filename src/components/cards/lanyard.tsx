import { StyleSheet, View } from 'unistyles'

import type { CardLanyard } from '../../types/card'
import { Text } from '../../ui'
import { LANYARD_PALETTES } from './card-styles'

const STRAP_LENGTH = 600

// Drawn after the CardFace inside a `width: cardWidth` wrapper; the strap runs up off-screen and ends at the slot.
// The strap text has no letter spacing: the renderer has no such property.
export function Lanyard({ lanyard, cardWidth }: { lanyard: CardLanyard; cardWidth: number }) {
  const palette = LANYARD_PALETTES[lanyard.color]
  const strapWidth = cardWidth * 0.2
  const height = STRAP_LENGTH + cardWidth / 16

  return (
    <View isUserInteractionEnabled={false} style={styles.strap(cardWidth, strapWidth, height, palette.strap)}>
      {lanyard.text ? (
        <Text
          ellipsizeMode="clip"
          fontSize={strapWidth * 0.3}
          lineHeight={strapWidth * 0.5}
          numberOfLines={1}
          rawColor={palette.text}
          style={styles.text(strapWidth, height)}
          textAlign="end"
          weight="bold"
        >
          {Array(20).fill(lanyard.text).join('   ')}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  strap: (cardWidth: number, strapWidth: number, height: number, background: string) => ({
    position: 'absolute',
    overflow: 'hidden',
    top: -STRAP_LENGTH,
    left: (cardWidth - strapWidth) / 2,
    width: strapWidth,
    height,
    background,
  }),
  text: (strapWidth: number, height: number) => ({
    position: 'absolute',
    width: height,
    left: (strapWidth - height) / 2,
    top: (height - strapWidth * 0.5) / 2,
    rotate: 90,
  }),
})
