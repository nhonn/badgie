import { App } from 'app-device'

import { navigateRoot } from './root'

const SHARE_LINK = /^badgie:\/\/c\/([^/?#]+)/

function open(url: string): void {
  // The bare scheme just brings the app forward.
  if (/^badgie:\/*$/.test(url)) return
  const match = SHARE_LINK.exec(url)
  if (match?.[1]) navigateRoot('SharedCard', { shareId: decodeURIComponent(match[1]) })
  else navigateRoot('NotFound')
}

/** `badgie://c/<shareId>` opens a shared card; any other link lands on Not found, as expo-router's `+not-found`. */
export function startLinking(): () => void {
  const initial = App.takeInitialURL()
  if (initial) open(initial)
  return App.addURLListener(open)
}
