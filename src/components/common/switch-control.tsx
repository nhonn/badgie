import { Switch } from 'app-viewfx'

import { useTheme } from '../../theme/hooks/useTheme'

export interface SwitchControlProps {
  value: boolean
  onValueChange: (value: boolean) => void
  disabled?: boolean
}

/** A bare native switch sized to its own content, for rows that draw their own label. */
export function SwitchControl({ value, onValueChange, disabled }: SwitchControlProps) {
  const { theme } = useTheme()
  return (
    <Switch
      disabled={disabled}
      onValueChange={onValueChange}
      tintColor={theme.colors.interactive.primary}
      value={value}
    />
  )
}
