import { Spinner } from 'app-viewfx'
import { StyleSheet } from 'unistyles'

import { CanvasColors } from '../../theme/constants/colors'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box, Text, type ColorKey } from '../../ui'
import { TactilePressable } from './tactile-pressable'

interface Variant {
  background: ColorKey
  border?: ColorKey
  label: ColorKey
  disabledBackground: ColorKey
  disabledBorder: ColorKey
  disabledLabel: ColorKey
  canvas: boolean
}

const VARIANTS = {
  /** Lime pill: the one loud action on a shader or card canvas. */
  canvas: {
    background: 'canvasAccent',
    label: 'canvasInverse',
    disabledBackground: 'canvasFill',
    disabledBorder: 'canvasBorder',
    disabledLabel: 'canvasText',
    canvas: true,
  },
  /** Whisper-quiet pill for secondary actions on a shader or card canvas. */
  quiet: {
    background: 'canvasFill',
    border: 'canvasBorder',
    label: 'canvasText',
    disabledBackground: 'canvasFill',
    disabledBorder: 'canvasBorder',
    disabledLabel: 'canvasText',
    canvas: true,
  },
  /** Lime pill for themed (light/dark) screens; outlined so it holds its edge on the light background. */
  primary: {
    background: 'interactivePrimary',
    border: 'borderFocus',
    label: 'interactiveOnPrimary',
    disabledBackground: 'surfaceSecondary',
    disabledBorder: 'borderChrome',
    disabledLabel: 'textPrimary',
    canvas: false,
  },
  /** Whisper-quiet pill for secondary actions on themed (light/dark) screens. */
  themedQuiet: {
    background: 'surfaceSecondary',
    border: 'borderChrome',
    label: 'textPrimary',
    disabledBackground: 'surfaceSecondary',
    disabledBorder: 'borderChrome',
    disabledLabel: 'textPrimary',
    canvas: false,
  },
} as const satisfies Record<string, Variant>

export function PillButton({
  label,
  onPress,
  variant = 'canvas',
  disabled = false,
  loading = false,
}: {
  label: string
  onPress: () => void
  variant?: keyof typeof VARIANTS
  disabled?: boolean
  loading?: boolean
}) {
  const { theme } = useTheme()
  const classes: Variant = VARIANTS[variant]
  const isDisabled = disabled || loading
  const spinnerColor = classes.canvas
    ? variant === 'canvas' && !disabled
      ? CanvasColors.inverse
      : CanvasColors.text
    : variant === 'primary' && !disabled
      ? theme.colors.interactive.onPrimary
      : theme.colors.text.primary
  const border = disabled ? classes.disabledBorder : classes.border

  return (
    <TactilePressable disabled={isDisabled} onPress={onPress}>
      <Box
        align="center"
        background={disabled ? classes.disabledBackground : classes.background}
        borderColor={border}
        borderWidth={border ? 1 : undefined}
        justify="center"
        style={styles.pill}
        paddingX={5}
        radius="full"
      >
        {loading ? (
          <Spinner color={spinnerColor} />
        ) : (
          <Text color={disabled ? classes.disabledLabel : classes.label} weight="semibold">
            {label}
          </Text>
        )}
      </Box>
    </TactilePressable>
  )
}

const styles = StyleSheet.create({
  pill: { height: 48 },
})
