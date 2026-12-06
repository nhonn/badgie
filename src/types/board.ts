/** Where one card lies on the collection table. */
export interface Placement {
  /** Centre of the card, in points from the middle of the table. */
  x: number
  y: number
  /** Lean at rest, in degrees. */
  rotate: number
  /** Stacking order; the card moved last lies on top. */
  z: number
}
