import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { TouchTracker } from 'app-viewfx'
import { AnimationCurve, TapGestureRecognizer, View, type StyleProps, type ViewSpec } from 'nitro-ui-renderer'

import { useReducedMotion } from '../../hooks/useAppState'
import { NativeSprings, PRESS_IN_MS, PRESS_SCALE } from '../../theme/constants/motion'
import type { Layout } from '../../ui'
import { haptic } from '../../utils/haptics'

export interface TactilePressableProps {
  onPress?: () => void
  onPressIn?: () => void
  onPressOut?: () => void
  disabled?: boolean
  /** Layout of the press target; applied to the scaling wrapper. */
  layout?: Layout
  style?: StyleProps
  children?: ReactNode
}

const disabledStyle: StyleProps = { opacity: 0.4 }
/** A finger that travels this far is dragging something else (a ring, a table), not pressing. */
const SLOP = 10

/**
 * The press behavior every button, pill and card shares: sink softly to `PRESS_SCALE`
 * with a light haptic, then float back. Build controls on this.
 *
 * The press is a tap recognizer, so a pan on an ancestor can still take the touch over; the sink and
 * release come from a passive touch observer.
 */
export function TactilePressable({
  onPress,
  onPressIn,
  onPressOut,
  disabled = false,
  layout,
  style,
  children,
}: TactilePressableProps) {
  const reduceMotion = useReducedMotion()
  const latest = useRef({ onPress, onPressIn, onPressOut, reduceMotion })
  latest.current = { onPress, onPressIn, onPressOut, reduceMotion }
  const target = useRef<ViewSpec | null>(null)

  const [native] = useState(() => {
    const release = (view: ViewSpec) => {
      const { duration, dampingRatio } = NativeSprings.press
      if (latest.current.reduceMotion) view.setScale(1, 1, 1)
      else view.animateSpring(duration, dampingRatio, () => view.setScale(1, 1, 1)).startAnimation()
      latest.current.onPressOut?.()
    }
    let down: { x: number; y: number } | null = null
    const touch = new TouchTracker()
    touch.onTouch = (event) => {
      const view = target.current
      if (!view) return
      if (event.phase === 'began') {
        down = { x: event.windowX, y: event.windowY }
        if (latest.current.reduceMotion) view.setScale(PRESS_SCALE, PRESS_SCALE, 1)
        else
          view
            .animate(PRESS_IN_MS / 1000, AnimationCurve.EaseOut, () => view.setScale(PRESS_SCALE, PRESS_SCALE, 1))
            .startAnimation()
        haptic.press()
        latest.current.onPressIn?.()
        return
      }
      if (!down) return
      const moved = Math.hypot(event.windowX - down.x, event.windowY - down.y) > SLOP
      if (event.phase === 'moved' && !moved) return
      down = null
      release(view)
    }
    const tap = new TapGestureRecognizer()
    tap.onTap = () => latest.current.onPress?.()
    return { touch, tap, recognizers: [tap] }
  })

  useLayoutEffect(() => {
    native.touch.isEnabled = !disabled
    native.tap.isEnabled = !disabled
  }, [native, disabled])

  const ref = useCallback(
    (view: ViewSpec | null) => {
      target.current = view
      if (view) native.touch.attach(view)
      else native.touch.detach()
    },
    [native],
  )

  return (
    <View
      gestureRecognizers={native.recognizers}
      layout={layout}
      ref={ref}
      style={disabled ? { ...style, ...disabledStyle } : style}
    >
      {children}
    </View>
  )
}
