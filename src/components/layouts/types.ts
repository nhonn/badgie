import type { ReactNode } from 'react'

export interface CanvasLayoutProps {
  children?: ReactNode
  /** `canvas`: always dark, for card and shader screens. `themed`: follows light/dark. */
  tone?: 'canvas' | 'themed'
  safeAreaEdges?: ('top' | 'bottom' | 'left' | 'right')[]
}
