import { Haptics } from 'app-device'

import { settingsStore } from '../stores/settings'

function play(start: () => void) {
  if (!settingsStore.get().hapticsEnabled) {
    return
  }
  start()
}

/** The only way to play haptics: every call honors the user's haptics setting. */
export const haptic = {
  /** A control was pressed. Built into `TactilePressable`. */
  press: () => play(Haptics.impactLight),
  /** A custom slider or dial moved one step. */
  selection: () => play(Haptics.selection),
  /** A task completed. */
  success: () => play(Haptics.notifySuccess),
}
