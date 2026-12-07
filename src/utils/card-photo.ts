import { Files } from 'app-device'

import { forgetFileImage } from './image-loaders'
import { logger } from './logger'

const FILE_PREFIX = 'file://'

/** Stored card image values are `file://` URIs of files in this directory. */
const cardsDirectory = () => `${Files.documentsDirectory}/cards`
const cardsDirectoryUri = () => `${FILE_PREFIX}${cardsDirectory()}/`

const pathOf = (uri: string) => (uri.startsWith(FILE_PREFIX) ? uri.slice(FILE_PREFIX.length) : uri)

function ensureCardsDirectory(): string | null {
  try {
    const directory = cardsDirectory()
    if (!Files.exists(directory)) {
      Files.makeDirectory(directory)
    }
    return directory
  } catch (error) {
    logger.error('Failed to prepare card photo directory:', error)
    return null
  }
}

export type CardImageName = 'photo' | 'background'

export async function persistCardPhoto(
  cardId: string,
  sourceUri: string,
  name: CardImageName = 'photo',
): Promise<string | null> {
  const directory = ensureCardsDirectory()
  if (!directory) {
    return null
  }

  // Unique per pick: a fixed path would be overwritten and then deleted as the "previous" file.
  const destination = `${directory}/${cardId}-${name}-${Date.now()}.jpg`

  try {
    await Files.copy(pathOf(sourceUri), destination)
    return `${FILE_PREFIX}${destination}`
  } catch (error) {
    logger.error('Failed to persist card photo:', error)
    return null
  }
}

export async function deleteCardPhoto(uri: string | null): Promise<void> {
  if (!uri || !uri.startsWith(cardsDirectoryUri())) {
    return
  }

  try {
    Files.remove(pathOf(uri))
    forgetFileImage(uri)
  } catch (error) {
    logger.error('Failed to delete card photo:', error)
  }
}
