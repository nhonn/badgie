import { makeMutable, type SharedValue } from '../../motion'

/**
 * Where the front card stands on the home ring, so the card screen can start and end its card there.
 * The ring keeps moving under that screen (hover settling, a spin or tilt still springing to rest),
 * so the parts that move are live values, read every frame of the trip.
 */
export interface CardOrigin {
  /** Centre of the ring's stage in window coordinates, before the hover: the point the ring matrix is applied around. */
  cx: number
  cy: number
  /** How far the hovering ring is off `cy`. */
  lift: SharedValue<number>
  /** The front card's turn round the ring; 0 when it faces the camera. */
  angle: SharedValue<number>
  tilt: SharedValue<number>
  width: number
  roll: number
  reach: number
  perspective: number
}

/** Set by home when the front card is pressed; read by the card screen as it mounts. Kept out of worklet captures. */
export const cardOrigin: { current: CardOrigin | null } = { current: null }

/** True while the card screen draws the travelling card, so the ring hides its own copy. */
export const cardCovered = makeMutable(false)

/**
 * Places a card in the ring's 3D space: pushed out to `reach`, turned round the ring's centre by
 * `angle`, tipped toward the camera, leaned, then projected. Column-major 4x4.
 */
export function ringCardMatrix(angle: number, tilt: number, roll: number, reach: number, perspective: number) {
  const ca = Math.cos(angle)
  const sa = Math.sin(angle)
  const ct = Math.cos(tilt)
  const st = Math.sin(tilt)
  const cr = Math.cos(roll)
  const sr = Math.sin(roll)

  // Images of the card's x axis, y axis and outward normal, as screen x, screen y and depth toward the camera.
  const xx = ca * cr + sa * st * sr
  const xy = ca * sr - sa * st * cr
  const xz = -sa * ct
  const yx = -ct * sr
  const yy = ct * cr
  const yz = -st
  const nx = sa * cr - ca * st * sr
  const ny = sa * sr + ca * st * cr
  const nz = ca * ct

  // The last row divides by distance from the camera.
  return [
    xx,
    xy,
    xz,
    -xz / perspective,
    yx,
    yy,
    yz,
    -yz / perspective,
    nx,
    ny,
    nz,
    -nz / perspective,
    reach * nx,
    reach * ny,
    reach * nz,
    1 - (reach * nz) / perspective,
  ]
}
