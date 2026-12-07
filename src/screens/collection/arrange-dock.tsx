import { ChromeSurface } from '../../components/common/chrome-surface'
import { Icon, type IconName } from '../../components/common/icon'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box, Text } from '../../ui'

const dividerLayout = { width: 1, height: 20 } as const

function DockAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { theme } = useTheme()

  return (
    <TactilePressable onPress={onPress}>
      <Box align="center" direction="row" gap={2} layout={{ height: 48 }} paddingX={5}>
        <Icon color={theme.colors.text.primary} name={icon} size={20} />
        <Text color="textPrimary" weight="semibold">
          {label}
        </Text>
      </Box>
    </TactilePressable>
  )
}

/** One capsule floating over the foot of the table that holds both ways to rearrange every card. */
export function ArrangeDock({
  tidyLabel,
  scatterLabel,
  onTidy,
  onScatter,
}: {
  tidyLabel: string
  scatterLabel: string
  onTidy: () => void
  onScatter: () => void
}) {
  const { theme } = useTheme()

  // Solid, unlike other chrome: cards of any colour pass under the dock.
  return (
    <ChromeSurface
      align="center"
      direction="row"
      radius="full"
      style={{ background: theme.colors.surface.elevated }}
      variant="themed"
    >
      <DockAction icon="grid" label={tidyLabel} onPress={onTidy} />
      <Box background="borderChrome" layout={dividerLayout} />
      <DockAction icon="shuffle" label={scatterLabel} onPress={onScatter} />
    </ChromeSurface>
  )
}
