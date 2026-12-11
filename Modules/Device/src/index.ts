import { NativeApp, type AppStateStatus } from './App.nitro'
import { NativeScreen, type StatusBarStyle } from './DeviceScreen.nitro'
import { NativeDialogs, type AlertButton } from './Dialogs.nitro'
import { NativeFiles } from './Files.nitro'
import { NativeHaptics } from './Haptics.nitro'
import { NativeImagePicker, type PickOptions, type PickResult } from './ImagePicker.nitro'
import { NativeMotion } from './Motion.nitro'

export type { AppStateStatus } from './App.nitro'
export type { StatusBarStyle } from './DeviceScreen.nitro'
export type { AlertButton, AlertButtonStyle } from './Dialogs.nitro'
export type { PickOptions, PickResult, PickStatus } from './ImagePicker.nitro'

/** Fans one native listener slot out to many JS listeners; the native slot is cleared when the last one leaves. */
function fanOut<A extends unknown[]>(setNative: (listener: ((...args: A) => void) | undefined) => void) {
  const listeners = new Set<(...args: A) => void>()
  const emit = (...args: A) => {
    for (const listener of listeners) listener(...args)
  }
  return (listener: (...args: A) => void): (() => void) => {
    if (listeners.size === 0) setNative(emit)
    listeners.add(listener)
    return () => {
      if (!listeners.delete(listener) || listeners.size > 0) return
      setNative(undefined)
    }
  }
}

export const Haptics = {
  impactLight: (): void => NativeHaptics.impactLight(),
  selection: (): void => NativeHaptics.selection(),
  notifySuccess: (): void => NativeHaptics.notifySuccess(),
}

export const DeviceScreen = {
  getBrightness: (): number => NativeScreen.getBrightness(),
  setBrightness: (value: number): void => NativeScreen.setBrightness(value),
  setKeepAwake: (enabled: boolean): void => NativeScreen.setKeepAwake(enabled),
  setStatusBarStyle: (style: StatusBarStyle): void => NativeScreen.setStatusBarStyle(style),
}

export const Motion = {
  get isDeviceMotionAvailable(): boolean {
    return NativeMotion.isDeviceMotionAvailable
  },
  get isAccelerometerAvailable(): boolean {
    return NativeMotion.isAccelerometerAvailable
  },
  /** Starts device-motion updates; the returned function stops them. Only one subscriber at a time. */
  setDeviceMotionListener(intervalMs: number, listener: (beta: number, gamma: number) => void): () => void {
    NativeMotion.setDeviceMotionListener(intervalMs, listener)
    return () => NativeMotion.setDeviceMotionListener(intervalMs, undefined)
  },
  /** Starts accelerometer updates; the returned function stops them. Only one subscriber at a time. */
  setAccelerometerListener(intervalMs: number, listener: (x: number, y: number) => void): () => void {
    NativeMotion.setAccelerometerListener(intervalMs, listener)
    return () => NativeMotion.setAccelerometerListener(intervalMs, undefined)
  },
}

export const ImagePicker = {
  pick: (options: PickOptions): Promise<PickResult> => NativeImagePicker.pick(options),
}

export const Files = {
  get documentsDirectory(): string {
    return NativeFiles.documentsDirectory
  },
  exists: (path: string): boolean => NativeFiles.exists(path),
  makeDirectory: (path: string): void => NativeFiles.makeDirectory(path),
  copy: (from: string, to: string): Promise<void> => NativeFiles.copy(from, to),
  remove: (path: string): void => NativeFiles.remove(path),
  list: (directory: string): string[] => NativeFiles.list(directory),
  size: (path: string): number => NativeFiles.size(path),
}

export const Dialogs = {
  alert: (title: string, message: string | undefined, buttons: AlertButton[], cancelable: boolean): Promise<number> =>
    NativeDialogs.alert(title, message, buttons, cancelable),
}

export const App = {
  get version(): string {
    return NativeApp.version
  },
  get buildNumber(): string {
    return NativeApp.buildNumber
  },
  get languageCode(): string {
    return NativeApp.languageCode
  },
  randomUUID: (): string => NativeApp.randomUUID(),
  get appState(): AppStateStatus {
    return NativeApp.appState
  },
  addAppStateListener: fanOut<[AppStateStatus]>((listener) => NativeApp.setAppStateListener(listener)),
  get isReduceMotionEnabled(): boolean {
    return NativeApp.isReduceMotionEnabled
  },
  addReduceMotionListener: fanOut<[boolean]>((listener) => NativeApp.setReduceMotionListener(listener)),
  takeInitialURL: (): string | undefined => NativeApp.takeInitialURL(),
  addURLListener: fanOut<[string]>((listener) => NativeApp.setURLListener(listener)),
  openURL: (url: string): Promise<void> => NativeApp.openURL(url),
}
