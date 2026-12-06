import { useTranslation } from 'react-i18next'
import { View } from 'nitro-ui-renderer'

import { ChromeSurface } from '../../components/common/chrome-surface'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { darkColorScheme } from '../../theme/themes/dark'
import { lightColorScheme } from '../../theme/themes/light'
import { Box, Text } from '../../ui'

export type AppearancePreference = 'system' | 'light' | 'dark'

interface ThemeOption {
  value: AppearancePreference
  labelKey: 'settings.themeSystem' | 'settings.themeLight' | 'settings.themeDark'
  hintKey: 'settings.themeSystemHint' | 'settings.themeLightHint' | 'settings.themeDarkHint'
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'system', labelKey: 'settings.themeSystem', hintKey: 'settings.themeSystemHint' },
  { value: 'light', labelKey: 'settings.themeLight', hintKey: 'settings.themeLightHint' },
  { value: 'dark', labelKey: 'settings.themeDark', hintKey: 'settings.themeDarkHint' },
]

const optionLayout = { flex: 1 } as const
const PREVIEW = {
  light: {
    background: lightColorScheme.background.primary,
    bar: lightColorScheme.border.secondary,
    card: lightColorScheme.surface.primary,
  },
  dark: {
    background: darkColorScheme.background.primary,
    bar: darkColorScheme.border.secondary,
    card: darkColorScheme.surface.secondary,
  },
} as const

/** Miniature screen: a title bar over a card, drawn in the mode's own colours. */
function Preview({ dark }: { dark: boolean }) {
  const colors = dark ? PREVIEW.dark : PREVIEW.light
  return (
    <View layout={{ flex: 1, padding: 8 }} style={{ background: colors.background }}>
      <View layout={{ height: 6, width: 24 }} style={{ background: colors.bar, cornerRadius: 3 }} />
      <View layout={{ marginTop: 6, flex: 1 }} style={{ background: colors.card, cornerRadius: 4 }} />
    </View>
  )
}

function ThemeSwatch({ mode }: { mode: AppearancePreference }) {
  return (
    <Box
      borderColor="borderPrimary"
      borderWidth={1}
      direction="row"
      layout={{ height: 64, width: '100%', overflow: 'hidden' }}
      radius="md"
    >
      {mode === 'dark' ? null : <Preview dark={false} />}
      {mode === 'light' ? null : <Preview dark />}
    </Box>
  )
}

/** Inline three-way appearance choice; one tap instead of a trip through a sheet. */
export function ThemePicker({
  selected,
  onSelect,
}: {
  selected: AppearancePreference
  onSelect: (value: AppearancePreference) => void
}) {
  const { t } = useTranslation('screens')
  const hintKey = THEME_OPTIONS.find((option) => option.value === selected)?.hintKey ?? 'settings.themeSystemHint'

  return (
    <ChromeSurface padding={3} radius="2xl" variant="themed">
      <Box direction="row" gap={2}>
        {THEME_OPTIONS.map((option) => {
          const active = selected === option.value
          return (
            <TactilePressable key={option.value} layout={optionLayout} onPress={() => onSelect(option.value)}>
              <Box
                align="center"
                background={active ? 'surfacePrimary' : undefined}
                borderWidth={2}
                layout={{ padding: 8 }}
                radius="lg"
                style={{ borderColor: active ? undefined : '#00000000' }}
                {...(active ? { borderColor: 'borderFocus' as const } : {})}
              >
                <ThemeSwatch mode={option.value} />
                <Text
                  color={active ? 'textAccent' : 'textSecondary'}
                  layout={{ marginTop: 8 }}
                  variant="label"
                  weight={active ? 'semibold' : 'medium'}
                >
                  {t(option.labelKey)}
                </Text>
              </Box>
            </TactilePressable>
          )
        })}
      </Box>
      <Text color="textTertiary" layout={{ marginTop: 8 }} variant="caption">
        {t(hintKey)}
      </Text>
    </ChromeSurface>
  )
}
