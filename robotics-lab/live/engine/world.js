// The model that is simulated: the robot with this test's ground, loads and company in it. Same as roblab/world.py and Robot.on.
import { KINDS } from '../company.js'
import { eigen, matrix, quaternion } from './maths.js'
import { ground } from './scenario.js'
const { PI, cos, hypot, max, sin } = Math

const SIDE = 281, CELL = .05, REACH = 7 // the uneven ground: points along a side, m between them, m from the middle to the edge
const lastWorldbody = /<\/worldbody>(?![\s\S]*<\/worldbody>)/
const addBodies = (xml, bodies) => xml.replace(lastWorldbody, bodies + '</worldbody>')

/** Everything in a model that a test may change. It is put back before the next one. */
const CHANGED = ['actuator_gainprm', 'actuator_biasprm', 'actuator_forcerange', 'actuator_ctrllimited', 'actuator_forcelimited', 'jnt_actfrcrange', 'jnt_actfrclimited',
  'body_mass', 'body_inertia', 'body_ipos', 'body_iquat', 'geom_friction', 'pair_friction', 'dof_damping', 'dof_frictionloss', 'dof_armature']
export const remember = model => Object.fromEntries(CHANGED.filter(name => model[name]).map(name => [name, model[name].slice()]))
export const putBack = (model, kept) => { for (const name in kept) model[name].set(kept[name]) }

/** The heights of uneven ground, and the largest of them. */
export function landscape(terrain) {
  const heights = new Float32Array(SIDE * SIDE), at = i => -REACH + i * CELL
  let top = 0
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) top = max(top, heights[j * SIDE + i] = ground(terrain, at(i), at(j)))
  return { heights, top: max(top, .001) }
}

export function withGround(xml, top) {
  const floor = xml.match(/<geom[^>]*type="plane"[^>]*>/)[0]
  const land = `<hfield name="land" nrow="${SIDE}" ncol="${SIDE}" size="${REACH} ${REACH} ${top} .5"/>`
  const out = xml.replace(floor, floor.replace('type="plane"', 'type="hfield" hfield="land"').replace(/ size="[^"]*"/, ''))
  return out.includes('<asset>') ? out.replace('<asset>', '<asset>' + land) : out.replace('<worldbody>', `<asset>${land}</asset><worldbody>`)
}

/** Boxes on strings. `places` is where they start, `bodies` what they hang from. */
export function withHanging(xml, loads, places, bodies) {
  const boxes = loads.map(({ kg }, i) => {
    const half = .5 * (kg / 1000) ** (1 / 3), box = `<geom type="box" size="${half} ${half} ${half}" mass="${kg}" contype="0" conaffinity="0"/>`
    return `<body name="hanging${i}" pos="${places[i].join(' ')}"><freejoint/>${box}</body>`
  })
  const strings = loads.map(({ swing }, i) => `<connect body1="hanging${i}" body2="${bodies[i]}" anchor="0 0 ${swing}"/>`)
  return addBodies(xml, boxes.join('')).replace('</mujoco>', `<equality>${strings.join('')}</equality></mujoco>`)
}

/** A person, a child or a dog: the same bodies as in roblab/company.py. */
export const withCompany = (xml, others) => addBodies(xml, others.map(standIn).join(''))

function standIn({ kind, x, y, facing }, i) {
  const { kg, high, parts } = KINDS[kind], half = facing * PI / 360
  const volumes = parts.map(([, a, b, r]) => r * r * (hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 4 / 3 * r)), all = volumes.reduce((a, b) => a + b)
  const touches = 'contype="2147483647" conaffinity="1"', skin = 'solref="-25000 -400" priority="2" friction=".6 .005 .0001"'
  const limbs = parts.map(([, a, b, r], n) => `<geom type="capsule" fromto="${[...a, ...b].join(' ')}" size="${r}" mass="${kg * .97 * volumes[n] / all}" ${touches} ${skin}/>`)
  const sole = kind == 'dog' ? [.3, .12] : [.13 * high / 1.75, .17 * high / 1.75]
  const feet = `<geom type="box" pos="0 0 .01" size="${sole[0]} ${sole[1]} .01" mass="${kg * .03}" ${touches} friction=".8 .005 .0001"/>`
  return `<body name="${kind}${i}" pos="${x} ${y} 0" quat="${cos(half)} 0 0 ${sin(half)}"><freejoint/>${limbs.join('')}${feet}</body>`
}

/** A small heavy box becomes part of the body: new mass, centre and inertia (parallel axes). */
export function carry(model, body, kg, at) {
  const b = body * 3, q = model.body_iquat.subarray(body * 4, body * 4 + 4), mass = model.body_mass[body], three = [0, 1, 2]
  const centre = three.map(i => model.body_ipos[b + i]), middle = centre.map((v, i) => (mass * v + kg * at[i]) / (mass + kg))
  const axes = matrix(q[0], q[1], q[2], q[3]), own = three.map(i => model.body_inertia[b + i])
  const inertia = three.map(i => three.map(j => three.reduce((sum, k) => sum + axes[i * 3 + k] * own[k] * axes[j * 3 + k], 0)))
  const addMoved = (offset, weight) => {
    const square = offset[0] ** 2 + offset[1] ** 2 + offset[2] ** 2
    for (const i of three) for (const j of three) inertia[i][j] += weight * ((i == j ? square : 0) - offset[i] * offset[j])
  }
  addMoved(centre.map((v, i) => v - middle[i]), mass)
  addMoved(at.map((v, i) => v - middle[i]), kg)
  for (const i of three) inertia[i][i] += kg * (kg / 1000) ** (2 / 3) / 6

  const [values, vectors] = eigen(inertia), turned = quaternion(vectors)
  model.body_mass[body] = mass + kg
  for (const i of three) { model.body_ipos[b + i] = middle[i]; model.body_inertia[b + i] = values[i] }
  for (let i = 0; i < 4; i++) model.body_iquat[body * 4 + i] = turned[i]
}
