import { View } from 'nitro-ui-renderer'
import { Canvas, DashPathEffect, RoundedRect } from 'nitro-ui-tgfx'

import { useMeasuredSize } from '../../hooks/useMeasuredSize'

const fillLayout = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const
const canvasLayout = { flex: 1 } as const

/** A dashed 1-point border drawn over its parent (`border-dashed`): the renderer draws only solid borders. */
export function DashedBorder({ color, radius }: { color: string; radius: number }) {
  const [ref, size] = useMeasuredSize()
  return (
    <View isUserInteractionEnabled={false} layout={fillLayout} ref={ref}>
      {size ? (
        <Canvas composite="texture" layout={canvasLayout}>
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
