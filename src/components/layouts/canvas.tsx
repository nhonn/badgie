import type { FC } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'

import { useGestures } from '../../gestures'
import { useStatusBar } from '../../hooks/useStatusBar'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box } from '../../ui'
import { ShaderCanvas, useShaderTouch } from '../common/shader-canvas'
import { AURORA_LIGHT_SHADER, AURORA_SHADER } from '../shaders/aurora'
import type { CanvasLayoutProps } from './types'

const fillLayout = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const

/**
 * Screen frame for the design system: a living shader background, safe area, and the
 * 24-point side margins. `canvas` is always dark; `stage` and `themed` follow the light/dark theme.
 * Touches anywhere on the screen light the shader.
 */
export const CanvasLayout: FC<CanvasLayoutProps> = ({
  children,
  tone = 'canvas',
  safeAreaEdges = ['top', 'bottom'],
}) => {
  const { isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const canvas = tone === 'canvas'
  const dark = canvas || isDark
  const touch = useShaderTouch()
  const gestures = useGestures(touch.binding)
  useStatusBar(canvas ? 'light' : 'auto')
  const edge = (side: 'top' | 'bottom' | 'left' | 'right') => (safeAreaEdges.includes(side) ? insets[side] : 0)

  return (
    <Box background={canvas ? 'canvasBackground' : 'backgroundPrimary'} flex={1} {...gestures}>
      {/* Themed screens carry more chrome, so their shader sits further back. */}
      <Box layout={fillLayout} style={tone === 'themed' ? { opacity: 0.6 } : undefined}>
        <ShaderCanvas layout={{ flex: 1 }} source={dark ? AURORA_SHADER : AURORA_LIGHT_SHADER} touch={touch} />
      </Box>
      <Box
        flex={1}
        layout={{
          paddingTop: edge('top'),
          paddingBottom: edge('bottom'),
          paddingLeft: 24 + edge('left'),
          paddingRight: 24 + edge('right'),
        }}
      >
        {children}
      </Box>
    </Box>
  )
}
