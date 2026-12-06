import { useEffect, useState } from 'react'
import type { TgfxImage } from 'nitro-ui-tgfx'

import { loadCardImage } from '../utils/card-image'

export function useCardImage(uri: string | null, maxSide: number): TgfxImage | null {
  const [loaded, setLoaded] = useState<{ uri: string | null; image: TgfxImage | null }>({ uri: null, image: null })

  useEffect(() => {
    let active = true
    let image: TgfxImage | null = null

    void loadCardImage(uri, maxSide).then((next) => {
      if (!active) {
        next?.dispose()
        return
      }
      image = next
      setLoaded({ uri, image: next })
    })

    return () => {
      active = false
      image?.dispose()
    }
  }, [uri, maxSide])

  // A stale image is disposed by the cleanup above, so never draw one for a previous uri.
  return loaded.uri === uri ? loaded.image : null
}
