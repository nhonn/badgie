import { useEffect, useRef } from 'react'
import { Fill, Shader } from 'nitro-ui-tgfx'

import { AmbientBackdrop } from '../../components/cards/ambient-backdrop'
import { CARD_STYLE_PRESETS } from '../../components/cards/card-styles'
import {
  RING_STAGE_LIGHT_SHADER,
  RING_STAGE_MOTES_SHADER,
  RING_STAGE_SHADER,
  ringStageMotes,
  type RingStageUniforms,
} from '../../components/shaders/ring-stage'
import { useReducedMotion } from '../../hooks/useAppState'
import { useWindowSize } from '../../hooks/useWindowSize'
import {
  Easing,
  frameSlot,
  useFrameCallback,
  useNodeDriver,
  useSharedValue,
  withTiming,
  type SharedValue,
} from '../../motion'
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
 * Frames a second of the idle show, for the ring and its room alike. It drifts slowly, so a quarter
 * of a 120 Hz display's frames is plenty, and the full-screen haze is the costliest thing on screen.
 */
export const IDLE_FPS = 30

/**
 * Backdrop of the home ring: the blurred card image, with haze and a lit floor over it that
 * answer the ring's spin and tilt and take their colour from the front card.
 */
export function RingStage({
  uri,
  preset,
  pose,
  idle,
  still,
  centerY,
  drop,
}: {
  uri: string | null
  /** Style of the front card; null with no cards. */
  preset: CardStyleId | null
  pose: SharedValue<RingPose>
  /** How far into its idle show the ring is, 0 to 1. */
  idle: SharedValue<number>
  /** True once the idle show has wound down: the haze stops drifting until the ring is touched. */
  still: boolean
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

  const clockState = useRef({ pending: 0, slot: -1 })
  const clock = useFrameCallback((frame) => {
    const state = clockState.current
    state.pending += frame.timeSincePreviousFrame ?? 0
    // While the ring idles the haze steps with it, IDLE_FPS times a second on the same frames.
    if (idle.get() > 0) {
      const slot = frameSlot(frame.timestamp, IDLE_FPS)
      if (slot === state.slot) return
      state.slot = slot
    }
    time.set(time.get() + state.pending / 1000)
    state.pending = 0
  }, false)

  useEffect(() => {
    clock.setActive(focused && !reduceMotion && !still)
  }, [clock, focused, reduceMotion, still])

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
  // A handle pools 32 uniform floats, so the motes ride in child shaders with handles of their own.
  const motes = (group: number) => {
    const now = pose.get()
    return ringStageMotes(group, time.get(), now.radius, now.tilt, drop)
  }
  const motesA = useNodeDriver(() => ({ uniforms: motes(0) }))
  const motesB = useNodeDriver(() => ({ uniforms: motes(1) }))

  return (
    <AmbientBackdrop
      colors={{ raised: theme.colors.surface.elevated, background: theme.colors.background.primary }}
      uri={uri}
    >
      <Fill blendMode={isDark ? 'screen' : 'multiply'}>
        <Shader ref={shader} source={isDark ? RING_STAGE_SHADER : RING_STAGE_LIGHT_SHADER} uniforms={uniforms()}>
          <Shader ref={motesA} source={RING_STAGE_MOTES_SHADER} uniforms={motes(0)} />
          <Shader ref={motesB} source={RING_STAGE_MOTES_SHADER} uniforms={motes(1)} />
        </Shader>
      </Fill>
    </AmbientBackdrop>
  )
}
