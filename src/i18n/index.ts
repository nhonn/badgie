import { App } from 'app-device'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import { logger } from '../utils/logger'
import { StorageKeys, storage } from '../utils/storage'
// Import English namespaces
import enCommon from './locales/en/common.json'
import enDate from './locales/en/date.json'
import enErrorBoundary from './locales/en/error_boundary.json'
import enScreens from './locales/en/screens.json'

const FALLBACK_LANGUAGE = 'en' as const
const SUPPORTED_LANGUAGES = ['en'] as const

const extractLanguageCode = (locale: string | undefined): Languages => {
  if (!locale) {
    return FALLBACK_LANGUAGE
  }
  const languageCode = locale.split('_')[0]!.split('-')[0]!.toLowerCase()
  return isSupportedLanguage(languageCode) ? languageCode : FALLBACK_LANGUAGE
}

export const getDeviceLanguage = (): Languages => {
  try {
    return extractLanguageCode(App.languageCode)
  } catch (error) {
    logger.error('Error getting device language:', error)
    return FALLBACK_LANGUAGE
  }
}

export const resources = {
  en: {
    common: enCommon,
    screens: enScreens,
    error_boundary: enErrorBoundary,
    date: enDate,
  },
} as const

export type Languages = keyof typeof resources
export type LanguagePreference = 'system' | Languages
export type TranslationResource = typeof resources

export interface LanguageOption {
  code: Languages
  nativeName: string
  englishName: string
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: 'en', nativeName: 'English', englishName: 'English' },
]

const i18nConfig = {
  resources,
  lng: FALLBACK_LANGUAGE,
  fallbackLng: FALLBACK_LANGUAGE,
  defaultNS: 'common',
  ns: ['common', 'screens', 'error_boundary', 'date'],
  compatibilityJSON: 'v4',
  // Resources are bundled, so i18n is ready before the first render.
  initAsync: false,
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
} as const

const isSupportedLanguage = (language: string | undefined): language is Languages =>
  SUPPORTED_LANGUAGES.includes(language as Languages)

export const getStoredLanguagePreference = (): LanguagePreference => {
  const storedLanguage = storage.getString(StorageKeys.LANGUAGE)
  return isSupportedLanguage(storedLanguage) ? storedLanguage : 'system'
}

export const getLanguageNativeName = (code: Languages): string =>
  LANGUAGE_OPTIONS.find((option) => option.code === code)?.nativeName ?? code

/**
 * Hermes may ship without `Intl.PluralRules`, which i18next needs for `_one`/`_other` keys.
 * English plurals are all the app needs.
 */
function installPluralRules(): void {
  const intl = globalThis.Intl as typeof Intl | undefined
  if (intl?.PluralRules) return
  class EnglishPluralRules {
    select(count: number) {
      return count === 1 ? 'one' : 'other'
    }
    resolvedOptions() {
      return { pluralCategories: ['one', 'other'] }
    }
  }
  const target = (intl ?? {}) as Record<string, unknown>
  target.PluralRules = EnglishPluralRules
  if (!intl) Object.assign(globalThis, { Intl: target })
}

export const initializeI18n = (): string => {
  installPluralRules()
  try {
    const preference = getStoredLanguagePreference()
    const selectedLanguage = preference === 'system' ? getDeviceLanguage() : preference
    void i18n.use(initReactI18next).init({ ...i18nConfig, lng: selectedLanguage })
  } catch (error) {
    logger.error('Failed to initialize i18n:', error)
    void i18n.init(i18nConfig)
  }
  return i18n.language
}

/**
 * Switches the active language and persists the preference read by
 * `initializeI18n`. Prefer `useSettingsStore.getState().setLanguage`, which
 * also keeps the settings store in sync.
 */
export const setAppLanguage = async (preference: LanguagePreference): Promise<void> => {
  if (preference === 'system') {
    storage.remove(StorageKeys.LANGUAGE)
    await i18n.changeLanguage(getDeviceLanguage())
    return
  }

  if (!isSupportedLanguage(preference)) {
    logger.warn('Unsupported language:', preference)
    return
  }
  storage.set(StorageKeys.LANGUAGE, preference)
  await i18n.changeLanguage(preference)
}

export const getI18nInstance = () => i18n

export { FALLBACK_LANGUAGE, SUPPORTED_LANGUAGES }
