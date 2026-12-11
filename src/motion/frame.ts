import { isAnimation, type AnimationObject } from './animations'

/**
 * One `requestAnimationFrame` loop for every animated value, frame callback and driver.
 * It runs only while something animates, a frame callback is active or a value changed since the last frame.
 * JavaScript already runs on NitroUI's UI thread, so this is what Reanimated's UI runtime did for the source app.
 */

export interface SharedValue<T = number> {
  get(): T
  /** Assigns a value, or starts an animation created by `withTiming`, `withSpring`, `withDecay` or `withRepeat`. */
  set(next: T): void
  value: T
}

export interface FrameInfo {
  timestamp: number
  timeSincePreviousFrame: number | null
}

type FrameCallback = (frame: FrameInfo) => void

const animating = new Set<{ stepAnimation(timestamp: number): void }>()
const frameCallbacks = new Set<{ callback: FrameCallback; last: number | null }>()
/** Run after a frame that changed a value: derived values, reactions, then drivers. */
const flushers: { derived: Set<() => void>; reactions: Set<() => void>; drivers: Set<() => void> } = {
  derived: new Set(),
  reactions: new Set(),
  drivers: new Set(),
}

let dirty = false
let scheduled = false

function schedule(): void {
  if (scheduled) return
  scheduled = true
  requestAnimationFrame(tick)
}

function tick(timestamp: number): void {
  scheduled = false
  for (const value of [...animating]) value.stepAnimation(timestamp)
  for (const entry of [...frameCallbacks]) {
    const since = entry.last === null ? null : timestamp - entry.last
    entry.last = timestamp
    entry.callback({ timestamp, timeSincePreviousFrame: since })
  }
  flush()
  if (animating.size > 0 || frameCallbacks.size > 0) schedule()
}

/** Pushes changed values to derived values, reactions and drivers. Runs at most a few rounds per frame. */
export function flush(): void {
  for (let round = 0; dirty && round < 4; round++) {
    dirty = false
    for (const update of [...flushers.derived]) update()
    for (const update of [...flushers.reactions]) update()
    for (const update of [...flushers.drivers]) update()
  }
  dirty = false
}

export function markDirty(): void {
  dirty = true
  schedule()
}

class Mutable<T> implements SharedValue<T> {
  private current: T
  private animation: AnimationObject | null = null
  /** Animations start on the next frame, so their clock is the frame clock. */
  private pending: { previous: AnimationObject | null } | null = null

  constructor(initial: T) {
    this.current = initial
  }

  get(): T {
    return this.current
  }

  set(next: T): void {
    const previous = this.animation
    if (isAnimation(next)) {
      this.animation = next
      this.pending = { previous }
      animating.add(this)
      this.finishPrevious(previous)
      markDirty()
      return
    }
    this.animation = null
    this.pending = null
    animating.delete(this)
    this.finishPrevious(previous)
    if (Object.is(next, this.current)) return
    this.current = next
    markDirty()
  }

  get value(): T {
    return this.current
  }

  set value(next: T) {
    this.set(next)
  }

  stepAnimation(timestamp: number): void {
    const animation = this.animation
    if (!animation) {
      animating.delete(this)
      return
    }
    if (this.pending) {
      animation.start(this.current as number, timestamp, this.pending.previous)
      this.pending = null
    }
    const done = animation.step(timestamp)
    this.current = animation.current as T
    dirty = true
    if (!done) return
    this.animation = null
    animating.delete(this)
    animation.callback?.(true)
  }

  private finishPrevious(previous: AnimationObject | null): void {
    if (previous && previous !== this.animation) previous.callback?.(false)
  }
}

/** A shared value outside React, as Reanimated's `makeMutable`. */
export function makeMutable<T>(initial: T): SharedValue<T> {
  return new Mutable(initial)
}

/** Stops whatever animation drives `value`, leaving it where it is. */
export function cancelAnimation<T>(value: SharedValue<T>): void {
  value.set(value.get())
}

export function addFrameCallback(callback: FrameCallback): () => void {
  const entry = { callback, last: null }
  frameCallbacks.add(entry)
  schedule()
  return () => {
    frameCallbacks.delete(entry)
  }
}

/**
 * Which 1/`fps`-second slot of the frame clock `timestamp` falls in. A clock that steps only when its
 * slot changes runs at `fps`, and clocks throttled to the same rate step on the same frames, so what
 * they move redraws once per slot rather than once per clock.
 */
export function frameSlot(timestamp: number, fps: number): number {
  return Math.floor((timestamp * fps) / 1000)
}

export function addFlusher(kind: keyof typeof flushers, update: () => void): () => void {
  flushers[kind].add(update)
  return () => {
    flushers[kind].delete(update)
  }
}
