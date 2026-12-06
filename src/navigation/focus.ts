import { NavigationContext } from '@react-navigation/core'
import { useContext, useEffect, useState } from 'react'

import { useStore } from '../stores/create-store'
import { overlayStore, useOverlayEntry } from './overlays'

/**
 * expo-router's `useIsFocused`: a navigator screen is focused while no overlay covers it,
 * and an overlay while it is the top one.
 */
export function useScreenFocused(): boolean {
  const navigation = useContext(NavigationContext)
  const entry = useOverlayEntry()
  const topKey = useStore(overlayStore, (entries) => entries.at(-1)?.key ?? null)
  const [navigatorFocused, setNavigatorFocused] = useState(() => navigation?.isFocused() ?? true)

  useEffect(() => {
    if (!navigation) return
    setNavigatorFocused(navigation.isFocused())
    const offFocus = navigation.addListener('focus', () => setNavigatorFocused(true))
    const offBlur = navigation.addListener('blur', () => setNavigatorFocused(false))
    return () => {
      offFocus()
      offBlur()
    }
  }, [navigation])

  if (entry !== null) return topKey === entry
  return navigatorFocused && topKey === null
}
