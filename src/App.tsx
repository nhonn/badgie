import { useEffect } from 'react'
import { NavigationContainer } from 'nitro-ui-navigation'
import { View } from 'nitro-ui-renderer'

import { ErrorBoundary } from './components/common/error-boundary'
import { ToastHost } from './components/common/toast'
import { startLinking } from './navigation/linking'
import { OverlayHost } from './navigation/OverlayHost'
import { flushPendingNavigation, navigationRef } from './navigation/root'
import { RootNavigator } from './navigation/RootNavigator'
import { trackScreen } from './screenTracking'
import { useSystemThemeTracking } from './theme'

const rootLayout = { flex: 1 } as const

const onRouteChange = () => trackScreen(navigationRef.getCurrentRoute()?.name)

const onReady = () => {
  flushPendingNavigation()
  onRouteChange()
}

export function App() {
  useSystemThemeTracking()
  useEffect(startLinking, [])

  return (
    <ErrorBoundary>
      <View layout={rootLayout}>
        <NavigationContainer onReady={onReady} onStateChange={onRouteChange} ref={navigationRef}>
          <RootNavigator />
        </NavigationContainer>
        <OverlayHost />
        <ToastHost />
      </View>
    </ErrorBoundary>
  )
}
