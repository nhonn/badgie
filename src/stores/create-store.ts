import { useCallback, useSyncExternalStore } from 'react'

export interface KeyValueStorage {
  getString(key: string): string | undefined
  set(key: string, value: string): void
  remove(key: string): void
}

/** A value with change listeners. Updates replace objects only along the changed path, so selectors stay stable. */
export interface Store<T> {
  get(): T
  set(next: T | ((previous: T) => T)): void
  subscribe(listener: () => void): () => void
}

export function createStore<T>(initial: T): Store<T> {
  let state = initial
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set(next) {
      const value = typeof next === 'function' ? (next as (previous: T) => T)(state) : next
      if (Object.is(value, state)) return
      state = value
      for (const listener of [...listeners]) listener()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export interface PersistOptions<T> {
  name: string
  /** Turns what was stored into the state; defaults to the stored value as is. */
  fromStored?: (stored: unknown) => T
  /** What to store for a state; defaults to the state. */
  toStored?: (value: T) => unknown
}

/**
 * Loads `storage[name]` (JSON) into `store` synchronously, then saves every change.
 * Unparsable data is ignored, leaving the store's initial value.
 */
export function persist<T>(store: Store<T>, storage: KeyValueStorage, options: PersistOptions<T>): void {
  const { name, fromStored = (stored) => stored as T, toStored = (value: T) => value } = options
  const raw = storage.getString(name)
  if (raw !== undefined) {
    try {
      store.set(fromStored(JSON.parse(raw)))
    } catch {
      // Keep the initial value.
    }
  }
  store.subscribe(() => storage.set(name, JSON.stringify(toStored(store.get()))))
}

/** Re-renders when `selector`'s result changes (`Object.is`). */
export function useStore<T, S>(store: Store<T>, selector: (state: T) => S): S {
  const snapshot = useCallback(() => selector(store.get()), [store, selector])
  return useSyncExternalStore(store.subscribe, snapshot)
}
