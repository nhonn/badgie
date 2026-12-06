import { ImageFactory, ImageLoader } from 'nitro-ui-renderer/hybrids'

const FILE_PREFIX = 'file://'

const loaders = new Map<string, ImageLoader>()

/**
 * One `ImageLoader` per URI, for the renderer's `Image`: `file://` paths load from disk, anything else is fetched.
 * expo-image's `source={{ uri }}`.
 */
export function fileImage(uri: string): ImageLoader {
  let loader = loaders.get(uri)
  if (!loader) {
    loader = uri.startsWith(FILE_PREFIX)
      ? new ImageLoader(() => ImageFactory.loadFromFileAsync(decodeURI(uri.slice(FILE_PREFIX.length))))
      : new ImageLoader(async () => {
          const response = await fetch(uri)
          if (!response.ok) throw new Error(`Image request failed with ${response.status}: ${uri}`)
          return response.arrayBuffer()
        })
    loaders.set(uri, loader)
  }
  return loader
}

/** Drops the cached loader of a deleted file. */
export function forgetFileImage(uri: string): void {
  loaders.delete(uri)
}
