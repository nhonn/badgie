import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/GlobalErrors'

export type GlobalErrorSource =
  'jsCallback' | 'nativeCallback' | 'microtask' | 'timer' | 'animationFrame' | 'uiCallback'

/** An error that nitro-core caught where no caller could receive it. */
export interface GlobalError {
  source: GlobalErrorSource
  /** `what()` of the native exception. For JavaScript errors this is the message, a blank line, and the stack. */
  description: string
}

@iOS({ language: 'c++', implementation: { className: 'HybridGlobalErrors', include: '"HybridGlobalErrors.hpp"' } })
@Android({ language: 'c++', implementation: { className: 'HybridGlobalErrors', include: '"HybridGlobalErrors.hpp"' } })
export declare class GlobalErrors extends HybridObject {
  /** Receives every error reported to nitro-core's `GlobalErrorHandler`. Pass `undefined` to stop. */
  static setListener(listener: ((error: GlobalError) => void) | undefined): void
}
