import { useCallback, useEffect, useRef, useState } from 'react'
import type { ViewSpec } from 'nitro-ui-renderer'

import { useWindowSize, type WindowSize } from './useWindowSize'

/**
 * The laid-out size of a view, replacing `onLayout`: measured on the frame after mount and after
 * every window resize. `null` until the first measurement.
 */
export function useMeasuredSize<V extends ViewSpec = ViewSpec>(): [(view: V | null) => void, WindowSize | null] {
  const [size, setSize] = useState<WindowSize | null>(null)
  const target = useRef<V | null>(null)
  const window = useWindowSize()

  const measure = useCallback(() => {
    const view = target.current
    if (!view) return
    const frame = view.getFrame()
    setSize((current) =>
      current && current.width === frame.width && current.height === frame.height
        ? current
        : { width: frame.width, height: frame.height },
    )
  }, [])

  const ref = useCallback(
    (view: V | null) => {
      target.current = view
      if (view) requestAnimationFrame(measure)
    },
    [measure],
  )

  useEffect(() => {
    const id = requestAnimationFrame(measure)
    return () => cancelAnimationFrame(id)
  }, [window, measure])

  return [ref, size]
}
