import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ImagePicker } from 'app-device'
import { ViewFx, type FontWeightName, type InputAutoCapitalize, type InputKeyboardType } from 'app-viewfx'
import { Platform } from 'nitro-ui-core'
import { Keyboard, useKeyboardInset, useSafeAreaInsets, type TextInputRef } from 'nitro-ui-renderer'
import { ScrollView, ScrollViewContent, StyleSheet, TextInput, View } from 'unistyles'

import { AmbientBackdrop } from '../../components/cards/ambient-backdrop'
import { CARD_ASPECT, CARD_DESIGN_WIDTH, CARD_PANEL_HEIGHT, CardFace } from '../../components/cards/card-face'
import { CardSlot } from '../../components/cards/card-slot'
import { CARD_STYLE_PRESETS } from '../../components/cards/card-styles'
import { Lanyard } from '../../components/cards/lanyard'
import { ChromeSurface } from '../../components/common/chrome-surface'
import { DashedBorder } from '../../components/common/dashed-border'
import { EmptyState } from '../../components/common/empty-state'
import { Icon } from '../../components/common/icon'
import { PillButton } from '../../components/common/pill-button'
import { Reveal } from '../../components/common/reveal'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { Layout } from '../../components/layouts'
import { useStatusBar } from '../../hooks/useStatusBar'
import { useWindowSize } from '../../hooks/useWindowSize'
import { Easing, useSharedValue, useViewDriver, withTiming } from '../../motion'
import { closeAllOverlays, closeTopOverlay, useOverlayBack } from '../../navigation/overlays'
import { cardsStore, useCard, useCardsStore } from '../../stores/cards'
import { CanvasColors } from '../../theme/constants/colors'
import { ENTER_MS } from '../../theme/constants/motion'
import type { Card, CardInfo, CardPatch } from '../../types/card'
import { Box, Text } from '../../ui'
import { Alert, type AlertButton } from '../../utils/alert'
import { deleteCardPhoto, persistCardPhoto } from '../../utils/card-photo'
import { logger } from '../../utils/logger'
import { LanyardPanel } from './lanyard-panel'
import { StyleStrip } from './style-strip'

type FieldName = keyof Pick<CardInfo, 'name' | 'title' | 'link'>

// Cards duplicated before this model can share one file, so only unreferenced files are deleted.
const releaseImage = (uri: string | null) => {
  if (!uri) {
    return
  }
  const used = Object.values(cardsStore.get().byId).some(
    (card) => card.info.photoUri === uri || card.style.backgroundUri === uri,
  )
  if (!used) {
    void deleteCardPhoto(uri)
  }
}

interface FieldOptions {
  maxLength: number
  height: number
  fontSize: number
  fontWeight?: FontWeightName
  keyboardType?: InputKeyboardType
  autoCapitalize?: InputAutoCapitalize
  autoCorrect?: boolean
}

/** A card text field: uncontrolled native input styled in the card's own colours. */
function CardField({
  initial,
  placeholder,
  color,
  k,
  options,
  onChange,
}: {
  initial: string
  placeholder: string
  color: string
  k: number
  options: FieldOptions
  onChange: (value: string) => void
}) {
  const input = useRef<TextInputRef | null>(null)
  const { maxLength, height, fontSize, fontWeight, keyboardType, autoCapitalize, autoCorrect } = options

  useLayoutEffect(() => {
    if (!input.current) return
    ViewFx.styleTextInput(input.current, {
      color,
      placeholderColor: `${color}80`,
      selectionColor: color,
      fontSize,
      fontWeight,
      keyboardType,
      autoCapitalize,
      autoCorrect,
    })
  }, [color, fontSize, fontWeight, keyboardType, autoCapitalize, autoCorrect])

  return (
    <TextInput
      defaultValue={initial}
      style={styles.field(height, k)}
      onBeforeTextChange={(edit) => (edit.proposedText.length > maxLength ? edit.text : edit.proposedText)}
      onTextChanged={(change) => onChange(change.text)}
      placeholder={placeholder}
      ref={input}
    />
  )
}

function Editor({ card, leave, leaveAll }: { card: Card; leave: () => void; leaveAll: () => void }) {
  const { t } = useTranslation('screens')
  const { t: tc } = useTranslation('common')
  const { width, height } = useWindowSize()
  const insets = useSafeAreaInsets()
  const keyboardInset = useKeyboardInset()
  const [tab, setTab] = useState<'style' | 'lanyard'>('style')
  const [photoError, setPhotoError] = useState<string | null>(null)
  const { control } = useForm<Record<FieldName, string>>({ defaultValues: card.info })
  useStatusBar('light')

  const cardWidth = Math.round(Math.min(width * 0.78, (height - insets.top - insets.bottom - 272) * CARD_ASPECT))
  const k = cardWidth / CARD_DESIGN_WIDTH
  const preset = CARD_STYLE_PRESETS[card.style.preset]
  const topPad = insets.top + 72

  const update = (patch: CardPatch) => useCardsStore.getState().updateCard(card.id, patch)

  /** 1: the editor is invisible over the screen that opened it. 0: the editor is open. */
  const away = useSharedValue(1)

  useEffect(() => {
    away.set(withTiming(0, { duration: ENTER_MS, easing: Easing.out(Easing.cubic) }))
  }, [away])

  const fadeOut = (done: () => void) => {
    away.set(
      withTiming(1, { duration: ENTER_MS, easing: Easing.inOut(Easing.cubic) }, (finished) => {
        if (finished) {
          done()
        }
      }),
    )
  }

  const close = () => {
    void Keyboard.dismiss()
    fadeOut(leave)
  }

  // Android's back button takes the same road as Done.
  useOverlayBack(close)

  const fadeRef = useViewDriver((view) => {
    view.opacity = 1 - away.get()
  })

  const pick = async (target: 'photo' | 'background') => {
    // The system picker (PHPicker / Android Photo Picker) needs no permission.
    let result
    try {
      result = await ImagePicker.pick({
        aspectWidth: 16,
        aspectHeight: target === 'photo' ? 17 : 25,
        quality: 0.8,
        maxSide: 1536,
      })
    } catch (error) {
      logger.error('Image picker failed:', error)
      setPhotoError(t('editor.photoFailed'))
      return
    }
    if (result.status !== 'picked' || !result.path) {
      return
    }

    const uri = await persistCardPhoto(card.id, result.path, target)
    if (!uri) {
      setPhotoError(t('editor.photoFailed'))
      return
    }

    const previous = target === 'photo' ? card.info.photoUri : card.style.backgroundUri
    update(target === 'photo' ? { info: { photoUri: uri } } : { style: { backgroundUri: uri } })
    setPhotoError(null)
    releaseImage(previous)
  }

  const handlePhoto = () => {
    const photoUri = card.info.photoUri
    if (!photoUri) {
      void pick('photo')
      return
    }
    const buttons: AlertButton[] = [
      { text: t('editor.choosePhoto'), onPress: () => void pick('photo') },
      {
        text: t('editor.removePhoto'),
        style: 'destructive',
        onPress: () => {
          update({ info: { photoUri: null } })
          releaseImage(photoUri)
        },
      },
    ]
    // Android alerts hold three buttons; a tap outside cancels there.
    if (Platform.OS === 'ios') {
      buttons.push({ text: tc('cancel'), style: 'cancel' })
    }
    Alert.alert(t('editor.photo'), undefined, buttons, { cancelable: true })
  }

  const handleDelete = () => {
    Alert.alert(t('editor.deleteConfirm'), undefined, [
      { text: tc('cancel'), style: 'cancel' },
      {
        text: t('editor.delete'),
        style: 'destructive',
        onPress: () => {
          const { photoUri } = card.info
          const { backgroundUri } = card.style
          // Deleted first: by the time the editor has faded, the ring has closed up and the card screen
          // under the editor has gone.
          useCardsStore.getState().deleteCard(card.id)
          fadeOut(() => {
            leaveAll()
            releaseImage(photoUri)
            releaseImage(backgroundUri)
          })
        },
      },
    ])
  }

  const handleBackground = () => {
    const previous = card.style.backgroundUri
    if (previous) {
      update({ style: { backgroundUri: null } })
      releaseImage(previous)
    } else {
      void pick('background')
    }
  }

  const renderField = (name: FieldName, options: FieldOptions) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <CardField
          color={preset.text}
          initial={field.value}
          k={k}
          onChange={(value) => {
            field.onChange(value)
            update({ info: { [name]: value } })
          }}
          options={options}
          placeholder={t(`editor.fields.${name}`)}
        />
      )}
    />
  )

  const fieldBorder = `${preset.text}66`
  const fieldRadius = 12

  return (
    <Box flex={1}>
      <View isUserInteractionEnabled={false} ref={fadeRef} style={styles.fill}>
        <Box background="canvasBackground" flex={1}>
          <AmbientBackdrop uri={card.style.backgroundUri ?? card.info.photoUri} />
        </Box>
      </View>

      <ScrollView contentInsetAdjustmentBehavior="never">
        <ScrollViewContent style={styles.content(topPad, keyboardInset)}>
          <View ref={fadeRef} style={styles.cardWrap(cardWidth)}>
            <CardFace card={card} showSlot={false} width={cardWidth}>
              <Box style={styles.fields(k)}>
                <Box align="center" direction="row">
                  <DashedBorder color={fieldBorder} radius={fieldRadius} />
                  {renderField('name', { maxLength: 28, height: 50 * k, fontSize: 32 * k, fontWeight: 'light' })}
                </Box>
                <Box align="center" direction="row">
                  <DashedBorder color={fieldBorder} radius={fieldRadius} />
                  {renderField('title', { maxLength: 32, height: 34 * k, fontSize: 15 * k })}
                </Box>
                <Box align="center" direction="row">
                  <DashedBorder color={fieldBorder} radius={fieldRadius} />
                  <Box style={styles.iconPad(k)}>
                    <Icon color={preset.text} name="qr" size={16 * k} />
                  </Box>
                  {renderField('link', {
                    maxLength: 512,
                    height: 34 * k,
                    fontSize: 15 * k,
                    keyboardType: 'url',
                    autoCapitalize: 'none',
                    autoCorrect: false,
                  })}
                </Box>
              </Box>
            </CardFace>
            {/* The lanyard slot lives here, not in the card art, so it leaves with the lanyard. */}
            <CardSlot k={k} />
            <TactilePressable onPress={handlePhoto} style={styles.photoButton(k)}>
              <Box align="center" background="canvasScrim" justify="center" radius="full" style={styles.round}>
                <Icon color={CanvasColors.text} name="camera" size={20} />
              </Box>
            </TactilePressable>
            {card.lanyard ? <Lanyard cardWidth={cardWidth} lanyard={card.lanyard} /> : null}
          </View>
        </ScrollViewContent>
      </ScrollView>

      <View ref={fadeRef}>
        <Reveal index={1}>
          <Box gap={3} paddingX={6} style={styles.bottomBar(insets.bottom)}>
            <ChromeSurface padding={3}>
              {tab === 'style' ? (
                <StyleStrip card={card} onBackground={handleBackground} update={update} />
              ) : (
                <LanyardPanel card={card} update={update} />
              )}
              {photoError ? (
                <Text color="canvasError" style={styles.error} variant="caption">
                  {photoError}
                </Text>
              ) : null}
            </ChromeSurface>

            <ChromeSurface direction="row" padding={1} radius="full">
              {(['style', 'lanyard'] as const).map((id) => (
                <TactilePressable key={id} onPress={() => setTab(id)} style={styles.tab}>
                  <Box
                    align="center"
                    background={tab === id ? 'canvasText' : undefined}
                    flex={1}
                    justify="center"
                    radius="full"
                    style={styles.tabLabel}
                  >
                    <Text color={tab === id ? 'canvasInverse' : 'canvasTextMuted'} variant="label" weight="semibold">
                      {t(id === 'style' ? 'editor.tabStyle' : 'editor.tabLanyard')}
                    </Text>
                  </Box>
                </TactilePressable>
              ))}
            </ChromeSurface>
          </Box>
        </Reveal>
      </View>

      <View ref={fadeRef} style={styles.topBar(insets.top)}>
        <Reveal>
          <Box align="center" direction="row" justify="space-between">
            <TactilePressable onPress={handleDelete}>
              <ChromeSurface align="center" justify="center" radius="full" style={styles.round}>
                <Icon color={CanvasColors.text} name="trash" size={20} />
              </ChromeSurface>
            </TactilePressable>
            <PillButton label={t('editor.done')} onPress={close} />
          </Box>
        </Reveal>
      </View>
    </Box>
  )
}

/** The card editor, drawn over the app as an overlay (`card/[cardId]`). */
export function CardEditorScreen({ cardId }: { cardId: string }) {
  const { t } = useTranslation('screens')
  const card = useCard(cardId)
  // A deleted card stays on screen while its editor fades out.
  const [shown, setShown] = useState(card)
  if (card && card !== shown) {
    setShown(card)
  }
  const leave = closeTopOverlay
  // Past the card screen too, when the editor was opened from it.
  const leaveAll = closeAllOverlays

  if (!shown) {
    return (
      <Layout.Canvas>
        <Box flex={1} justify="center">
          <EmptyState action={{ label: t('editor.done'), onPress: leave }} title={t('editor.missing')} />
        </Box>
      </Layout.Canvas>
    )
  }

  return <Editor card={shown} leave={leave} leaveAll={leaveAll} />
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  field: (height: number, k: number) => ({ flex: 1, height, paddingHorizontal: 10 * k }),
  content: (paddingTop: number, keyboardInset: number) => ({
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop,
    paddingBottom: 16 + keyboardInset,
  }),
  cardWrap: (width: number) => ({ width }),
  fields: (k: number) => ({ gap: 6 * k }),
  iconPad: (k: number) => ({ paddingLeft: 10 * k }),
  photoButton: (k: number) => ({ position: 'absolute', right: 16 * k, bottom: CARD_PANEL_HEIGHT * k + 12 * k }),
  round: { height: 48, width: 48 },
  bottomBar: (bottomInset: number) => ({ paddingBottom: bottomInset + 8 }),
  error: { marginTop: 8 },
  tab: { flex: 1 },
  tabLabel: { height: 48 },
  topBar: (topInset: number) => ({ position: 'absolute', top: topInset + 8, left: 24, right: 24 }),
})
