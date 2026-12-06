import { CommonActions, createNavigationContainerRef } from '@react-navigation/core'

import { closeAllOverlays } from './overlays'
import type { RootParamList } from './routes'

export const navigationRef = createNavigationContainerRef<RootParamList>()

/** Navigates once the container is ready; links can arrive before the first render finishes. */
export function navigateRoot<Name extends keyof RootParamList>(
  ...args: undefined extends RootParamList[Name]
    ? [name: Name, params?: RootParamList[Name]]
    : [name: Name, params: RootParamList[Name]]
): void {
  const go = () => navigationRef.dispatch(CommonActions.navigate({ name: args[0], params: args[1] }))
  if (navigationRef.isReady()) go()
  else pending.push(go)
}

const pending: (() => void)[] = []

/** Runs navigations requested before the container was ready. */
export function flushPendingNavigation(): void {
  for (const go of pending.splice(0)) go()
}

/** expo-router's `replace('/')`: closes every card overlay and returns to the tabs. */
export function goHome(): void {
  closeAllOverlays()
  if (navigationRef.isReady()) navigationRef.dispatch(CommonActions.navigate({ name: 'Tabs' }))
}
