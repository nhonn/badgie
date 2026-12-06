import { App } from 'app-device'
import type { Card, CardPatch } from '../types/card'
import { storage } from '../utils/storage'
import { applyCardPatch, createCardRecord, migrateCard } from './card-model'
import { createStore, persist, useStore } from './create-store'

export interface CardsData {
  order: string[]
  byId: Record<string, Card>
}

export interface CardsActions {
  createCard: () => string
  updateCard: (id: string, patch: CardPatch) => void
  deleteCard: (id: string) => void
}

export interface CardsState extends CardsData, CardsActions {}

export const cardsStore = createStore<CardsData>({ order: [], byId: {} })

persist(cardsStore, storage, {
  name: 'cards',
  // Cards saved before the info/style/lanyard model are upgraded once, on load.
  fromStored: (stored) => {
    const data = stored as CardsData
    const byId = data.byId ?? {}
    if (!Object.values(byId).some((card) => !('info' in card))) return { order: data.order ?? [], byId }
    return {
      order: data.order ?? [],
      byId: Object.fromEntries(Object.entries(byId).map(([id, card]) => [id, migrateCard(card)])),
    }
  },
})

const setCard = (id: string, card: Card): void => {
  cardsStore.set((data) => ({ ...data, byId: { ...data.byId, [id]: card } }))
}

export const cardsActions: CardsActions = {
  createCard: () => {
    const id = App.randomUUID()

    const card = createCardRecord(id, Date.now())
    cardsStore.set((data) => ({ order: [...data.order, id], byId: { ...data.byId, [id]: card } }))
    return id
  },
  updateCard: (id, patch) => {
    const card = cardsStore.get().byId[id]
    if (!card) {
      return
    }

    setCard(id, applyCardPatch(card, patch, Date.now()))
  },
  deleteCard: (id) => {
    if (!cardsStore.get().byId[id]) {
      return
    }

    cardsStore.set((data) => {
      const { [id]: _removed, ...byId } = data.byId
      return { order: data.order.filter((value) => value !== id), byId }
    })
  },
}

let cachedData: CardsData | null = null
let cachedState: CardsState | null = null

/** Data and actions in one object, rebuilt only when the data changes. */
const getCardsState = (): CardsState => {
  const data = cardsStore.get()
  if (data !== cachedData || !cachedState) {
    cachedData = data
    cachedState = { ...data, ...cardsActions }
  }
  return cachedState
}

const identity = (state: CardsState) => state

type CardsStoreHook = {
  (): CardsState
  <T>(selector: (state: CardsState) => T): T
  getState: () => CardsState
}

export const useCardsStore = Object.assign(
  function useCardsStore<T = CardsState>(selector?: (state: CardsState) => T) {
    return useStore(cardsStore, () => (selector ?? identity)(getCardsState()) as T)
  },
  { getState: getCardsState },
) as CardsStoreHook

export function useCard(id: string): Card | undefined {
  return useStore(cardsStore, (data) => data.byId[id])
}
