import { View } from 'nitro-ui-renderer'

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
    <View
      isUserInteractionEnabled={false}
      layout={{
        position: 'absolute',
        overflow: 'hidden',
        top: -STRAP_LENGTH,
        left: (cardWidth - strapWidth) / 2,
        width: strapWidth,
        height,
      }}
      style={{ background: palette.strap }}
    >
      {lanyard.text ? (
        <Text
          ellipsizeMode="clip"
          fontSize={strapWidth * 0.3}
          layout={{
            position: 'absolute',
            width: height,
            left: (strapWidth - height) / 2,
            top: (height - strapWidth * 0.5) / 2,
          }}
          lineHeight={strapWidth * 0.5}
          numberOfLines={1}
          rawColor={palette.text}
          style={{ rotate: 90 }}
          textAlign="end"
          weight="bold"
        >
          {Array(20).fill(lanyard.text).join('   ')}
        </Text>
      ) : null}
    </View>
  )
}
