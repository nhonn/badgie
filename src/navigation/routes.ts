import type { NavigatorScreenParams } from '@react-navigation/core'

export type TabParamList = {
  Home: undefined
  Collection: undefined
  Settings: undefined
}

export type RootParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined
  SharedCard: { shareId: string }
  LanguageSheet: undefined
  NotFound: undefined
}
