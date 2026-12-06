import { useLayoutEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ViewFx } from 'app-viewfx'
import { TextInput, View, type TextInputRef } from 'nitro-ui-renderer'

import { LANYARD_PALETTES } from '../../components/cards/card-styles'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { CanvasColors } from '../../theme/constants/colors'
import { LANYARD_COLORS, type Card, type CardPatch } from '../../types/card'
import { Box } from '../../ui'
import { Chip } from './chip'

const MAX_TEXT = 24
// `hitSlop: 6` around the 36-point swatch.
const swatchTarget = { margin: -6, padding: 6 } as const

function LanyardText({ initial, update }: { initial: string; update: (patch: CardPatch) => void }) {
  const { t } = useTranslation('screens')
  const input = useRef<TextInputRef | null>(null)

  useLayoutEffect(() => {
    if (input.current) {
      ViewFx.styleTextInput(input.current, {
        color: CanvasColors.text,
        placeholderColor: CanvasColors.textMuted,
        selectionColor: CanvasColors.accent,
        fontSize: 15,
      })
    }
  }, [])

  return (
    <TextInput
      defaultValue={initial}
      layout={{ height: 48 }}
      onBeforeTextChange={(edit) => (edit.proposedText.length > MAX_TEXT ? edit.text : edit.proposedText)}
      onTextChanged={(change) => update({ lanyard: { text: change.text } })}
      placeholder={t('editor.lanyardText')}
      ref={input}
    />
  )
}

export function LanyardPanel({ card, update }: { card: Card; update: (patch: CardPatch) => void }) {
  const { t } = useTranslation('screens')

  return (
    <>
      <Box align="center" direction="row" gap={3}>
        <Chip label={t('editor.lanyardNone')} on={card.lanyard === null} onPress={() => update({ lanyard: null })} />
        {LANYARD_COLORS.map((id) => (
          <TactilePressable key={id} layout={swatchTarget} onPress={() => update({ lanyard: { color: id } })}>
            <View
              layout={{ width: 36, height: 36, borderWidth: 2 }}
              style={{
                cornerRadius: 18,
                background: LANYARD_PALETTES[id].strap,
                borderColor: card.lanyard?.color === id ? CanvasColors.text : CanvasColors.border,
              }}
            />
          </TactilePressable>
        ))}
      </Box>
      {card.lanyard ? (
        <Box background="canvasFill" justify="center" layout={{ marginTop: 12, height: 48 }} paddingX={3} radius="lg">
          <LanyardText initial={card.lanyard.text} update={update} />
        </Box>
      ) : null}
    </>
  )
}
