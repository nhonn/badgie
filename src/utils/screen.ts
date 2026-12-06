/** Pixels per point of the main screen, set once the first window exists (`src/index.tsx`). */
export let displayScale = 1

export function setDisplayScale(scale: number): void {
  displayScale = scale
}
