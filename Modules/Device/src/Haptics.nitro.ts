import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeHaptics'

@iOS({ language: 'swift', implementation: { className: 'HybridNativeHaptics' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeHaptics' } })
export declare class NativeHaptics extends HybridObject {
  static impactLight(): void
  static selection(): void
  static notifySuccess(): void
}
