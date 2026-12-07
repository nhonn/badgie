import { DeviceScreen } from 'app-device'
import { useEffect } from 'react'

import { useSettingsStore } from '../../stores/settings'

/** While a card is on show the screen stays awake, as far as the Show mode settings allow. */
export function useShowMode(): void {
  const keepAwake = useSettingsStore((state) => state.keepAwakeOnShow)

  useEffect(() => {
    if (!keepAwake) {
      return
    }
    DeviceScreen.setKeepAwake(true)
    return () => DeviceScreen.setKeepAwake(false)
  }, [keepAwake])
}
