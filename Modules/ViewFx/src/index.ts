import { createElement, type ReactElement, type Ref } from 'react'
import { Platform } from 'nitro-ui-core'
import {
  processColor,
  registerView,
  viewPropsSetters,
  type ColorValue,
  type LayoutLength,
  type SharedViewProps,
  type TextInputRef,
  type ViewSpec,
} from 'nitro-ui-renderer'
import { SpinnerView, SwitchView } from './Controls.nitro'
import { NativeViewFx, type FontWeightName, type TextInputStyle } from './ViewFx.nitro'

export { PinchTracker, TouchTracker } from './Touch.nitro'
export type { PinchEvent, TouchEvent, TouchPhase } from './Touch.nitro'
export type { FontWeightName, InputAutoCapitalize, InputKeyboardType, InputTextAlign } from './ViewFx.nitro'

/** {@linkcode TextInputStyle} with CSS colors. */
export type TextInputStyleOptions = Omit<TextInputStyle, 'color' | 'placeholderColor' | 'selectionColor'> & {
  color?: ColorValue
  placeholderColor?: ColorValue
  selectionColor?: ColorValue
}

const color = (value: ColorValue | undefined) => (value === undefined ? undefined : processColor(value))

/** View effects the renderer has no props for. */
export const ViewFx = {
  /** 16 numbers, column-major, as React Native's `transform: [{ matrix }]`. */
  setTransform(view: ViewSpec, matrix: readonly number[]): void {
    NativeViewFx.setTransform(view, matrix as number[])
  },
  resetTransform(view: ViewSpec): void {
    NativeViewFx.resetTransform(view)
  },
  /** Stacking order among siblings. */
  setZIndex(view: ViewSpec, zIndex: number): void {
    NativeViewFx.setZIndex(view, zIndex)
  },
  /** System font weight of a Text or TextInput; call after every render that may reset the font. */
  setFontWeight(view: ViewSpec, weight: FontWeightName): void {
    NativeViewFx.setFontWeight(view, weight)
  },
  styleTextInput(input: TextInputRef, style: TextInputStyleOptions): void {
    NativeViewFx.styleTextInput(input, {
      ...style,
      color: color(style.color),
      placeholderColor: color(style.placeholderColor),
      selectionColor: color(style.selectionColor),
    })
  },
  styleTabBar(style: { backgroundColor: ColorValue; tintColor: ColorValue; inactiveTintColor: ColorValue; dark: boolean }): void {
    NativeViewFx.styleTabBar({
      backgroundColor: processColor(style.backgroundColor),
      tintColor: processColor(style.tintColor),
      inactiveTintColor: processColor(style.inactiveTintColor),
      dark: style.dark,
    })
  },
}

type HostSwitchProps = Omit<SharedViewProps, 'children'> & {
  value: boolean
  disabled?: boolean
  tintColor?: ColorValue
  onValueChange?: (value: boolean) => void
}

type HostSpinnerProps = Omit<SharedViewProps, 'children'> & {
  color?: ColorValue
  large: boolean
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    AppSwitchView: { view: SwitchView; props: HostSwitchProps }
    AppSpinnerView: { view: SpinnerView; props: HostSpinnerProps }
  }
}

const HostSwitch = registerView('AppSwitchView', () => new SwitchView(), {
  ...viewPropsSetters,
  value: (view, value) => {
    if (view.value !== value) view.value = value
  },
  disabled: (view, disabled) => {
    view.isEnabled = disabled !== true
  },
  tintColor: (view, tint) => {
    view.onTintColor = color(tint)
  },
  onValueChange: (view, callback) => {
    view.onValueChange = callback
  },
})

const HostSpinner = registerView('AppSpinnerView', () => new SpinnerView(), {
  ...viewPropsSetters,
  color: (view, value) => {
    view.color = color(value)
  },
  large: (view, large) => {
    view.large = large
  },
})

type Layout = SharedViewProps['layout']

const switchSize: { width: LayoutLength; height: LayoutLength } = Platform.select({
  ios: { width: 51, height: 31 },
  android: { width: 52, height: 32 },
})

export interface SwitchProps {
  value: boolean
  onValueChange: (value: boolean) => void
  disabled?: boolean
  /** Track color while on. */
  tintColor?: ColorValue
  layout?: Layout
  ref?: Ref<SwitchView>
}

/** Native UISwitch / Material switch. */
export function Switch({ value, onValueChange, disabled, tintColor, layout, ref }: SwitchProps): ReactElement {
  return createElement(HostSwitch, {
    ref,
    value,
    onValueChange,
    disabled,
    tintColor,
    layout: { ...switchSize, ...layout },
  })
}

export interface SpinnerProps {
  color?: ColorValue
  size?: 'small' | 'large'
  layout?: Layout
}

/** Native activity indicator. */
export function Spinner({ color: tint, size = 'small', layout }: SpinnerProps): ReactElement {
  const side = size === 'large' ? 36 : 20
  return createElement(HostSpinner, {
    color: tint,
    large: size === 'large',
    layout: { width: side, height: side, ...layout },
  })
}
