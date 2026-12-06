export const CARD_STYLES = ['glass', 'paper', 'midnight', 'moss', 'dusk', 'sky'] as const
export type CardStyleId = (typeof CARD_STYLES)[number]

export const LANYARD_COLORS = ['copper', 'ink', 'cloud', 'ocean', 'berry', 'moss'] as const
export type LanyardColorId = (typeof LANYARD_COLORS)[number]

export interface CardInfo {
  name: string
  title: string
  link: string
  photoUri: string | null
}

export interface CardStyle {
  preset: CardStyleId
  foil: boolean
  backgroundUri: string | null
}

export interface CardLanyard {
  color: LanyardColorId
  text: string
}

export interface Card {
  id: string
  info: CardInfo
  style: CardStyle
  lanyard: CardLanyard | null
  createdAt: number
  updatedAt: number
}

export interface CardPatch {
  info?: Partial<CardInfo>
  style?: Partial<CardStyle>
  lanyard?: Partial<CardLanyard> | null // null removes the lanyard
}
