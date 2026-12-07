import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'unistyles'

import { ChromeSurface } from '../../components/common/chrome-surface'
import { Heading } from '../../components/common/heading'
import { PillButton } from '../../components/common/pill-button'
import { SymbolIcon, type SymbolName } from '../../components/common/symbol-icon'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box, Text } from '../../ui'

/**
 * Quiet card for the Pro plan. Offers the upgrade while free, and turns into a
 * calm confirmation once the entitlement is active.
 */
export function ProCard({
  premium,
  icon,
  activeIcon,
  onUpgrade,
}: {
  premium: boolean
  icon: SymbolName
  activeIcon: SymbolName
  onUpgrade: () => void
}) {
  const { t } = useTranslation('screens')
  const { theme } = useTheme()

  return (
    <ChromeSurface gap={4} padding={5} variant="themed">
      <Box align="center" direction="row" justify="space-between">
        <Box
          align="center"
          background="surfacePrimary"
          borderColor="borderChrome"
          borderWidth={1}
          justify="center"
          style={styles.icon}
          radius="lg"
        >
          <SymbolIcon color={theme.colors.text.primary} name={premium ? activeIcon : icon} size={20} />
        </Box>
        {premium ? (
          <Box
            background="surfacePrimary"
            borderColor="borderChrome"
            borderWidth={1}
            paddingX={3}
            paddingY={1}
            radius="full"
          >
            <Text variant="caption" weight="semibold">
              {t('settings.proActive')}
            </Text>
          </Box>
        ) : null}
      </Box>

      <Box gap={1}>
        <Heading size="title" tone="themed">
          {t('settings.proTitle')}
        </Heading>
        <Text color="textSecondary" style={styles.subtitle}>
          {t(premium ? 'settings.proSubtitleActive' : 'settings.proSubtitleFree')}
        </Text>
      </Box>

      {premium ? null : (
        <Box style={styles.upgrade}>
          <PillButton label={t('settings.proUpgrade')} onPress={onUpgrade} variant="primary" />
        </Box>
      )}
    </ChromeSurface>
  )
}

const styles = StyleSheet.create({
  icon: { height: 40, width: 40 },
  subtitle: { maxWidth: 280 },
  upgrade: { alignSelf: 'flex-start' },
})
