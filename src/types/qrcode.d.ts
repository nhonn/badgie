// The package's `main` pulls in Node built-ins for its file and terminal renderers; the core encoder has none.
declare module 'qrcode/lib/core/qrcode' {
  export interface QRCodeModules {
    size: number
    data: Uint8Array
  }
  export function create(
    text: string,
    options?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' },
  ): {
    modules: QRCodeModules
  }
}
