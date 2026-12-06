import { useTheme } from '../theme/hooks/useTheme'
import type { ColorScheme } from '../theme/types'

type Flatten<S> = {
  [Group in keyof S & string]: { [Key in keyof S[Group] & string]: `${Group}${Capitalize<Key>}` }[keyof S[Group] &
    string]
}[keyof S & string]

/** Theme colors by the flat names the source app used as classes: `backgroundPrimary`, `canvasText`, … */
export type ColorKey = Flatten<ColorScheme>

export type Colors = Record<ColorKey, string>

const flattened = new WeakMap<ColorScheme, Colors>()

/** `{ background: { primary } }` becomes `{ backgroundPrimary }`, as `tamagui.config.ts` did. */
export function flattenColors(scheme: ColorScheme): Colors {
  let colors = flattened.get(scheme)
  if (!colors) {
    const flat: Record<string, string> = {}
    for (const [group, values] of Object.entries(scheme)) {
      for (const [key, value] of Object.entries(values as Record<string, string>)) {
        flat[`${group}${key.charAt(0).toUpperCase()}${key.slice(1)}`] = value
      }
    }
    colors = flat as Colors
    flattened.set(scheme, colors)
  }
  return colors
}

export function useColors(): Colors {
  return flattenColors(useTheme().theme.colors)
}
