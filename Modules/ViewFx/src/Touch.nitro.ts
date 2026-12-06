import { Android, iOS, type HybridObject } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export * from '#nitro/TouchTracker'
export * from '#nitro/PinchTracker'

export type TouchPhase = 'began' | 'moved' | 'ended' | 'cancelled'

/** Points; `x`/`y` in the attached view, `windowX`/`windowY` in the window. `timestamp` in milliseconds. */
export interface TouchEvent {
  phase: TouchPhase
  x: number
  y: number
  windowX: number
  windowY: number
  timestamp: number
  pointerCount: number
}

/** `scale` is cumulative since `began`; the focal point is in view coordinates. */
export interface PinchEvent {
  phase: TouchPhase
  scale: number
  focalX: number
  focalY: number
}

/** Passive observer of the touches on a view; it never claims or blocks them. */
@iOS({ language: 'swift', implementation: { className: 'HybridTouchTracker' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridTouchTracker' } })
export declare class TouchTracker extends HybridObject {
  public constructor()
  attach(view: View): void
  detach(): void
  isEnabled: boolean
  onTouch?: (event: TouchEvent) => void
}

/** Passive two-finger pinch observer. */
@iOS({ language: 'swift', implementation: { className: 'HybridPinchTracker' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridPinchTracker' } })
export declare class PinchTracker extends HybridObject {
  public constructor()
  attach(view: View): void
  detach(): void
  isEnabled: boolean
  onPinch?: (event: PinchEvent) => void
}
