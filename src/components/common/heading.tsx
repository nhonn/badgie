import { Text } from '../../ui'

const SIZES = {
  display: 'display',
  title: 'title',
} as const

const TONES = {
  /** On a shader or card canvas (always dark). */
  canvas: 'canvasText',
  /** On themed (light/dark) screens. */
  themed: 'textPrimary',
} as const

/**
 * The Fraunces line of a screen. Light weight by default, regular italic for emphasis;
 * those are the only serif faces loaded, so there is no bold. Wraps to two lines at most.
 */
export function Heading({
  children,
  size = 'display',
  tone = 'canvas',
  italic = false,
}: {
  children: string
  size?: keyof typeof SIZES
  tone?: keyof typeof TONES
  italic?: boolean
}) {
  return (
    <Text color={TONES[tone]} font={italic ? 'headingItalic' : 'headingLight'} numberOfLines={2} variant={SIZES[size]}>
      {children}
    </Text>
  )
}
