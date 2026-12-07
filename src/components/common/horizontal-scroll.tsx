import { useMemo, type ReactNode } from 'react'
import type { ViewSpec } from 'nitro-ui-renderer'
import { StyleSheet, View, type StyleProp } from 'unistyles'

import { useGestures, usePan } from '../../gestures'
import { useMeasuredSize } from '../../hooks/useMeasuredSize'
import { setTransform2D, useSharedValue, useViewDriver, withDecay } from '../../motion'
import { mergeRefs } from '../../ui'

/**
 * A horizontally scrolling row (`<ScrollView horizontal>`): Android's native scroll view only scrolls
 * vertically, so the row is panned and flung with a decay on both platforms.
 */
export function HorizontalScroll({ children, style }: { children: ReactNode; style?: StyleProp }) {
  const [measureViewport, viewport] = useMeasuredSize()
  const [measureContent, content] = useMeasuredSize()
  const offset = useSharedValue(0)
  const reach = Math.max((content?.width ?? 0) - (viewport?.width ?? 0), 0)

  const clamp = (value: number) => Math.min(Math.max(value, -reach), 0)
  const pan = usePan({
    onBegin: () => offset.set(offset.get()),
    onUpdate: (event) => offset.set(clamp(offset.get() + event.changeX)),
    onDeactivate: (event) => offset.set(withDecay({ velocity: event.velocityX, clamp: [-reach, 0] })),
  })
  const gestures = useGestures(pan)
  const contentRef = useViewDriver((view) => setTransform2D(view, { translateX: offset.get() }))
  const viewportRef = useMemo(() => mergeRefs<ViewSpec>(measureViewport, gestures.ref), [measureViewport, gestures.ref])
  const rowRef = useMemo(() => mergeRefs<ViewSpec>(measureContent, contentRef), [measureContent, contentRef])

  return (
    <View gestureRecognizers={gestures.gestureRecognizers} ref={viewportRef} style={[styles.viewport, style]}>
      <View ref={rowRef} style={styles.row}>
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  viewport: { overflow: 'hidden', flexDirection: 'row' },
  row: { flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
})
