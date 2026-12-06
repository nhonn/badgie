import { MMKV } from 'nitro-mmkv'
import type { KeyValueStorage } from '../stores/create-store'

/** The app's one MMKV store (`mmkv.default`, the id the React Native build used). */
export const storage: KeyValueStorage = (() => {
  const mmkv = new MMKV()
  return {
    getString: (key) => mmkv.getString(key),
    set: (key, value) => mmkv.set(key, value),
    remove: (key) => void mmkv.remove(key),
  }
})()

/**
 * Storage keys constants for type safety.
 */
export const StorageKeys = {
  // Read by initializeI18n; written by setLanguage in src/i18n
  LANGUAGE: 'language',
} as const

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys]
