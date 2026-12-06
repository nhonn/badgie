import { ViewFx } from 'app-viewfx'
import type { ViewSpec } from 'nitro-ui-renderer'

export interface Transform2D {
  translateX?: number
  translateY?: number
  scale?: number
  /** Degrees. */
  rotate?: number
}

// Drivers run on every frame that changed any shared value; the last applied values skip unchanged native calls.
const applied2D = new WeakMap<ViewSpec, Required<Transform2D>>()
const appliedMatrix = new WeakMap<ViewSpec, readonly number[]>()
const appliedZ = new WeakMap<ViewSpec, number>()

/** The renderer's own transform setters, for views without a 3D matrix. */
export function setTransform2D(view: ViewSpec, { translateX = 0, translateY = 0, scale = 1, rotate = 0 }: Transform2D) {
  const last = applied2D.get(view)
  if (last?.translateX !== translateX || last.translateY !== translateY) view.setTranslation(translateX, translateY, 0)
  if (last?.scale !== scale) view.setScale(scale, scale, 1)
  if (last?.rotate !== rotate) view.setRotation(rotate)
  applied2D.set(view, { translateX, translateY, scale, rotate })
}

/** React Native's `transform: [{ matrix }]`. */
export function setMatrix(view: ViewSpec, matrix: readonly number[]): void {
  const last = appliedMatrix.get(view)
  if (last && last.every((value, index) => value === matrix[index])) return
  appliedMatrix.set(view, matrix)
  ViewFx.setTransform(view, matrix)
}

/** React Native's `zIndex`. */
export function setZ(view: ViewSpec, z: number): void {
  if (appliedZ.get(view) === z) return
  appliedZ.set(view, z)
  ViewFx.setZIndex(view, z)
}
