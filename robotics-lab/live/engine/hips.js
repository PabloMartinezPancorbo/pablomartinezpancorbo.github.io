// Hips that are tilted, for networks that only know straight ones. The same as roblab/tilted_hips.py, where it is explained.
import { around, clamp, into, product } from './maths.js'
const { abs, asin, atan2, cos, max, sin } = Math
const STEEP = .2
const transposed = M => [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]]
const thigh = (pitch, roll, yaw) => product(product(around([0, 1, 0], pitch), around([1, 0, 0], roll)), around([0, 0, 1], yaw))
const angles = M => [atan2(M[2], M[8]), asin(clamp(-M[5], -1, 1)), atan2(M[3], M[4])]

/** Changes the three angles of each leg in this row, from those of straight hips to those of the motors. */
export function toMotors(row, hips) {
  for (const { at, tilt } of hips) {
    const turned = angles(product(around([1, 0, 0], tilt), thigh(...at.map(k => row[k]))))
    turned[1] -= tilt
    at.forEach((k, n) => row[k] = turned[n])
  }
  return row
}

/** The other way round, for the angles and the speeds of the motors. */
export function toStraight(row, speeds, hips) {
  for (const { at, tilt } of hips) {
    const [pitch, roll, yaw] = at.map(k => row[k]), [first, second, third] = at.map(k => speeds[k]), back = around([1, 0, 0], -tilt)
    const straight = angles(product(back, thigh(pitch, roll + tilt, yaw)))
    const turning = into(transposed(back), turn(pitch, roll + tilt, first, second, third)), swift = rates(straight[0], straight[1], turning)
    at.forEach((k, n) => { row[k] = straight[n]; speeds[k] = swift[n] })
  }
}

/** How the thigh turns, from the speeds of pitch, roll and yaw. */
const turn = (pitch, roll, first, second, third) => [
  cos(pitch) * second + sin(pitch) * cos(roll) * third,
  first - sin(roll) * third,
  -sin(pitch) * second + cos(pitch) * cos(roll) * third]

function rates(pitch, roll, [x, y, z]) {
  const level = cos(roll), third = (sin(pitch) * x + cos(pitch) * z) / ((level < 0 ? -1 : 1) * max(abs(level), STEEP))
  return [y + sin(roll) * third, cos(pitch) * x - sin(pitch) * z, third]
}
