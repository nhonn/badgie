import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Platform } from 'nitro-ui-core'
import { useSafeAreaInsets, type ViewRef, type ViewSpec } from 'nitro-ui-renderer'
import { StyleSheet, View } from 'unistyles'

import { CARD_ASPECT, CARD_DESIGN_WIDTH, CardFace } from '../../components/cards/card-face'
import { cardCovered, cardOrigin, ringCardMatrix } from '../../components/cards/card-open'
import { EmptyState } from '../../components/common/empty-state'
import { Icon } from '../../components/common/icon'
import { IconButton } from '../../components/common/icon-button'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { useGestures, usePan } from '../../gestures'
import { useReducedMotion } from '../../hooks/useAppState'
import { useStatusBar } from '../../hooks/useStatusBar'
import { useWindowSize } from '../../hooks/useWindowSize'
import {
  Easing,
  Extrapolation,
  frameSlot,
  interpolate,
  setMatrix,
  setTransform2D,
  setZ,
  useAnimatedReaction,
  useDerivedValue,
  useFrameCallback,
  useSharedValue,
  useViewDriver,
  withSpring,
  withTiming,
  type SharedValue,
} from '../../motion'
import { useScreenFocused } from '../../navigation/focus'
import { openEditor, openShow } from '../../navigation/overlays'
import { useCard, useCardsStore } from '../../stores/cards'
import { CanvasColors } from '../../theme/constants/colors'
import { Springs } from '../../theme/constants/motion'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box, mergeRefs } from '../../ui'
import { haptic } from '../../utils/haptics'
import { IDLE_FPS, RingStage, type RingPose } from './ring-stage'

const TURN = 2 * Math.PI
/** How far above the ring the camera starts, and the range a vertical drag can move it; it stays where it is left. */
const REST_TILT = (20 * Math.PI) / 180
const MIN_TILT = (-10 * Math.PI) / 180
const MAX_TILT = (25 * Math.PI) / 180
/** The ring leans a little so it reads as floating, not standing; spinning banks it further. */
const REST_ROLL = (-7 * Math.PI) / 180
const MAX_LEAN = (7 * Math.PI) / 180
/** Spin speed, in radians a second, at which the lean and the spread are at their fullest. */
const FULL_SPEED = 3
/** How much wider the ring gets at full speed. */
const SPREAD = 0.06
/** How long the measured spin speed takes to catch up with the real one. */
const SPEED_SMOOTHING_MS = 280
/** Radians of tilt per point of drag. */
const TILT_PER_POINT = 0.0025
/** The most a drag can pull the camera past its limits; it eases back on release. */
const TILT_GIVE = (6 * Math.PI) / 180
/** Ring radius relative to cards standing edge to edge; the extra is the space between cards. */
const RING_GAP = 1.12
/** Seconds of flick velocity carried into the spin after release. */
const FLICK_SECONDS = 0.2
/** Starting slope of `Easing.out(Easing.exp)`; sizes a glide so it leaves at the finger's speed. */
const GLIDE_SLOPE = 10 * Math.LN2
/** How dark the card at the very back gets. */
const BACK_DIM = 0.62
/** Corner radius of a card in design units; the dimming layer follows it. */
const CARD_RADIUS = 28
/** Height of everything that is not the ring: the header and breathing room. */
const CHROME_HEIGHT = 120
/** How long the ring waits untouched before it starts turning on its own, and how long it takes to get up to speed, or back to rest. */
const IDLE_DELAY_MS = 3000
const IDLE_RAMP_MS = 4000
/** How long the idle show runs before it winds down, so a phone left on this screen goes still and cool. */
const IDLE_SHOW_MS = 60000
/** How long the idle show takes to fade once the ring is touched. */
const IDLE_FADE_MS = 600
/** Radians a second the idle ring turns: a full turn in about a minute. */
const IDLE_SPEED = 0.1
/** The ring hovers: it rises for this long, then sinks for as long. */
const HOVER_MS = 3600
/** Fewer cards than this cannot enclose a circle; they stand in a row and swipe sideways instead. */
const RING_MIN_CARDS = 3
/** Carousel card width relative to the screen, and spacing between card centres relative to the card. */
const CAROUSEL_WIDTH = 0.62
const CAROUSEL_GAP = 1.08
/** A carousel neighbour turns this far toward the middle, steps back by this share of the perspective, and dims this much. */
const CAROUSEL_TURN = (14 * Math.PI) / 180
const CAROUSEL_DEPTH = 0.12
const CAROUSEL_DIM = 0.4
/** The most a drag can pull the carousel past its first or last card, in cards; it springs back on release. */
const CAROUSEL_GIVE = 0.3
/** The idle camera rises and falls this far, more slowly than the ring hovers. */
const IDLE_BREATH = (3 * Math.PI) / 180
const IDLE_BREATH_SECONDS = 19

/**
 * Seconds at full idle speed the ring has turned through `since` ms into the idle show: the integral of
 * its speed, which eases up, holds, then eases back down, so the ring starts and stops without a jolt.
 */
function idleTurn(since: number) {
  const ramp = IDLE_RAMP_MS / 1000
  if (since < IDLE_RAMP_MS) {
    const up = since / IDLE_RAMP_MS
    return ramp * (up ** 3 - up ** 4 / 2)
  }
  if (since <= IDLE_SHOW_MS) {
    return since / 1000 - ramp / 2
  }
  const down = Math.min((since - IDLE_SHOW_MS) / IDLE_RAMP_MS, 1)
  return IDLE_SHOW_MS / 1000 - ramp / 2 + ramp * (down - down ** 3 + down ** 4 / 2)
}

interface RingGeometry {
  count: number
  /** Too few cards for a ring: they stand in a row. */
  carousel: boolean
  /** Angle between neighbouring cards; the cards always close the circle. In a carousel, one step of `spin` moves one card. */
  step: number
  radius: number
  cardWidth: number
  /** Distance between carousel card centres; 0 on a ring. */
  pitch: number
  /** Points a finger travels per radian of `spin`, so the front card follows it. */
  travel: number
  perspective: number
}

function ringGeometry(count: number, screenWidth: number, availableHeight: number): RingGeometry {
  const perspective = screenWidth * 2.4
  if (count < RING_MIN_CARDS) {
    // A flat row is about 1.25 card heights tall at full tilt; neighbours peek in from the edges.
    const cardWidth = Math.round(
      Math.max(Math.min(screenWidth * CAROUSEL_WIDTH, (availableHeight / 1.25) * CARD_ASPECT), 64),
    )
    const pitch = cardWidth * CAROUSEL_GAP
    const step = TURN / Math.max(count, 1)
    return { count, carousel: true, step, radius: cardWidth * 0.9, cardWidth, pitch, travel: pitch / step, perspective }
  }

  const halfStepTan = Math.tan(Math.PI / count)
  // Cards are large enough that the ring runs past the screen edges; large wallets get narrower cards down to a floor.
  const byWidth = Math.min(Math.max(1.2 * screenWidth * halfStepTan, screenWidth * 0.36), screenWidth * 0.46)
  // The tilted ring is about 1.4 card heights tall at rest.
  const byHeight = (availableHeight / 1.4) * CARD_ASPECT
  const cardWidth = Math.round(Math.max(Math.min(byWidth, byHeight), 64))
  // Small rings get a floor on their orbit so the cards do not crowd the centre.
  const radius = Math.max((cardWidth / 2 / halfStepTan) * RING_GAP, cardWidth * 0.9)

  return {
    count,
    carousel: false,
    step: TURN / count,
    radius,
    cardWidth,
    pitch: 0,
    travel: radius,
    perspective: Math.max(perspective, radius * 4),
  }
}

/** Turn of a carousel card `offset` cards from the middle: neighbours face in toward it. */
function carouselTurn(offset: number) {
  return -Math.min(Math.max(offset, -1), 1) * CAROUSEL_TURN
}

/**
 * Places a carousel card `offset` cards from the middle: turned in, stepped back, and slid along the
 * leaning row, under the same camera as the ring.
 */
function carouselCardMatrix(offset: number, tilt: number, roll: number, pitch: number, perspective: number) {
  const m = ringCardMatrix(carouselTurn(offset), tilt, roll, 0, perspective)
  const x = offset * pitch
  const depth = Math.min(Math.abs(offset), 1) * CAROUSEL_DEPTH * perspective
  // The row runs along the card's own x axis at the front, which only the lean moves on screen.
  m[12] = x * Math.cos(roll)
  m[13] = x * Math.sin(roll)
  m[14] = -depth
  m[15] = 1 + depth / perspective
  return m
}

interface RingMotion {
  /** Rotation of the ring in radians; card `i` faces the camera when `i * step + spin` is 0. */
  spin: SharedValue<number>
  tilt: SharedValue<number>
  /** Smoothed speed of `spin` in radians a second. */
  speed: SharedValue<number>
}

/** One card standing on the ring, placed in the ring's 3D space by a single matrix. */
function RingCard({
  index,
  ring,
  motion,
  stepsFromFront,
  fog,
  children,
}: {
  index: number
  ring: RingGeometry
  motion: RingMotion
  /** Whole steps round the ring from the front card; decides stacking and which cards take touches. */
  stepsFromFront: number
  children: ReactNode
  /** What the far side of the ring sinks into. */
  fog: string
}) {
  const { step, radius, perspective, cardWidth, pitch } = ring

  // Every card shares one camera: the card is pushed out to the ring's radius, turned round the ring's
  // centre, tipped toward the camera, leaned, then projected. iOS keeps sibling views with 3D transforms
  // in one shared space, so true positions let it order the cards itself, without them cutting through
  // each other the way separately-turned cards do.
  // Android has no shared 3D space and paints in stacking order: nearer the front goes on top. Two
  // cards only swap order when they are mirror images across the front, where they do not touch.
  const ref = useViewDriver((view) => {
    const rush = Math.min(Math.max(motion.speed.get() / FULL_SPEED, -1), 1)
    const roll = REST_ROLL + rush * MAX_LEAN
    // A moving ring or row swings its cards outward.
    const spread = 1 + Math.abs(rush) * SPREAD
    if (Platform.OS === 'android') setZ(view, ring.count - stepsFromFront)
    setMatrix(
      view,
      ring.carousel
        ? carouselCardMatrix((index * step + motion.spin.get()) / step, motion.tilt.get(), roll, pitch * spread, perspective)
        : ringCardMatrix(index * step + motion.spin.get(), motion.tilt.get(), roll, radius * spread, perspective),
    )
  })

  // Ring cards on the far side are seen from the inside, darker the further round they are; carousel neighbours dim a little.
  const dimRef = useViewDriver((view) => {
    const angle = index * step + motion.spin.get()
    view.opacity = ring.carousel
      ? interpolate(Math.abs(angle / step), [0, 1], [0, CAROUSEL_DIM], Extrapolation.CLAMP)
      : interpolate(Math.cos(angle), [-1, 1], [BACK_DIM, 0], Extrapolation.CLAMP)
  })

  return (
    <View isUserInteractionEnabled={stepsFromFront <= 1} ref={ref} style={styles.cardSlot}>
      {children}
      <View
        isUserInteractionEnabled={false}
        ref={dimRef}
        style={styles.dimLayer(fog, (CARD_RADIUS * cardWidth) / CARD_DESIGN_WIDTH)}
      />
    </View>
  )
}

/** A bare card face; the whole card is the press target. */
function CardPage({
  id,
  width,
  live,
  front,
  onPress,
}: {
  id: string
  width: number
  /** Only the front card and its neighbours animate; the rest of the ring holds still. */
  live: boolean
  /** Only the front card opens; it hides while the card screen draws it. */
  front: boolean
  onPress: () => void
}) {
  const card = useCard(id)
  const coverRef = useViewDriver((view) => {
    view.opacity = front && cardCovered.get() ? 0 : 1
  })

  // A card deleted while its page is still mounted.
  if (!card) {
    return <View style={styles.page(width)} />
  }

  return (
    <View style={styles.page(width)}>
      <View ref={coverRef}>
        <CardFace card={card} live={live} showSlot={false} width={width} />
      </View>
      <TactilePressable onPress={onPress} style={styles.overlay}>
        <View style={styles.pageFace(width, width / CARD_ASPECT)} />
      </TactilePressable>
    </View>
  )
}

export function HomeScreen() {
  const { t } = useTranslation('screens')
  const order = useCardsStore((state) => state.order)
  const { width, height } = useWindowSize()
  const insets = useSafeAreaInsets()
  const reduceMotion = useReducedMotion()
  const focused = useScreenFocused()
  const { theme, isDark } = useTheme()
  useStatusBar('auto')
  // Dark: a plum haze. Light: a deeper lavender, so far cards recede into the room.
  const fog = isDark ? CanvasColors.fog : theme.colors.surface.tertiary

  const count = order.length
  const ring = ringGeometry(count, width, height - insets.top - insets.bottom - CHROME_HEIGHT)
  const { step, radius, cardWidth, carousel, travel } = ring
  /** Lowest `spin` a carousel rests at: its last card in the middle. */
  const lastSpinStop = -(count - 1) * step

  const spin = useSharedValue(0)
  const tilt = useSharedValue(REST_TILT)
  const speed = useSharedValue(0)
  const lastSpin = useSharedValue(0)
  const float = useSharedValue(0.5)
  const dragStart = useSharedValue(0)
  const tiltStart = useSharedValue(REST_TILT)
  const flick = useSharedValue(0)
  /** Milliseconds since the last touch, whether a finger is down, and how far into its idle show the ring is (0 to 1). */
  const quiet = useSharedValue(0)
  const held = useSharedValue(false)
  const idle = useSharedValue(0)
  /** Where the ring and the camera stood when the idle show began. */
  const idleSpin = useSharedValue(0)
  const idleTilt = useSharedValue(REST_TILT)
  const motion: RingMotion = { spin, tilt, speed }
  /** True once the idle show has wound down: nothing on the screen moves until it is touched. */
  const [resting, setResting] = useState(false)
  /** Frame time not yet stepped, the IDLE_FPS slot last stepped, and how far into its hover the ring is and how high it swings. */
  const clockState = useRef({ pending: 0, slot: -1, hover: 0, hoverReach: 1 })

  /** Front index and card count the ring was last turned for. */
  const shownRef = useRef({ index: 0, count })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const rootRef = useRef<ViewRef | null>(null)
  const stageRef = useRef<ViewSpec | null>(null)

  const selected = selectedId && order.includes(selectedId) ? selectedId : (order[0] ?? null)
  const selectedIndex = selected ? order.indexOf(selected) : -1
  const selectedCard = useCard(selected ?? '')

  // Selection changed without a drag (new card, deleted card): put that card at the front.
  useEffect(() => {
    const shown = shownRef.current
    if (selectedIndex < 0 || (shown.index === selectedIndex && shown.count === count)) {
      return
    }

    shownRef.current = { index: selectedIndex, count }
    spin.set(-selectedIndex * step)
    // A jump is not a spin: keep it out of the measured speed.
    lastSpin.set(-selectedIndex * step)
    // The idle turn would carry the ring off again.
    quiet.set(0)
  }, [selectedIndex, count, step, spin, lastSpin, quiet])

  // Left alone, the ring turns slowly by itself and the camera breathes; any touch takes it back. After
  // IDLE_SHOW_MS it all winds down and the ring settles on a card, so the screen can stop drawing.
  // Then measures how fast the ring is turning, whatever is turning it: the finger, a glide, a spring or the idle turn.
  const ringClock = useFrameCallback((frame) => {
    const state = clockState.current
    state.pending += frame.timeSincePreviousFrame ?? 0
    // The idle show steps IDLE_FPS times a second, on the same frames as the room behind it.
    if (quiet.get() > IDLE_DELAY_MS) {
      const slot = frameSlot(frame.timestamp, IDLE_FPS)
      if (slot === state.slot) return
      state.slot = slot
    }
    const elapsed = state.pending
    state.pending = 0
    if (elapsed) {
      const before = quiet.get()
      const waited = held.get() ? 0 : before + elapsed
      quiet.set(waited)
      const since = waited - IDLE_DELAY_MS
      let reach = 1
      if (since > 0) {
        if (before <= IDLE_DELAY_MS) {
          idleSpin.set(spin.get())
          idleTilt.set(tilt.get())
        }
        // Both ramps are smoothsteps; the spin follows them through `idleTurn`.
        const rampUp = Math.min(since / IDLE_RAMP_MS, 1)
        const rampDown = Math.min(Math.max((since - IDLE_SHOW_MS) / IDLE_RAMP_MS, 0), 1)
        const up = rampUp * rampUp * (3 - 2 * rampUp)
        reach = 1 - rampDown * rampDown * (3 - 2 * rampDown)
        const level = up * reach
        idle.set(level)
        // A carousel has no way round: it holds its card and lets the camera breathe.
        if (!carousel) {
          spin.set(idleSpin.get() - IDLE_SPEED * idleTurn(since))
        }
        // The breath stays inside the camera's limits, so a touch never finds it out of range.
        const from = idleTilt.get()
        const centre = Math.min(Math.max(from, MIN_TILT + IDLE_BREATH), MAX_TILT - IDLE_BREATH)
        tilt.set(
          from + (centre - from) * up + IDLE_BREATH * level * Math.sin((since / 1000) * (TURN / IDLE_BREATH_SECONDS)),
        )
        if (rampDown >= 1) {
          // The show is over: the ring comes to rest on the nearest card, and the screen stops drawing.
          if (!carousel) {
            spin.set(withSpring(Math.round(spin.get() / step) * step, Springs.drift))
          }
          speed.set(0)
          setResting(true)
          return
        }
      } else if (idle.get() > 0) {
        idle.set(Math.max(idle.get() - elapsed / IDLE_FADE_MS, 0))
      }

      // The hover swings less as the show winds down, and swells back over IDLE_FADE_MS once touched.
      state.hoverReach =
        reach < state.hoverReach
          ? reach
          : state.hoverReach + (reach - state.hoverReach) * Math.min(elapsed / IDLE_FADE_MS, 1)
      state.hover = (state.hover + elapsed) % (2 * HOVER_MS)
      float.set(0.5 + state.hoverReach * 0.25 * (1 - Math.cos((Math.PI * state.hover) / HOVER_MS)))
    }
    const now = spin.get()
    if (elapsed) {
      const measured = ((now - lastSpin.get()) / elapsed) * 1000
      const next = speed.get() + (measured - speed.get()) * Math.min(elapsed / SPEED_SMOOTHING_MS, 1)
      const settled = Math.abs(next) < 0.001 ? 0 : next
      if (settled !== speed.get()) {
        speed.set(settled)
      }
    }
    lastSpin.set(now)
  }, false)

  // The ring as the backdrop sees it: the same lean and spread the cards take.
  const pose = useDerivedValue((): RingPose => {
    const rush = Math.min(Math.max(speed.get() / FULL_SPEED, -1), 1)
    return {
      spin: spin.get(),
      tilt: tilt.get(),
      roll: REST_ROLL + rush * MAX_LEAN,
      rush,
      radius: radius * (1 + Math.abs(rush) * SPREAD),
    }
  })

  // Lean, spread, the hover and the idle turn are motion: off when the screen is hidden, under Reduce
  // Motion, or once the idle show has wound down.
  useEffect(() => {
    const active = focused && !reduceMotion && !resting
    ringClock.setActive(active)
    if (active) {
      // Coming back to the screen counts as a touch; the hover starts from rest.
      quiet.set(0)
      clockState.current.hover = 0
      clockState.current.hoverReach = 1
    } else {
      speed.set(0)
      idle.set(0)
      float.set(withTiming(0.5, { duration: 400 }))
    }
  }, [focused, reduceMotion, resting, ringClock, speed, quiet, idle, float])

  // A ring that came to rest wakes when the screen is left, so it is alive again on return.
  useEffect(() => {
    if (!focused) {
      setResting(false)
    }
  }, [focused])

  /** A touch: holds off the idle show, and wakes a ring that has come to rest. */
  const wake = () => {
    quiet.set(0)
    setResting(false)
  }

  // Runs for drags and for programmatic turns; the ref check makes the latter a no-op.
  // Cards passing the front during the idle turn are `silent`: nobody chose them.
  const handleIndex = (index: number, silent: boolean) => {
    const id = order[index]
    if (!id || index === shownRef.current.index) {
      return
    }

    shownRef.current = { index, count }
    setSelectedId(id)
    if (!silent) {
      haptic.selection()
    }
  }

  useAnimatedReaction(
    () => {
      if (count === 0) return -1
      const index = Math.round(-spin.get() / step)
      return carousel ? Math.min(Math.max(index, 0), count - 1) : ((index % count) + count) % count
    },
    (index, previous) => {
      if (previous !== null && index !== previous && index >= 0) {
        handleIndex(index, quiet.get() > IDLE_DELAY_MS)
      }
    },
  )

  const pan = usePan({
    enabled: focused,
    onBegin: () => {
      held.set(true)
      wake()
      // Reading and writing back stops a running spin under the finger.
      dragStart.set(spin.get())
      spin.set(dragStart.get())
      tiltStart.set(Math.min(Math.max(tilt.get(), MIN_TILT), MAX_TILT))
      flick.set(0)
    },
    onUpdate: (event) => {
      // The front card follows the finger; a vertical drag raises or lowers the camera.
      const wanted = dragStart.get() + event.translationX / travel
      if (carousel) {
        // Past either end the row gives less and less, never more than CAROUSEL_GIVE.
        const within = Math.min(Math.max(wanted, lastSpinStop), 0)
        const over = wanted - within
        const give = CAROUSEL_GIVE * step
        spin.set(within + (over * give) / (give + Math.abs(over)))
      } else {
        spin.set(wanted)
      }
      const wantedTilt = tiltStart.get() + event.translationY * TILT_PER_POINT
      const within = Math.min(Math.max(wantedTilt, MIN_TILT), MAX_TILT)
      // Past a limit the camera gives less and less, never more than TILT_GIVE.
      const over = reduceMotion ? 0 : wantedTilt - within
      tilt.set(within + (over * TILT_GIVE) / (TILT_GIVE + Math.abs(over)))
      flick.set(event.velocityX)
    },
    onFinalize: () => {
      held.set(false)
      const turn = flick.get() / travel
      const nearest = Math.round((spin.get() + turn * FLICK_SECONDS) / step) * step
      const target = carousel ? Math.min(Math.max(nearest, lastSpinStop), 0) : nearest
      const travelled = target - spin.get()
      if (Math.abs(turn * FLICK_SECONDS) >= step && travelled * turn > 0) {
        // A hard flick glides to its card, leaving at the finger's speed and slowing all the way.
        const duration = ((GLIDE_SLOPE * travelled) / turn) * 1000
        spin.set(withTiming(target, { duration, easing: Easing.out(Easing.exp) }))
      } else {
        spin.set(withSpring(target, { ...Springs.drift, velocity: turn }))
      }
      tilt.set(withSpring(Math.min(Math.max(tilt.get(), MIN_TILT), MAX_TILT), Springs.drift))
    },
  })
  const gestures = useGestures(pan)

  const lift = useDerivedValue(() => (float.get() - 0.5) * 10)
  // What the card screen lifts the front card from: its turn round the ring, or its turn in the row.
  const frontAngle = useDerivedValue(() => {
    const angle = selectedIndex * step + spin.get()
    return carousel ? carouselTurn(angle / step) : angle
  })
  const floatRef = useViewDriver((view) => setTransform2D(view, { translateY: lift.get() }))
  const stageViewRef = useMemo(() => mergeRefs<ViewSpec>(stageRef, floatRef, gestures.ref), [floatRef, gestures.ref])

  // The front card opens; a neighbour comes round to the front by the short way.
  const handleCardPress = (id: string, index: number) => {
    if (index === selectedIndex) {
      const stage = stageRef.current?.getFrame()
      const root = rootRef.current?.getFrameInWindow()
      if (stage && root) {
        // Tells the card screen where the card stands, so it can lift it out of the ring.
        cardOrigin.current = {
          cx: root.x + stage.x + stage.width / 2,
          cy: root.y + stage.y + (stage.height - STAGE_PAD) / 2,
          lift,
          angle: frontAngle,
          tilt,
          width: cardWidth,
          roll: REST_ROLL,
          reach: carousel ? 0 : radius,
          perspective: ring.perspective,
        }
      }
      openShow(id)
      return
    }

    wake()
    const current = spin.get()
    const target = -index * step
    spin.set(withSpring(carousel ? target : target + Math.round((current - target) / TURN) * TURN, Springs.drift))
  }

  const handleNew = () => {
    const id = useCardsStore.getState().createCard()
    setSelectedId(id)
    // A new card has nothing to show yet: it opens in the editor.
    openEditor(id)
  }

  return (
    <Box background="backgroundPrimary" flex={1} ref={rootRef}>
      <RingStage
        centerY={(height + insets.top - insets.bottom) / 2}
        drop={cardWidth / CARD_ASPECT / 2}
        idle={idle}
        pose={pose}
        still={resting}
        preset={selectedCard?.style.preset ?? null}
        uri={selectedCard?.style.backgroundUri ?? selectedCard?.info.photoUri ?? null}
      />
      <Box flex={1} style={styles.content(insets.top, insets.bottom)}>
        {count === 0 ? (
          <Box flex={1} justify="center" paddingX={6}>
            <EmptyState
              action={{ label: t('home.newCard'), onPress: handleNew }}
              message={t('home.empty')}
              title={t('home.title')}
              tone="themed"
            />
          </Box>
        ) : (
          <>
            <Box align="center" direction="row" justify="flex-end" paddingX={6} style={styles.header}>
              <IconButton onPress={handleNew}>
                <Icon color={theme.colors.text.primary} name="plus" size={20} />
              </IconButton>
            </Box>

            {/* Dragging anywhere below the header turns the ring or slides the row, and moves the camera. */}
            <View gestureRecognizers={gestures.gestureRecognizers} ref={stageViewRef} style={styles.stage}>
              <View style={styles.ring(cardWidth, cardWidth / CARD_ASPECT)}>
                {order.map((id, index) => {
                  const away = Math.abs(index - selectedIndex)
                  const steps = Math.min(away, count - away)

                  return (
                    <RingCard fog={fog} index={index} key={id} motion={motion} ring={ring} stepsFromFront={steps}>
                      <CardPage
                        front={index === selectedIndex}
                        id={id}
                        live={steps <= 1}
                        onPress={() => handleCardPress(id, index)}
                        width={cardWidth}
                      />
                    </RingCard>
                  )
                })}
              </View>
            </View>
          </>
        )}
      </Box>
    </Box>
  )
}

// Bottom padding matches the header so the ring sits in the middle of the screen.
const STAGE_PAD = 56

const styles = StyleSheet.create({
  cardSlot: { position: 'absolute', top: 0, left: 0 },
  dimLayer: (background: string, cornerRadius: number) => ({
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background,
    cornerRadius,
  }),
  page: (width: number) => ({ width }),
  pageFace: (width: number, height: number) => ({ width, height }),
  overlay: { position: 'absolute', top: 0, left: 0 },
  content: (paddingTop: number, paddingBottom: number) => ({ paddingTop, paddingBottom }),
  header: { height: 56 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: STAGE_PAD },
  ring: (width: number, height: number) => ({ width, height }),
})
