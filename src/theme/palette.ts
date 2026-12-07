import type { ColorScheme } from './types'

type Flatten<S> = {
  [Group in keyof S & string]: { [Key in keyof S[Group] & string]: `${Group}${Capitalize<Key>}` }[keyof S[Group] &
    string]
}[keyof S & string]

/** Theme colors by the flat names the source app used as classes: `backgroundPrimary`, `canvasText`, … */
export type ColorKey = Flatten<ColorScheme>

export type Palette = Record<ColorKey, string>

/** `{ background: { primary } }` becomes `{ backgroundPrimary }`, as `tamagui.config.ts` did. */
export function flattenColors(scheme: ColorScheme): Palette {
  const flat: Record<string, string> = {}
  for (const [group, values] of Object.entries(scheme)) {
    for (const [key, value] of Object.entries(values as Record<string, string>)) {
      flat[`${group}${key.charAt(0).toUpperCase()}${key.slice(1)}`] = value
    }
  }
  return flat as Palette
}
