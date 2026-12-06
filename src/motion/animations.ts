/**
 * The animation math behind `src/motion`, with the names and defaults of the Reanimated functions the
 * source app used. Pure: no native modules, so `bun test` can step it.
 */

export type EasingFunction = (t: number) => number

const pow = (exponent: number) => (t: number) => t ** exponent

export const Easing = {
  linear: (t: number) => t,
  quad: pow(2),
  cubic: pow(3),
  sin: (t: number) => 1 - Math.cos((t * Math.PI) / 2),
  exp: (t: number) => (t <= 0 ? 0 : 2 ** (10 * (t - 1))),
  in: (easing: EasingFunction): EasingFunction => easing,
  out:
    (easing: EasingFunction): EasingFunction =>
    (t) =>
      1 - easing(1 - t),
  inOut:
    (easing: EasingFunction): EasingFunction =>
    (t) =>
      t < 0.5 ? easing(t * 2) / 2 : 1 - easing((1 - t) * 2) / 2,
}

export enum Extrapolation {
  CLAMP = 'clamp',
  EXTEND = 'extend',
}

/** Maps `x` from `input` to `output` piecewise-linearly, as Reanimated's `interpolate`. */
export function interpolate(
  x: number,
  input: readonly number[],
  output: readonly number[],
  extrapolation: Extrapolation = Extrapolation.EXTEND,
): number {
  const last = input.length - 1
  let segment = 0
  while (segment < last - 1 && x > input[segment + 1]!) segment++
  const x0 = input[segment]!
  const x1 = input[segment + 1]!
  const y0 = output[segment]!
  const y1 = output[segment + 1]!
  if (extrapolation === Extrapolation.CLAMP) {
    if (x <= input[0]!) return output[0]!
    if (x >= input[last]!) return output[last]!
  }
  if (x1 === x0) return y0
  return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)
}

export type AnimationCallback = (finished: boolean) => void

/** A running animation. Created by `withTiming` and friends, started by the value it is assigned to. */
export interface AnimationObject {
  readonly __motionAnimation: true
  current: number
  /** Units per second, handed to a spring or decay that interrupts this animation. */
  velocity: number
  callback?: AnimationCallback
  /** Where the animation ends, for animations that have one; `withRepeat` swaps it to reverse. */
  target?: number
  start(from: number, now: number, previous: AnimationObject | null): void
  /** Advances to `now` (ms); returns true once finished. */
  step(now: number): boolean
}

export function isAnimation(value: unknown): value is AnimationObject {
  return typeof value === 'object' && value !== null && (value as AnimationObject).__motionAnimation === true
}

/** Reanimated types animations as the value they produce, so `value.set(withSpring(1))` type-checks. */
const asValue = (animation: AnimationObject) => animation as unknown as number

export interface TimingConfig {
  duration?: number
  easing?: EasingFunction
}

export function withTiming(to: number, config: TimingConfig = {}, callback?: AnimationCallback): number {
  const duration = config.duration ?? 300
  const easing = config.easing ?? Easing.inOut(Easing.quad)
  let from = 0
  let startedAt = 0
  const animation: AnimationObject = {
    __motionAnimation: true,
    current: to,
    velocity: 0,
    callback,
    target: to,
    start(value, now) {
      from = value
      startedAt = now
      animation.current = value
    },
    step(now) {
      const target = animation.target ?? to
      const progress = duration <= 0 ? 1 : Math.min((now - startedAt) / duration, 1)
      const previous = animation.current
      animation.current = progress >= 1 ? target : from + (target - from) * easing(progress)
      animation.velocity = 0
      if (progress >= 1) return true
      const elapsed = now - startedAt
      if (elapsed > 0) animation.velocity = ((animation.current - previous) / Math.max(1, elapsed)) * 1000
      return false
    },
  }
  return asValue(animation)
}

export interface SpringConfig {
  damping?: number
  stiffness?: number
  mass?: number
  /** Starting velocity in units per second; defaults to the interrupted animation's. */
  velocity?: number
}

const MAX_FRAME_MS = 64

export function withSpring(to: number, config: SpringConfig = {}, callback?: AnimationCallback): number {
  const damping = config.damping ?? 10
  const stiffness = config.stiffness ?? 100
  const mass = config.mass ?? 1
  let position = 0
  let velocity = 0
  let lastTime = 0
  let scale = 1
  const animation: AnimationObject = {
    __motionAnimation: true,
    current: to,
    velocity: 0,
    callback,
    target: to,
    start(value, now, previous) {
      const to = animation.target ?? value
      position = value
      velocity = config.velocity ?? previous?.velocity ?? 0
      lastTime = now
      scale = Math.max(Math.abs(to - value), Math.abs(velocity) * 0.1, 1e-6)
      animation.current = value
      animation.velocity = velocity
    },
    step(now) {
      const to = animation.target ?? position
      const elapsed = Math.min(Math.max(now - lastTime, 0), MAX_FRAME_MS)
      lastTime = now
      // Semi-implicit Euler in 1 ms steps (velocity in units per ms).
      let v = velocity / 1000
      for (let t = 0; t < elapsed; t++) {
        const acceleration = (-stiffness * 1e-6 * (position - to) - damping * 1e-3 * v) / mass
        v += acceleration
        position += v
      }
      velocity = v * 1000
      const settled = Math.abs(position - to) <= 1e-3 * scale && Math.abs(velocity) <= 1e-2 * scale
      animation.current = settled ? to : position
      animation.velocity = settled ? 0 : velocity
      return settled
    },
  }
  return asValue(animation)
}

export interface DecayConfig {
  /** Units per second. */
  velocity: number
  /** Share of velocity kept per millisecond. */
  deceleration?: number
  clamp?: readonly [number, number]
}

export function withDecay(config: DecayConfig, callback?: AnimationCallback): number {
  const deceleration = config.deceleration ?? 0.998
  let lastTime = 0
  let velocity = 0
  const animation: AnimationObject = {
    __motionAnimation: true,
    current: 0,
    velocity: 0,
    callback,
    start(value, now) {
      animation.current = value
      velocity = config.velocity
      animation.velocity = velocity
      lastTime = now
    },
    step(now) {
      const elapsed = Math.min(Math.max(now - lastTime, 0), MAX_FRAME_MS)
      lastTime = now
      for (let t = 0; t < elapsed; t++) {
        velocity *= deceleration
        animation.current += velocity / 1000
      }
      animation.velocity = velocity
      const clamp = config.clamp
      if (clamp) {
        if (animation.current <= clamp[0]) {
          animation.current = clamp[0]
          animation.velocity = 0
          return true
        }
        if (animation.current >= clamp[1]) {
          animation.current = clamp[1]
          animation.velocity = 0
          return true
        }
      }
      if (Math.abs(velocity) < 1) {
        animation.velocity = 0
        return true
      }
      return false
    },
  }
  return asValue(animation)
}

/** Runs `animation` `count` times (-1: forever); `reverse` plays every other run backwards. */
export function withRepeat(animation: number, count: number, reverse = false, callback?: AnimationCallback): number {
  const inner = animation as unknown as AnimationObject
  let runs = 0
  let origin = 0
  let end = 0
  const repeat: AnimationObject = {
    __motionAnimation: true,
    current: 0,
    velocity: 0,
    callback,
    start(value, now, previous) {
      origin = value
      end = inner.target ?? value
      runs = 0
      inner.target = end
      inner.start(value, now, previous)
      repeat.current = value
    },
    step(now) {
      const done = inner.step(now)
      repeat.current = inner.current
      repeat.velocity = inner.velocity
      if (!done) return false
      runs++
      if (count > 0 && runs >= count) return true
      const forward = !reverse || runs % 2 === 0
      inner.target = forward ? end : origin
      inner.start(forward ? origin : end, now, null)
      return false
    },
  }
  return asValue(repeat)
}
