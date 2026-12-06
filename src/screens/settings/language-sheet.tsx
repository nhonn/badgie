import { useTranslation } from 'react-i18next'
import { useNavigation } from 'nitro-ui-navigation'
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer'

import { Heading } from '../../components/common/heading'
import { PillButton } from '../../components/common/pill-button'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { getDeviceLanguage, getLanguageNativeName, LANGUAGE_OPTIONS, type LanguagePreference } from '../../i18n'
import { useSettingsStore } from '../../stores/settings'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box, Text } from '../../ui'

/** A check drawn as the bottom and right edges of a box turned 45°: the renderer has no per-side borders. */
function CheckMark({ color }: { color: string }) {
  return (
    <View layout={{ width: 8, height: 14, marginTop: -3 }} style={{ rotate: 45 }}>
      <View layout={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 2.5 }} style={{ background: color }} />
      <View
        layout={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2.5 }}
        style={{ background: color }}
      />
    </View>
  )
}

function LanguageOption({
  active,
  title,
  subtitle,
  onPress,
}: {
  active: boolean
  title: string
  subtitle?: string
  onPress: () => void
}) {
  const { theme } = useTheme()
  return (
    <TactilePressable onPress={onPress}>
      <Box
        align="center"
        background={active ? 'surfaceTertiary' : undefined}
        direction="row"
        justify="space-between"
        layout={{ minHeight: 48 }}
        paddingX={4}
        paddingY={3}
        radius="lg"
      >
        <Box flex={1} layout={{ paddingRight: 12 }}>
          <Text weight="medium">{title}</Text>
          {subtitle ? (
            <Text color="textTertiary" layout={{ marginTop: 2 }} variant="caption">
              {subtitle}
            </Text>
          ) : null}
        </Box>
        {active ? <CheckMark color={theme.colors.text.accent} /> : null}
      </Box>
    </TactilePressable>
  )
}

/** The language choice, presented as a sheet over Settings. */
export function LanguageSheetScreen() {
  const { t } = useTranslation('screens')
  const { t: tc } = useTranslation('common')
  const navigation = useNavigation()
  const selected = useSettingsStore((state) => state.language)
  const deviceLanguageName = getLanguageNativeName(getDeviceLanguage())

  const close = () => navigation.goBack()
  const choose = (value: LanguagePreference) => {
    useSettingsStore.getState().setLanguage(value)
    close()
  }

  return (
    <Box background="backgroundPrimary" flex={1} layout={{ paddingTop: 8 }}>
      <Box align="center" direction="row" justify="space-between" layout={{ marginBottom: 12 }} paddingX={6}>
        <Heading size="title" tone="themed">
          {t('settings.languageSheetTitle')}
        </Heading>
        <PillButton label={tc('done')} onPress={close} variant="themedQuiet" />
      </Box>

      <ScrollView>
        <ScrollViewContent>
          <Box gap={2} layout={{ paddingHorizontal: 24, paddingBottom: 32 }}>
            <LanguageOption
              active={selected === 'system'}
              onPress={() => choose('system')}
              subtitle={t('settings.languageSystemHint', { language: deviceLanguageName })}
              title={t('settings.languageSystem')}
            />
            {LANGUAGE_OPTIONS.map((option) => (
              <LanguageOption
                active={selected === option.code}
                key={option.code}
                onPress={() => choose(option.code)}
                subtitle={option.englishName !== option.nativeName ? option.englishName : undefined}
                title={option.nativeName}
              />
            ))}
          </Box>
        </ScrollViewContent>
      </ScrollView>
    </Box>
  )
}
