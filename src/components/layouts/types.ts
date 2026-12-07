import type { ReactNode } from 'react'

export interface CanvasLayoutProps {
  children?: ReactNode
  /**
   * `canvas`: always dark, for card and shader screens. `stage`: a card screen that follows
   * light/dark, shader at full strength. `themed`: follows light/dark, shader set back behind chrome.
   */
  tone?: 'canvas' | 'stage' | 'themed'
  safeAreaEdges?: ('top' | 'bottom' | 'left' | 'right')[]
}
