import { Android, iOS, type HybridObject } from 'nitro-core'

export * from '#nitro/NativeErrorReporting'

export type Severity = 'error' | 'warning' | 'info'

export type BreadcrumbType = 'manual' | 'navigation' | 'log' | 'error'

export interface StackFrame {
  method: string
  file?: string
  lineNumber?: number
  columnNumber?: number
}

export interface ErrorReport {
  errorClass: string
  message: string
  /** JavaScript frames, innermost first. */
  stacktrace: StackFrame[]
  severity: Severity
  /** Whether the error escaped the app's own error handling. */
  unhandled: boolean
  context?: string
  /** Shown in the event's "details" tab. */
  metadata?: Record<string, string>
}

@iOS({ language: 'swift', implementation: { className: 'HybridNativeErrorReporting' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeErrorReporting' } })
export declare class NativeErrorReporting extends HybridObject {
  static readonly isStarted: boolean
  static start(apiKey: string): void
  static notify(report: ErrorReport): void
  static leaveBreadcrumb(message: string, type: BreadcrumbType, metadata?: Record<string, string>): void
  static setUser(id?: string, email?: string, name?: string): void
  static setContext(context?: string): void
}
