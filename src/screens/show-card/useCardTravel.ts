import { useEffect, useRef, useState } from 'react'
import type { ViewSpec } from 'nitro-ui-renderer'

import { cardCovered, cardOrigin, ringCardMatrix } from '../../components/cards/card-open'
import { Easing, setMatrix, setTransform2D, useSharedValue, useViewDriver, withTiming } from '../../motion'
import { TRAVEL_MS } from '../../theme/constants/motion'

/**
 * Carries the card between its place on the home ring and its place on the card screen.
 * Opened from anywhere else there is no ring to leave from, and the card fades in and out instead.
 */
export function useCardTravel(cardWidth: number) {
  const [origin] = useState(() => cardOrigin.current)
  const anchorRef = useRef<ViewSpec | null>(null)
  /** 1: the card stands in its place on the ring and the screen is invisible. 0: the screen is open. */
  const away = useSharedValue(1)
  /** From the card's place on the screen to the ring's centre; null fades the card instead of moving it. */
  const offset = useSharedValue<{ x: number; y: number } | null>(null)

  // Leaving by any road gives the ring its card back.
  useEffect(
    () => () => {
      cardOrigin.current = null
      cardCovered.set(false)
    },
    [],
  )

  /** Moves the card to the ring (1) or onto the screen (0). */
  const travel = (to: 0 | 1, done?: () => void) => {
    const start = (at: { x: number; y: number } | null) => {
      offset.set(at)
      cardCovered.set(at !== null)
      away.set(
        withTiming(
          to,
          { duration: TRAVEL_MS, easing: to ? Easing.inOut(Easing.cubic) : Easing.out(Easing.cubic) },
          (finished) => {
            if (!finished) {
              return
            }
            if (to) {
              cardCovered.set(false)
            }
            done?.()
          },
        ),
      )
    }

    const anchor = anchorRef.current
    if (!origin || !anchor) {
      start(null)
      return
    }
    // Measured every time: the layout may have changed since the screen opened. The hover is added per frame.
    const { x, y, width, height } = anchor.getFrameInWindow()
    start({ x: origin.cx - (x + width / 2), y: origin.cy - (y + height / 2) })
  }

  // The trip in starts once the card's place on the screen is laid out: the frame after mount.
  useEffect(() => {
    const id = requestAnimationFrame(() => travel(0))
    return () => cancelAnimationFrame(id)
    // Runs once; `travel` reads refs and shared values only.
  }, [])

  // The shift lives on a parent view: folded into the 3D matrix it would sit outside the projection,
  // which Android cannot reproduce, so the card would land off its place on the ring.
  const shiftRef = useViewDriver((view) => {
    const p = away.get()
    const at = offset.get()
    if (!origin || !at) {
      setTransform2D(view, {})
      return
    }
    setTransform2D(view, { translateX: at.x * p, translateY: (at.y + origin.lift.get()) * p })
  })
  const cardRef = useViewDriver((view) => {
    const p = away.get()
    const at = offset.get()
    if (!origin || !at) {
      view.opacity = 1 - p
      return
    }
    // The ring's live pose, so the card lands where the ring's card is now; the shortest way round.
    const a = origin.angle.get()
    const angle = Math.atan2(Math.sin(a), Math.cos(a))
    const m = ringCardMatrix(angle * p, origin.tilt.get() * p, origin.roll * p, origin.reach * p, origin.perspective)
    // A matrix transform must be the only entry, so fold the scale in on the right (x and y only, as `scale` does).
    const s = 1 + (origin.width / cardWidth - 1) * p
    for (let i = 0; i < 8; i++) {
      m[i]! *= s
    }
    view.opacity = 1
    setMatrix(view, m)
  })
  // Everything the ring's card does not have: backdrop and chrome.
  const fadeRef = useViewDriver((view) => {
    view.opacity = 1 - away.get()
  })

  return { anchorRef, away, travel, shiftRef, cardRef, fadeRef }
}
