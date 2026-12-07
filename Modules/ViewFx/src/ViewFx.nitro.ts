import { Android, iOS, type HybridObject } from 'nitro-core'
import type { TextInput, View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/NativeViewFx'

export type FontWeightName = 'light' | 'regular' | 'medium' | 'semibold' | 'bold'
export type InputTextAlign = 'left' | 'center' | 'right'
export type InputKeyboardType = 'default' | 'url'
export type InputAutoCapitalize = 'none' | 'sentences'

/** Colors are 0xRRGGBBAA numbers. */
export interface TextInputStyle {
  fontSize?: number
  fontWeight?: FontWeightName
  color?: number
  placeholderColor?: number
  selectionColor?: number
  textAlign?: InputTextAlign
  keyboardType?: InputKeyboardType
  autoCapitalize?: InputAutoCapitalize
  autoCorrect?: boolean
}

/** Colors are 0xRRGGBBAA numbers. `dark` pins the bar's light/dark appearance to the app theme. */
export interface TabBarStyle {
  backgroundColor: number
  tintColor: number
  inactiveTintColor: number
  dark: boolean
}

@iOS({ language: 'swift', implementation: { className: 'HybridNativeViewFx' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridNativeViewFx' } })
export declare class NativeViewFx extends HybridObject {
  /** 16 numbers, column-major, as React Native's `transform: [{ matrix }]`. Translations in points. */
  static setTransform(view: View, matrix: number[]): void
  static resetTransform(view: View): void
  static setZIndex(view: View, zIndex: number): void
  /** System font weight of a Text or TextInput; the size is kept. */
  static setFontWeight(view: View, weight: FontWeightName): void
  static styleTextInput(input: TextInput, style: TextInputStyle): void
  static styleTabBar(style: TabBarStyle): void
}
