import { memo, useEffect, useMemo, useRef } from 'react'
import { type ViewSpec } from 'nitro-ui-renderer'
import { StyleSheet, View } from 'unistyles'

import { CardThumbnail, thumbnailRadius } from '../../components/cards/card-thumbnail'
import { Reveal } from '../../components/common/reveal'
import { useGestures, useLongPressDrag, useTap } from '../../gestures'
import { setTransform2D, setZ, useSharedValue, useViewDriver, withSpring, type SharedValue } from '../../motion'
import { boardActions, usePlacement } from '../../stores/board'
import {
  BOARD_CARD_HEIGHT,
  BOARD_CARD_WIDTH,
  BOARD_HALF,
  clamp,
  clampCardX,
  clampCardY,
} from '../../stores/board-layout'
import { Colors } from '../../theme/constants/colors'
import { Springs } from '../../theme/constants/motion'
import type { Placement } from '../../types/board'
import { mergeRefs } from '../../ui'
import { haptic } from '../../utils/haptics'
import { carrying } from './carrying'

/** How long a finger rests on a card before the card comes off the table. */
const HOLD_MS = 220
/** A held card is this much larger, and drawn above every card lying down. */
const LIFT_SCALE = 0.08
const LIFTED_Z = 1_000_000
/** Degrees a held card swings per point-per-second of sideways speed, and the most it swings. */
const SWAY = 0.006
const MAX_SWAY = 7
/** A thrown card travels as far as its speed would carry it in this many seconds. */
const THROW_SECONDS = 0.18
/** A card put down keeps this share of its old lean, plus a turn from the throw. */
const LEAN_KEPT = 0.4
const MAX_LEAN = 12
/** Only the first cards stagger in; the rest arrive with the last of them. */
const MAX_STAGGER = 8

const RADIUS = thumbnailRadius(BOARD_CARD_WIDTH)

interface BoardCardProps {
  id: string
  /** Position in the card order; staggers the entrance. */
  index: number
  /** The camera's scale, to turn finger travel into table distance. */
  zoom: SharedValue<number>
  onOpen: (id: string) => void
}

/** One card lying on the collection table. A tap opens it; holding lifts it so it can be carried or thrown. */
export const BoardCard = memo(function BoardCard(props: BoardCardProps) {
  const placement = usePlacement(props.id)
  return placement ? <PlacedCard {...props} placement={placement} /> : null
})

function PlacedCard({ id, index, zoom, onOpen, placement }: BoardCardProps & { placement: Placement }) {
  const x = useSharedValue(placement.x)
  const y = useSharedValue(placement.y)
  const rotate = useSharedValue(placement.rotate)
  /** 0 lying on the table, 1 held above it. */
  const lift = useSharedValue(0)
  const grab = useRef({ startX: 0, startY: 0, grabX: 0, grabY: 0, carried: false })

  /** The placement this card is at or already travelling to. */
  const heading = useRef(placement)

  // Tidy and scatter move the card from outside; a drop has set off its own glide already.
  useEffect(() => {
    const at = heading.current
    if (at.x === placement.x && at.y === placement.y && at.rotate === placement.rotate) {
      return
    }
    heading.current = placement
    x.set(withSpring(placement.x, Springs.drift))
    y.set(withSpring(placement.y, Springs.drift))
    rotate.set(withSpring(placement.rotate, Springs.drift))
  }, [placement, x, y, rotate])

  const restLean = placement.rotate

  const carry = useLongPressDrag({
    holdMs: HOLD_MS,
    // A new touch may tap again.
    onBegin: () => {
      grab.current.carried = false
    },
    onActivate: (event) => {
      const state = grab.current
      state.carried = true
      carrying.current = true
      // Reading and writing back stops a glide under the finger.
      state.startX = x.get()
      state.startY = y.get()
      x.set(state.startX)
      y.set(state.startY)
      state.grabX = event.absoluteX
      state.grabY = event.absoluteY
      lift.set(withSpring(1, Springs.press))
      haptic.press()
    },
    onUpdate: (event) => {
      const state = grab.current
      const scale = zoom.get()
      x.set(clampCardX(state.startX + (event.absoluteX - state.grabX) / scale))
      y.set(clampCardY(state.startY + (event.absoluteY - state.grabY) / scale))
      // The card swings into the direction it is carried.
      rotate.set(withSpring(clamp(event.velocityX * SWAY, -MAX_SWAY, MAX_SWAY), Springs.press))
    },
    onDeactivate: (event) => {
      carrying.current = false
      const scale = zoom.get()
      const speedX = event.velocityX / scale
      const speedY = event.velocityY / scale
      const toX = clampCardX(x.get() + speedX * THROW_SECONDS)
      const toY = clampCardY(y.get() + speedY * THROW_SECONDS)
      // Set down gently, a card straightens; thrown, it lands turned the way it flew.
      const toRotate = clamp(restLean * LEAN_KEPT + event.velocityX * SWAY, -MAX_LEAN, MAX_LEAN)
      x.set(withSpring(toX, { ...Springs.drift, velocity: speedX }))
      y.set(withSpring(toY, { ...Springs.drift, velocity: speedY }))
      rotate.set(withSpring(toRotate, Springs.drift))
      lift.set(withSpring(0, Springs.press))
      heading.current = boardActions.move(id, toX, toY, toRotate)
    },
  })

  const tap = useTap({
    onActivate: () => {
      // A press that lifted the card is not a tap, whichever recognizer the platform lets finish.
      if (grab.current.carried) return
      haptic.press()
      onOpen(id)
    },
  })

  const gestures = useGestures(carry, tap)

  const z = placement.z
  const cardRef = useViewDriver((view) => {
    const lifted = lift.get()
    setZ(view, lifted > 0 ? LIFTED_Z : z)
    setTransform2D(view, {
      translateX: x.get(),
      translateY: y.get(),
      rotate: rotate.get(),
      scale: 1 + lifted * LIFT_SCALE,
    })
  })
  const ref = useMemo(() => mergeRefs<ViewSpec>(cardRef, gestures.ref), [cardRef, gestures.ref])
  const liftShadowRef = useViewDriver((view) => {
    view.opacity = lift.get()
  })

  return (
    <View gestureRecognizers={gestures.gestureRecognizers} ref={ref} style={styles.slot}>
      <Reveal index={Math.min(index, MAX_STAGGER)}>
        <View ref={liftShadowRef} style={styles.liftShadow} />
        <View style={styles.restShadow}>
          <CardThumbnail id={id} width={BOARD_CARD_WIDTH} />
        </View>
      </Reveal>
    </View>
  )
}

const styles = StyleSheet.create({
  slot: {
    position: 'absolute',
    left: BOARD_HALF - BOARD_CARD_WIDTH / 2,
    top: BOARD_HALF - BOARD_CARD_HEIGHT / 2,
    width: BOARD_CARD_WIDTH,
    height: BOARD_CARD_HEIGHT,
  },
  restShadow: {
    cornerRadius: RADIUS,
    boxShadow: [{ offsetX: 0, offsetY: 3, blurRadius: 8, color: `${Colors.black}59` }],
  },
  liftShadow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    cornerRadius: RADIUS,
    opacity: 0,
    boxShadow: [{ offsetX: 0, offsetY: 18, blurRadius: 36, color: `${Colors.black}73` }],
  },
})
