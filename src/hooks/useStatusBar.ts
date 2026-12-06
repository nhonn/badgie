import { useEffect } from 'react'
import { DeviceScreen, type StatusBarStyle } from 'app-device'

import { useScreenFocused } from '../navigation/focus'

/** expo-status-bar's `<StatusBar style>`: applies `style` while the screen is focused. */
export function useStatusBar(style: StatusBarStyle): void {
  const focused = useScreenFocused()
  useEffect(() => {
    if (!focused) return
    DeviceScreen.setStatusBarStyle(style)
  }, [focused, style])
}
