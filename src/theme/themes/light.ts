/**
 * Light Theme Definition
 * Color scheme for light mode
 */

import { Brand, CanvasColors, Colors } from '../constants/colors'
import { Opacity } from '../constants/opacity'
import type { ColorScheme } from '../types'

// Grays are Brand.ink blended over Brand.lavender; surfaces are lighter tints of the lavender.
export const lightColorScheme: ColorScheme = {
  background: {
    primary: Brand.lavender,
    secondary: '#EADFF7',
    tertiary: '#F1E9FA',
    inverse: Brand.ink,
  },
  surface: {
    primary: '#F1E9FA',
    secondary: '#EADFF7',
    tertiary: '#D6C5EB',
    elevated: '#F7F2FC',
    overlay: `${Colors.black}${Math.round(Opacity[50] * 255)
      .toString(16)
      .padStart(2, '0')}`,
  },
  text: {
    primary: Brand.ink,
    secondary: '#4C4751',
    tertiary: '#615B68',
    inverse: Brand.lavender,
    // Lime has almost no contrast on lavender, so accent-colored text and icons are ink here.
    accent: Brand.ink,
    disabled: '#968DA2',
    placeholder: '#81798B',
  },
  border: {
    primary: '#CDBEDF',
    secondary: '#B9AACC',
    focus: Brand.ink,
    error: Colors.error[500],
    success: Colors.success[500],
    warning: Colors.warning[500],
    chrome: '#0C0C0C14',
  },
  interactive: {
    primary: Brand.lime,
    primaryHover: '#E5FD94',
    primaryPressed: '#C9EC55',
    onPrimary: Brand.ink,
    secondary: '#EADFF7',
    secondaryHover: '#D6C5EB',
    secondaryPressed: '#CDBEDF',
    disabled: '#EADFF7',
  },
  semantic: {
    success: Colors.success[600],
    successBackground: Colors.success[50],
    successBorder: Colors.success[200],
    error: Colors.error[600],
    errorBackground: Colors.error[50],
    errorBorder: Colors.error[200],
    warning: Colors.warning[600],
    warningBackground: Colors.warning[50],
    warningBorder: Colors.warning[200],
    info: Colors.info[600],
    infoBackground: Colors.info[50],
    infoBorder: Colors.info[200],
  },
  status: {
    online: Colors.success[500],
    offline: '#968DA2',
    away: Colors.warning[500],
    busy: Colors.error[500],
  },
  canvas: CanvasColors,
}
