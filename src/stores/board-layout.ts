import { CARD_ASPECT } from '../components/cards/card-face'
import type { Placement } from '../types/board'

export const BOARD_CARD_WIDTH = 140
export const BOARD_CARD_HEIGHT = BOARD_CARD_WIDTH / CARD_ASPECT
/** The table reaches this far from its middle in every direction, in points at 1x zoom. */
export const BOARD_HALF = 2400
export const MIN_ZOOM = 0.2
export const MAX_ZOOM = 2

/** Cards stop this far short of the table's edge. */
const EDGE = 32
const REACH_X = BOARD_HALF - BOARD_CARD_WIDTH / 2 - EDGE
const REACH_Y = BOARD_HALF - BOARD_CARD_HEIGHT / 2 - EDGE

const GRID_GAP = 24
const STEP_X = BOARD_CARD_WIDTH + GRID_GAP
const STEP_Y = BOARD_CARD_HEIGHT + GRID_GAP
const FIT_PAD = 32

/** How a card comes to lie: how far off its spot, how much it leans, and the share of a card's size two centres keep apart. */
interface Toss {
  drift: number
  lean: number
  share: number
}
// Neighbouring spots are a card and `GRID_GAP` apart, so twice the drift must stay under what `share` leaves free.
const GENTLE: Toss = { drift: 10, lean: 5, share: 0.9 }
const LOOSE: Toss = { drift: 30, lean: 11, share: 0.7 }
/** Scatter picks from this many spots per card, so every toss leaves different gaps. */
const SCATTER_ROOM = 1.5

export interface Camera {
  /** Offset of the table's middle from the middle of the viewport, in screen points. */
  x: number
  y: number
  scale: number
}

interface Point {
  x: number
  y: number
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function clampCardX(x: number): number {
  return clamp(x, -REACH_X, REACH_X)
}

export function clampCardY(y: number): number {
  return clamp(y, -REACH_Y, REACH_Y)
}

const wobble = (max: number) => (Math.random() * 2 - 1) * max

/** Resting spots in staggered rows over the whole table, nearest the middle first. */
const SPOTS: Point[] = []
const COLUMNS = Math.floor((REACH_X - STEP_X / 2) / STEP_X)
const ROWS = Math.floor(REACH_Y / STEP_Y)
for (let row = -ROWS; row <= ROWS; row++) {
  for (let column = -COLUMNS; column <= COLUMNS; column++) {
    SPOTS.push({ x: (column + (row % 2 === 0 ? 0 : 0.5)) * STEP_X, y: row * STEP_Y })
  }
}
// Counted in spots, not points, so the pile grows as tall and narrow as a card.
const fromMiddle = (spot: Point) => Math.hypot(spot.x / STEP_X, spot.y / STEP_Y)
SPOTS.sort((a, b) => fromMiddle(a) - fromMiddle(b))

const tossed = (spot: Point, how: Toss, z: number): Placement => ({
  x: clampCardX(spot.x + wobble(how.drift)),
  y: clampCardY(spot.y + wobble(how.drift)),
  rotate: wobble(how.lean),
  z,
})

/** Where a new card lands: the free spot nearest the middle, on top of the pile, leaning a little. */
export function placeCard(taken: Placement[]): Placement {
  const top = taken.reduce((highest, placement) => Math.max(highest, placement.z), 0)
  const free = SPOTS.find(
    (spot) =>
      !taken.some(
        (other) =>
          Math.abs(spot.x - other.x) < BOARD_CARD_WIDTH * GENTLE.share &&
          Math.abs(spot.y - other.y) < BOARD_CARD_HEIGHT * GENTLE.share,
      ),
  )
  // A full table takes the card anywhere.
  return tossed(free ?? { x: wobble(REACH_X), y: wobble(REACH_Y) }, GENTLE, top + 1)
}

/** Every card squared up in a grid around the middle, in `ids` order. */
export function tidyLayout(ids: string[]): Record<string, Placement> {
  const columns = Math.max(1, Math.round(Math.sqrt(ids.length)))
  const rows = Math.ceil(ids.length / columns)

  return Object.fromEntries(
    ids.map((id, index) => [
      id,
      {
        x: clampCardX(((index % columns) - (columns - 1) / 2) * STEP_X),
        y: clampCardY((Math.floor(index / columns) - (rows - 1) / 2) * STEP_Y),
        rotate: 0,
        z: index + 1,
      },
    ]),
  )
}

/** Every card tossed back onto the table: other spots, loose overlaps, stronger leans. */
export function scatterLayout(ids: string[]): Record<string, Placement> {
  const spots = SPOTS.slice(0, Math.ceil(ids.length * SCATTER_ROOM) + 2)
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[spots[i], spots[j]] = [spots[j] as Point, spots[i] as Point]
  }

  return Object.fromEntries(
    ids.map((id, index) => [id, tossed(spots[index] ?? { x: wobble(REACH_X), y: wobble(REACH_Y) }, LOOSE, index + 1)]),
  )
}

/**
 * The camera that shows every card at once, in the part of the viewport that `inset` leaves free.
 * Never zooms in past 1x.
 */
export function fitCamera(
  placements: Placement[],
  view: { width: number; height: number },
  inset: { top: number; bottom: number },
): Camera {
  const lift = (inset.top - inset.bottom) / 2
  if (placements.length === 0) {
    return { x: 0, y: lift, scale: 1 }
  }

  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const { x, y } of placements) {
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }

  const width = maxX - minX + BOARD_CARD_WIDTH + FIT_PAD * 2
  const height = maxY - minY + BOARD_CARD_HEIGHT + FIT_PAD * 2
  const room = Math.max(view.height - inset.top - inset.bottom, 1)
  const scale = clamp(Math.min(view.width / width, room / height), MIN_ZOOM, 1)

  return { x: (-(minX + maxX) / 2) * scale, y: lift - ((minY + maxY) / 2) * scale, scale }
}
