import { View } from 'nitro-ui-renderer'
import { Canvas, Fill, LinearGradient } from 'nitro-ui-tgfx'

import { CanvasColors } from '../../theme/constants/colors'

const SOLID = `${CanvasColors.background}D9`
const CLEAR = `${CanvasColors.background}00`

/**
 * Ink fading into the table from the top edge, so the header stays readable whatever card
 * passes under it. `bleed` points run past the edge (under the status bar) and stay solid;
 * the fade happens over the remaining `height - bleed`.
 */
export function EdgeScrim({ height, bleed }: { height: number; bleed: number }) {
  return (
    <View isUserInteractionEnabled={false} layout={{ position: 'absolute', left: 0, right: 0, top: -bleed, height }}>
      <Canvas composite="texture" layout={{ flex: 1 }}>
        <Fill>
          <LinearGradient
            colors={[SOLID, SOLID, CLEAR]}
            end={{ x: 0, y: height }}
            positions={[0, bleed / height, 1]}
            start={{ x: 0, y: 0 }}
          />
        </Fill>
      </Canvas>
    </View>
  )
}
