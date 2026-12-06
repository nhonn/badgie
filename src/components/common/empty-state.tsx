import { Box, Text } from '../../ui'
import { Heading } from './heading'
import { PillButton } from './pill-button'

// max-w: about 35 characters at body size.
const messageLayout = { maxWidth: 280 } as const

/**
 * What a screen shows when it has nothing, or could not find what it was asked for:
 * one serif line, an optional plain sentence saying what to do, and at most one action.
 */
export function EmptyState({
  title,
  message,
  action,
  tone = 'canvas',
}: {
  title: string
  message?: string
  action?: { label: string; onPress: () => void }
  tone?: 'canvas' | 'themed'
}) {
  return (
    <Box gap={6}>
      <Box gap={2}>
        <Heading tone={tone}>{title}</Heading>
        {message ? (
          <Text color={tone === 'canvas' ? 'canvasTextMuted' : 'textSecondary'} layout={messageLayout}>
            {message}
          </Text>
        ) : null}
      </Box>
      {action ? (
        <Box layout={{ alignSelf: 'flex-start' }}>
          <PillButton
            label={action.label}
            onPress={action.onPress}
            variant={tone === 'canvas' ? 'canvas' : 'primary'}
          />
        </Box>
      ) : null}
    </Box>
  )
}
