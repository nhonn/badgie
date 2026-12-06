import type { CardStyleId, LanyardColorId } from '../../types/card'

export interface CardStylePreset {
  colors: [string, string]
  text: string
  glass: boolean
  /** The metal of the card's foil stamp. */
  foil: string
}

const SILVER = '#DDE2EA'
const GOLD = '#E3BE62'
const ROSE_GOLD = '#F2BCAA'

export const CARD_STYLE_PRESETS: Record<CardStyleId, CardStylePreset> = {
  glass: { colors: ['#2A2F3A', '#14171D'], text: '#FFFFFF', glass: true, foil: SILVER },
  paper: { colors: ['#F7F5F0', '#ECE8DF'], text: '#1C1C1E', glass: false, foil: GOLD },
  midnight: { colors: ['#141A2A', '#0B0F1A'], text: '#FFFFFF', glass: false, foil: SILVER },
  moss: { colors: ['#5E7A3A', '#2F4A22'], text: '#FFFFFF', glass: false, foil: GOLD },
  dusk: { colors: ['#F2994A', '#C2417A'], text: '#FFFFFF', glass: false, foil: ROSE_GOLD },
  sky: { colors: ['#7DB7F0', '#3D6FD9'], text: '#FFFFFF', glass: false, foil: SILVER },
}

export const LANYARD_PALETTES: Record<LanyardColorId, { strap: string; text: string }> = {
  copper: { strap: '#C8793A', text: '#FFFFFF' },
  ink: { strap: '#15171C', text: '#FFFFFF' },
  cloud: { strap: '#ECEEF2', text: '#15171C' },
  ocean: { strap: '#2F6FDE', text: '#FFFFFF' },
  berry: { strap: '#D6336C', text: '#FFFFFF' },
  moss: { strap: '#4F7A3A', text: '#FFFFFF' },
}

/** Ink of the QR modules, on the white plate. */
export const CARD_QR_INK = '#111827'
/** Dark slot that holds the lanyard strap. */
export const CARD_PANEL_INK = '#111318'
/** Empty photo area of the flat thumbnail: white at 8%. */
export const CARD_PHOTO_PLACEHOLDER = '#FFFFFF14'
