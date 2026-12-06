import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { App } from 'app-device'
import { hasActiveEntitlement } from 'app-purchases'
import { Spinner } from 'app-viewfx'
import { Linking, Platform } from 'nitro-ui-core'
import { useNavigation } from 'nitro-ui-navigation'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { purgeCaches } from 'nitro-ui-tgfx'

import buildIcon from '../../assets/icons/material/build.svg'
import checkCircleIcon from '../../assets/icons/material/check_circle.svg'
import chevronRightIcon from '../../assets/icons/material/chevron_right.svg'
import descriptionIcon from '../../assets/icons/material/description.svg'
import lightModeIcon from '../../assets/icons/material/light_mode.svg'
import mailIcon from '../../assets/icons/material/mail.svg'
import mobileVibrateIcon from '../../assets/icons/material/mobile_vibrate.svg'
import openInNewIcon from '../../assets/icons/material/open_in_new.svg'
import photoLibraryIcon from '../../assets/icons/material/photo_library.svg'
import policyIcon from '../../assets/icons/material/policy.svg'
import refreshIcon from '../../assets/icons/material/refresh.svg'
import rotation3dIcon from '../../assets/icons/material/rotation_3d.svg'
import boltIcon from '../../assets/icons/material/bolt.svg'
import translateIcon from '../../assets/icons/material/translate.svg'
import visibilityIcon from '../../assets/icons/material/visibility.svg'
import workspacePremiumIcon from '../../assets/icons/material/workspace_premium.svg'
import { Heading } from '../../components/common/heading'
import { PillButton } from '../../components/common/pill-button'
import { SwitchControl } from '../../components/common/switch-control'
import { SymbolIcon, symbol } from '../../components/common/symbol-icon'
import { Toast } from '../../components/common/toast'
import { Layout } from '../../components/layouts'
import { getDeviceLanguage, getLanguageNativeName } from '../../i18n'
import { cardsStore, useCardsStore } from '../../stores/cards'
import { useSettingsStore } from '../../stores/settings'
import { TileTints } from '../../theme/constants/colors'
import { useTheme } from '../../theme/hooks/useTheme'
import { useThemeStore } from '../../theme/stores/useThemeStore'
import { Box, Text } from '../../ui'
import { getUnusedCardPhotosInfo, pruneUnusedCardPhotos } from '../../utils/card-photo'
import { seedTestCards } from '../../utils/dev-seed'
import { feedbackMailto, PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from '../../utils/links'
import { logger } from '../../utils/logger'
import {
  isRevenueCatConfigured,
  PREMIUM_ENTITLEMENT_ID,
  presentPaywall,
  restorePurchases,
} from '../../utils/revenuecat'
import { ProCard } from './pro-card'
import { SettingRow, SettingsSection } from './setting-row'
import { ThemePicker, type AppearancePreference } from './theme-picker'

const ICONS = {
  pro: symbol('sparkles', workspacePremiumIcon),
  proActive: symbol('checkmark.seal.fill', checkCircleIcon),
  language: symbol('globe', translateIcon),
  swing: symbol('rotate.3d', rotation3dIcon),
  brightness: symbol('sun.max.fill', lightModeIcon),
  keepAwake: symbol('eye.fill', visibilityIcon),
  foil: symbol('wand.and.stars', boltIcon),
  haptics: symbol('hand.tap.fill', mobileVibrateIcon),
  cache: symbol('photo.stack', photoLibraryIcon),
  feedback: symbol('envelope.fill', mailIcon),
  restore: symbol('arrow.clockwise', refreshIcon),
  privacy: symbol('hand.raised.fill', policyIcon),
  terms: symbol('doc.text.fill', descriptionIcon),
  chevron: symbol('chevron.right', chevronRightIcon),
  developer: symbol('hammer.fill', buildIcon),
  external: symbol('arrow.up.right', openInNewIcon),
}

const setAppearance = (value: AppearancePreference) => {
  const { setConfig } = useThemeStore.getState()
  if (value === 'system') {
    setConfig({ followSystemTheme: true })
  } else {
    setConfig({ followSystemTheme: false, defaultMode: value })
  }
}

function getReferencedCardImageUris(): Set<string> {
  const uris = new Set<string>()
  for (const card of Object.values(cardsStore.get().byId)) {
    if (card.info.photoUri) {
      uris.add(card.info.photoUri)
    }
    if (card.style.backgroundUri) {
      uris.add(card.style.backgroundUri)
    }
  }
  return uris
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getAppVersionInfo(): { version: string; build: string } {
  return { version: App.version || '—', build: App.buildNumber || '1' }
}

type BusyAction = 'cache' | 'restore' | 'upgrade'

/** Runs `task` while flagged busy; lives outside the component because React Compiler cannot lower try/finally. */
async function runBusy(setBusy: (action: BusyAction | null) => void, action: BusyAction, task: () => Promise<void>) {
  setBusy(action)
  try {
    await task()
  } finally {
    setBusy(null)
  }
}

function AppearanceSection({
  appearance,
  languageLabel,
  accessoryColor,
  onOpenLanguage,
}: {
  appearance: AppearancePreference
  languageLabel: string
  accessoryColor: string
  onOpenLanguage: () => void
}) {
  const { t } = useTranslation('screens')
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled)

  return (
    <Box gap={2}>
      <Text color="textTertiary" layout={{ paddingHorizontal: 4 }} variant="caption" weight="semibold">
        {t('settings.appearance')}
      </Text>
      <ThemePicker onSelect={setAppearance} selected={appearance} />
      <SettingsSection>
        <SettingRow
          icon={ICONS.language}
          onPress={onOpenLanguage}
          tint={TileTints.ocean}
          title={t('settings.language')}
          trailing={<SymbolIcon color={accessoryColor} name={ICONS.chevron} size={13} />}
          value={languageLabel}
        />
        <SettingRow
          icon={ICONS.haptics}
          subtitle={t('settings.hapticsHint')}
          tint={TileTints.grape}
          title={t('settings.haptics')}
          trailing={
            <SwitchControl
              onValueChange={(value) => useSettingsStore.getState().setHapticsEnabled(value)}
              value={hapticsEnabled}
            />
          }
        />
      </SettingsSection>
    </Box>
  )
}

function CardDisplaySection() {
  const { t } = useTranslation('screens')
  const swingEnabled = useSettingsStore((state) => state.swingEnabled)
  const boostBrightness = useSettingsStore((state) => state.boostBrightnessOnShow)
  const keepAwake = useSettingsStore((state) => state.keepAwakeOnShow)
  const foilMotionEnabled = useSettingsStore((state) => state.foilMotionEnabled)

  return (
    <SettingsSection footer={t('settings.cardDisplayHint')} title={t('settings.cardDisplay')}>
      <SettingRow
        icon={ICONS.swing}
        subtitle={t('settings.swingHint')}
        tint={TileTints.grape}
        title={t('show.swing')}
        trailing={
          <SwitchControl
            onValueChange={(value) => useSettingsStore.getState().setSwingEnabled(value)}
            value={swingEnabled}
          />
        }
      />
      <SettingRow
        icon={ICONS.brightness}
        subtitle={t('settings.boostBrightnessHint')}
        tint={TileTints.sun}
        title={t('settings.boostBrightness')}
        trailing={
          <SwitchControl
            onValueChange={(value) => useSettingsStore.getState().setBoostBrightnessOnShow(value)}
            value={boostBrightness}
          />
        }
      />
      <SettingRow
        icon={ICONS.keepAwake}
        subtitle={t('settings.keepAwakeHint')}
        tint={TileTints.fern}
        title={t('settings.keepAwake')}
        trailing={
          <SwitchControl
            onValueChange={(value) => useSettingsStore.getState().setKeepAwakeOnShow(value)}
            value={keepAwake}
          />
        }
      />
      <SettingRow
        icon={ICONS.foil}
        subtitle={t('settings.foilMotionHint')}
        tint={TileTints.ember}
        title={t('settings.foilMotion')}
        trailing={
          <SwitchControl
            onValueChange={(value) => useSettingsStore.getState().setFoilMotionEnabled(value)}
            value={foilMotionEnabled}
          />
        }
      />
    </SettingsSection>
  )
}

function LibrarySection({
  cardCount,
  cacheBytes,
  clearing,
  onClearCache,
}: {
  cardCount: number
  cacheBytes: number
  clearing: boolean
  onClearCache: () => void
}) {
  const { t } = useTranslation('screens')
  return (
    <SettingsSection title={t('settings.library')}>
      <Box
        align="center"
        direction="row"
        justify="space-between"
        layout={{ paddingHorizontal: 14, paddingVertical: 12 }}
      >
        <Text weight="medium">{t('settings.statCards', { count: cardCount })}</Text>
        <Text color="textTertiary" variant="label">
          {String(cardCount)}
        </Text>
      </Box>
      <SettingRow
        icon={ICONS.cache}
        subtitle={cacheBytes > 0 ? formatBytes(cacheBytes) : t('settings.cacheEmpty')}
        tint={TileTints.neutral}
        title={t('settings.cacheTitle')}
        trailing={
          <PillButton
            label={t('settings.cacheClear')}
            loading={clearing}
            onPress={onClearCache}
            variant="themedQuiet"
          />
        }
      />
    </SettingsSection>
  )
}

const TEST_CARD_COUNT = 12

/** Rendered only in development builds; enough cards to wrap the home ring. */
function DeveloperSection({ onSeeded }: { onSeeded: (count: number) => void }) {
  const { t } = useTranslation('screens')

  return (
    <SettingsSection title={t('settings.developer')}>
      <SettingRow
        icon={ICONS.developer}
        subtitle={t('settings.devSeedSubtitle', { count: TEST_CARD_COUNT })}
        tint={TileTints.neutral}
        title={t('settings.devSeedTitle')}
        trailing={
          <PillButton
            label={t('settings.devSeedAction')}
            onPress={() => {
              seedTestCards(TEST_CARD_COUNT)
              onSeeded(TEST_CARD_COUNT)
            }}
            variant="themedQuiet"
          />
        }
      />
    </SettingsSection>
  )
}

function SupportSection({
  showProSection,
  busyAction,
  accessoryColor,
  version,
  build,
  onOpenUrl,
  onRestorePurchases,
}: {
  showProSection: boolean
  busyAction: BusyAction | null
  accessoryColor: string
  version: string
  build: string
  onOpenUrl: (url: string, errorMessage: string) => void
  onRestorePurchases: () => void
}) {
  const { t } = useTranslation('screens')
  const chevron = <SymbolIcon color={accessoryColor} name={ICONS.chevron} size={13} />
  const external = <SymbolIcon color={accessoryColor} name={ICONS.external} size={13} />

  return (
    <SettingsSection title={t('settings.support')}>
      <SettingRow
        icon={ICONS.feedback}
        onPress={() => onOpenUrl(feedbackMailto(version, build, Platform.OS), t('settings.feedbackUnavailable'))}
        tint={TileTints.ocean}
        title={t('settings.feedback')}
        trailing={chevron}
      />
      {showProSection ? (
        <SettingRow
          disabled={busyAction !== null}
          icon={ICONS.restore}
          onPress={onRestorePurchases}
          tint={TileTints.fern}
          title={t('settings.restorePurchases')}
          trailing={busyAction === 'restore' ? <Spinner color={accessoryColor} /> : chevron}
        />
      ) : null}
      <SettingRow
        icon={ICONS.privacy}
        onPress={() => onOpenUrl(PRIVACY_POLICY_URL, t('settings.linkUnavailable'))}
        tint={TileTints.neutral}
        title={t('settings.privacyPolicy')}
        trailing={external}
      />
      <SettingRow
        icon={ICONS.terms}
        onPress={() => onOpenUrl(TERMS_OF_SERVICE_URL, t('settings.linkUnavailable'))}
        tint={TileTints.neutral}
        title={t('settings.termsOfService')}
        trailing={external}
      />
    </SettingsSection>
  )
}

export function SettingsScreen() {
  const { t } = useTranslation('screens')
  const { theme } = useTheme()
  const appearance = useThemeStore((state): AppearancePreference =>
    state.followSystemTheme ? 'system' : state.defaultMode,
  )
  const language = useSettingsStore((state) => state.language)
  const premium = useSettingsStore((state) => state.premium)
  const cardCount = useCardsStore((state) => state.order.length)

  const navigation = useNavigation()
  const [cacheBytes, setCacheBytes] = useState<number>(0)
  const [busyAction, setBusyAction] = useState<BusyAction | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showProSection = isRevenueCatConfigured()
  const { version, build } = getAppVersionInfo()
  const accessoryColor = theme.colors.text.tertiary

  const showToast = useCallback((message: string) => {
    setToastMessage(message)
  }, [])

  const hideToast = useCallback(() => {
    setToastMessage(null)
  }, [])

  useEffect(() => {
    let active = true

    void (async () => {
      const unused = await getUnusedCardPhotosInfo(getReferencedCardImageUris())
      if (!active) {
        return
      }
      setCacheBytes(unused.bytes)
    })()

    return () => {
      active = false
    }
  }, [cardCount])

  const languageLabel =
    language === 'system'
      ? t('settings.languageSystemDetail', { language: getLanguageNativeName(getDeviceLanguage()) })
      : getLanguageNativeName(language)

  const handleOpenUrl = useCallback(
    async (url: string, errorMessage: string) => {
      try {
        await Linking.openURL(url)
      } catch (error) {
        logger.error('Failed to open URL:', error)
        showToast(errorMessage)
      }
    },
    [showToast],
  )

  const handleClearCache = useCallback(async () => {
    if (busyAction) {
      return
    }
    await runBusy(setBusyAction, 'cache', async () => {
      purgeCaches()
      const pruned = await pruneUnusedCardPhotos(getReferencedCardImageUris())
      const freedBytes = pruned.bytes
      setCacheBytes(0)
      showToast(
        freedBytes > 0 ? t('settings.cacheClearedSize', { size: formatBytes(freedBytes) }) : t('settings.cacheCleared'),
      )
    })
  }, [busyAction, showToast, t])

  const handleRestorePurchases = useCallback(async () => {
    if (busyAction) {
      return
    }
    await runBusy(setBusyAction, 'restore', async () => {
      const result = await restorePurchases()
      if (!result.success) {
        showToast(t('settings.proError'))
        return
      }
      const hasPro = hasActiveEntitlement(result.customerInfo, PREMIUM_ENTITLEMENT_ID)
      showToast(t(hasPro ? 'settings.proRestored' : 'settings.proNothingToRestore'))
    })
  }, [busyAction, showToast, t])

  const handleUpgrade = useCallback(async () => {
    if (busyAction) {
      return
    }
    await runBusy(setBusyAction, 'upgrade', async () => {
      const result = await presentPaywall()
      if (!result.success && result.error !== 'User cancelled paywall') {
        showToast(t('settings.proError'))
      }
    })
  }, [busyAction, showToast, t])

  return (
    <Layout.Canvas safeAreaEdges={['top']} tone="themed">
      <Box justify="center" layout={{ height: 56 }}>
        <Heading size="display" tone="themed">
          {t('settings.title')}
        </Heading>
      </Box>

      <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false}>
        <ScrollViewContent layout={contentLayout}>
          {showProSection ? (
            <ProCard
              activeIcon={ICONS.proActive}
              icon={ICONS.pro}
              onUpgrade={() => void handleUpgrade()}
              premium={premium}
            />
          ) : null}

          <AppearanceSection
            accessoryColor={accessoryColor}
            appearance={appearance}
            languageLabel={languageLabel}
            onOpenLanguage={() => navigation.navigate('LanguageSheet' as never)}
          />

          <CardDisplaySection />

          <LibrarySection
            cacheBytes={cacheBytes}
            cardCount={cardCount}
            clearing={busyAction === 'cache'}
            onClearCache={() => void handleClearCache()}
          />

          {__DEV__ ? <DeveloperSection onSeeded={(count) => showToast(t('settings.devSeeded', { count }))} /> : null}

          <SupportSection
            accessoryColor={accessoryColor}
            build={build}
            busyAction={busyAction}
            onOpenUrl={(url, errorMessage) => void handleOpenUrl(url, errorMessage)}
            onRestorePurchases={() => void handleRestorePurchases()}
            showProSection={showProSection}
            version={version}
          />

          <Text color="textTertiary" layout={{ paddingTop: 4 }} variant="caption">
            {t('settings.appVersion', { version, build })}
          </Text>
        </ScrollViewContent>
      </ScrollView>

      <Toast message={toastMessage ?? ''} onHide={hideToast} visible={toastMessage !== null} />
    </Layout.Canvas>
  )
}

const contentLayout = { paddingTop: 4, paddingBottom: 32, gap: 24 } as const
