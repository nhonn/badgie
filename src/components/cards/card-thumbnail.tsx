import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { Image, View } from 'nitro-ui-renderer'

import { useCard } from '../../stores/cards'
import { Text } from '../../ui'
import { fileImage } from '../../utils/image-loaders'
import { CARD_ASPECT, CARD_DESIGN_WIDTH, CARD_PANEL_HEIGHT } from './card-face'
import { CARD_PHOTO_PLACEHOLDER, CARD_STYLE_PRESETS } from './card-styles'

const PHOTO_SHARE = 1 - CARD_PANEL_HEIGHT / (CARD_DESIGN_WIDTH / CARD_ASPECT)

/** Corner radius of a thumbnail `width` points wide. */
export const thumbnailRadius = (width: number): number => (28 * width) / CARD_DESIGN_WIDTH

// A flat stand-in for CardFace: a table of live GPU canvases with tilt sensors would be far too heavy.
export const CardThumbnail = memo(function CardThumbnail({ id, width }: { id: string; width: number }) {
  const { t } = useTranslation('screens')
  const card = useCard(id)

  if (!card) {
    return null
  }

  const height = width / CARD_ASPECT
  const preset = CARD_STYLE_PRESETS[card.style.preset]
  const photoHeight = height * PHOTO_SHARE

  return (
    <View
      layout={{ width, height, overflow: 'hidden' }}
      style={{ cornerRadius: thumbnailRadius(width), background: preset.colors[0] }}
    >
      {card.info.photoUri ? (
        <Image image={fileImage(card.info.photoUri)} layout={{ width, height: photoHeight }} resizeMode="cover" />
      ) : (
        <View layout={{ width, height: photoHeight }} style={{ background: CARD_PHOTO_PLACEHOLDER }} />
      )}
      <View
        layout={{ flex: 1, justifyContent: 'center', paddingHorizontal: 12 }}
        style={{ background: preset.colors[1] }}
      >
        <Text numberOfLines={1} rawColor={preset.text} variant="label" weight="semibold">
          {card.info.name || t('home.untitled')}
        </Text>
        {card.info.title ? (
          <Text numberOfLines={1} rawColor={preset.text} style={{ opacity: 0.6 }} variant="caption">
            {card.info.title}
          </Text>
        ) : null}
      </View>
    </View>
  )
})
