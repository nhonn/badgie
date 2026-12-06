/**
 * Turns a view in depth about its own centre and projects it: `spin` in the plane of the screen,
 * then `pitch` about its level axis and `turn` about its upright one. Angles in radians. Column-major 4x4.
 *
 * `lift` moves the view toward the camera. iOS draws views with 3D transforms in one shared space, so
 * the half of a turned view that falls behind the screen's plane is hidden by whatever lies in that
 * plane; lifting the view by as much as its far edge recedes keeps all of it in front.
 * `scale` sizes the view in its own plane, since a matrix must be the only transform.
 */
export function tiltMatrix(pitch: number, turn: number, spin: number, lift: number, perspective: number, scale = 1) {
  const cp = Math.cos(pitch)
  const sp = Math.sin(pitch)
  const ct = Math.cos(turn)
  const st = Math.sin(turn)
  const cs = Math.cos(spin)
  const ss = Math.sin(spin)

  // Images of the view's x axis, y axis and outward normal after pitch and turn: screen x, screen y, depth toward the camera.
  const x = [ct, st * sp, -st * cp]
  const y = [0, cp, sp]
  const n = [st, -ct * sp, ct * cp]

  // The last row divides by distance from the camera.
  return [
    (x[0] * cs - x[1] * ss) * scale,
    (x[0] * ss + x[1] * cs) * scale,
    x[2] * scale,
    (-x[2] / perspective) * scale,
    (y[0] * cs - y[1] * ss) * scale,
    (y[0] * ss + y[1] * cs) * scale,
    y[2] * scale,
    (-y[2] / perspective) * scale,
    n[0] * cs - n[1] * ss,
    n[0] * ss + n[1] * cs,
    n[2],
    -n[2] / perspective,
    0,
    0,
    lift,
    1 - lift / perspective,
  ]
}
