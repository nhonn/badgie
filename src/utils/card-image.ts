import { createElement } from 'react'
import { TgfxImage, loadImage, renderToImage } from 'nitro-ui-tgfx'

// The photo spans the full card width.
export const PHOTO_MAX_SIDE = 768
// The background is only ever seen blurred or tinted behind the card.
export const BACKGROUND_MAX_SIDE = 768

// Decodes a card image and keeps only a copy no larger than it is ever drawn, so a 12 MP
// camera photo does not stay in memory at full resolution.
export async function loadCardImage(uri: string | null, maxSide: number): Promise<TgfxImage | null> {
  if (!uri) {
    return null
  }

  let image: TgfxImage
  try {
    image = await loadImage(uri)
  } catch {
    return null
  }

  const scale = maxSide / Math.max(image.width, image.height)
  if (scale >= 1) {
    return image
  }

  const width = Math.max(1, Math.round(image.width * scale))
  const height = Math.max(1, Math.round(image.height * scale))
  try {
    // Drawn afresh rather than `image.scaled()`, which keeps the full decode alive behind it.
    const scaled = await renderToImage(createElement(TgfxImage, { image, fit: 'fill', x: 0, y: 0, width, height }), {
      width,
      height,
    })
    image.dispose()
    return scaled
  } catch {
    return image
  }
}
