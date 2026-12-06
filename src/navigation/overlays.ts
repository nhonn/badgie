import { createContext, useContext, useEffect, useRef } from 'react'

import { createStore, useStore } from '../stores/create-store'

/** The show and editor screens, drawn over the navigator in the same window (`transparentModal`, no animation). */
export type OverlayKind = 'show' | 'editor'

export interface OverlayEntry {
  kind: OverlayKind
  cardId: string
  key: number
}

export const overlayStore = createStore<OverlayEntry[]>([])
let nextKey = 0

const open = (kind: OverlayKind, cardId: string) =>
  overlayStore.set((entries) => [...entries, { kind, cardId, key: ++nextKey }])

/** `navigate('/show/[cardId]')`. */
export const openShow = (cardId: string) => open('show', cardId)
/** `navigate('/card/[cardId]')`. */
export const openEditor = (cardId: string) => open('editor', cardId)
/** `router.back()` from an overlay. */
export const closeTopOverlay = () => overlayStore.set((entries) => entries.slice(0, -1))
/** `router.dismissAll()`. */
export const closeAllOverlays = () => overlayStore.set([])

export function useOverlayOpen(): boolean {
  return useStore(overlayStore, (entries) => entries.length > 0)
}

/** The overlay entry a component renders in, or null outside overlays. */
export const OverlayEntryContext = createContext<number | null>(null)

export function useOverlayEntry(): number | null {
  return useContext(OverlayEntryContext)
}

const backHandlers = new Map<number, () => void>()

/** Android Back while this overlay is on top runs `handler` instead of closing it (`BackHandler`). */
export function useOverlayBack(handler: () => void): void {
  const entry = useOverlayEntry()
  const latest = useRef(handler)
  latest.current = handler
  useEffect(() => {
    if (entry === null) return
    backHandlers.set(entry, () => latest.current())
    return () => {
      backHandlers.delete(entry)
    }
  }, [entry])
}

/** Android Back while any overlay is open. */
export function handleOverlayBack(): void {
  const top = overlayStore.get().at(-1)
  if (!top) return
  const handler = backHandlers.get(top.key)
  if (handler) handler()
  else closeTopOverlay()
}
