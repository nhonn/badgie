import { create } from 'qrcode/lib/core/qrcode'

export interface QrModules {
  size: number
  dark: (x: number, y: number) => boolean
}

export function qrModules(value: string): QrModules {
  const code = create(value.length > 0 ? value : ' ', { errorCorrectionLevel: 'M' })
  const size = code.modules.size
  const data = code.modules.data

  return {
    size,
    dark: (x, y) => {
      if (x < 0 || y < 0 || x >= size || y >= size) {
        return false
      }
      return Boolean(data[y * size + x])
    },
  }
}
