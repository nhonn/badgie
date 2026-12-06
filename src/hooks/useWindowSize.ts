import { useMemo, useSyncExternalStore } from 'react'
import { useRootContext } from 'nitro-ui-renderer'

export interface WindowSize {
  width: number
  height: number
}

/** The root view's size in points, as `useWindowDimensions`. The object keeps its identity while unchanged. */
export function useWindowSize(): WindowSize {
  const controller = useRootContext()
  const store = useMemo(() => {
    const frame = controller.view.getFrame()
    let current: WindowSize = { width: frame.width, height: frame.height }
    return {
      getSnapshot: () => current,
      subscribe: (onChange: () => void) => {
        const subscription = controller.addOnSizeChangedListener((size) => {
          if (size.width === current.width && size.height === current.height) return
          current = { width: size.width, height: size.height }
          onChange()
        })
        return subscription.remove
      },
    }
  }, [controller])
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
