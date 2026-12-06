import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ViewSpec } from 'nitro-ui-renderer'
import { useNode, type NodeHandle } from 'nitro-ui-tgfx'
import { addFlusher, addFrameCallback, makeMutable, type FrameInfo, type SharedValue } from './frame'

export function useSharedValue<T>(initial: T): SharedValue<T> {
  const [value] = useState(() => makeMutable(initial))
  return value
}

export interface FrameCallbackHandle {
  setActive(active: boolean): void
}

/** Calls `callback` every frame while active, as Reanimated's `useFrameCallback`. */
export function useFrameCallback(callback: (frame: FrameInfo) => void, autostart = true): FrameCallbackHandle {
  const latest = useRef(callback)
  latest.current = callback
  const handle = useMemo(() => {
    let stop: (() => void) | null = null
    return {
      setActive(active: boolean) {
        if (active && !stop) stop = addFrameCallback((frame) => latest.current(frame))
        if (!active && stop) {
          stop()
          stop = null
        }
      },
    }
  }, [])
  useLayoutEffect(() => {
    if (autostart) handle.setActive(true)
    return () => handle.setActive(false)
  }, [autostart, handle])
  return handle
}

/** A value recomputed from other shared values whenever any of them changes. */
export function useDerivedValue<T>(compute: () => T): SharedValue<T> {
  const latest = useRef(compute)
  latest.current = compute
  const [value] = useState(() => makeMutable(compute()))
  useLayoutEffect(() => {
    value.set(latest.current())
    return addFlusher('derived', () => value.set(latest.current()))
  }, [value])
  return value
}

/** Calls `react` whenever `prepare` returns a new value, as Reanimated's `useAnimatedReaction`. */
export function useAnimatedReaction<T>(prepare: () => T, react: (value: T, previous: T | null) => void): void {
  const latest = useRef({ prepare, react })
  latest.current = { prepare, react }
  useLayoutEffect(() => {
    let previous: T | null = null
    let first = true
    const run = () => {
      const next = latest.current.prepare()
      if (!first && Object.is(next, previous)) return
      const before = first ? null : previous
      first = false
      previous = next
      latest.current.react(next, before)
    }
    run()
    return addFlusher('reactions', run)
  }, [])
}

/**
 * Applies `update` to a view after every frame that changed a shared value and after every commit:
 * what `useAnimatedStyle` on an `Animated.View` did. Pass the result as the `ref` of one or more views.
 * Properties set here must not also come from the views' props.
 */
export function useViewDriver<V extends ViewSpec = ViewSpec>(
  update: (view: V) => void,
): (view: V | null) => () => void {
  const latest = useRef(update)
  latest.current = update
  const [targets] = useState(() => new Set<V>())
  const ref = useCallback(
    (view: V | null) => {
      if (view) {
        targets.add(view)
        latest.current(view)
      }
      return () => {
        if (view) targets.delete(view)
      }
    },
    [targets],
  )
  useLayoutEffect(
    () =>
      addFlusher('drivers', () => {
        for (const view of targets) latest.current(view)
      }),
    [targets],
  )
  useLayoutEffect(() => {
    for (const view of targets) latest.current(view)
  })
  return ref
}

/**
 * A tgfx node handle given `props()` after every frame that changed a shared value and after every commit,
 * when they differ from the last ones written. Give the node JSX props from the same function, so a
 * re-render agrees with the driver.
 */
export function useNodeDriver(props: () => Record<string, unknown>): NodeHandle {
  const node = useNode()
  const latest = useRef(props)
  latest.current = props
  const [apply] = useState(() => {
    let written = ''
    return (force: boolean) => {
      const next = latest.current()
      const key = JSON.stringify(next)
      if (!force && key === written) return
      written = key
      node.set(next)
    }
  })
  useLayoutEffect(() => addFlusher('drivers', () => apply(false)), [apply])
  // A commit re-applies the JSX props, which may lag the shared values.
  useLayoutEffect(() => apply(true))
  return node
}
