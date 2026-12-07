import { Fill, Shader } from 'nitro-ui-tgfx'
import { useEffect } from 'react'
import { StyleSheet, View, type StyleProp } from 'unistyles'

import { useMeasuredSize } from '../../hooks/useMeasuredSize'
import { useMotionActive } from '../../hooks/useMotionActive'
import { useHold, type GestureBinding } from '../../gestures'
import { useFrameCallback, useNodeDriver, useSharedValue, withSpring, type SharedValue } from '../../motion'
import { Springs } from '../../theme/constants/motion'
import { Canvas } from '../../ui'

/**
 * Uniforms every shader drawn by `ShaderCanvas` must declare and reference:
 * `uniform float2 uResolution; uniform float uTime; uniform float2 uTouch; uniform float uPress;`
 */
export type ShaderCanvasUniforms = {
  /** Canvas size in points. */
  uResolution: [number, number]
  /** Seconds the canvas has been animating; frozen while unfocused or under Reduce Motion. */
  uTime: number
  /** Last touch position in points. */
  uTouch: [number, number]
  /** 0 at rest, 1 while a finger is down. */
  uPress: number
}

export interface ShaderTouch {
  x: SharedValue<number>
  y: SharedValue<number>
  press: SharedValue<number>
  /** Attach to the view whose touches light the shader. */
  binding: GestureBinding
}

/** A finger on the screen, for a `ShaderCanvas` to glow under. */
export function useShaderTouch(): ShaderTouch {
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const press = useSharedValue(0)
  const binding = useHold({
    onBegin: (event) => {
      x.set(event.x)
      y.set(event.y)
      press.set(withSpring(1, Springs.effects))
    },
    onUpdate: (event) => {
      x.set(event.x)
      y.set(event.y)
    },
    onFinalize: () => {
      press.set(withSpring(0, Springs.effects))
    },
  })
  return { x, y, press, binding }
}

/**
 * A living shader surface. Time and touch reach the shader without a React render per frame.
 */
export function ShaderCanvas({ source, touch, style }: { source: string; touch: ShaderTouch; style?: StyleProp }) {
  const active = useMotionActive()
  const [ref, size] = useMeasuredSize()
  const time = useSharedValue(0)

  const clock = useFrameCallback((frame) => {
    time.set(time.get() + (frame.timeSincePreviousFrame ?? 0) / 1000)
  }, false)

  useEffect(() => {
    clock.setActive(active)
  }, [clock, active])

  const width = Math.max(size?.width ?? 1, 1)
  const height = Math.max(size?.height ?? 1, 1)
  const uniforms = (): ShaderCanvasUniforms => ({
    uResolution: [width, height],
    uTime: time.get(),
    uTouch: [touch.x.get(), touch.y.get()],
    uPress: touch.press.get(),
  })
  const shader = useNodeDriver(() => ({ uniforms: uniforms() }))

  return (
    <View isUserInteractionEnabled={false} ref={ref} style={style}>
      {/* `texture`: Android composites the canvas in the view tree, so parent opacity applies to it. */}
      <Canvas composite="texture" style={styles.canvas}>
        <Fill>
          <Shader ref={shader} source={source} uniforms={uniforms()} />
        </Fill>
      </Canvas>
    </View>
  )
}

const styles = StyleSheet.create({
  canvas: { flex: 1 },
})
