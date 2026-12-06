/**
 * Dark Theme Definition
 * Color scheme for dark mode
 */

import { Brand, CanvasColors, Colors } from '../constants/colors'
import { Opacity } from '../constants/opacity'
import type { ColorScheme } from '../types'

// Grays are Brand.lavender blended over Brand.ink, so neutrals share the palette's hue.
export const darkColorScheme: ColorScheme = {
  background: {
    primary: Brand.ink,
    secondary: '#141416',
    tertiary: '#1C1B20',
    inverse: Brand.lavender,
  },
  surface: {
    primary: '#141416',
    secondary: '#1C1B20',
    tertiary: '#26242B',
    elevated: '#1C1B20',
    overlay: `${Colors.black}${Math.round(Opacity[70] * 255)
      .toString(16)
      .padStart(2, '0')}`,
  },
  text: {
    primary: Brand.lavender,
    secondary: '#A197AE',
    tertiary: '#81798B',
    inverse: Brand.ink,
    accent: Brand.lime,
    disabled: '#4C4751',
    placeholder: '#615A68',
  },
  border: {
    primary: '#26242B',
    secondary: '#35323B',
    focus: Brand.lime,
    error: Colors.error[400],
    success: Colors.success[400],
    warning: Colors.warning[400],
    chrome: '#E1D2F324',
  },
  interactive: {
    primary: Brand.lime,
    primaryHover: '#E5FD94',
    primaryPressed: '#C9EC55',
    onPrimary: Brand.ink,
    secondary: '#1C1B20',
    secondaryHover: '#26242B',
    secondaryPressed: '#35323B',
    disabled: '#1C1B20',
  },
  semantic: {
    success: Colors.success[400],
    successBackground: Colors.success[950],
    successBorder: Colors.success[800],
    error: Colors.error[400],
    errorBackground: Colors.error[950],
    errorBorder: Colors.error[800],
    warning: Colors.warning[400],
    warningBackground: Colors.warning[950],
    warningBorder: Colors.warning[800],
    info: Colors.info[400],
    infoBackground: Colors.info[950],
    infoBorder: Colors.info[800],
  },
  status: {
    online: Colors.success[400],
    offline: '#615A68',
    away: Colors.warning[400],
    busy: Colors.error[400],
  },
  canvas: CanvasColors,
}
