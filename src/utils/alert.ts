import { Dialogs } from 'app-device'

import { logger } from './logger'

export interface AlertButton {
  text: string
  style?: 'default' | 'cancel' | 'destructive'
  onPress?: () => void
}

/** React Native's `Alert.alert`, over the native alert dialog. */
export const Alert = {
  alert(
    title: string,
    message?: string,
    buttons: AlertButton[] = [{ text: 'OK' }],
    options?: { cancelable?: boolean },
  ) {
    Dialogs.alert(
      title,
      message,
      buttons.map(({ text, style }) => ({ text, style })),
      options?.cancelable ?? false,
    )
      .then((index) => buttons[index]?.onPress?.())
      .catch((error: unknown) => logger.error('Alert failed:', error))
  },
}
