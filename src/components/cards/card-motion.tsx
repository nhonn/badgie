import { Motion } from 'app-device'
import { useEffect, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'unistyles'

import { useReducedMotion } from '../../hooks/useAppState'
import { useWindowSize } from '../../hooks/useWindowSize'
import { setMatrix, useSharedValue, useViewDriver, withSpring, withTiming, type SharedValue } from '../../motion'
import { useSettingsStore } from '../../stores/settings'
import { Springs } from '../../theme/constants/motion'
import { tiltMatrix } from './tilt-matrix'

const FLIP_DEGREES = 180
/** How far the card turns about its upright axis when the phone is rolled fully onto its side. */
const SWING_DEGREES = 12
/** Camera distance of the swing in points: near enough that the far edge visibly recedes. */
const PERSPECTIVE = 800
const FLIP_ON = 0.65
const FLIP_OFF = 0.35

export function CardMotion({
  children,
  settle,
}: {
  children: ReactNode
  /** 0 lets the card swing and flip; 1 holds it flat and upright, as it stands on the home ring. */
  settle?: SharedValue<number>
}) {
  const swingEnabled = useSettingsStore((state) => state.swingEnabled)
  const reduceMotion = useReducedMotion()
  const halfWidth = useWindowSize().width / 2
  const [flipped, setFlipped] = useState(false)
  const flip = useSharedValue(0)
  const swing = useSharedValue(0)

  useEffect(() => {
    if (reduceMotion) {
      flip.set(0)
      swing.set(0)
      return
    }
    if (!Motion.isAccelerometerAvailable) {
      return
    }

    let upsideDown = false
    return Motion.setAccelerometerListener(80, (x, y) => {
      if (!upsideDown && y > FLIP_ON) {
        upsideDown = true
        setFlipped(true)
      } else if (upsideDown && y < FLIP_OFF) {
        upsideDown = false
        setFlipped(false)
      }

      swing.set(withSpring(Math.max(-1, Math.min(1, x)) * SWING_DEGREES, Springs.press))
    })
  }, [flip, reduceMotion, swing])

  useEffect(() => {
    if (reduceMotion) {
      return
    }
    flip.set(withTiming(flipped ? FLIP_DEGREES : 0, { duration: 280 }))
  }, [flipped, flip, reduceMotion])

  useEffect(() => {
    if (!swingEnabled || reduceMotion) {
      swing.set(reduceMotion ? 0 : withSpring(0, Springs.press))
    }
  }, [reduceMotion, swingEnabled, swing])

  // The swing is a turn in depth, not a lean in the plane of the screen: the edge on the low side falls away.
  const ref = useViewDriver((view) => {
    const free = reduceMotion ? 0 : 1 - (settle?.get() ?? 0)
    const turn = (((swingEnabled ? swing.get() : 0) * Math.PI) / 180) * free
    const spin = ((flip.get() * Math.PI) / 180) * free
    // Lifted by as much as its far edge sinks, so no part of it goes behind the screen's plane.
    setMatrix(view, tiltMatrix(0, turn, spin, Math.abs(Math.sin(turn)) * halfWidth, PERSPECTIVE))
  })

  return (
    <View style={styles.container} ref={ref}>
      <View style={styles.card}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  card: { width: '100%' },
})
