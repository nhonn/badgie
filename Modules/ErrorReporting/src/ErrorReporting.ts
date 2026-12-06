import { GlobalErrors, type GlobalError } from './GlobalErrors.nitro'
import {
  NativeErrorReporting,
  type BreadcrumbType,
  type ErrorReport,
  type Severity,
  type StackFrame,
} from './NativeErrorReporting.nitro'

export interface NotifyOptions {
  /** Defaults to `warning` for handled errors and `error` for unhandled ones. */
  severity?: Severity
  /** Whether the error escaped the app's own error handling. Defaults to `false`. */
  unhandled?: boolean
  context?: string
  /** Shown in the event's "details" tab. */
  metadata?: Record<string, string>
}

let started = false

// Hermes frames: `at fn (file:1:2)`, `at fn (address at file:1:2)`, `at file:1:2`, `at fn (native)`.
const framePattern = /^\s*at (?:(.*?) \()?(?:address at )?(.*?)(?::(\d+):(\d+))?\)?$/
// The first stack line names the error class, e.g. `TypeError: undefined is not a function`.
const errorClassPattern = /^([A-Za-z_$][\w$]*): /

function parseStack(stack: string | undefined): StackFrame[] {
  if (!stack) return []
  const frames: StackFrame[] = []
  for (const line of stack.split('\n')) {
    const match = framePattern.exec(line)
    if (!match) continue
    const [, method, file, lineNumber, columnNumber] = match
    frames.push({
      method: method || '(anonymous)',
      // Bundle paths contain per-install container directories, which would split one error into many groups.
      file: file ? file.slice(file.lastIndexOf('/') + 1) : undefined,
      lineNumber: lineNumber ? Number(lineNumber) : undefined,
      columnNumber: columnNumber ? Number(columnNumber) : undefined,
    })
  }
  return frames
}

function describe(value: unknown): string {
  if (typeof value === 'string') return value
  if (value instanceof Error) return `${value.name}: ${value.message}`
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}

function send(errorClass: string, message: string, stack: string | undefined, options: NotifyOptions): void {
  const unhandled = options.unhandled ?? false
  const report: ErrorReport = {
    errorClass,
    message,
    stacktrace: parseStack(stack),
    severity: options.severity ?? (unhandled ? 'error' : 'warning'),
    unhandled,
    context: options.context,
    metadata: options.metadata,
  }
  NativeErrorReporting.notify(report)
}

function report(error: unknown, options: NotifyOptions = {}): void {
  if (!started) return
  if (error instanceof Error) send(error.name, error.message, error.stack, options)
  else send('Error', describe(error), undefined, options)
}

// Every path below reports from a place where a thrown error would be reported again, so it must never throw.
function reportUncaught(report: () => void): void {
  try {
    report()
  } catch {}
}

/** Errors thrown by event handlers, timers, animation frames, microtasks and native callbacks. */
function onGlobalError({ source, description }: GlobalError): void {
  reportUncaught(() => {
    // A JavaScript error describes itself as its message, a blank line, and its stack.
    const separator = description.indexOf('\n\n')
    const message = separator === -1 ? description : description.slice(0, separator)
    const stack = separator === -1 ? undefined : description.slice(separator + 2)
    const errorClass = (stack && errorClassPattern.exec(stack)?.[1]) || 'Error'
    send(errorClass, message, stack, { unhandled: true, metadata: { source } })
  })
}

function trackUnhandledRejections(): void {
  // Hermes's built-in Promise reports rejections that stay unhandled.
  const enableTracker: unknown = Reflect.get(HermesInternal, 'enablePromiseRejectionTracker')
  if (typeof enableTracker !== 'function') return
  enableTracker.call(HermesInternal, {
    allRejections: true,
    onUnhandled: (_id: number, rejection: unknown) =>
      reportUncaught(() => report(rejection, { unhandled: true, metadata: { source: 'unhandledRejection' } })),
  })
}

function recordConsoleBreadcrumbs(): void {
  const { warn, error } = console
  console.warn = (...data) => {
    reportUncaught(() => NativeErrorReporting.leaveBreadcrumb(data.map(describe).join(' '), 'log', { level: 'warn' }))
    warn(...data)
  }
  console.error = (...data) => {
    reportUncaught(() => NativeErrorReporting.leaveBreadcrumb(data.map(describe).join(' '), 'log', { level: 'error' }))
    error(...data)
  }
}

/**
 * Bugsnag error reporting. Reports native crashes and uncaught JavaScript errors: from event handlers, timers,
 * animation frames, microtasks and unhandled promise rejections. Records console warnings and errors as breadcrumbs.
 * Calls before `start` are ignored.
 */
export const ErrorReporting = {
  get isStarted(): boolean {
    return started
  },
  /** Starts Bugsnag with the project's notifier API key. Later calls are ignored. */
  start(apiKey: string): void {
    if (started) return
    NativeErrorReporting.start(apiKey)
    started = true
    GlobalErrors.setListener(onGlobalError)
    trackUnhandledRejections()
    recordConsoleBreadcrumbs()
  },
  /** Reports a caught error. */
  notify(error: unknown, options?: NotifyOptions): void {
    report(error, options)
  },
  leaveBreadcrumb(message: string, type: BreadcrumbType = 'manual', metadata?: Record<string, string>): void {
    if (started) NativeErrorReporting.leaveBreadcrumb(message, type, metadata)
  },
  /** Attaches the user to later events. Pass no arguments to clear it. */
  setUser(id?: string, email?: string, name?: string): void {
    if (started) NativeErrorReporting.setUser(id, email, name)
  },
  /** Labels later events, e.g. with the current screen. */
  setContext(context?: string): void {
    if (started) NativeErrorReporting.setContext(context)
  },
}
