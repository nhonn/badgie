import { setAppLanguage, type LanguagePreference } from '../i18n'
import type { TextSizePreference } from '../theme/types'
import type { ValidDateFormat } from '../types/date'
import { storage } from '../utils/storage'
import { createStore, persist, useStore } from './create-store'

export interface RuntimeSettings {
  premium: boolean
}

export interface PersistentSettings {
  isTablet: boolean
  language: LanguagePreference
  dateFormat: ValidDateFormat
  textSizePreference: TextSizePreference
  swingEnabled: boolean
  boostBrightnessOnShow: boolean
  keepAwakeOnShow: boolean
  foilMotionEnabled: boolean
  hapticsEnabled: boolean
}

export interface SettingsActions {
  setIsPremium: (isPremium: boolean) => void
  setIsTablet: (isTablet: boolean) => void
  setLanguage: (language: LanguagePreference) => void
  setDateFormat: (format: ValidDateFormat) => void
  setTextSizePreference: (preference: TextSizePreference) => void
  setSwingEnabled: (enabled: boolean) => void
  setBoostBrightnessOnShow: (enabled: boolean) => void
  setKeepAwakeOnShow: (enabled: boolean) => void
  setFoilMotionEnabled: (enabled: boolean) => void
  setHapticsEnabled: (enabled: boolean) => void
}

export interface SettingsState extends RuntimeSettings, PersistentSettings, SettingsActions {}

type SettingsData = RuntimeSettings & PersistentSettings

const defaultRuntimeSettings: RuntimeSettings = {
  premium: false,
}

const defaultPersistentSettings: PersistentSettings = {
  isTablet: false,
  language: 'system',
  dateFormat: 'DD/MM/YYYY',
  textSizePreference: 'default',
  swingEnabled: true,
  boostBrightnessOnShow: true,
  keepAwakeOnShow: true,
  foilMotionEnabled: true,
  hapticsEnabled: true,
}

export const settingsStore = createStore<SettingsData>({
  ...defaultRuntimeSettings,
  ...defaultPersistentSettings,
})

persist(settingsStore, storage, {
  name: 'settings',
  fromStored: (stored) => ({
    ...defaultPersistentSettings,
    ...(stored as Partial<PersistentSettings> | undefined),
    ...defaultRuntimeSettings,
  }),
  toStored: ({ premium: _premium, ...persisted }) => persisted,
})

const update = (patch: Partial<SettingsData>) => settingsStore.set((state) => ({ ...state, ...patch }))

const settingsActions: SettingsActions = {
  setIsPremium: (premium) => update({ premium }),
  setIsTablet: (isTablet) => update({ isTablet }),
  setLanguage: (language) => {
    update({ language })
    void setAppLanguage(language)
  },
  setDateFormat: (dateFormat) => update({ dateFormat }),
  setTextSizePreference: (textSizePreference) => update({ textSizePreference }),
  setSwingEnabled: (swingEnabled) => update({ swingEnabled }),
  setBoostBrightnessOnShow: (boostBrightnessOnShow) => update({ boostBrightnessOnShow }),
  setKeepAwakeOnShow: (keepAwakeOnShow) => update({ keepAwakeOnShow }),
  setFoilMotionEnabled: (foilMotionEnabled) => update({ foilMotionEnabled }),
  setHapticsEnabled: (hapticsEnabled) => update({ hapticsEnabled }),
}

let cachedData: SettingsData | null = null
let cachedState: SettingsState | null = null

/** Data and actions in one object, rebuilt only when the data changes. */
const getSettingsState = (): SettingsState => {
  const data = settingsStore.get()
  if (data !== cachedData || !cachedState) {
    cachedData = data
    cachedState = { ...data, ...settingsActions }
  }
  return cachedState
}

const identity = (state: SettingsState) => state

type SettingsStoreHook = {
  (): SettingsState
  <T>(selector: (state: SettingsState) => T): T
  getState: () => SettingsState
}

export const useSettingsStore = Object.assign(
  function useSettingsStore<T = SettingsState>(selector?: (state: SettingsState) => T) {
    return useStore(settingsStore, () => (selector ?? identity)(getSettingsState()) as T)
  },
  { getState: getSettingsState },
) as SettingsStoreHook
