import { useMemo } from 'react'
import { Platform } from 'nitro-ui-core'
import { TapGestureRecognizer, View } from 'nitro-ui-renderer'

import { CardEditorScreen } from '../screens/card-editor'
import { ShowCardScreen } from '../screens/show-card'
import { useStore } from '../stores/create-store'
import { OverlayEntryContext, overlayStore } from './overlays'

const fillLayout = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const

/** Draws the open card overlays over the navigator, newest on top. */
export function OverlayHost() {
  const entries = useStore(overlayStore, (state) => state)
  // Android passes touches through views without a handler; a recognizer makes the overlay take the touches it
  // covers, so none reach the screens underneath. UIKit views already do.
  const blockers = useMemo(() => (Platform.OS === 'android' ? [new TapGestureRecognizer()] : undefined), [])

  return (
    <>
      {entries.map((entry) => (
        <View gestureRecognizers={blockers} key={entry.key} layout={fillLayout}>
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
