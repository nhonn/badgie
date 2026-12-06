import type { SharedViewProps } from 'nitro-ui-renderer'

/** NitroUI does not export its layout prop type; derive it from the view props. */
export type Layout = NonNullable<SharedViewProps['layout']>

// Style composition in a fixed order: base → variant → state → caller override.
// Later parts win. Results are memoized per object pair, so composing the same
// precomputed parts returns the same object and the renderer skips the prop diff.

type Part<T> = T | undefined | null | false

const pairs = new WeakMap<object, WeakMap<object, object>>()

function mergePair<T extends object>(a: T, b: T): T {
  let byB = pairs.get(a)
  if (byB === undefined) {
    byB = new WeakMap()
    pairs.set(a, byB)
  }
  let merged = byB.get(b) as T | undefined
  if (merged === undefined) {
    merged = { ...a, ...b }
    byB.set(b, merged)
  }
  return merged
}

export function compose<T extends object>(...parts: Part<T>[]): T | undefined {
  let result: T | undefined
  for (const part of parts) {
    if (!part) continue
    result = result === undefined ? part : mergePair(result, part)
  }
  return result
}
