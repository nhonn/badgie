import { useEffect } from 'react'
import { NavigationContainer } from 'nitro-ui-navigation'
import { StyleSheet, View } from 'unistyles'

import { ErrorBoundary } from './components/common/error-boundary'
import { ToastHost } from './components/common/toast'
import { startLinking } from './navigation/linking'
import { OverlayHost } from './navigation/OverlayHost'
import { flushPendingNavigation, navigationRef } from './navigation/root'
import { RootNavigator } from './navigation/RootNavigator'
import { trackScreen } from './screenTracking'
import { applyNativeColorScheme } from './theme'

const onRouteChange = () => trackScreen(navigationRef.getCurrentRoute()?.name)

const onReady = () => {
  flushPendingNavigation()
  onRouteChange()
}

export function App() {
  // UIKit may only take the scheme once the window is visible.
  useEffect(applyNativeColorScheme, [])
  useEffect(startLinking, [])

  return (
    <ErrorBoundary>
      <View style={styles.root}>
        <NavigationContainer onReady={onReady} onStateChange={onRouteChange} ref={navigationRef}>
          <RootNavigator />
        </NavigationContainer>
        <OverlayHost />
        <ToastHost />
      </View>
    </ErrorBoundary>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
})
