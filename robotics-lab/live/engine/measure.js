// What is measured while a test runs: what real motors can do, what a movement costs, and who was hit.
import { eachContact, onFloor, pressing } from './contacts.js'
import { KINDS } from '../company.js'
const { abs, hypot, max, min, round } = Math
const WINDOW = .01 // s over which a knock is averaged

/** Real motors: weaker the faster they turn, and with friction, as published for this robot. Same rules as roblab/motors.py. */
export class Motors {
  constructor(robot, model) {
    this.robot = robot
    this.table = robot.motors.table.map(line => { // nothing where nothing was published
      if (!line) return null
      const [drive, brake, full, top, rub, drag, rotor] = line
      return { drive, brake, full, top, rub, drag, rotor }
    })
    this.table.forEach((motor, i) => {
      if (!motor) return
      const dof = robot.vadr[i]
      model.actuator_forcelimited[i] = 1
      model.actuator_forcerange[i * 2] = -motor.brake
      model.actuator_forcerange[i * 2 + 1] = motor.brake
      model.jnt_actfrclimited[model.actuator_trnid[i * 2]] = 0
      if (motor.rub != null) model.dof_frictionloss[dof] = motor.rub
      if (motor.drag != null) model.dof_damping[dof] = max(model.dof_damping[dof], motor.drag)
      if (motor.rotor != null) model.dof_armature[dof] = motor.rotor
    })
  }

  /** Before every step: what each motor can do at the speed it has now. */
  limit(model, d) {
    const range = model.actuator_forcerange, speeds = d.qvel
    this.high ||= this.table.map((_, i) => range[i * 2 + 1]) // after the faults of this test
    this.table.forEach((motor, i) => {
      if (!motor) return
      const speed = speeds[this.robot.vadr[i]]
      const left = motor.top == null ? 1 : max(0, min(1, (motor.top - abs(speed)) / max(motor.top - motor.full, 1e-9)))
      let brake = this.high[i], drive = brake * motor.drive / motor.brake * left
      const bend = this.robot.motors.bend[i]
      if (bend) { // a linkage: the lever changes with the angle
        const lever = between(bend, d.qpos[this.robot.qadr[i]]) / motor.drive
        brake *= lever
        drive *= lever
      }
      range[i * 2 + 1] = speed > 0 ? drive : brake
      range[i * 2] = -(speed < 0 ? drive : brake)
    })
  }
}

/** The value at x of a line through these points. */
function between(points, x) {
  let i = 0
  while (i < points.length - 2 && points[i + 1][0] < x) i++
  const [x0, y0] = points[i], [x1, y1] = points[i + 1]
  return y0 + (y1 - y0) * max(0, min(1, (x - x0) / (x1 - x0)))
}

export const REGIONS = ['head', 'body', 'arms', 'legs']
const HEAD = .88 // share of its height above which a humanoid's body counts as its head

/** What a movement costs: energy, and how the robot meets the ground. Same rules as roblab/toll.py. */
export class Toll {
  constructor(bench) {
    this.bench = bench
    this.energy = 0 // J
    this.power = 0 // W, smoothed
    this.peak = [0, 0, 0, 0] // N for every region
    this.sum = [0, 0, 0, 0]
    this.past = []
    this.window = max(1, round(WINDOW / bench.dt))
    this.swept = 0 // m, the room it needed
    this.fall = null
    this.last = null // the fall before
  }

  step() {
    const { d, dt, nu } = this.bench, force = d.actuator_force, speed = d.actuator_velocity
    let power = 0
    for (let i = 0; i < nu; i++) { const work = force[i] * speed[i]; if (work > 0) power += work } // braking gives nothing back
    this.energy += power * dt
    this.power += (power - this.power) * min(1, dt / .5)
    this.knocks()
  }

  knocks() {
    const { bench } = this, { m, d, R } = bench, now = [0, 0, 0, 0]
    let any = false
    eachContact(d, contact => {
      const geom = onFloor(contact, R.floor)
      if (geom < 0 || bench.feet.has(geom) || contact.efc_address < 0) return
      const force = pressing(d, contact, bench.round), body = m.geom_bodyid[geom]
      if (body >= bench.nb) return // not a part of the robot
      now[this.region(body, contact.pos)] += force
      any ||= force > 0
    })
    if (any || this.past.length) {
      if (this.past.length == this.window) { const oldest = this.past.shift(); for (let i = 0; i < 4; i++) this.sum[i] -= oldest[i] }
      this.past.push(now)
      for (let i = 0; i < 4; i++) { this.sum[i] += now[i]; this.peak[i] = max(this.peak[i], this.sum[i] / this.window) }
    }
    if (any && this.fall && !this.fall.first) this.fall.first = REGIONS[now.indexOf(max(...now))]
  }

  /** The region of a body, at this point of it: the top of a humanoid's trunk is its head. */
  region(body, point) {
    const { R, d } = this.bench, region = R.regions[body]
    if (region != 1 || !R.tall) return region
    const places = d.xpos, axes = d.xmat, [homePlaces, homeAxes] = this.bench.home(), b = body * 3, a = body * 9
    const away = [0, 1, 2].map(i => point[i] - places[b + i])
    const inBody = [0, 1, 2].map(i => axes[a + i] * away[0] + axes[a + 3 + i] * away[1] + axes[a + 6 + i] * away[2])
    const heightWhenStanding = homePlaces[b + 2] + homeAxes[a + 6] * inBody[0] + homeAxes[a + 7] * inBody[1] + homeAxes[a + 8] * inBody[2]
    return heightWhenStanding > HEAD * R.tall ? 0 : 1
  }

  /** At every check: a fall begins at 45 degrees and is over when the robot stands. */
  look(t, falling, up) {
    const { d, R, nb } = this.bench, geoms = d.geom_xpos, bodies = d.xpos
    if (falling && !this.fall) {
      const middle = axis => R.feet.reduce((sum, foot) => sum + geoms[foot * 3 + axis], 0) / R.feet.length
      this.fall = this.last = { at: t, from: this.energy, x: middle(0), y: middle(1) }
    }
    const fall = this.fall
    if (!fall) return
    for (let i = 1; i < nb; i++) this.swept = max(this.swept, hypot(bodies[i * 3] - fall.x, bodies[i * 3 + 1] - fall.y))
    if (!up) return
    fall.up = t - fall.at
    fall.energy = this.energy - fall.from
    this.fall = null
  }

  get result() {
    const { last } = this, peaks = Object.fromEntries(REGIONS.map((region, i) => [region, round(this.peak[i])]))
    const landing = last && { ...peaks, swept: +this.swept.toFixed(2), first: last.first, up: last.up, energy: last.energy }
    return { energy: +this.energy.toFixed(2), landing }
  }
}

/** Who was hit, on what, how hard, and who was knocked over. Same rules as roblab/company.py. */
export class Touch {
  constructor(bench) {
    this.bench = bench
    this.window = max(1, round(WINDOW / bench.dt))
    const first = bench.nb + bench.up.length, bodyOf = bench.m.geom_bodyid
    this.who = bench.s.others.map(({ kind }, i) => ({ kind, body: first + i, parts: {}, push: 0, down: false, at: null, past: [] }))
    this.firstGeom = {} // of every one of them
    for (let geom = bodyOf.length - 1; geom >= 0; geom--) if (bodyOf[geom] >= first) this.firstGeom[bodyOf[geom]] = geom
  }

  step() {
    const { bench, who } = this, { d } = bench, bodyOf = bench.m.geom_bodyid, now = who.map(() => ({}))
    eachContact(d, contact => {
      const [theirs, ours] = bodyOf[contact.geom1] < bodyOf[contact.geom2] ? [contact.geom2, contact.geom1] : [contact.geom1, contact.geom2]
      const j = who.findIndex(one => one.body == bodyOf[theirs]), robot = bodyOf[ours] > 0 && bodyOf[ours] < bench.nb
      if (j < 0 || !robot || contact.efc_address < 0) return
      const force = pressing(d, contact, bench.round)
      const part = KINDS[who[j].kind].parts[theirs - this.firstGeom[bodyOf[theirs]]]?.[0] || 'feet'
      now[j][part] = (now[j][part] || 0) + force
      who[j].push += force * bench.dt
      who[j].at ??= bench.t
    })
    who.forEach((one, j) => {
      one.past.push(now[j])
      if (one.past.length > this.window) one.past.shift()
      for (const part of new Set(one.past.flatMap(Object.keys))) {
        const average = one.past.reduce((sum, moment) => sum + (moment[part] || 0), 0) / this.window
        one.parts[part] = max(one.parts[part] || 0, average)
      }
    })
  }

  look() { for (const one of this.who) one.down ||= this.bench.d.xmat[one.body * 9 + 8] < .7 }

  get result() {
    return this.who.map(one => ({
      kind: one.kind, hit: one.at != null, at: one.at,
      force: Object.fromEntries(Object.entries(one.parts).map(([part, force]) => [part, round(force)])),
      push: +one.push.toFixed(1), knocked_over: one.down
    }))
  }
}
