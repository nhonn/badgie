import { ErrorReporting } from 'app-errorreporting'

// Set in .env (see .env.example). Error reporting stays disabled while the key is missing.
const apiKey = process.env.NITRO_PUBLIC_BUGSNAG_API_KEY

export function startErrorReporting() {
  if (apiKey) ErrorReporting.start(apiKey)
}

/** Records a navigation breadcrumb and labels later events with the screen. */
export function recordScreenChange(from: string | undefined, to: string) {
  ErrorReporting.leaveBreadcrumb(`Navigated to ${to}`, 'navigation', from === undefined ? { to } : { from, to })
  ErrorReporting.setContext(to)
}
