import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeApp'

export type AppStateStatus = 'active' | 'inactive' | 'background'

@iOS({ language: 'swift', implementation: { className: 'HybridNativeApp' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeApp' } })
export declare class NativeApp extends HybridObject {
  static readonly version: string
  static readonly buildNumber: string
  /** Preferred language, e.g. `en`. */
  static readonly languageCode: string
  /** Lowercase RFC 4122 v4 UUID. */
  static randomUUID(): string
  static readonly appState: AppStateStatus
  static setAppStateListener(listener: ((state: AppStateStatus) => void) | undefined): void
  static readonly isReduceMotionEnabled: boolean
  static setReduceMotionListener(listener: ((enabled: boolean) => void) | undefined): void
  /** The URL that launched the app, returned once. */
  static takeInitialURL(): string | undefined
  static setURLListener(listener: ((url: string) => void) | undefined): void
  /** Opens a URL in the app that handles it, such as the browser for `https`. Rejects when no app can open it. */
  static openURL(url: string): Promise<void>
}
