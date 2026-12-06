import { Children, type ReactElement, type ReactNode } from 'react'

import { ChromeSurface } from '../../components/common/chrome-surface'
import { SymbolIcon, type SymbolName } from '../../components/common/symbol-icon'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { Colors } from '../../theme/constants/colors'
import { Box, Text } from '../../ui'

/** Rounded colour tile with a white glyph, leading every settings row. */
export function SymbolTile({ name, tint }: { name: SymbolName; tint: string }) {
  return (
    <Box align="center" justify="center" layout={{ height: 32, width: 32 }} radius="md" style={{ background: tint }}>
      <SymbolIcon color={Colors.white} name={name} />
    </Box>
  )
}

/** Titled group of rows on one quiet chrome surface, separated by space rather than dividers. */
export function SettingsSection({ title, footer, children }: { title?: string; footer?: string; children: ReactNode }) {
  const rows = Children.toArray(children)

  return (
    <Box gap={2}>
      {title ? (
        <Text color="textTertiary" layout={{ paddingHorizontal: 4 }} variant="caption" weight="semibold">
          {title}
        </Text>
      ) : null}
      <ChromeSurface gap={1} layout={{ overflow: 'hidden' }} paddingY={1} radius="2xl" variant="themed">
        {rows.map((row) => (
          // toArray assigns every child a unique, stable key
          <Box key={(row as ReactElement).key}>{row}</Box>
        ))}
      </ChromeSurface>
      {footer ? (
        <Text color="textTertiary" layout={{ paddingHorizontal: 4 }} variant="caption">
          {footer}
        </Text>
      ) : null}
    </Box>
  )
}

export interface SettingRowProps {
  icon: SymbolName
  tint: string
  title: string
  subtitle?: string
  /** Short value shown before the trailing accessory. */
  value?: string
  trailing?: ReactNode
  onPress?: () => void
  disabled?: boolean
}

export function SettingRow({ icon, tint, title, subtitle, value, trailing, onPress, disabled }: SettingRowProps) {
  const content = (
    <Box align="center" direction="row" gap={3} layout={{ minHeight: 56, paddingHorizontal: 14, paddingVertical: 10 }}>
      <SymbolTile name={icon} tint={tint} />
      <Box flex={1}>
        <Text weight="medium">{title}</Text>
        {subtitle ? (
          <Text color="textTertiary" layout={{ marginTop: 2 }} variant="caption">
            {subtitle}
          </Text>
        ) : null}
      </Box>
      {value ? (
        <Text color="textTertiary" layout={{ maxWidth: '45%' }} numberOfLines={1} variant="label">
          {value}
        </Text>
      ) : null}
      {trailing}
    </Box>
  )

  if (!onPress) {
    return content
  }

  return (
    <TactilePressable disabled={disabled} onPress={onPress}>
      {content}
    </TactilePressable>
  )
}
