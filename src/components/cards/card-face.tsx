import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react'
import {
  BackdropBlur,
  Group,
  LinearGradient,
  Rect,
  RoundedRect,
  TgfxImage,
  renderToImage,
  type NodeHandle,
} from 'nitro-ui-tgfx'
import { StyleSheet, View } from 'unistyles'

import type { FoilUniforms } from '../shaders/foil'
import { useCardImage } from '../../hooks/useCardImage'
import { cardTilt, useCardTilt } from '../../hooks/useCardTilt'
import { useMotionActive } from '../../hooks/useMotionActive'
import { useFrameCallback, useNodeDriver, useSharedValue, type SharedValue } from '../../motion'
import { Colors } from '../../theme/constants/colors'
import type { Card } from '../../types/card'
import { Canvas, Text } from '../../ui'
import { BACKGROUND_MAX_SIDE, PHOTO_MAX_SIDE } from '../../utils/card-image'
import { rgbOf } from '../../utils/color'
import { qrModules, type QrModules } from '../../utils/qr-modules'
import { displayScale } from '../../utils/screen'
import { CARD_PANEL_INK, CARD_STYLE_PRESETS } from './card-styles'
import { renderQrPlate } from './qr-plate'
import { renderCanvasFoil } from './render-canvas-foil'

export const CARD_DESIGN_WIDTH = 320
// width / height: 320 × 500 design units.
export const CARD_ASPECT = 0.64
export const CARD_PANEL_HEIGHT = 160
const PHOTO_HEIGHT = 340
const RADIUS = 28
/** Least time between foil frames: 30 a second is plenty for a slow foil, at half the GPU work. */
const FOIL_FRAME_MS = 32
/** Where the light stands over a card held level, across and down it: a little above the middle. */
const LIGHT_REST = { x: 0.5, y: 0.3 }
/** How far across the card a full tilt of the phone carries the light. */
const LIGHT_REACH = 0.4
/** Least move of the light, as a share of the card, that redraws the foil: a point or so, under the sensor's jitter. */
const LIGHT_STEP = 0.004

/** A finger on the card, for the foil to follow: the light goes where it presses. */
export interface CardLight {
  /** Where the finger is on the card, in points. */
  x: SharedValue<number>
  y: SharedValue<number>
  /** 0 at rest, 1 while the finger is down. */
  press: SharedValue<number>
}

export interface CardArtworkProps {
  card: Card
  width: number
  height: number
  /** Uniforms of the foil stamp; without them, or until `baseImage` is ready, the card is drawn as printed. */
  foil?: FoilUniforms
  /** Drives the foil uniforms without a React render. */
  foilNode?: NodeHandle
  photoImage: TgfxImage | null
  backgroundImage: TgfxImage | null
  qr: QrModules | null
  /** The lanyard slot at the top of the card. */
  showSlot: boolean
  /** Snapshot of the printed card; drawn in place of its layers when present, and what the foil is stamped into. */
  baseImage?: TgfxImage | null
}

interface CardBaseProps {
  preset: (typeof CARD_STYLE_PRESETS)[Card['style']['preset']]
  width: number
  height: number
  photoImage: TgfxImage | null
  backgroundImage: TgfxImage | null
}

// Everything under the foil: none of it moves, so an animating card can draw it once and keep the picture.
function renderCardBase({ preset, width, height, photoImage, backgroundImage }: CardBaseProps): ReactElement {
  const k = width / CARD_DESIGN_WIDTH
  const photoHeight = PHOTO_HEIGHT * k
  const panelHeight = height - photoHeight
  const backdrop = backgroundImage ?? (preset.glass ? photoImage : null)

  return (
    <>
      <Rect height={height} width={width} x={0} y={0}>
        <LinearGradient colors={preset.colors} end={{ x: 0, y: height }} start={{ x: 0, y: 0 }} />
      </Rect>

      {backdrop ? <TgfxImage fit="cover" height={height} image={backdrop} width={width} x={0} y={0} /> : null}

      {backdrop && preset.glass ? (
        <>
          <BackdropBlur blur={24 * k} height={panelHeight} width={width} x={0} y={photoHeight} />
          <Rect color={Colors.black} height={panelHeight} opacity={0.35} width={width} x={0} y={photoHeight} />
        </>
      ) : null}

      {backdrop && !preset.glass ? (
        <Rect height={panelHeight} opacity={0.7} width={width} x={0} y={photoHeight}>
          <LinearGradient colors={preset.colors} end={{ x: 0, y: height }} start={{ x: 0, y: photoHeight }} />
        </Rect>
      ) : null}

      {photoImage ? (
        <Group clip={{ x: 0, y: 0, width, height: photoHeight }}>
          <TgfxImage fit="cover" height={photoHeight} image={photoImage} width={width} x={0} y={0} />
        </Group>
      ) : (
        <Rect color={Colors.white} height={photoHeight} opacity={0.08} width={width} x={0} y={0} />
      )}
    </>
  )
}

// Plain render function shared by the static and animated canvases: every hook (images, code
// encoding, clock) lives in the caller and this only returns primitives.
function renderCardArtwork({
  card,
  width,
  height,
  foil,
  foilNode,
  photoImage,
  backgroundImage,
  qr,
  showSlot,
  baseImage,
}: CardArtworkProps): ReactElement {
  const k = width / CARD_DESIGN_WIDTH
  const preset = CARD_STYLE_PRESETS[card.style.preset]
  const slot = { x: (width - 64 * k) / 2, y: 16 * k, width: 64 * k, height: 8 * k, r: 4 * k }

  const qrSymbol = qr ? renderQrPlate(qr, (width - 200 * k) / 2, 70 * k, 200 * k) : null
  const stamped =
    foil && baseImage ? renderCanvasFoil({ base: baseImage, width, height, uniforms: foil, node: foilNode }) : null
  const printed = baseImage ? (
    <TgfxImage fit="fill" height={height} image={baseImage} width={width} x={0} y={0} />
  ) : (
    renderCardBase({ preset, width, height, photoImage, backgroundImage })
  )

  return (
    <Group clip={{ x: 0, y: 0, width, height, r: RADIUS * k }}>
      {stamped ?? printed}

      {showSlot ? (
        <>
          <RoundedRect color={CARD_PANEL_INK} opacity={0.85} {...slot} />
          <RoundedRect color={Colors.white} opacity={0.35} strokeWidth={1} style="stroke" {...slot} />
        </>
      ) : null}

      {qrSymbol}
    </Group>
  )
}

type CardCanvasProps = Omit<CardArtworkProps, 'foil' | 'foilNode' | 'baseImage'>

// `texture`: the card is rotated and clipped by its parent views, which Android only applies to a canvas
// composited in the view tree.
function StaticCardCanvas(props: CardCanvasProps) {
  return (
    <Canvas composite="texture" style={styles.canvas}>
      {renderCardArtwork(props)}
    </Canvas>
  )
}

// The foil is stamped into a snapshot of the printed card and lit from the frame clock, so the light
// moves without a React render. The clock is the only thing that redraws the canvas, and only when the
// light has moved: a card lying still, or with `active` false, costs nothing.
function AnimatedCardCanvas({ active, light, ...props }: CardCanvasProps & { active: boolean; light?: CardLight }) {
  const { card, width, height, photoImage, backgroundImage } = props
  const preset = CARD_STYLE_PRESETS[card.style.preset]
  const picture = photoImage ? (PHOTO_HEIGHT * width) / CARD_DESIGN_WIDTH : 0
  // A foil card is always stamped; any other card shows its stamp only while it is pressed.
  const stamped = card.style.foil
  const waited = useSharedValue(0)
  const lightX = useSharedValue(LIGHT_REST.x)
  const lightY = useSharedValue(LIGHT_REST.y)
  const amount = useSharedValue(stamped ? 1 : 0)
  const [baseImage, setBaseImage] = useState<TgfxImage | null>(null)

  const clock = useFrameCallback((frame) => {
    const elapsed = waited.get() + (frame.timeSincePreviousFrame ?? 0)
    if (elapsed < FOIL_FRAME_MS) {
      waited.set(elapsed)
      return
    }
    waited.set(0)

    // Tilting the phone carries the light across the card; a pressing finger takes it over.
    const press = light ? light.press.get() : 0
    const tiltX = LIGHT_REST.x + cardTilt.x.get() * LIGHT_REACH
    const tiltY = LIGHT_REST.y + cardTilt.y.get() * LIGHT_REACH
    const x = light ? tiltX + (light.x.get() / width - tiltX) * press : tiltX
    const y = light ? tiltY + (light.y.get() / height - tiltY) * press : tiltY
    const shine = stamped ? 1 : press

    // A phone lying still still jitters the sensor: only a visible move of the light redraws the card.
    if (Math.abs(lightX.get() - x) < LIGHT_STEP && Math.abs(lightY.get() - y) < LIGHT_STEP && amount.get() === shine) {
      return
    }
    lightX.set(x)
    lightY.set(y)
    amount.set(shine)
  }, false)

  useEffect(() => {
    clock.setActive(active)
  }, [clock, active])

  // A paused clock would leave the old card's light, and its stamp, on the new one.
  useEffect(() => {
    lightX.set(LIGHT_REST.x)
    lightY.set(LIGHT_REST.y)
    amount.set(stamped ? 1 : 0)
  }, [width, height, stamped, preset, picture, lightX, lightY, amount])

  // The foil reads the printed card as a picture, and a snapshot also saves redrawing its layers
  // (the glass panel's blur above all) on every foil frame.
  useEffect(() => {
    let current = true
    void renderToImage(renderCardBase({ preset, width, height, photoImage, backgroundImage }), {
      width,
      height,
      pixelRatio: displayScale,
    })
      .then((image) => {
        if (current) {
          setBaseImage(image)
        } else {
          image.dispose()
        }
      })
      .catch(() => {
        // No offscreen surface: the card is drawn as printed, without foil.
      })

    return () => {
      current = false
      setBaseImage(null)
    }
  }, [preset, width, height, photoImage, backgroundImage])

  // Frees a snapshot once the canvas has stopped drawing it: when it is replaced, or the card unmounts.
  useEffect(() => () => baseImage?.dispose(), [baseImage])

  const uniforms = (): FoilUniforms => ({
    size: [Math.max(width, 1), Math.max(height, 1)],
    light: [lightX.get(), lightY.get()],
    amount: amount.get(),
    metal: rgbOf(preset.foil),
    picture,
  })
  const foilNode = useNodeDriver(() => ({ uniforms: uniforms() }))

  return (
    <Canvas composite="texture" style={styles.canvas}>
      {renderCardArtwork({ ...props, baseImage, foil: uniforms(), foilNode })}
    </Canvas>
  )
}

export function CardFace({
  card,
  width,
  showCode = false,
  showSlot = true,
  live = true,
  light,
  children,
}: {
  card: Card
  /** Width in points; the face is `width / CARD_ASPECT` tall. */
  width: number
  showCode?: boolean
  showSlot?: boolean
  /** False parks the card on a still frame: no moving foil light, no tilt. For cards on screen but not in front. */
  live?: boolean
  /** Lets a finger light the card: its foil follows the touch, and a card without foil shows a stamp while pressed. */
  light?: CardLight
  children?: ReactNode
}) {
  const height = width / CARD_ASPECT
  const k = width / CARD_DESIGN_WIDTH
  const preset = CARD_STYLE_PRESETS[card.style.preset]
  const moving = useMotionActive() && live
  useCardTilt(card.style.foil && moving)
  const photoImage = useCardImage(card.info.photoUri, PHOTO_MAX_SIDE)
  const backgroundImage = useCardImage(card.style.backgroundUri, BACKGROUND_MAX_SIDE)
  const qr = useMemo(() => (showCode && card.info.link ? qrModules(card.info.link) : null), [showCode, card.info.link])
  const artwork = { backgroundImage, card, height, photoImage, qr, showSlot, width }

  return (
    <View style={styles.face(width, height, RADIUS * k, preset.colors[1])}>
      {width > 0 ? (
        <>
          {card.style.foil || light ? (
            <AnimatedCardCanvas {...artwork} active={moving} light={light} />
          ) : (
            <StaticCardCanvas {...artwork} />
          )}
          <View style={styles.panel(k)}>
            {children ?? <CardText card={card} k={k} />}
          </View>
        </>
      ) : null}
    </View>
  )
}

/** The read-only name and title in the card's panel. */
function CardText({ card, k }: { card: Card; k: number }) {
  const preset = CARD_STYLE_PRESETS[card.style.preset]
  return (
    <>
      <Text fontSize={32 * k} light numberOfLines={1} iosRenderer="core-text" rawColor={preset.text}>
        {card.info.name}
      </Text>
      <Text
        fontSize={15 * k}
        numberOfLines={1}
        iosRenderer="core-text"
        rawColor={preset.text}
        style={styles.subtitle}
      >
        {card.info.title}
      </Text>
    </>
  )
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
  face: (width: number, height: number, radius: number, background: string) => ({
    width,
    height,
    overflow: 'hidden',
    cornerRadius: radius,
    background,
  }),
  panel: (k: number) => ({
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: CARD_PANEL_HEIGHT * k,
    paddingHorizontal: 20 * k,
    paddingVertical: 14 * k,
  }),
  subtitle: { opacity: 0.6 },
})
