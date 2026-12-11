import { useEffect, useState, type ReactNode } from 'react'
import { Blur, Group, LinearGradient, Rect, TgfxImage, renderToImage } from 'nitro-ui-tgfx'
import { StyleSheet, View } from 'unistyles'

import { useCardImage } from '../../hooks/useCardImage'
import { useWindowSize } from '../../hooks/useWindowSize'
import { CanvasColors } from '../../theme/constants/colors'
import { Canvas } from '../../ui'

interface BackdropLayers {
  width: number
  height: number
  image: TgfxImage | null
  raised: string
  background: string
}

function renderLayers({ width, height, image, raised, background }: BackdropLayers) {
  return (
    <Group>
      <Rect height={height} width={width} x={0} y={0}>
        <LinearGradient colors={[raised, background]} end={{ x: 0, y: height }} start={{ x: 0, y: 0 }} />
      </Rect>
      {image ? (
        <TgfxImage fit="cover" height={height} image={image} width={width} x={0} y={0}>
          <Blur blur={24} tileMode="clamp" />
        </TgfxImage>
      ) : null}
      <Rect color={background} height={height} opacity={0.55} width={width} x={0} y={0} />
    </Group>
  )
}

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
  const { raised, background } = colors
  const [baked, setBaked] = useState<TgfxImage | null>(null)

  // None of these layers move, so they are drawn once into a picture: a canvas with live nodes over them
  // (the home ring's haze) then repaints one image a frame instead of the gradient, the blur and the veil.
  // One pixel a point: it is all blur and gradient, soft enough to stretch to the screen.
  useEffect(() => {
    let current = true
    void renderToImage(renderLayers({ width, height, image, raised, background }), { width, height })
      .then((picture) => {
        if (current) {
          setBaked(picture)
        } else {
          picture.dispose()
        }
      })
      .catch(() => {
        // No offscreen surface: the layers are drawn live.
      })

    return () => {
      current = false
      setBaked(null)
    }
  }, [width, height, image, raised, background])

  // Frees a picture once the canvas has stopped drawing it: when it is replaced, or the backdrop unmounts.
  useEffect(() => () => baked?.dispose(), [baked])

  return (
    <View isUserInteractionEnabled={false} style={styles.fill}>
      <Canvas composite="texture" style={styles.canvas}>
        {baked ? (
          <TgfxImage fit="fill" height={height} image={baked} width={width} x={0} y={0} />
        ) : (
          renderLayers({ width, height, image, raised, background })
        )}
        {children}
      </Canvas>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  canvas: { flex: 1 },
})
