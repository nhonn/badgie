import { useTranslation } from 'react-i18next'
import { useNavigation } from 'nitro-ui-navigation'
import { ScrollView, ScrollViewContent, StyleSheet, View } from 'unistyles'

import { Heading } from '../../components/common/heading'
import { PillButton } from '../../components/common/pill-button'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { getDeviceLanguage, getLanguageNativeName, LANGUAGE_OPTIONS, type LanguagePreference } from '../../i18n'
import { useSettingsStore } from '../../stores/settings'
import { Box, Text } from '../../ui'

/** A check drawn as the bottom and right edges of a box turned 45°: the renderer has no per-side borders. */
function CheckMark() {
  return (
    <View style={styles.check}>
      <View style={styles.checkStem} />
      <View style={styles.checkFoot} />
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
  return (
    <TactilePressable onPress={onPress}>
      <Box
        align="center"
        background={active ? 'surfaceTertiary' : undefined}
        direction="row"
        justify="space-between"
        style={styles.option}
        paddingX={4}
        paddingY={3}
        radius="lg"
      >
        <Box flex={1} style={styles.optionText}>
          <Text weight="medium">{title}</Text>
          {subtitle ? (
            <Text color="textTertiary" style={styles.subtitle} variant="caption">
              {subtitle}
            </Text>
          ) : null}
        </Box>
        {active ? <CheckMark /> : null}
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
    <Box background="backgroundPrimary" flex={1} style={styles.root}>
      <Box align="center" direction="row" justify="space-between" paddingX={6} style={styles.header}>
        <Heading size="title" tone="themed">
          {t('settings.languageSheetTitle')}
        </Heading>
        <PillButton label={tc('done')} onPress={close} variant="themedQuiet" />
      </Box>

      <ScrollView>
        <ScrollViewContent>
          <Box gap={2} style={styles.list}>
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

const styles = StyleSheet.create((theme) => ({
  check: { width: 8, height: 14, marginTop: -3, rotate: 45 },
  checkStem: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 2.5, background: theme.colors.text.accent },
  checkFoot: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2.5, background: theme.colors.text.accent },
  option: { minHeight: 48 },
  optionText: { paddingRight: 12 },
  subtitle: { marginTop: 2 },
  root: { paddingTop: 8 },
  header: { marginBottom: 12 },
  list: { paddingHorizontal: 24, paddingBottom: 32 },
}))
