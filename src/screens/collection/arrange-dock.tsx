import { ChromeSurface } from '../../components/common/chrome-surface'
import { Icon, type IconName } from '../../components/common/icon'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { CanvasColors } from '../../theme/constants/colors'
import { Box, Text } from '../../ui'

// Solid, unlike other chrome: cards of any colour pass under the dock.
const dockStyle = { background: CanvasColors.raised } as const
const dividerLayout = { width: 1, height: 20 } as const

function DockAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <TactilePressable onPress={onPress}>
      <Box align="center" direction="row" gap={2} layout={{ height: 48 }} paddingX={5}>
        <Icon color={CanvasColors.text} name={icon} size={20} />
        <Text color="canvasText" weight="semibold">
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
  return (
    <ChromeSurface align="center" direction="row" radius="full" style={dockStyle}>
      <DockAction icon="grid" label={tidyLabel} onPress={onTidy} />
      <Box background="canvasBorder" layout={dividerLayout} />
      <DockAction icon="shuffle" label={scatterLabel} onPress={onScatter} />
    </ChromeSurface>
  )
}
