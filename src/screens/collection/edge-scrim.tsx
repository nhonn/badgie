import { Fill, LinearGradient } from 'nitro-ui-tgfx'
import { StyleSheet, View } from 'unistyles'

import { useTheme } from '../../theme/hooks/useTheme'
import { Canvas } from '../../ui'

/**
 * The screen's background fading into the table from the top edge, so the header stays readable
 * whatever card passes under it. `bleed` points run past the edge (under the status bar) and stay
 * solid; the fade happens over the remaining `height - bleed`.
 */
export function EdgeScrim({ height, bleed }: { height: number; bleed: number }) {
  const background = useTheme().theme.colors.background.primary
  const solid = `${background}D9`
  const clear = `${background}00`

  return (
    <View isUserInteractionEnabled={false} style={styles.scrim(bleed, height)}>
      <Canvas composite="texture" style={styles.canvas}>
        <Fill>
          <LinearGradient
            colors={[solid, solid, clear]}
            end={{ x: 0, y: height }}
            positions={[0, bleed / height, 1]}
            start={{ x: 0, y: 0 }}
          />
        </Fill>
      </Canvas>
    </View>
  )
}

const styles = StyleSheet.create({
  scrim: (bleed: number, height: number) => ({ position: 'absolute', left: 0, right: 0, top: -bleed, height }),
  canvas: { flex: 1 },
})
