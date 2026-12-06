import { expect, test } from 'bun:test'
import { createStore, persist, type KeyValueStorage } from './create-store'

function memoryStorage(): KeyValueStorage {
  const values = new Map<string, string>()
  return {
    getString: (key) => values.get(key),
    set: (key, value) => void values.set(key, value),
    remove: (key) => void values.delete(key),
  }
}

interface Settings {
  premium: boolean
  hapticsEnabled: boolean
}

const settingsOptions = {
  name: 'settings',
  toStored: ({ premium: _premium, ...rest }: Settings) => rest,
  fromStored: (stored: unknown): Settings => ({
    premium: false,
    hapticsEnabled: true,
    ...(stored as Partial<Settings>),
  }),
}

test('persist leaves out runtime-only fields and restores the rest', () => {
  const storage = memoryStorage()
  const store = createStore<Settings>({ premium: false, hapticsEnabled: true })
  persist(store, storage, settingsOptions)
  store.set({ premium: true, hapticsEnabled: false })

  expect(JSON.parse(storage.getString('settings')!)).toEqual({ hapticsEnabled: false })

  const reopened = createStore<Settings>({ premium: false, hapticsEnabled: true })
  persist(reopened, storage, settingsOptions)
  expect(reopened.get().hapticsEnabled).toBe(false)
  expect(reopened.get().premium).toBe(false)
})

test('unparsable stored data keeps the initial value', () => {
  const storage = memoryStorage()
  storage.set('settings', '{not json')
  const store = createStore<Settings>({ premium: false, hapticsEnabled: true })
  persist(store, storage, settingsOptions)
  expect(store.get().hapticsEnabled).toBe(true)
})

test('an unrelated update keeps selected references', () => {
  const store = createStore({ order: ['a', 'b'], selected: null as string | null })
  const select = (state: { order: string[] }) => state.order
  const before = select(store.get())
  store.set((state) => ({ ...state, selected: 'a' }))
  expect(select(store.get())).toBe(before)
})
