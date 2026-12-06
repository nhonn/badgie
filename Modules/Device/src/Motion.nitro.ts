import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeMotion'

/** One listener per sensor; passing `undefined` stops it. */
@iOS({ language: 'swift', implementation: { className: 'HybridNativeMotion' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeMotion' } })
export declare class NativeMotion extends HybridObject {
  static readonly isDeviceMotionAvailable: boolean
  static readonly isAccelerometerAvailable: boolean
  /** `beta` (front-back) and `gamma` (left-right) tilt in radians, as expo-sensors' `rotation`. */
  static setDeviceMotionListener(
    intervalMs: number,
    listener: ((beta: number, gamma: number) => void) | undefined,
  ): void
  /** Acceleration in g with iOS signs: upright portrait reads `y ≈ -1`. */
  static setAccelerometerListener(intervalMs: number, listener: ((x: number, y: number) => void) | undefined): void
}
