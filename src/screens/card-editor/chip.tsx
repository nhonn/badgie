import { StyleSheet } from 'unistyles'

import { TactilePressable } from '../../components/common/tactile-pressable'
import { Box, Text } from '../../ui'

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <TactilePressable onPress={onPress}>
      <Box
        align="center"
        background={on ? 'canvasText' : 'canvasFill'}
        justify="center"
        paddingX={4}
        radius="full"
        style={styles.box}
      >
        <Text color={on ? 'canvasInverse' : 'canvasText'} variant="label">
          {label}
        </Text>
      </Box>
    </TactilePressable>
  )
}

const styles = StyleSheet.create({
  box: { height: 48 },
})
