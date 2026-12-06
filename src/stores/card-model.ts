import type { Card, CardLanyard, CardPatch } from '../types/card'

export const DEFAULT_LANYARD: CardLanyard = { color: 'copper', text: '' }

// The shape cards were saved in before the info/style/lanyard model.
interface LegacyCard {
  id: string
  fields?: { name?: string; role?: string }
  photoUri?: string | null
  backgroundUri?: string | null
  effects?: string[]
  code?: { type?: string; value?: string }
  createdAt: number
  updatedAt: number
}

export function createCardRecord(id: string, now: number): Card {
  return {
    id,
    info: { name: '', title: '', link: '', photoUri: null },
    style: { preset: 'glass', foil: false, backgroundUri: null },
    lanyard: { ...DEFAULT_LANYARD },
    createdAt: now,
    updatedAt: now,
  }
}

export function applyCardPatch(card: Card, patch: CardPatch, now: number): Card {
  let lanyard = card.lanyard
  if (patch.lanyard === null) {
    lanyard = null
  } else if (patch.lanyard) {
    lanyard = { ...(card.lanyard ?? DEFAULT_LANYARD), ...patch.lanyard }
  }

  return {
    ...card,
    info: patch.info ? { ...card.info, ...patch.info } : card.info,
    style: patch.style ? { ...card.style, ...patch.style } : card.style,
    lanyard,
    updatedAt: now,
  }
}

export function migrateCard(stored: Card | LegacyCard): Card {
  if ('info' in stored) {
    return stored
  }

  const { fields, code } = stored
  return {
    id: stored.id,
    info: {
      name: fields?.name ?? '',
      title: fields?.role ?? '',
      link: code?.type === 'qr' ? (code.value ?? '') : '',
      photoUri: stored.photoUri ?? null,
    },
    style: {
      preset: 'glass',
      foil: stored.effects?.includes('foil') ?? false,
      backgroundUri: stored.backgroundUri ?? null,
    },
    lanyard: null,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
  }
}
