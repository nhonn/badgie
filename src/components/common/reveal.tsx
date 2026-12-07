import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimationCurve, type ViewRef } from 'nitro-ui-renderer'
import { StyleSheet, View, type StyleProp } from 'unistyles'

import { useReducedMotion } from '../../hooks/useAppState'
import { ENTER_MS, ENTER_RISE, STAGGER_MS } from '../../theme/constants/motion'

/**
 * The entrance every piece of screen content shares: fade in while rising a few points.
 * Give siblings increasing `index` values to stagger them. Skipped under Reduce Motion.
 */
export function Reveal({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp }) {
  const reduceMotion = useReducedMotion()
  const ref = useRef<ViewRef | null>(null)
  // Only the first render starts hidden; the entrance owns opacity and translation from then on.
  const [hidden] = useState(!reduceMotion)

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
    <View ref={ref} style={[style, hidden && styles.hidden]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  hidden: { opacity: 0, translateY: ENTER_RISE },
})
