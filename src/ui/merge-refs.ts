import type { RefCallback, RefObject } from 'react'

type AnyRef<T> = RefCallback<T> | ((instance: T | null) => (() => void) | void) | RefObject<T | null> | null | undefined

/** One ref callback for several refs, honouring React 19 ref cleanups. */
export function mergeRefs<T>(...refs: AnyRef<T>[]): (instance: T | null) => () => void {
  return (instance) => {
    const cleanups = refs.map((ref) => {
      if (!ref) return undefined
      if (typeof ref === 'function') {
        const cleanup = ref(instance)
        return typeof cleanup === 'function' ? cleanup : () => ref(null)
      }
      ref.current = instance
      return () => {
        ref.current = null
      }
    })
    return () => {
      for (const cleanup of cleanups) cleanup?.()
    }
  }
}
