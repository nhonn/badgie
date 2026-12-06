import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeFiles'

/** Absolute paths without a `file://` prefix. */
@iOS({ language: 'swift', implementation: { className: 'HybridNativeFiles' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeFiles' } })
export declare class NativeFiles extends HybridObject {
  static readonly documentsDirectory: string
  static exists(path: string): boolean
  /** Creates intermediate directories. */
  static makeDirectory(path: string): void
  static copy(from: string, to: string): Promise<void>
  /** Does nothing when the path is missing. */
  static remove(path: string): void
  /** Entry names; empty when the directory is missing. */
  static list(directory: string): string[]
  /** Bytes; 0 when missing. Directories are summed recursively. */
  static size(path: string): number
}
