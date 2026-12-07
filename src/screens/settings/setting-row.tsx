import { Children, type ReactElement, type ReactNode } from 'react'
import { StyleSheet } from 'unistyles'

import { ChromeSurface } from '../../components/common/chrome-surface'
import { SymbolIcon, type SymbolName } from '../../components/common/symbol-icon'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { Colors } from '../../theme/constants/colors'
import { Box, Text } from '../../ui'

/** Rounded colour tile with a white glyph, leading every settings row. */
export function SymbolTile({ name, tint }: { name: SymbolName; tint: string }) {
  return (
    <Box align="center" justify="center" radius="md" style={styles.tile(tint)}>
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
        <Text color="textTertiary" style={styles.caption} variant="caption" weight="semibold">
          {title}
        </Text>
      ) : null}
      <ChromeSurface gap={1} paddingY={1} radius="2xl" style={styles.section} variant="themed">
        {rows.map((row) => (
          // toArray assigns every child a unique, stable key
          <Box key={(row as ReactElement).key}>{row}</Box>
        ))}
      </ChromeSurface>
      {footer ? (
        <Text color="textTertiary" style={styles.caption} variant="caption">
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
    <Box align="center" direction="row" gap={3} style={styles.row}>
      <SymbolTile name={icon} tint={tint} />
      <Box flex={1}>
        <Text weight="medium">{title}</Text>
        {subtitle ? (
          <Text color="textTertiary" style={styles.subtitle} variant="caption">
            {subtitle}
          </Text>
        ) : null}
      </Box>
      {value ? (
        <Text color="textTertiary" numberOfLines={1} style={styles.value} variant="label">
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

const styles = StyleSheet.create({
  tile: (background: string) => ({ height: 32, width: 32, background }),
  caption: { paddingHorizontal: 4 },
  section: { overflow: 'hidden' },
  row: { minHeight: 56, paddingHorizontal: 14, paddingVertical: 10 },
  subtitle: { marginTop: 2 },
  value: { maxWidth: '45%' },
})
