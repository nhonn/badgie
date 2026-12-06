import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PinchTracker, TouchTracker, type PinchEvent, type TouchEvent } from 'app-viewfx'
import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  PanGestureRecognizer,
  TapGestureRecognizer,
  type ViewSpec,
} from 'nitro-ui-renderer'

/**
 * The react-native-gesture-handler hooks the source app used, on the renderer's recognizers plus the passive
 * touch observers of `app-viewfx` (touch location, finger-down and pinch, which the renderer does not report).
 * Each hook returns a binding; `useGestures` merges bindings into the props of one view.
 */

type Recognizer = TapGestureRecognizer | PanGestureRecognizer | LongPressGestureRecognizer

export interface GestureBinding {
  recognizers: Recognizer[]
  attach(view: ViewSpec): void
  detach(): void
}

export interface GestureProps {
  ref: (view: ViewSpec | null) => void
  gestureRecognizers: Recognizer[]
}

/** Props for the view the gestures belong to: `<View {...useGestures(pan, tap)} />`. */
export function useGestures(...bindings: GestureBinding[]): GestureProps {
  const latest = useRef(bindings)
  latest.current = bindings
  const ref = useCallback((view: ViewSpec | null) => {
    for (const binding of latest.current) {
      if (view) binding.attach(view)
      else binding.detach()
    }
  }, [])
  const recognizers = useMemo(() => bindings.flatMap((binding) => binding.recognizers), bindings)
  return { ref, gestureRecognizers: recognizers }
}

/** Keeps the newest handlers without re-creating native objects. */
function useHandlers<T>(handlers: T) {
  const ref = useRef(handlers)
  ref.current = handlers
  return ref
}

function trackerBinding(tracker: TouchTracker | PinchTracker, recognizers: Recognizer[] = []): GestureBinding {
  return {
    recognizers,
    attach: (view) => tracker.attach(view),
    detach: () => tracker.detach(),
  }
}

function useEnabled(enabled: boolean, targets: (TouchTracker | PinchTracker | Recognizer)[]) {
  useLayoutEffect(() => {
    for (const target of targets) target.isEnabled = enabled
  }, [enabled, ...targets])
}

export interface Point {
  x: number
  y: number
}

/** A finger down anywhere on the view, followed until it lifts: a pan with `minDistance: 0`. */
export function useHold(options: {
  enabled?: boolean
  onBegin?: (event: Point) => void
  onUpdate?: (event: Point) => void
  onFinalize?: () => void
}): GestureBinding {
  const handlers = useHandlers(options)
  const [tracker] = useState(() => {
    const touch = new TouchTracker()
    touch.onTouch = (event: TouchEvent) => {
      const point = { x: event.x, y: event.y }
      if (event.phase === 'began') handlers.current.onBegin?.(point)
      else if (event.phase === 'moved') handlers.current.onUpdate?.(point)
      else handlers.current.onFinalize?.()
    }
    return touch
  })
  useEnabled(options.enabled ?? true, [tracker])
  return useMemo(() => trackerBinding(tracker), [tracker])
}

export interface PanEvent {
  x: number
  y: number
  translationX: number
  translationY: number
  /** Change since the previous update. */
  changeX: number
  changeY: number
  /** Points per second. */
  velocityX: number
  velocityY: number
}

/** One-finger pan: `onBegin` on touch down, `onUpdate` while it moves, `onDeactivate` when it lets go, then `onFinalize`. */
export function usePan(options: {
  enabled?: boolean
  onBegin?: (event: Point) => void
  onActivate?: (event: PanEvent) => void
  onUpdate?: (event: PanEvent) => void
  onDeactivate?: (event: PanEvent) => void
  onFinalize?: () => void
}): GestureBinding {
  const handlers = useHandlers(options)
  const [binding] = useState(() => {
    const state = { down: false, active: false, lastX: 0, lastY: 0, at: { x: 0, y: 0 } }
    const finalize = () => {
      if (state.down || state.active) return
      handlers.current.onFinalize?.()
    }
    const touch = new TouchTracker()
    touch.onTouch = (event) => {
      state.at = { x: event.x, y: event.y }
      if (event.phase === 'began') {
        state.down = true
        handlers.current.onBegin?.(state.at)
      } else if (event.phase === 'ended' || event.phase === 'cancelled') {
        state.down = false
        finalize()
      }
    }
    const pan = new PanGestureRecognizer()
    pan.maximumNumberOfTouches = 1
    pan.onPan = (recognizer, view) => {
      const translation = recognizer.translation(view)
      const velocity = recognizer.velocity(view)
      const event: PanEvent = {
        ...state.at,
        translationX: translation.x,
        translationY: translation.y,
        changeX: translation.x - state.lastX,
        changeY: translation.y - state.lastY,
        velocityX: velocity.x,
        velocityY: velocity.y,
      }
      state.lastX = translation.x
      state.lastY = translation.y
      switch (recognizer.state) {
        case GestureRecognizerState.Began:
          state.active = true
          event.changeX = 0
          event.changeY = 0
          handlers.current.onActivate?.(event)
          break
        case GestureRecognizerState.Changed:
          handlers.current.onUpdate?.(event)
          break
        case GestureRecognizerState.Ended:
        case GestureRecognizerState.Cancelled:
        case GestureRecognizerState.Failed:
          state.lastX = 0
          state.lastY = 0
          if (!state.active) break
          state.active = false
          handlers.current.onDeactivate?.(event)
          finalize()
          break
      }
    }
    return { touch, pan, ...trackerBinding(touch, [pan]) }
  })
  useEnabled(options.enabled ?? true, [binding.touch, binding.pan])
  return binding
}

export interface PinchUpdate {
  /** Scale relative to the previous update. */
  scaleChange: number
  /** The point between the fingers, in the view. */
  focalX: number
  focalY: number
}

/** Two-finger pinch. */
export function usePinch(options: { enabled?: boolean; onUpdate?: (event: PinchUpdate) => void }): GestureBinding {
  const handlers = useHandlers(options)
  const [tracker] = useState(() => {
    let previous = 1
    const pinch = new PinchTracker()
    pinch.onPinch = (event: PinchEvent) => {
      if (event.phase === 'began') previous = 1
      if (event.phase !== 'moved' || previous === 0) return
      handlers.current.onUpdate?.({ scaleChange: event.scale / previous, focalX: event.focalX, focalY: event.focalY })
      previous = event.scale
    }
    return pinch
  })
  useEnabled(options.enabled ?? true, [tracker])
  return useMemo(() => trackerBinding(tracker), [tracker])
}

/** Tap (or multi-tap) with the location of its last touch. */
export function useTap(options: {
  enabled?: boolean
  numberOfTaps?: number
  onActivate: (event: Point) => void
}): GestureBinding {
  const handlers = useHandlers(options)
  const [binding] = useState(() => {
    let at: Point = { x: 0, y: 0 }
    const touch = new TouchTracker()
    touch.onTouch = (event) => {
      if (event.phase === 'began') at = { x: event.x, y: event.y }
    }
    const tap = new TapGestureRecognizer()
    tap.onTap = () => handlers.current.onActivate(at)
    return { touch, tap, ...trackerBinding(touch, [tap]) }
  })
  useLayoutEffect(() => {
    binding.tap.numberOfTapsRequired = options.numberOfTaps ?? 1
  }, [binding, options.numberOfTaps])
  useEnabled(options.enabled ?? true, [binding.touch, binding.tap])
  return binding
}

export interface DragEvent {
  /** Window coordinates. */
  absoluteX: number
  absoluteY: number
  /** Points per second. */
  velocityX: number
  velocityY: number
}

/** A pan that activates after the finger rests `holdMs`: `activateAfterLongPress`. */
export function useLongPressDrag(options: {
  enabled?: boolean
  holdMs: number
  /** A finger came down, before the hold. */
  onBegin?: () => void
  onActivate?: (event: DragEvent) => void
  onUpdate?: (event: DragEvent) => void
  onDeactivate?: (event: DragEvent) => void
}): GestureBinding {
  const handlers = useHandlers(options)
  const [binding] = useState(() => {
    const state = { active: false, event: { absoluteX: 0, absoluteY: 0, velocityX: 0, velocityY: 0 }, time: 0 }
    const deactivate = () => {
      if (!state.active) return
      state.active = false
      handlers.current.onDeactivate?.(state.event)
    }
    const touch = new TouchTracker()
    touch.onTouch = (event) => {
      const previous = state.event
      if (event.phase === 'began') {
        state.event = { absoluteX: event.windowX, absoluteY: event.windowY, velocityX: 0, velocityY: 0 }
        state.time = event.timestamp
        handlers.current.onBegin?.()
        return
      }
      if (event.phase === 'moved') {
        const elapsed = Math.max(event.timestamp - state.time, 1) / 1000
        // Exponential average of the recent speed, so a flick at release still counts.
        const blend = Math.min(elapsed / 0.05, 1)
        state.event = {
          absoluteX: event.windowX,
          absoluteY: event.windowY,
          velocityX: previous.velocityX + ((event.windowX - previous.absoluteX) / elapsed - previous.velocityX) * blend,
          velocityY: previous.velocityY + ((event.windowY - previous.absoluteY) / elapsed - previous.velocityY) * blend,
        }
        state.time = event.timestamp
        if (state.active) handlers.current.onUpdate?.(state.event)
        return
      }
      deactivate()
    }
    const press = new LongPressGestureRecognizer()
    press.onLongPress = (recognizer) => {
      if (recognizer.state === GestureRecognizerState.Began) {
        state.active = true
        state.event = { ...state.event, velocityX: 0, velocityY: 0 }
        handlers.current.onActivate?.(state.event)
      } else if (
        recognizer.state === GestureRecognizerState.Ended ||
        recognizer.state === GestureRecognizerState.Cancelled
      ) {
        deactivate()
      }
    }
    return { touch, press, ...trackerBinding(touch, [press]) }
  })
  useLayoutEffect(() => {
    binding.press.minimumPressDuration = options.holdMs / 1000
  }, [binding, options.holdMs])
  useEnabled(options.enabled ?? true, [binding.touch, binding.press])
  return binding
}
