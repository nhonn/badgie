import { useEffect } from 'react'
import { useSafeAreaInsets } from 'nitro-ui-renderer'
import { StyleSheet, View } from 'unistyles'

import { createStore, useStore } from '../../stores/create-store'
import { Box, Text } from '../../ui'
import { Reveal } from './reveal'

const DEFAULT_TAB_BAR_HEIGHT = 49

interface ToastState {
  message: string
  offsetBottom?: number
  /** Changes with every new toast, so the host replays its entrance. */
  key: number
}

const toastStore = createStore<ToastState | null>(null)
let nextKey = 0

interface ToastProps {
  message: string
  visible: boolean
  onHide: () => void
  durationMs?: number
  /**
   * Distance from the screen bottom that the toast should clear. Defaults to the
   * safe-area inset plus a default tab bar height.
   */
  offsetBottom?: number
}

/**
 * Transient message drawn by `ToastHost` above the navigator and tab bar. Owns its auto-dismiss
 * timer; the caller only toggles `visible`.
 */
export function Toast({ message, visible, onHide, durationMs = 2000, offsetBottom }: ToastProps) {
  useEffect(() => {
    if (!visible) {
      return
    }
    toastStore.set({ message, offsetBottom, key: ++nextKey })
    const timeout = setTimeout(onHide, durationMs)
    return () => {
      clearTimeout(timeout)
      toastStore.set(null)
    }
  }, [durationMs, message, offsetBottom, onHide, visible])

  return null
}

const shadow = [{ offsetX: 0, offsetY: 4, blurRadius: 6, color: '#0000001A' }]

/** Renders the current toast; mounted once, above everything, by `App`. */
export function ToastHost() {
  const toast = useStore(toastStore, (state) => state)
  const insets = useSafeAreaInsets()
  if (!toast) {
    return null
  }
  const bottom = toast.offsetBottom ?? DEFAULT_TAB_BAR_HEIGHT + insets.bottom

  return (
    <View isUserInteractionEnabled={false} style={styles.host(bottom)}>
      <Reveal key={toast.key} style={styles.toast}>
        <Box background="textPrimary" paddingX={4} paddingY={3} radius="xl" style={styles.shadow}>
          <Text color="backgroundPrimary" variant="label" weight="medium">
            {toast.message}
          </Text>
        </Box>
      </Reveal>
    </View>
  )
}

const styles = StyleSheet.create({
  host: (bottom: number) => ({
    position: 'absolute',
    left: 0,
    right: 0,
    bottom,
    alignItems: 'center',
    paddingHorizontal: 24,
  }),
  toast: { maxWidth: '90%' },
  shadow: { boxShadow: shadow },
})
