import { DeviceScreen } from 'app-device'
import { useEffect } from 'react'

import { useSettingsStore } from '../../stores/settings'
import { logger } from '../../utils/logger'

/** While a card is on show the screen stays awake and bright, as far as the Show mode settings allow. */
export function useShowMode(): void {
  const boostBrightness = useSettingsStore((state) => state.boostBrightnessOnShow)
  const keepAwake = useSettingsStore((state) => state.keepAwakeOnShow)

  useEffect(() => {
    if (!keepAwake) {
      return
    }
    DeviceScreen.setKeepAwake(true)
    return () => DeviceScreen.setKeepAwake(false)
  }, [keepAwake])

  useEffect(() => {
    if (!boostBrightness) {
      return
    }

    let previousBrightness: number | null = null
    try {
      previousBrightness = DeviceScreen.getBrightness()
      DeviceScreen.setBrightness(1)
    } catch (error) {
      logger.error('Could not raise the screen brightness:', error)
    }

    return () => {
      if (previousBrightness !== null) {
        DeviceScreen.setBrightness(previousBrightness)
      }
    }
  }, [boostBrightness])
}
