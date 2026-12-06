package com.margelo.nitro.app.viewfx

import android.view.View
import kotlin.math.atan2
import kotlin.math.roundToLong
import kotlin.math.sqrt

/**
 * React Native's `transform: [{ matrix }]` on Android: the matrix is decomposed into the View properties
 * (MatrixMathHelper.decomposeMatrix + BaseViewManager.setTransformProperty in facebook/react-native, MIT).
 */
internal object MatrixDecomposition {
  private const val EPSILON = .00001
  private val cameraDistanceNormalization = sqrt(5.0).toFloat()

  private class Result {
    val perspective = DoubleArray(4)
    val scale = DoubleArray(3)
    val translation = DoubleArray(3)
    val rotationDegrees = DoubleArray(3)
  }

  fun apply(view: View, matrix: DoubleArray) {
    val result = decompose(matrix)
    val density = view.resources.displayMetrics.density
    if (result == null) {
      reset(view)
      return
    }
    view.translationX = sanitize(result.translation[0].toFloat() * density)
    view.translationY = sanitize(result.translation[1].toFloat() * density)
    view.rotation = sanitize(result.rotationDegrees[2].toFloat())
    view.rotationX = sanitize(result.rotationDegrees[0].toFloat())
    view.rotationY = sanitize(result.rotationDegrees[1].toFloat())
    view.scaleX = sanitize(result.scale[0].toFloat())
    view.scaleY = sanitize(result.scale[1].toFloat())
    var inverted = result.perspective[2].toFloat()
    if (inverted == 0f) inverted = 0.00078125f
    val cameraDistance = -1 / inverted
    view.cameraDistance = sanitize(density * density * cameraDistance * cameraDistanceNormalization)
  }

  fun reset(view: View) {
    view.translationX = 0f
    view.translationY = 0f
    view.rotation = 0f
    view.rotationX = 0f
    view.rotationY = 0f
    view.scaleX = 1f
    view.scaleY = 1f
    view.cameraDistance = 0f
  }

  private fun sanitize(value: Float) = if (value.isFinite()) value else 0f

  private fun isZero(d: Double) = d > -EPSILON && d < EPSILON

  private fun decompose(m: DoubleArray): Result? {
    if (isZero(m[15])) return null
    val result = Result()
    val normalized = DoubleArray(16)
    val perspectiveMatrix = DoubleArray(16)
    for (i in 0..3) {
      for (j in 0..3) {
        val value = m[i * 4 + j] / m[15]
        normalized[i * 4 + j] = value
        perspectiveMatrix[i * 4 + j] = if (j == 3) 0.0 else value
      }
    }
    perspectiveMatrix[15] = 1.0
    if (isZero(determinant(perspectiveMatrix))) return null

    val perspective = result.perspective
    if (!isZero(normalized[3]) || !isZero(normalized[7]) || !isZero(normalized[11])) {
      val rhs = doubleArrayOf(normalized[3], normalized[7], normalized[11], normalized[15])
      val transposedInverse = transpose(inverse(perspectiveMatrix))
      multiplyVectorByMatrix(rhs, transposedInverse, perspective)
    } else {
      perspective[0] = 0.0
      perspective[1] = 0.0
      perspective[2] = 0.0
      perspective[3] = 1.0
    }

    result.translation[0] = normalized[12]
    result.translation[1] = normalized[13]
    result.translation[2] = normalized[14]

    val row = Array(3) { i -> doubleArrayOf(normalized[i * 4], normalized[i * 4 + 1], normalized[i * 4 + 2]) }
    val scale = result.scale
    scale[0] = length(row[0])
    normalize(row[0], scale[0])
    var skewXY = dot(row[0], row[1])
    combine(row[1], row[0], 1.0, -skewXY)
    scale[1] = length(row[1])
    normalize(row[1], scale[1])
    skewXY /= scale[1]
    val skewXZ = dot(row[0], row[2])
    combine(row[2], row[0], 1.0, -skewXZ)
    val skewYZ = dot(row[1], row[2])
    combine(row[2], row[1], 1.0, -skewYZ)
    scale[2] = length(row[2])
    normalize(row[2], scale[2])

    if (dot(row[0], cross(row[1], row[2])) < 0) {
      for (i in 0..2) {
        scale[i] *= -1.0
        row[i][0] *= -1.0
        row[i][1] *= -1.0
        row[i][2] *= -1.0
      }
    }

    val conv = 180 / Math.PI
    val rotation = result.rotationDegrees
    rotation[0] = roundTo3Places(-atan2(row[2][1], row[2][2]) * conv)
    rotation[1] = roundTo3Places(-atan2(-row[2][0], sqrt(row[2][1] * row[2][1] + row[2][2] * row[2][2])) * conv)
    rotation[2] = roundTo3Places(-atan2(row[1][0], row[0][0]) * conv)
    return result
  }

  private fun roundTo3Places(n: Double) = (n * 1000.0).roundToLong() * 0.001

  private fun length(a: DoubleArray) = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])

  private fun normalize(v: DoubleArray, norm: Double) {
    val inverse = 1.0 / norm
    v[0] *= inverse
    v[1] *= inverse
    v[2] *= inverse
  }

  private fun dot(a: DoubleArray, b: DoubleArray) = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

  private fun combine(a: DoubleArray, b: DoubleArray, aScale: Double, bScale: Double) {
    a[0] = aScale * a[0] + bScale * b[0]
    a[1] = aScale * a[1] + bScale * b[1]
    a[2] = aScale * a[2] + bScale * b[2]
  }

  private fun cross(a: DoubleArray, b: DoubleArray) =
    doubleArrayOf(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

  private fun multiplyVectorByMatrix(v: DoubleArray, m: DoubleArray, out: DoubleArray) {
    val (vx, vy, vz, vw) = v
    out[0] = vx * m[0] + vy * m[4] + vz * m[8] + vw * m[12]
    out[1] = vx * m[1] + vy * m[5] + vz * m[9] + vw * m[13]
    out[2] = vx * m[2] + vy * m[6] + vz * m[10] + vw * m[14]
    out[3] = vx * m[3] + vy * m[7] + vz * m[11] + vw * m[15]
  }

  private fun transpose(m: DoubleArray) =
    doubleArrayOf(
      m[0], m[4], m[8], m[12],
      m[1], m[5], m[9], m[13],
      m[2], m[6], m[10], m[14],
      m[3], m[7], m[11], m[15],
    )

  private fun determinant(m: DoubleArray): Double {
    val (m00, m01, m02, m03) = m.copyOfRange(0, 4)
    val (m10, m11, m12, m13) = m.copyOfRange(4, 8)
    val (m20, m21, m22, m23) = m.copyOfRange(8, 12)
    val (m30, m31, m32, m33) = m.copyOfRange(12, 16)
    return m03 * m12 * m21 * m30 - m02 * m13 * m21 * m30 - m03 * m11 * m22 * m30 + m01 * m13 * m22 * m30 +
      m02 * m11 * m23 * m30 - m01 * m12 * m23 * m30 - m03 * m12 * m20 * m31 + m02 * m13 * m20 * m31 +
      m03 * m10 * m22 * m31 - m00 * m13 * m22 * m31 - m02 * m10 * m23 * m31 + m00 * m12 * m23 * m31 +
      m03 * m11 * m20 * m32 - m01 * m13 * m20 * m32 - m03 * m10 * m21 * m32 + m00 * m13 * m21 * m32 +
      m01 * m10 * m23 * m32 - m00 * m11 * m23 * m32 - m02 * m11 * m20 * m33 + m01 * m12 * m20 * m33 +
      m02 * m10 * m21 * m33 - m00 * m12 * m21 * m33 - m01 * m10 * m22 * m33 + m00 * m11 * m22 * m33
  }

  private fun inverse(m: DoubleArray): DoubleArray {
    val det = determinant(m)
    if (isZero(det)) return m
    val (m00, m01, m02, m03) = m.copyOfRange(0, 4)
    val (m10, m11, m12, m13) = m.copyOfRange(4, 8)
    val (m20, m21, m22, m23) = m.copyOfRange(8, 12)
    val (m30, m31, m32, m33) = m.copyOfRange(12, 16)
    return doubleArrayOf(
      (m12 * m23 * m31 - m13 * m22 * m31 + m13 * m21 * m32 - m11 * m23 * m32 - m12 * m21 * m33 + m11 * m22 * m33) / det,
      (m03 * m22 * m31 - m02 * m23 * m31 - m03 * m21 * m32 + m01 * m23 * m32 + m02 * m21 * m33 - m01 * m22 * m33) / det,
      (m02 * m13 * m31 - m03 * m12 * m31 + m03 * m11 * m32 - m01 * m13 * m32 - m02 * m11 * m33 + m01 * m12 * m33) / det,
      (m03 * m12 * m21 - m02 * m13 * m21 - m03 * m11 * m22 + m01 * m13 * m22 + m02 * m11 * m23 - m01 * m12 * m23) / det,
      (m13 * m22 * m30 - m12 * m23 * m30 - m13 * m20 * m32 + m10 * m23 * m32 + m12 * m20 * m33 - m10 * m22 * m33) / det,
      (m02 * m23 * m30 - m03 * m22 * m30 + m03 * m20 * m32 - m00 * m23 * m32 - m02 * m20 * m33 + m00 * m22 * m33) / det,
      (m03 * m12 * m30 - m02 * m13 * m30 - m03 * m10 * m32 + m00 * m13 * m32 + m02 * m10 * m33 - m00 * m12 * m33) / det,
      (m02 * m13 * m20 - m03 * m12 * m20 + m03 * m10 * m22 - m00 * m13 * m22 - m02 * m10 * m23 + m00 * m12 * m23) / det,
      (m11 * m23 * m30 - m13 * m21 * m30 + m13 * m20 * m31 - m10 * m23 * m31 - m11 * m20 * m33 + m10 * m21 * m33) / det,
      (m03 * m21 * m30 - m01 * m23 * m30 - m03 * m20 * m31 + m00 * m23 * m31 + m01 * m20 * m33 - m00 * m21 * m33) / det,
      (m01 * m13 * m30 - m03 * m11 * m30 + m03 * m10 * m31 - m00 * m13 * m31 - m01 * m10 * m33 + m00 * m11 * m33) / det,
      (m03 * m11 * m20 - m01 * m13 * m20 - m03 * m10 * m21 + m00 * m13 * m21 + m01 * m10 * m23 - m00 * m11 * m23) / det,
      (m12 * m21 * m30 - m11 * m22 * m30 - m12 * m20 * m31 + m10 * m22 * m31 + m11 * m20 * m32 - m10 * m21 * m32) / det,
      (m01 * m22 * m30 - m02 * m21 * m30 + m02 * m20 * m31 - m00 * m22 * m31 - m01 * m20 * m32 + m00 * m21 * m32) / det,
      (m02 * m11 * m30 - m01 * m12 * m30 - m02 * m10 * m31 + m00 * m12 * m31 + m01 * m10 * m32 - m00 * m11 * m32) / det,
      (m01 * m12 * m20 - m02 * m11 * m20 + m02 * m10 * m21 - m00 * m12 * m21 - m01 * m10 * m22 + m00 * m11 * m22) / det,
    )
  }
}
