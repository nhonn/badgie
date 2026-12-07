import { useLayoutEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ViewFx } from 'app-viewfx'
import { type TextInputRef } from 'nitro-ui-renderer'
import { StyleSheet, TextInput, View } from 'unistyles'

import { LANYARD_PALETTES } from '../../components/cards/card-styles'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { CanvasColors } from '../../theme/constants/colors'
import { LANYARD_COLORS, type Card, type CardPatch } from '../../types/card'
import { Box } from '../../ui'
import { Chip } from './chip'

const MAX_TEXT = 24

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
      style={styles.input}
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
          <TactilePressable key={id} onPress={() => update({ lanyard: { color: id } })} style={styles.swatchTarget}>
            <View
              style={[
                styles.swatch(LANYARD_PALETTES[id].strap),
                card.lanyard?.color === id ? styles.swatchSelected : styles.swatchIdle,
              ]}
            />
          </TactilePressable>
        ))}
      </Box>
      {card.lanyard ? (
        <Box background="canvasFill" justify="center" paddingX={3} radius="lg" style={styles.inputBox}>
          <LanyardText initial={card.lanyard.text} update={update} />
        </Box>
      ) : null}
    </>
  )
}

const styles = StyleSheet.create({
  input: { height: 48 },
  // `hitSlop: 6` around the 36-point swatch.
  swatchTarget: { margin: -6, padding: 6 },
  swatch: (background: string) => ({ width: 36, height: 36, borderWidth: 2, cornerRadius: 18, background }),
  swatchSelected: { borderColor: CanvasColors.text },
  swatchIdle: { borderColor: CanvasColors.border },
  inputBox: { marginTop: 12, height: 48 },
})
