import type { ReactNode } from 'react'
import { Blur, LinearGradient, Rect, TgfxImage } from 'nitro-ui-tgfx'
import { StyleSheet, View } from 'unistyles'

import { useCardImage } from '../../hooks/useCardImage'
import { useWindowSize } from '../../hooks/useWindowSize'
import { CanvasColors } from '../../theme/constants/colors'
import { Canvas } from '../../ui'

// Blurred, veiled copy of a card image behind the screen; a plain gradient without one.
// `colors` default to the always-dark canvas. `children` are canvas nodes drawn over it, on the same canvas.
export function AmbientBackdrop({
  uri,
  colors = CanvasColors,
  children,
}: {
  uri: string | null
  /** `raised` tops the gradient; `background` is its foot and the veil over the image. */
  colors?: { raised: string; background: string }
  children?: ReactNode
}) {
  const { width, height } = useWindowSize()
  // 48 px source: cheap to blur and already soft when stretched to the screen.
  const image = useCardImage(uri, 48)

  return (
    <View isUserInteractionEnabled={false} style={styles.fill}>
      <Canvas composite="texture" style={styles.canvas}>
        <Rect height={height} width={width} x={0} y={0}>
          <LinearGradient
            colors={[colors.raised, colors.background]}
            end={{ x: 0, y: height }}
            start={{ x: 0, y: 0 }}
          />
        </Rect>
        {image ? (
          <TgfxImage fit="cover" height={height} image={image} width={width} x={0} y={0}>
            <Blur blur={24} tileMode="clamp" />
          </TgfxImage>
        ) : null}
        <Rect color={colors.background} height={height} opacity={0.55} width={width} x={0} y={0} />
        {children}
      </Canvas>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  canvas: { flex: 1 },
})
