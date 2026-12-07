import { DashPathEffect, RoundedRect } from 'nitro-ui-tgfx'
import { StyleSheet, View } from 'unistyles'

import { useMeasuredSize } from '../../hooks/useMeasuredSize'
import { Canvas } from '../../ui'

/** A dashed 1-point border drawn over its parent (`border-dashed`): the renderer draws only solid borders. */
export function DashedBorder({ color, radius }: { color: string; radius: number }) {
  const [ref, size] = useMeasuredSize()
  return (
    <View isUserInteractionEnabled={false} ref={ref} style={StyleSheet.absoluteFill}>
      {size ? (
        <Canvas composite="texture" style={styles.canvas}>
          <RoundedRect
            color={color}
            height={size.height - 1}
            r={radius}
            strokeWidth={1}
            style="stroke"
            width={size.width - 1}
            x={0.5}
            y={0.5}
          >
            <DashPathEffect intervals={[4, 3]} />
          </RoundedRect>
        </Canvas>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
})
