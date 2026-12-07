import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets, type ViewSpec } from 'nitro-ui-renderer'
import { RadialGradient, Rect } from 'nitro-ui-tgfx'
import { StyleSheet, View } from 'unistyles'

import { AmbientBackdrop } from '../../components/cards/ambient-backdrop'
import { CARD_ASPECT, CardFace } from '../../components/cards/card-face'
import { CardMotion } from '../../components/cards/card-motion'
import { CARD_STYLE_PRESETS } from '../../components/cards/card-styles'
import { tiltMatrix } from '../../components/cards/tilt-matrix'
import { EmptyState } from '../../components/common/empty-state'
import { Icon } from '../../components/common/icon'
import { IconButton } from '../../components/common/icon-button'
import { PillButton } from '../../components/common/pill-button'
import { Reveal } from '../../components/common/reveal'
import { Layout } from '../../components/layouts'
import { useGestures, useHold } from '../../gestures'
import { useStatusBar } from '../../hooks/useStatusBar'
import { useWindowSize } from '../../hooks/useWindowSize'
import { Easing, setMatrix, useSharedValue, useViewDriver, withSpring, withTiming } from '../../motion'
import { closeTopOverlay, openEditor, useOverlayBack } from '../../navigation/overlays'
import { useCard } from '../../stores/cards'
import { CanvasColors } from '../../theme/constants/colors'
import { ENTER_MS, PRESS_IN_MS, PRESS_SCALE, Springs } from '../../theme/constants/motion'
import type { Card } from '../../types/card'
import { Box, mergeRefs, Text } from '../../ui'
import { haptic } from '../../utils/haptics'
import { CardCode } from './card-code'
import { useCardTravel } from './useCardTravel'
import { useShowMode } from './useShowMode'

/** Height of everything that is not the card: the header, the hint and the actions. */
const CHROME_HEIGHT = 232
/** Radians a pressed card leans away under a finger at its edge. */
const MAX_LEAN = (10 * Math.PI) / 180

function CardOnShow({ card, leave }: { card: Card; leave: () => void }) {
  const { t } = useTranslation('screens')
  const { width, height } = useWindowSize()
  const insets = useSafeAreaInsets()
  const [codeUp, setCodeUp] = useState(false)
  const leaving = useRef(false)
  useShowMode()
  useStatusBar('light')

  const cardWidth = Math.round(
    Math.min(width * 0.78, (height - insets.top - insets.bottom - CHROME_HEIGHT) * CARD_ASPECT),
  )
  const cardHeight = cardWidth / CARD_ASPECT
  const tint = CARD_STYLE_PRESETS[card.style.preset].colors[0]
  const link = card.info.link.trim()

  const { anchorRef, away, travel, shiftRef, cardRef, fadeRef } = useCardTravel(cardWidth)

  /** Where the finger is on the card, and how firmly the card is held: 0 at rest, 1 pressed. */
  const touchX = useSharedValue(cardWidth / 2)
  const touchY = useSharedValue(cardHeight / 2)
  const press = useSharedValue(0)
  /** 0: the badge alone. 1: its code lies over the photo. */
  const code = useSharedValue(0)

  const showCode = (shown: boolean) => {
    setCodeUp(shown)
    code.set(withTiming(shown ? 1 : 0, { duration: ENTER_MS, easing: Easing.out(Easing.cubic) }))
  }

  const close = () => {
    if (leaving.current) {
      return
    }
    leaving.current = true
    // The ring's card carries no code: it goes before the card lands.
    showCode(false)
    travel(1, leave)
  }

  // Android's back button takes the same road as the close button, but not while the editor is on top.
  useOverlayBack(close)

  // Pressing the card holds it like a real one: it gives way under the finger and catches the light there.
  const hold = useHold({
    onBegin: (event) => {
      touchX.set(event.x)
      touchY.set(event.y)
      press.set(withTiming(1, { duration: PRESS_IN_MS }))
      haptic.press()
    },
    onUpdate: (event) => {
      touchX.set(event.x)
      touchY.set(event.y)
    },
    onFinalize: () => {
      press.set(withSpring(0, Springs.press))
    },
  })
  const holdGestures = useGestures(hold)

  // The edge under the finger sinks; the finger can slide off the card, the lean stops at the edge.
  const leanRef = useViewDriver((view) => {
    const p = press.get()
    const across = Math.min(Math.max((touchX.get() / cardWidth) * 2 - 1, -1), 1)
    const down = Math.min(Math.max((touchY.get() / cardHeight) * 2 - 1, -1), 1)
    const pitch = -down * MAX_LEAN * p
    const turn = across * MAX_LEAN * p
    // Lifted by as much as its far edges sink, so no part of the card goes behind the screen's plane.
    const lift = (Math.abs(Math.sin(turn)) * cardWidth + Math.abs(Math.sin(pitch)) * cardHeight) / 2
    // A near camera, so the pressed edge visibly falls away instead of the card just narrowing.
    setMatrix(view, tiltMatrix(pitch, turn, 0, lift, cardWidth * 2, 1 - ((1 - PRESS_SCALE) / 2) * p))
  })

  const handleEdit = () => openEditor(card.id)
  const anchor = useMemo(() => mergeRefs<ViewSpec>(anchorRef), [anchorRef])

  return (
    <Box flex={1}>
      <View isUserInteractionEnabled={false} style={styles.fill} ref={fadeRef}>
        <Box background="canvasBackground" flex={1}>
          <AmbientBackdrop uri={card.style.backgroundUri ?? card.info.photoUri}>
            {/* The room takes its colour from the card: a soft bloom behind where it hangs. */}
            <Rect height={height} width={width} x={0} y={0}>
              <RadialGradient
                center={{ x: width / 2, y: height / 2 }}
                colors={[`${tint}4D`, `${tint}00`]}
                r={width * 0.9}
              />
            </Rect>
          </AmbientBackdrop>
        </Box>
      </View>

      <Box flex={1} style={styles.content(insets.top, insets.bottom + 8)} paddingX={6}>
        <View ref={fadeRef}>
          <Reveal>
            <Box align="center" direction="row" style={styles.header}>
              <IconButton onPress={close}>
                <Icon color={CanvasColors.text} name="x" size={20} />
              </IconButton>
            </Box>
          </Reveal>
        </View>

        <Box flex={1} justify="center">
          <CardMotion settle={away}>
            <Box align="center" style={styles.fullWidth}>
              <View style={styles.card(cardWidth)} ref={anchor}>
                <View ref={shiftRef}>
                  <View ref={cardRef}>
                    {/* The touch is read on a view that holds still, so the lean cannot move the card from under the finger. */}
                    <View {...holdGestures}>
                      <View ref={leanRef}>
                        <CardFace
                          card={card}
                          light={{ x: touchX, y: touchY, press }}
                          showSlot={false}
                          width={cardWidth}
                        />
                        {link ? <CardCode link={link} shown={code} width={cardWidth} /> : null}
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </Box>
          </CardMotion>
        </Box>

        <View ref={fadeRef}>
          <Reveal index={1}>
            <Box gap={4}>
              <Reveal key={codeUp ? 'code' : 'badge'}>
                <Text color="canvasTextMuted" numberOfLines={1} variant="caption">
                  {t(codeUp ? 'show.scanHint' : 'show.pressHint')}
                </Text>
              </Reveal>
              {link ? (
                <Box direction="row" gap={2}>
                  <PillButton label={t('show.edit')} onPress={handleEdit} variant="quiet" />
                  <Box flex={1}>
                    <PillButton
                      label={t(codeUp ? 'show.hideCode' : 'show.showCode')}
                      onPress={() => showCode(!codeUp)}
                    />
                  </Box>
                </Box>
              ) : (
                <PillButton label={t('show.edit')} onPress={handleEdit} />
              )}
            </Box>
          </Reveal>
        </View>
      </Box>
    </Box>
  )
}

/** The card on show, drawn over the app as an overlay (`show/[cardId]`). */
export function ShowCardScreen({ cardId }: { cardId: string }) {
  const { t } = useTranslation('screens')
  const card = useCard(cardId)
  const [seen, setSeen] = useState(card !== undefined)
  if (card && !seen) {
    setSeen(true)
  }
  const leave = closeTopOverlay

  if (card) {
    return <CardOnShow card={card} leave={leave} />
  }
  // Deleted from the editor on top of this screen: nothing to draw while the editor fades out and both close.
  if (seen) {
    return null
  }
  return (
    <Layout.Canvas>
      <Box flex={1} justify="center">
        <EmptyState action={{ label: t('show.done'), onPress: leave }} title={t('editor.missing')} />
      </Box>
    </Layout.Canvas>
  )
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  content: (top: number, bottom: number) => ({ paddingTop: top, paddingBottom: bottom }),
  header: { height: 56 },
  fullWidth: { width: '100%' },
  card: (width: number) => ({ width }),
})
