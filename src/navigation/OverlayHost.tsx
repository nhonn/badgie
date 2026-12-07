import { useMemo } from 'react'
import { Platform } from 'nitro-ui-core'
import { TapGestureRecognizer } from 'nitro-ui-renderer'
import { StyleSheet, View } from 'unistyles'

import { CardEditorScreen } from '../screens/card-editor'
import { ShowCardScreen } from '../screens/show-card'
import { useStore } from '../stores/create-store'
import { OverlayEntryContext, overlayStore } from './overlays'

/** Draws the open card overlays over the navigator, newest on top. */
export function OverlayHost() {
  const entries = useStore(overlayStore, (state) => state)
  // Android passes touches through views without a handler; a recognizer makes the overlay take the touches it
  // covers, so none reach the screens underneath. UIKit views already do.
  const blockers = useMemo(() => (Platform.OS === 'android' ? [new TapGestureRecognizer()] : undefined), [])

  return (
    <>
      {entries.map((entry) => (
        <View gestureRecognizers={blockers} key={entry.key} style={StyleSheet.absoluteFill}>
          <OverlayEntryContext.Provider value={entry.key}>
            {entry.kind === 'show' ? (
              <ShowCardScreen cardId={entry.cardId} />
            ) : (
              <CardEditorScreen cardId={entry.cardId} />
            )}
          </OverlayEntryContext.Provider>
        </View>
      ))}
    </>
  )
}
