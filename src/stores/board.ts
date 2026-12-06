import type { Placement } from '../types/board'
import { storage } from '../utils/storage'
import { placeCard, scatterLayout, tidyLayout } from './board-layout'
import { cardsStore } from './cards'
import { createStore, persist, useStore } from './create-store'

export interface BoardData {
  /** Where each card lies on the collection table, by card id. */
  placements: Record<string, Placement>
}

export interface BoardActions {
  /** Gives every card in `order` a place and forgets the places of deleted cards. */
  sync: (order: string[]) => void
  /** Puts a card down, on top of the others. Returns the stored placement. */
  move: (id: string, x: number, y: number, rotate: number) => Placement
  tidy: (order: string[]) => void
  scatter: (order: string[]) => void
}

export const boardStore = createStore<BoardData>({ placements: {} })

persist(boardStore, storage, { name: 'board' })

const setPlacements = (placements: Record<string, Placement>) => boardStore.set({ placements })

export const boardActions: BoardActions = {
  sync: (order) => {
    const current = boardStore.get().placements
    const next: Record<string, Placement> = {}
    for (const id of order) {
      const placement = current[id]
      if (placement) {
        next[id] = placement
      }
    }

    let changed = Object.keys(next).length !== Object.keys(current).length
    for (const id of order) {
      if (!next[id]) {
        next[id] = placeCard(Object.values(next))
        changed = true
      }
    }

    if (changed) {
      setPlacements(next)
    }
  },
  move: (id, x, y, rotate) => {
    const placements = boardStore.get().placements
    const top = Object.values(placements).reduce((highest, other) => Math.max(highest, other.z), 0)
    const placement: Placement = { x, y, rotate, z: top + 1 }
    setPlacements({ ...placements, [id]: placement })
    return placement
  },
  tidy: (order) => setPlacements(tidyLayout(order)),
  scatter: (order) => setPlacements(scatterLayout(order)),
}

// Cards made or deleted anywhere in the app reach the table. Both stores loaded synchronously above.
let lastOrder = cardsStore.get().order
boardActions.sync(lastOrder)
cardsStore.subscribe(() => {
  const order = cardsStore.get().order
  if (order === lastOrder) return
  lastOrder = order
  boardActions.sync(order)
})

export function usePlacement(id: string): Placement | undefined {
  return useStore(boardStore, (data) => data.placements[id])
}
