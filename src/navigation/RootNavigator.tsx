import { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ViewFx } from 'app-viewfx'
import { Platform } from 'nitro-ui-core'
import { createBottomTabNavigator, createStackNavigator, type StackNavigationProp } from 'nitro-ui-navigation'

import badgeIcon from '../assets/icons/material/badge.svg'
import gridIcon from '../assets/icons/material/grid_view.svg'
import settingsIcon from '../assets/icons/material/settings.svg'
import { useWindowSize } from '../hooks/useWindowSize'
import { CollectionScreen } from '../screens/collection'
import { HomeScreen } from '../screens/home'
import { NotFoundScreen } from '../screens/not-found'
import { LanguageSheetScreen } from '../screens/settings/language-sheet'
import { SettingsScreen } from '../screens/settings'
import { SharedCardScreen } from '../screens/shared-card'
import { Brand } from '../theme/constants/colors'
import { useTheme } from '../theme/hooks/useTheme'
import { handleOverlayBack, useOverlayOpen } from './overlays'
import type { RootParamList, TabParamList } from './routes'

const Stack = createStackNavigator<RootParamList>()
const Tab = createBottomTabNavigator<TabParamList>()

const homeIcon = Platform.select({ ios: { sfSymbol: 'wallet.pass' } as const, android: badgeIcon })
const collectionIcon = Platform.select({ ios: { sfSymbol: 'square.grid.2x2' } as const, android: gridIcon })
const settingsTabIcon = Platform.select({ ios: { sfSymbol: 'gearshape' } as const, android: settingsIcon })

function TabsScreen({ navigation }: { navigation: StackNavigationProp<RootParamList, 'Tabs'> }) {
  const { t } = useTranslation('screens')
  const { theme, isDark } = useTheme()
  const overlayOpen = useOverlayOpen()
  const tint = isDark ? theme.colors.text.accent : Brand.plum

  // Android Back closes the card screens drawn over the tabs.
  useLayoutEffect(() => {
    navigation.setOptions({ onAndroidBackPress: overlayOpen ? handleOverlayBack : undefined })
  }, [navigation, overlayOpen])

  useLayoutEffect(() => {
    ViewFx.styleTabBar({
      backgroundColor: theme.colors.background.primary,
      tintColor: tint,
      inactiveTintColor: theme.colors.text.secondary,
      dark: isDark,
    })
  }, [theme, tint, isDark])

  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen component={HomeScreen} name="Home" options={{ title: t('home.tab'), tabBarIcon: homeIcon }} />
      <Tab.Screen
        component={CollectionScreen}
        name="Collection"
        options={{ title: t('collection.tab'), tabBarIcon: collectionIcon }}
      />
      <Tab.Screen
        component={SettingsScreen}
        name="Settings"
        options={{ title: t('settings.tab'), tabBarIcon: settingsTabIcon }}
      />
    </Tab.Navigator>
  )
}

export function RootNavigator() {
  const { t } = useTranslation('screens')
  const { height } = useWindowSize()
  // The sheet opens at 320 points where the screen is tall enough, as the source's `snapPoints`.
  const languageDetents = height > 640 ? [320 / height, 0.5] : [0.5]

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen component={TabsScreen} name="Tabs" />
      <Stack.Screen component={SharedCardScreen} name="SharedCard" />
      <Stack.Screen
        component={LanguageSheetScreen}
        name="LanguageSheet"
        options={{ presentation: 'modal', sheetGrabberVisible: true, sheetAllowedDetents: languageDetents }}
      />
      <Stack.Screen
        component={NotFoundScreen}
        name="NotFound"
        options={{ headerShown: true, title: t('notFound.title') }}
      />
    </Stack.Navigator>
  )
}
