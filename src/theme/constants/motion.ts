/**
 * Motion Constants
 * Spring configs for Reanimated `withSpring`. Reduce Motion needs no extra code:
 * Reanimated skips to the final value when the system setting is on.
 */

export const Springs = {
  /** Release of a pressed control: slow and soft, settles without a visible bounce. */
  press: { damping: 20, stiffness: 120, mass: 1 },
  /** Large objects coming to rest (the card ring): about twice as slow as `press`, no overshoot. */
  drift: { damping: 16, stiffness: 60, mass: 1 },
  /** Opacity, color and glow: never overshoots. */
  effects: { damping: 80, stiffness: 1600, mass: 1 },
} as const

/** `Springs` as UIKit-style springs for `view.animateSpring(duration, dampingRatio, …)` (seconds). */
export const NativeSprings = {
  press: { duration: 0.4, dampingRatio: 0.91 },
  drift: { duration: 0.52, dampingRatio: 1 },
  effects: { duration: 0.1, dampingRatio: 1 },
} as const
/** Scale of a control while it is held down. */
export const PRESS_SCALE = 0.96

/** How long a control takes to sink to `PRESS_SCALE`. */
export const PRESS_IN_MS = 160

/** Entrance of screen content: fade in while rising `ENTER_RISE` points. */
export const ENTER_MS = 550
export const ENTER_RISE = 8
/** Delay between consecutive entrances in a staggered group. */
export const STAGGER_MS = 60

/** The badge card travelling between the home ring and the card screen. */
export const TRAVEL_MS = 650
