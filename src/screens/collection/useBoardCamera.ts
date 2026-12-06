import { useEffect, useMemo, useRef } from 'react'
import type { ViewSpec } from 'nitro-ui-renderer'

import { useGestures, usePan, usePinch, useTap } from '../../gestures'
import { useMeasuredSize } from '../../hooks/useMeasuredSize'
import { setTransform2D, useSharedValue, useViewDriver, withDecay, withSpring } from '../../motion'
import { boardStore } from '../../stores/board'
import { BOARD_HALF, type Camera, clamp, fitCamera, MAX_ZOOM, MIN_ZOOM } from '../../stores/board-layout'
import { Springs } from '../../theme/constants/motion'
import { mergeRefs } from '../../ui'
import { carrying } from './carrying'

/** Scale difference below which the camera counts as showing everything. */
const AT_HOME = 0.02

/**
 * The camera over the collection table: one finger pans and glides, two fingers zoom around the
 * point between them, a double tap switches between everything and a closer look.
 * `inset` is the part of the viewport that chrome covers; fitted content keeps clear of it.
 */
export function useBoardCamera(inset: { top: number; bottom: number }) {
  const [measure, size] = useMeasuredSize()
  const view = useRef({ width: 0, height: 0 })
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const zoom = useSharedValue(1)

  const moveTo = (camera: Camera, animated: boolean) => {
    // The middle of the viewport never leaves the table.
    const reach = BOARD_HALF * camera.scale
    const toX = clamp(camera.x, -reach, reach)
    const toY = clamp(camera.y, -reach, reach)
    if (animated) {
      x.set(withSpring(toX, Springs.drift))
      y.set(withSpring(toY, Springs.drift))
      zoom.set(withSpring(camera.scale, Springs.drift))
    } else {
      x.set(toX)
      y.set(toY)
      zoom.set(camera.scale)
    }
  }

  const home = () => fitCamera(Object.values(boardStore.get().placements), view.current, inset)

  /** Shows every card. */
  const fit = () => moveTo(home(), true)

  const toggleZoom = (pointX: number, pointY: number) => {
    const all = home()
    const scale = zoom.get()
    if (Math.abs(scale - all.scale) > AT_HOME) {
      moveTo(all, true)
      return
    }
    // The tapped point of the table comes to the middle.
    const closer = clamp(all.scale * 2, 1, MAX_ZOOM)
    const tableX = (pointX - view.current.width / 2 - x.get()) / scale
    const tableY = (pointY - view.current.height / 2 - y.get()) / scale
    moveTo({ x: -tableX * closer, y: -tableY * closer, scale: closer }, true)
  }

  // `onLayout`: the first size shows every card at once.
  useEffect(() => {
    if (!size) return
    const first = view.current.width === 0
    view.current = size
    if (first) {
      moveTo(home(), false)
    }
  }, [size])

  const pan = usePan({
    onBegin: () => {
      // Reading and writing back stops a glide under the finger.
      x.set(x.get())
      y.set(y.get())
    },
    onUpdate: (event) => {
      if (carrying.current) return
      const reach = BOARD_HALF * zoom.get()
      x.set(clamp(x.get() + event.changeX, -reach, reach))
      y.set(clamp(y.get() + event.changeY, -reach, reach))
    },
    onDeactivate: (event) => {
      if (carrying.current) return
      const reach = BOARD_HALF * zoom.get()
      x.set(withDecay({ velocity: event.velocityX, clamp: [-reach, reach] }))
      y.set(withDecay({ velocity: event.velocityY, clamp: [-reach, reach] }))
    },
  })

  const pinch = usePinch({
    onUpdate: (event) => {
      if (carrying.current) return
      const from = zoom.get()
      const to = clamp(from * event.scaleChange, MIN_ZOOM, MAX_ZOOM)
      const reach = BOARD_HALF * to
      // The point of the table between the fingers stays between them.
      const focalX = event.focalX - view.current.width / 2
      const focalY = event.focalY - view.current.height / 2
      zoom.set(to)
      x.set(clamp(focalX - ((focalX - x.get()) * to) / from, -reach, reach))
      y.set(clamp(focalY - ((focalY - y.get()) * to) / from, -reach, reach))
    },
  })

  const doubleTap = useTap({
    numberOfTaps: 2,
    onActivate: (event) => toggleZoom(event.x, event.y),
  })

  const gestures = useGestures(pan, pinch, doubleTap)
  const viewportRef = useMemo(() => mergeRefs<ViewSpec>(measure, gestures.ref), [measure, gestures.ref])

  const tableRef = useViewDriver((table) =>
    setTransform2D(table, { translateX: x.get(), translateY: y.get(), scale: zoom.get() }),
  )

  return { viewport: { ref: viewportRef, gestureRecognizers: gestures.gestureRecognizers }, tableRef, zoom, fit }
}
