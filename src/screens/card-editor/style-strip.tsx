import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'unistyles'

import { CARD_STYLE_PRESETS } from '../../components/cards/card-styles'
import { HorizontalScroll } from '../../components/common/horizontal-scroll'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { CanvasColors } from '../../theme/constants/colors'
import { CARD_STYLES, type Card, type CardPatch } from '../../types/card'
import { Box, Text } from '../../ui'
import { Chip } from './chip'

type Props = { card: Card; update: (patch: CardPatch) => void; onBackground: () => void }

// Preview (80) + gap (4) + label line (16).
const STRIP_HEIGHT = 100

export function StyleStrip({ card, update, onBackground }: Props) {
  const { t } = useTranslation('screens')

  return (
    <HorizontalScroll style={styles.strip}>
      {CARD_STYLES.map((id) => {
        const p = CARD_STYLE_PRESETS[id]
        const selected = card.style.preset === id
        return (
          <TactilePressable key={id} onPress={() => update({ style: { preset: id } })} style={styles.item}>
            <Box align="center" gap={1}>
              <View style={[styles.preview(p.colors[0]), selected && styles.previewSelected]}>
                <View style={styles.previewAccent(p.colors[1])} />
              </View>
              <Text
                color={selected ? 'canvasText' : 'canvasTextMuted'}
                variant="caption"
                weight={selected ? 'semibold' : undefined}
              >
                {t(`styles.${id}`)}
              </Text>
            </Box>
          </TactilePressable>
        )
      })}
      <Box align="center" direction="row" gap={3} style={styles.strip}>
        <Chip
          label={t('editor.foil')}
          on={card.style.foil}
          onPress={() => update({ style: { foil: !card.style.foil } })}
        />
        <Chip
          label={t(card.style.backgroundUri ? 'editor.removeBackground' : 'editor.chooseBackground')}
          on={false}
          onPress={onBackground}
        />
      </Box>
    </HorizontalScroll>
  )
}

const styles = StyleSheet.create({
  strip: { height: STRIP_HEIGHT },
  item: { height: STRIP_HEIGHT, justifyContent: 'center', marginRight: 12 },
  preview: (background: string) => ({
    width: 52,
    height: 80,
    overflow: 'hidden',
    borderWidth: 2,
    background,
    cornerRadius: 12,
    borderColor: '#00000000',
  }),
  previewSelected: { borderColor: CanvasColors.text },
  previewAccent: (background: string) => ({
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 26,
    background,
  }),
})
