// The test bench of roblab/sim.py in the browser: one robot, one controller, one test, step by step. No drawing here: the page and the training workers both use it.
//
// The page reads these from it (short, because they are read everywhere):
//   R the robot · s the test · m, d MuJoCo's model and its state · t, k time in seconds and steps · dt one step · P the pushes, x the numbers so far
//   mind the controller · toll, touch what it cost and who was hit · fell when it fell, or null · isdown lying right now · steady 1 balanced, 0 about to fall
import { eachContact, onFloor } from './contacts.js'
import { KINDS } from '../company.js'
import { chance, degrees, into, matrix } from './maths.js'
import { Motors, Toll, Touch } from './measure.js'
import { climb, VERDICTS } from './judges.js'
import { CALM_FOR, FALL_HEIGHT, FALL_TILT, NEAR_FOOT, RULES, STANDING_TILT } from './rules.js'
import { full, ground, stageAt, told, usualPush } from './scenario.js'
import { carry, landscape, putBack, remember, withCompany, withGround, withHanging } from './world.js'
const { PI, atan2, ceil, cos, hypot, max, min, round, sin, sqrt } = Math

const GRAVITY = 9.81
const CHECK_EVERY = .02 // s
const NOISE = { position: .01, lin: .1, gyro: .1, tilt: .02, joint: .01, speed: .5 } // as in roblab/senses.py

export class Bench {
  constructor(mujoco, robot) {
    this.mj = mujoco
    this.R = robot
    this.nq = robot.q0.length
    this.nu = robot.joints.length
    this.nb = robot.bodies.length
    this.feet = new Set(robot.feet)
  }

  /** The whole test at once. `tune` and its numbers are a learned correction. */
  run(test, mind, tune, numbers) {
    this.done = this.live = false
    this.after = 0
    this.start(test, mind, tune, numbers)
    while (this.step());
    return this.result
  }

  dispose() { this.d?.delete(); this.m0?.delete() }

  // ---- places on the robot ----
  get t() { return this.k * this.dt }
  height(x, y) { return this.s.terrain.kind == 'flat' ? 0 : ground(this.s.terrain, x, y) }
  /** The body a motor moves. */
  jbody(motor) { return this.m.jnt_bodyid[this.m.actuator_trnid[motor * 2]] }

  /** A body by its name or its place ("@left_hand"); the trunk when there is none. */
  body(name) {
    const { parts, bodies, trunk } = this.R
    if (!name) return trunk
    if (name[0] == '@') return parts[name] ?? parts[name.replace('@', '@front_')] ?? trunk
    const i = bodies.indexOf(name)
    return i < 0 ? trunk : i
  }

  /** Where on that body a load sits: @back and @chest are places on the trunk. */
  place(load) {
    const place = this.R.places?.[load.body] || [0, 0, 0]
    return load.offset.map((v, i) => v + place[i])
  }

  /** Positions and axes of all bodies in the start pose. */
  home() {
    if (this.standing) return this.standing
    const model = this.mj.MjModel.from_xml_string(this.R.xml), d = new this.mj.MjData(model)
    d.qpos.set(this.R.q0)
    this.mj.mj_kinematics(model, d)
    this.standing = [d.xpos.slice(), d.xmat.slice()]
    this.own = { kilos: [...model.body_mass], middles: model.body_ipos.slice() }   // without anything on it
    d.delete()
    model.delete()
    return this.standing
  }

  /** What the robot itself weighs: kg of every body, and where its middle is. */
  weight() {
    this.home()
    return this.own
  }

  /** Where the boxes on strings hang when it starts. */
  hangingPlaces(loads) {
    const [places, axes] = this.home()
    return loads.map(load => {
      const body = this.body(load.body), at = this.place(load), a = body * 9
      return [0, 1, 2].map(i => places[body * 3 + i] + axes[a + i * 3] * at[0] + axes[a + i * 3 + 1] * at[1] + axes[a + i * 3 + 2] * at[2] - (i == 2 ? load.swing : 0))
    })
  }

  // ---- before it starts ----
  start(test, mind, tune = null, numbers = null) {
    this.s = full(test)
    this.mind = mind
    this.tune = tune
    this.numbers = numbers
    this.build()
    this.rng = chance(this.s.seed + 1) // one source of chance, always drawn from in the same order
    this.mj.mj_resetData(this.m, this.d)
    this.tiltGravity()
    this.changeBodies()
    this.changeMotors()
    this.putOnItsFeet()
    this.setClock()
    this.startMeasuring()
    return this
  }

  /** Other ground, hanging things and company need another model; everything else is changed in place. */
  build() {
    const { terrain, loads, others } = this.s, uneven = terrain.kind != 'flat', hanging = loads.filter(load => load.swing)
    const key = JSON.stringify([uneven ? terrain : 0, hanging, others])
    if (this.key == key) return putBack(this.m, this.kept)
    this.key = key
    this.dispose()
    let xml = this.R.xml
    const land = uneven ? landscape(terrain) : null
    if (land) xml = withGround(xml, land.top)
    this.up = hanging
    this.hangAt = hanging.length ? this.hangingPlaces(hanging) : []
    if (hanging.length) xml = withHanging(xml, hanging, this.hangAt, hanging.map(load => this.R.bodies[this.body(load.body)]))
    if (others.length) xml = withCompany(xml, others)
    this.m = this.m0 = this.mj.MjModel.from_xml_string(xml)
    if (land) { const field = this.m.hfield_data; for (let i = 0; i < land.heights.length; i++) field[i] = land.heights[i] / land.top }
    this.d = new this.mj.MjData(this.m)
    this.kept = remember(this.m)
  }

  /** Tilting gravity over flat ground is the same physics as tilting the ground. */
  tiltGravity() {
    const slope = this.s.slope * PI / 180, direction = this.s.slope_direction * PI / 180, gravity = this.m.opt.gravity
    gravity[0] = GRAVITY * sin(slope) * cos(direction)
    gravity[1] = GRAVITY * sin(slope) * sin(direction)
    gravity[2] = -GRAVITY * cos(slope)
    this.down = [gravity[0] / GRAVITY, gravity[1] / GRAVITY, gravity[2] / GRAVITY]
  }

  /** Friction, wrong masses and loads. */
  changeBodies() {
    const { m, R, s } = this, { mass_error } = s.realism
    if (s.friction != 1) {
      for (const geom of [R.floor, ...R.feet]) m.geom_friction[geom * 3] *= s.friction
      const pairs = m.pair_friction
      if (pairs) for (let i = 0; i < pairs.length / 5; i++) { pairs[i * 5] *= s.friction; pairs[i * 5 + 1] *= s.friction }
    }
    if (mass_error) for (let body = 0; body < this.nb; body++) {
      const scale = this.wrongBy(mass_error)
      m.body_mass[body] *= scale
      for (let i = 0; i < 3; i++) m.body_inertia[body * 3 + i] *= scale
    }
    for (const load of s.loads) if (!load.swing) carry(m, this.body(load.body), load.kg, this.place(load))
    const kg = s.payload * R.mass
    if (kg) { // a ball of 10 cm radius in the middle of the trunk
      m.body_mass[R.trunk] += kg
      for (let i = 0; i < 3; i++) m.body_inertia[R.trunk * 3 + i] += .4 * kg * .01
    }
    if (mass_error || kg || s.loads.length) this.mj.mj_setConst(m, this.d)
  }

  /** A factor that is wrong by up to this share. */
  wrongBy(share) { return 1 + share * (2 * this.rng() - 1) }

  /** The controller sets its gains; then real motors are weaker and never quite as tuned. */
  changeMotors() {
    const { m, R, s, mind } = this, { gain_error, motor_strength, real_motors } = s.realism
    mind.bind(R)
    mind.gains(m)
    mind.reset()
    this.real = real_motors && R.motors ? new Motors(R, m) : null
    const gain = m.actuator_gainprm, bias = m.actuator_biasprm, range = m.actuator_forcerange, atJoint = m.jnt_actfrcrange
    for (let i = 0; i < this.nu; i++) {
      if (gain_error) { const scale = this.wrongBy(gain_error); gain[i * 10] *= scale; bias[i * 10 + 1] *= scale; bias[i * 10 + 2] *= scale }
      range[i * 2] *= motor_strength
      range[i * 2 + 1] *= motor_strength
    }
    for (let i = 0; i < atJoint.length; i++) atJoint[i] *= motor_strength

    for (const [part, share] of Object.entries(s.weak)) for (let i = 0; i < this.nu; i++) {
      const weak = part[0] == '@' ? this.jbody(i) == this.body(part) : R.joints[i].includes(part)
      if (!weak) continue
      const joint = m.actuator_trnid[i * 2]
      gain[i * 10] *= share
      for (let j = 0; j < 3; j++) bias[i * 10 + j] *= share
      for (const side of [0, 1]) { range[i * 2 + side] *= share; atJoint[joint * 2 + side] *= share }
    }
  }

  /** The pose it starts in, and the height at which it counts as standing. */
  putOnItsFeet() {
    const { m, d, R, s, mind, mj } = this, q = d.qpos
    q.set(R.q0)
    this.hangAt.forEach((place, i) => q.set([...place, 1, 0, 0, 0], this.nq + i * 7))
    mind.start(q, R)
    if (s.task == 'crawl' && mind.begin) {
      const half = mind.begin.pitch / 2
      q[2] = mind.begin.z
      q.set([cos(half), 0, sin(half), 0], 3)
    }
    mj.mj_forward(m, d)
    let lowest = 0
    eachContact(d, contact => { if (onFloor(contact, R.floor) >= 0) lowest = min(lowest, contact.dist) })
    if (lowest < -.01) q[2] -= lowest
    const bent = (s.task == 'recover' || mind.b) && q[2] < RULES.recover.height * R.q0[2]
    this.h0 = bent ? q[2] : R.q0[2] // one that always walks on bent legs is measured against that
    const command = Float64Array.from(R.ctrl0)
    mind.first(command)
    d.ctrl.set(command)
    mj.mj_forward(m, d)
  }

  setClock() {
    const { s, m, mind } = this, { sensor_delay, motor_delay } = s.realism
    this.dt = m.opt.timestep
    this.k = 0
    this.total = round(s.seconds / this.dt)
    this.every = max(1, round(mind.period / this.dt)) // steps between two decisions
    this.watch = max(1, round(CHECK_EVERY / this.dt)) // steps between two checks
    this.lag = round(sensor_delay / this.dt)
    this.delay = round(motor_delay / this.dt)
    this.queue = [] // commands on their way to the motors
    this.past = [] // what the sensors still have to report
    this.lost = null // the last reading, used again when one is lost
    this.P = s.pushes.flatMap(push => this.plan(push))
    this.pushing = []
    this.unit = sqrt(GRAVITY * this.R.q0[2]) // the speed that fits its legs
    this.command = told(s, 0, this.unit)
    this.low = s.low
    this.move = ''
  }

  startMeasuring() {
    const { m, d, R, s } = this, root = R.root * 3, middle = d.subtree_com
    this.com0 = [middle[root], middle[root + 1]]
    this.x = { drift: 0, tilt: 0, effort: 0 }
    this.V = []
    this.rows = {}
    this.steps = {} // of the ladder
    this.calm = 0
    this.back = this.end = this.fell = null
    this.isdown = false
    this.steady = 1
    this.round = (m.opt.cone?.value ?? m.opt.cone) == 1
    this.toll = this.count && R.regions ? new Toll(this) : null
    this.touch = s.others.length ? new Touch(this) : null
  }

  /** A push, and its repeats, in steps and newtons: from step a to step b. */
  plan(push) {
    const begin = round(push.at / this.dt), length = max(1, round(push.duration / this.dt))
    const along = push.direction * PI / 180, up = push.up * PI / 180, size = push.force ?? push.dv * this.R.mass / push.duration
    const f = [size * cos(along) * cos(up), size * sin(along) * cos(up), size * sin(up)], o = push.offset || [0, 0, 0]
    const torque = [o[1] * f[2] - o[2] * f[1], o[2] * f[0] - o[0] * f[2], o[0] * f[1] - o[1] * f[0]], body = this.body(push.body)
    return Array.from({ length: max(1, push.times) }, (_, i) => {
      const later = round(i * push.gap / this.dt)
      return { a: begin + later, b: begin + later + length, body, f, torque, p: push }
    })
  }

  /** A live push becomes part of the test, so that it can be repeated and shared. */
  shove(push) {
    const nextDecision = ceil(this.k / this.every) * this.every * this.dt
    push = { ...usualPush, ...push, at: +nextDecision.toFixed(4) }
    this.s.pushes.push(push)
    this.P.push(...this.plan(push))
    this.back = null
    return push
  }

  // ---- one step of physics ----
  /** False when the test is over. */
  step() {
    if (this.k >= this.total && !this.live) return this.close()
    const { m, d, k } = this
    this.past.push([d.qpos.slice(), d.qvel.slice()])
    if (this.past.length > this.lag + 1) this.past.shift()
    if (k % this.every == 0) this.decide()
    this.sendCommands()
    this.applyPushes()
    this.real?.limit(m, d)
    this.mj.mj_step(m, d)
    this.toll?.step()
    this.touch?.step()
    this.k++
    return this.k % this.watch ? true : this.check()
  }

  decide() {
    const { s, t } = this
    if (s.stages.length || s.leg_speeds) this.command = told(s, t, this.unit)
    if (s.stages.length) { // live orders are stages too, so a shared session replays to the last digit
      const stage = s.stages.findLast(one => one.at <= t + 1e-9)
      this.low = stage?.low ?? s.low
      this.move = stage?.move || ''
    }
    const seen = this.sense(), command = Float64Array.from(this.R.ctrl0)
    seen.command = this.command
    seen.low = this.low
    seen.move = this.move
    this.mind.act(seen, this.R, command)
    if (this.tune && (this.mind.mode ?? 'work') == 'work') this.tune.add(seen, command, this.numbers)
    this.queue.push([this.k + this.delay, command])
  }

  /** What the controller is given: late, noisy and sometimes the reading before. */
  sense() {
    const { dropout, noise } = this.s.realism, u = this.rng, [positions, speeds] = this.past[0]
    if (dropout && this.lost && u() < dropout) return this.lost
    const q = positions.slice(), v = speeds.slice()
    if (noise) this.addNoise(q, v, noise)
    const hips = matrix(q[3], q[4], q[5], q[6])
    return this.lost = {
      t: this.t, q, v, down: into(hips, this.down), gyro: [v[3], v[4], v[5]], lin: into(hips, v),
      command: this.command, low: this.low, near: this.seesOthers(noise)
    }
  }

  /** The order of the draws is part of every shared test: do not change it. */
  addNoise(q, v, noise) {
    const u = this.rng, { nq } = this
    for (let i = 0; i < 3; i++) {
      q[i] += NOISE.position * noise * u.n()
      v[i] += NOISE.lin * noise * u.n()
      v[3 + i] += NOISE.gyro * noise * u.n()
    }
    const half = [0, 1, 2].map(() => NOISE.tilt * noise * u.n() / 2), [w, x, y, z] = q.subarray(3, 7), length = hypot(1, ...half)
    const [a, b, c, e] = [1 / length, half[0] / length, half[1] / length, half[2] / length]
    q[3] = w * a - x * b - y * c - z * e
    q[4] = w * b + x * a + y * e - z * c
    q[5] = w * c - x * e + y * a + z * b
    q[6] = w * e + x * c - y * b + z * a
    for (let i = 7; i < nq; i++) q[i] += NOISE.joint * noise * u.n()
    for (let i = 6; i < nq - 1; i++) v[i] += NOISE.speed * noise * u.n()
  }

  /** Who stands near: x, y, radius, height. Real cameras see worse than this. */
  seesOthers(noise) {
    const places = this.d.xpos, first = this.nb + this.up.length, blur = () => .05 * noise * this.rng.n() * !!noise
    return this.s.others.map(({ kind }, i) => [places[(first + i) * 3] + blur(), places[(first + i) * 3 + 1] + blur(), KINDS[kind].wide, KINDS[kind].high])
  }

  sendCommands() {
    const { m, d, k } = this
    while (this.queue.length && this.queue[0][0] <= k) {
      const command = this.queue.shift()[1], out = d.ctrl, limited = m.actuator_ctrllimited, range = m.actuator_ctrlrange
      for (let i = 0; i < command.length; i++) out[i] = limited[i] ? max(range[i * 2], min(range[i * 2 + 1], command[i])) : command[i]
    }
  }

  applyPushes() {
    const applied = this.d.xfrc_applied
    if (this.pushing.length || this.P.length) applied.fill(0)
    this.pushing = this.P.filter(push => push.a <= this.k && this.k < push.b)
    for (const { body, f, torque } of this.pushing) for (let i = 0; i < 3; i++) { applied[body * 6 + i] += f[i]; applied[body * 6 + 3 + i] += torque[i] }
  }

  // ---- one look, fifty times a second ----
  /** False ends the test. */
  check() {
    const { m, d, R, s, x, mj } = this, { t } = this, q = d.qpos
    if (!Number.isFinite(q[2])) { this.end = ['invalid', 'the simulation broke down']; return this.close() }
    mj.mj_kinematics(m, d)
    mj.mj_comPos(m, d)
    const root = R.root * 3, trunk = R.trunk * 9, middle = d.subtree_com, axes = d.xmat, up = R.trunk_up
    const drift = hypot(middle[root] - this.com0[0], middle[root + 1] - this.com0[1])
    const tilt = this.tilt = degrees(axes[trunk + 6] * up[0] + axes[trunk + 7] * up[1] + axes[trunk + 8] * up[2])
    const height = this.high = q[2] - this.height(q[0], q[1])
    this.touch?.look()

    const { mode } = this.mind, onAllFours = this.onAllFours(mode), lying = tilt > FALL_TILT || height < FALL_HEIGHT * this.h0
    const stands = height > RULES.recover.height * this.h0 && tilt < STANDING_TILT
    if (!onAllFours || this.toll?.fall) this.toll?.look(t, lying, stands)
    x.drift = max(x.drift, drift)
    x.tilt = max(x.tilt, tilt)
    const grounded = this.touchesFloor()
    this.flying = grounded ? 0 : (this.flying || 0) + this.watch * this.dt
    x.air = (x.air || 0) + !grounded * this.watch * this.dt

    if (s.task == 'moves' || mode == 'move') return this.watchMoves(t, height, tilt)
    if (s.task == 'ladder') this.watchLadder(t, grounded)
    if (s.task == 'crawl' || s.task == 'postures' || this.live && onAllFours) return this.watchAllFours(t, height, tilt)
    if (s.task == 'recover' || this.live && this.mind.b) return this.watchRecovery(t, tilt, lying, stands)
    return this.watchUpright(t, height, tilt)
  }

  /** Whether it is down on purpose. Getting up from there still counts. */
  onAllFours(mode) {
    const { task } = this.s
    return this.bent = task == 'crawl' || task == 'postures' || this.low || mode == 'sink' || mode == 'crawl' || this.bent && mode == 'rise'
  }

  touchesFloor() {
    let touches = false
    eachContact(this.d, contact => {
      const geom = onFloor(contact, this.R.floor)
      return touches = geom >= 0 && this.m.geom_bodyid[geom] < this.nb
    })
    return touches
  }

  /** The first part on the floor that is not a foot, or -1. */
  wrongContact() {
    const { m, d, R } = this
    let hit = -1
    eachContact(d, contact => {
      const geom = onFloor(contact, R.floor)
      if (contact.exclude || geom < 0 || this.feet.has(geom)) return false
      const body = m.geom_bodyid[geom], places = d.geom_xpos, at = contact.pos
      if (body >= this.nb) return false
      const nearFoot = foot => m.geom_bodyid[foot] == body && hypot(at[0] - places[foot * 3], at[1] - places[foot * 3 + 1], at[2] - places[foot * 3 + 2]) < NEAR_FOOT
      if (R.feet.some(nearFoot)) return false
      hit = geom
      return true
    })
    return hit
  }

  /** Forward, left and turning, seen from the robot. On all fours the top of its body shows where it is going, not its front. */
  velocity(lying = false) {
    const axes = this.d.xmat, a = this.R.root * 9, v = this.d.qvel, axis = lying ? 2 : 0, yaw = atan2(axes[a + 3 + axis], axes[a + axis])
    return [v[0] * cos(yaw) + v[1] * sin(yaw), -v[0] * sin(yaw) + v[1] * cos(yaw), axes[a + 6] * v[3] + axes[a + 7] * v[4] + axes[a + 8] * v[5]]
  }

  watchUpright(t, height, tilt) {
    const { s, x } = this
    if (this.fell == null) {
      const hit = this.wrongContact()
      if (hit >= 0 || tilt > FALL_TILT || height < FALL_HEIGHT * this.h0) {
        this.fell = t
        const part = hit >= 0 && this.R.bodies[this.m.geom_bodyid[hit]].replaceAll('_', ' ')
        this.end = ['fall', part ? `${part} touched the ground` : tilt > FALL_TILT ? 'tipped over' : 'sank down']
      }
    }
    if (this.fell != null) return this.live || this.after > 0 && t < this.fell + this.after ? true : this.close()

    const speed = this.speed = this.measureBalance()
    if (t > s.seconds - 1.5) x.restless = (x.restless ?? speed) * .9 + speed * .1
    if (s.task == 'walk') { if (t > RULES.walk.warmup) this.V.push(this.velocity()) }
    else if (s.task == 'stages') (this.rows[stageAt(s, t)] ||= []).push([t, ...this.velocity(), tilt, ...this.command])
    else this.watchCalm(t, tilt, speed)
    return true
  }

  /** When it is calm again after the last push. */
  watchCalm(t, tilt, speed) {
    const lastPush = max(0, ...this.P.map(push => push.b)) * this.dt
    if (t < lastPush - 1e-9 || this.back != null) return
    this.calm = speed < RULES.balance.calm_speed && tilt < RULES.balance.calm_tilt ? this.calm + this.watch * this.dt : 0
    if (this.calm >= CALM_FOR) this.back = max(0, t - CALM_FOR - lastPush)
  }

  watchMoves(t, height, tilt) {
    const { x, mind } = this, v = this.d.qvel, rising = mind.mode == 'rise' && !mind.meant, up = height > RULES.moves.height * this.h0 && tilt < RULES.moves.tilt
    this.fell = null
    x.highest = max(x.highest || 0, height)
    if (rising && !this.wasdown) x.down_ = (x.down_ || 0) + 1
    this.wasdown = rising;
    (this.rows[stageAt(this.s, t)] ||= []).push([t, +up, hypot(v[0], v[1]), mind.off ?? -1])
    this.measureBalance()
    return true
  }

  watchLadder(t, grounded) {
    const i = stageAt(this.s, t), step = this.s.stages[i - 1]
    if (!step || t <= step.at + step.ramp + .5) return; // still getting there
    (this.steps[i] ||= []).push([this.velocity()[0], this.command[0], +!grounded])
  }

  /** On all fours the trunk's front points at the ground. */
  watchAllFours(t, height, tilt) {
    const { R, s, x } = this, roll = degrees(-this.d.xmat[R.trunk * 9 + 6]), faceDown = roll < 45, velocity = this.velocity(faceDown)
    this.fell = null
    this.steady = faceDown ? max(0, 1 - roll / 45) : this.mind.mode == 'rise' && !this.mind.standing ? 0 : 1
    this.capture = null
    if (s.task == 'postures') {
      const rules = RULES.postures
      const there = this.low ? roll < rules.roll && height < .7 * R.q0[2] : height > rules.height * R.q0[2] && tilt < rules.tilt;
      (this.rows[stageAt(s, t)] ||= []).push([t, ...velocity, +there, ...this.command])
    }
    if (s.task != 'crawl') return true
    x.roll = max(x.roll || 0, roll)
    if (roll > RULES.crawl.roll) { this.fell = t; this.end = ['fall', 'rolled over']; return this.close() }
    if (t > RULES.crawl.warmup) { this.V.push(velocity); x.belly = (x.belly || 0) + this.onItsBody() }
    return true
  }

  onItsBody() {
    let touches = false
    eachContact(this.d, contact => {
      const geom = onFloor(contact, this.R.floor)
      return touches = geom >= 0 && this.R.regions[this.m.geom_bodyid[geom]] == 1
    })
    return touches
  }

  /** Falling is allowed, staying down is not. */
  watchRecovery(t, tilt, lying, stands) {
    const { x } = this
    x.falls ??= 0
    x.down = (x.down || 0) + lying * this.watch * this.dt
    if (lying && !this.isdown) { x.falls++; this.isdown = true; x.at = t }
    else if (stands && this.isdown) { this.isdown = false; x.took = t - x.at }
    this.measureBalance()
    if (lying) this.steady = 0
    if (t > this.s.seconds - RULES.recover.end) this.V.push([...this.velocity(), tilt, +stands])
    return true
  }

  /** How far the point where it would come to rest (capture point) is from the middle of the feet, against the size of the stance:
      1 in the middle, 0 at the edge. Returns how fast its middle moves. */
  measureBalance() {
    const { m, d, R } = this, root = R.root * 3
    this.mj.mj_subtreeVel(m, d)
    const middle = d.subtree_com, moving = d.subtree_linvel, geoms = d.geom_xpos
    const feet = R.feet.map(foot => [geoms[foot * 3], geoms[foot * 3 + 1]]), centre = axis => feet.reduce((sum, foot) => sum + foot[axis], 0) / feet.length
    const height = max(.05, middle[root + 2] - this.height(middle[root], middle[root + 1])), time = sqrt(height / 9.81)
    const x = middle[root] + moving[root] * time, y = middle[root + 1] + moving[root + 1] * time, cx = centre(0), cy = centre(1)
    const stance = max(.05, ...feet.map(foot => hypot(foot[0] - cx, foot[1] - cy))) + .03
    this.capture = [x, y, this.height(x, y)]
    this.steady = max(0, 1 - hypot(x - cx, y - cy) / stance)
    return hypot(moving[root], moving[root + 1], moving[root + 2])
  }

  // ---- afterwards ----
  /** Always false: the test is over. */
  close() {
    if (this.done) return false
    this.done = true
    if (this.s.task == 'ladder') this.end = climb(this)
    if (this.s.task == 'crawl') this.x.belly = (this.x.belly || 0) / max(1, this.V.length) // from a count to a share, also after a fall
    this.end ||= (VERDICTS[this.s.task] || VERDICTS.balance)(this)
    const [outcome, why] = this.end
    this.result = { outcome, why, seconds: this.t, fell: this.fell, ...this.x, ...this.toll?.result, near: this.touch?.result, back: this.back }
    return false
  }
}
