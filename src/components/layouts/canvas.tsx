import type { FC } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { StyleSheet } from 'unistyles'

import { useGestures } from '../../gestures'
import { useStatusBar } from '../../hooks/useStatusBar'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box } from '../../ui'
import { ShaderCanvas, useShaderTouch } from '../common/shader-canvas'
import { AURORA_LIGHT_SHADER, AURORA_SHADER } from '../shaders/aurora'
import type { CanvasLayoutProps } from './types'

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
      <Box style={[StyleSheet.absoluteFill, tone === 'themed' && styles.setBack]}>
        <ShaderCanvas source={dark ? AURORA_SHADER : AURORA_LIGHT_SHADER} style={styles.shader} touch={touch} />
      </Box>
      <Box flex={1} style={styles.content(edge('top'), edge('bottom'), edge('left'), edge('right'))}>
        {children}
      </Box>
    </Box>
  )
}

const styles = StyleSheet.create({
  setBack: { opacity: 0.6 },
  shader: { flex: 1 },
  content: (top: number, bottom: number, left: number, right: number) => ({
    paddingTop: top,
    paddingBottom: bottom,
    paddingLeft: 24 + left,
    paddingRight: 24 + right,
  }),
})
