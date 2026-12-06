import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimationCurve, View, type ViewRef } from 'nitro-ui-renderer'

import { useReducedMotion } from '../../hooks/useAppState'
import { ENTER_MS, ENTER_RISE, STAGGER_MS } from '../../theme/constants/motion'
import type { Layout } from '../../ui'

const hiddenStyle = { opacity: 0, translateY: ENTER_RISE }

/**
 * The entrance every piece of screen content shares: fade in while rising a few points.
 * Give siblings increasing `index` values to stagger them. Skipped under Reduce Motion.
 */
export function Reveal({ children, index = 0, layout }: { children: ReactNode; index?: number; layout?: Layout }) {
  const reduceMotion = useReducedMotion()
  const ref = useRef<ViewRef | null>(null)
  // Only the first render starts hidden; the entrance owns opacity and translation from then on.
  const [initialStyle] = useState(() => (reduceMotion ? undefined : hiddenStyle))

  useLayoutEffect(() => {
    const view = ref.current
    if (!view || reduceMotion) return
    view
      .animate(ENTER_MS / 1000, AnimationCurve.EaseOut, () => {
        view.opacity = 1
        view.setTranslation(0, 0, 0)
      })
      .startAnimation((index * STAGGER_MS) / 1000)
    // The entrance plays once, on mount.
  }, [])

  return (
    <View layout={layout} ref={ref} style={initialStyle}>
      {children}
    </View>
  )
}
