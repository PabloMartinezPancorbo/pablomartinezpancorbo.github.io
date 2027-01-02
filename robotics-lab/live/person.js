// A foam figure that walks across, as in the tests for emergency brakes. Its size is that of roblab/company.py.
import { T } from './stage.js'
import { KINDS } from './company.js'

const COLOURS = { head: '#d9a27a', legs: '#34505c', arms: '#f2a93b', body: '#f2a93b' }

/** Looks along +x. Returns the group and pose(metres walked). */
export function figure(stage, kind = 'person') {
  const group = new T.Group(), limbs = []
  for (const [what, a, b, r] of KINDS[kind].parts) {
    const low = new T.Vector3(...a), high = new T.Vector3(...b), long = low.distanceTo(high), swings = what == 'legs' || what == 'arms'
    const joint = new T.Group(), part = stage.solid(new T.CapsuleGeometry(r, long, 8, 18), COLOURS[what])
    joint.position.copy(swings ? high : low.clone().add(high).multiplyScalar(.5))
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), high.clone().sub(low).normalize())
    if (swings) part.position.copy(low).sub(high).multiplyScalar(.5)
    joint.add(part)
    group.add(joint)
    if (swings) limbs.push([joint, Math.sign(a[1]) * (what == 'legs' ? 1 : -1)])
  }
  const pose = walked => {
    const swing = .5 * Math.sin(walked * 4.2)
    for (const [joint, side] of limbs) joint.rotation.y = side * swing
  }
  return { group, pose }
}
