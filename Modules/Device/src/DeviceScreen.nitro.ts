import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeScreen'

export type StatusBarStyle = 'auto' | 'light' | 'dark'

@iOS({ language: 'swift', implementation: { className: 'HybridNativeScreen' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeScreen' } })
export declare class NativeScreen extends HybridObject {
  /** Window brightness, 0...1. */
  static getBrightness(): number
  static setBrightness(value: number): void
  static setKeepAwake(enabled: boolean): void
  static setStatusBarStyle(style: StatusBarStyle): void
}
