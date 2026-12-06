import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeImagePicker'

export type PickSource = 'camera' | 'library'
export type PickStatus = 'picked' | 'cancelled' | 'denied'

export interface PickOptions {
  source: PickSource
  aspectWidth: number
  aspectHeight: number
  /** JPEG quality, 0...1. */
  quality: number
  /** Longest side of the written image, in pixels. */
  maxSide: number
}

export interface PickResult {
  status: PickStatus
  /** Absolute path of the cropped JPEG in the cache directory. */
  path?: string
}

@iOS({ language: 'swift', implementation: { className: 'HybridNativeImagePicker' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeImagePicker' } })
export declare class NativeImagePicker extends HybridObject {
  static pick(options: PickOptions): Promise<PickResult>
}
