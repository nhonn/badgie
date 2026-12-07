import { useState } from 'react'
import { StyleSheet, View } from 'unistyles'

import { ChromeSurface } from '../../components/common/chrome-surface'
import { Icon, type IconName } from '../../components/common/icon'
import { IconButton } from '../../components/common/icon-button'
import { Reveal } from '../../components/common/reveal'
import { TactilePressable } from '../../components/common/tactile-pressable'
import { useGestures, useTap } from '../../gestures'
import { useTheme } from '../../theme/hooks/useTheme'
import { Box, Text } from '../../ui'

/** Height of the header row the menu button sits in; the panel opens just below it. */
const HEADER_HEIGHT = 56

function MenuItem({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { theme } = useTheme()

  return (
    <TactilePressable onPress={onPress}>
      <Box align="center" direction="row" gap={3} paddingX={4} style={styles.item}>
        <Icon color={theme.colors.text.primary} name={icon} size={20} />
        <Text color="textPrimary" weight="semibold">
          {label}
        </Text>
      </Box>
    </TactilePressable>
  )
}

/** The button at the top right of the table and the menu it opens, with both ways to rearrange every card. */
export function ArrangeMenu({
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
  const [open, setOpen] = useState(false)
  // A tap anywhere outside the panel dismisses it.
  const backdrop = useGestures(useTap({ enabled: open, onActivate: () => setOpen(false) }))

  const choose = (action: () => void) => () => {
    setOpen(false)
    action()
  }

  return (
    <>
      {open && <View style={styles.fill} {...backdrop} />}

      <Box style={styles.button}>
        <IconButton onPress={() => setOpen((value) => !value)}>
          <Icon color={theme.colors.text.primary} name="more" size={20} />
        </IconButton>
      </Box>

      {open && (
        <Reveal style={styles.panel}>
          {/* Solid, unlike other chrome: cards of any colour pass under the menu. */}
          <ChromeSurface radius="2xl" style={styles.surface} variant="themed">
            <MenuItem icon="grid" label={tidyLabel} onPress={choose(onTidy)} />
            <Box background="borderChrome" style={styles.divider} />
            <MenuItem icon="shuffle" label={scatterLabel} onPress={choose(onScatter)} />
          </ChromeSurface>
        </Reveal>
      )}
    </>
  )
}

const styles = StyleSheet.create((theme) => ({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  button: { position: 'absolute', top: 0, right: 0, height: HEADER_HEIGHT, justifyContent: 'center' },
  panel: { position: 'absolute', top: HEADER_HEIGHT, right: 0, minWidth: 184 },
  surface: { background: theme.colors.surface.elevated },
  divider: { height: 1 },
  item: { height: 48 },
}))
