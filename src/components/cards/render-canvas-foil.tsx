import type { ReactElement } from 'react'
import { ImageShader, Rect, Shader, type NodeHandle, type TgfxImage } from 'nitro-ui-tgfx'

import { FOIL_SHADER, type FoilUniforms } from '../shaders/foil'

interface CanvasFoilProps {
  /** The card as printed, which the foil is stamped into. */
  base: TgfxImage
  width: number
  height: number
  uniforms: FoilUniforms
  /** Handle that patches `uniforms` between renders. */
  node?: NodeHandle
}

// The whole card with its foil stamped in: the shader reads the printed card and returns the finished one.
export function renderCanvasFoil({ base, width, height, uniforms, node }: CanvasFoilProps): ReactElement {
  return (
    <Rect height={height} width={width} x={0} y={0}>
      <Shader ref={node} source={FOIL_SHADER} uniforms={uniforms}>
        <ImageShader fit="fill" image={base} rect={{ x: 0, y: 0, width, height }} />
      </Shader>
    </Rect>
  )
}
