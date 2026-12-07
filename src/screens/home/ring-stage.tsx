import { useEffect } from 'react'
import { Fill, Shader } from 'nitro-ui-tgfx'

import { AmbientBackdrop } from '../../components/cards/ambient-backdrop'
import { CARD_STYLE_PRESETS } from '../../components/cards/card-styles'
import { RING_STAGE_LIGHT_SHADER, RING_STAGE_SHADER, type RingStageUniforms } from '../../components/shaders/ring-stage'
import { useReducedMotion } from '../../hooks/useAppState'
import { useWindowSize } from '../../hooks/useWindowSize'
import { Easing, useFrameCallback, useNodeDriver, useSharedValue, withTiming, type SharedValue } from '../../motion'
import { useScreenFocused } from '../../navigation/focus'
import { CanvasColors } from '../../theme/constants/colors'
import { useTheme } from '../../theme/hooks/useTheme'
import type { CardStyleId } from '../../types/card'
import { rgbOf } from '../../utils/color'

/** How the ring stands this frame. */
export interface RingPose {
  spin: number
  tilt: number
  roll: number
  /** Spin speed from -1 to 1. */
  rush: number
  radius: number
}

const TINT_MS = 600

/**
 * Backdrop of the home ring: the blurred card image, with haze and a lit floor over it that
 * answer the ring's spin and tilt and take their colour from the front card.
 */
export function RingStage({
  uri,
  preset,
  pose,
  idle,
  centerY,
  drop,
}: {
  uri: string | null
  /** Style of the front card; null with no cards. */
  preset: CardStyleId | null
  pose: SharedValue<RingPose>
  /** How far into its idle show the ring is, 0 to 1. */
  idle: SharedValue<number>
  /** Height of the ring's centre in window points. */
  centerY: number
  /** Distance from the ring's centre down to the foot of its cards. */
  drop: number
}) {
  const { width, height } = useWindowSize()
  const { theme, isDark } = useTheme()
  const focused = useScreenFocused()
  const reduceMotion = useReducedMotion()
  const time = useSharedValue(0)
  const [red, green, blue] = rgbOf(preset ? CARD_STYLE_PRESETS[preset].colors[0] : CanvasColors.text)
  const tintR = useSharedValue(red)
  const tintG = useSharedValue(green)
  const tintB = useSharedValue(blue)

  const clock = useFrameCallback((frame) => {
    time.set(time.get() + (frame.timeSincePreviousFrame ?? 0) / 1000)
  }, false)

  useEffect(() => {
    clock.setActive(focused && !reduceMotion)
  }, [clock, focused, reduceMotion])

  // The room takes the new front card's colour slowly; under Reduce Motion it is simply there.
  useEffect(() => {
    const timing = { duration: reduceMotion ? 0 : TINT_MS, easing: Easing.out(Easing.cubic) }
    tintR.set(withTiming(red, timing))
    tintG.set(withTiming(green, timing))
    tintB.set(withTiming(blue, timing))
  }, [red, green, blue, reduceMotion, tintR, tintG, tintB])

  const uniforms = (): RingStageUniforms => {
    const now = pose.get()
    return {
      uResolution: [width, height],
      uTime: time.get(),
      uCenter: [width / 2, centerY],
      uRadius: now.radius,
      uDrop: drop,
      // The haze sliding with the ring is motion; the floor following the camera is geometry and stays.
      uSpin: reduceMotion ? 0 : now.spin,
      uTilt: now.tilt,
      uRoll: now.roll,
      uRush: now.rush,
      uTint: [tintR.get(), tintG.get(), tintB.get()],
      uIdle: idle.get(),
    }
  }
  const shader = useNodeDriver(() => ({ uniforms: uniforms() }))

  return (
    <AmbientBackdrop
      colors={{ raised: theme.colors.surface.elevated, background: theme.colors.background.primary }}
      uri={uri}
    >
      <Fill blendMode={isDark ? 'screen' : 'multiply'}>
        <Shader ref={shader} source={isDark ? RING_STAGE_SHADER : RING_STAGE_LIGHT_SHADER} uniforms={uniforms()} />
      </Fill>
    </AmbientBackdrop>
  )
}
