import { TactilePressable } from '../../components/common/tactile-pressable'
import { Box, Text } from '../../ui'

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <TactilePressable onPress={onPress}>
      <Box
        align="center"
        background={on ? 'canvasText' : 'canvasFill'}
        justify="center"
        layout={{ height: 48 }}
        paddingX={4}
        radius="full"
      >
        <Text color={on ? 'canvasInverse' : 'canvasText'} variant="label">
          {label}
        </Text>
      </Box>
    </TactilePressable>
  )
}
