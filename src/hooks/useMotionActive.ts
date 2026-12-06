import { useScreenFocused } from '../navigation/focus'
import { useAppActive, useReducedMotion } from './useAppState'

/** True while continuous motion may run: the screen is focused, the app is in front and Reduce Motion is off. */
export function useMotionActive(): boolean {
  const focused = useScreenFocused()
  const appActive = useAppActive()
  const reduceMotion = useReducedMotion()
  return focused && appActive && !reduceMotion
}
