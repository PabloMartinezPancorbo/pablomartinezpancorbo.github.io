// Controllers. Each has the same few methods, called by the bench in this order:
//   bind(robot)  gains(model)  reset()  start(positions, robot)  first(command)  then act(observation, robot, command) at every decision.
// Mind is somebody's trained network; the others put networks together. Same rules as roblab/controllers/.
import { toMotors, toStraight } from './hips.js'
import { around, bytes, clamp, cross, into, matrix, product, unpackHalf } from './maths.js'
const { PI, abs, atan2, cos, exp, hypot, max, min, round, sin, sqrt } = Math

const silu = x => x / (1 + exp(-x)), elu = x => x > 0 ? x : exp(x) - 1

/** Hold the start pose: the line every controller has to beat. */
export class Hold {
  name = 'hold'; period = .02
  bind() { } gains() { } reset() { } start() { } first() { } act() { }
}

/** Soft joints that only brake, what many robots do when they fall. */
export class Limp {
  name = 'limp'; period = .02; forever = true
  bind() { } gains() { } reset() { }
}

/** `read` gets a file of the lab as JSON. */
export async function loadMind(name, read) {
  const contract = await read(`minds/${name}.json`), all = { ...contract, ...await read(`nets/${contract.net}.json`) }
  const mind = new Mind(all)
  mind.raw = all // for the training workers, which build their own
  return mind
}

/** A trained network with the contract that came with it: what it is given, in which order, and what its answers mean. */
export class Mind {
  constructor(contract) {
    Object.assign(this, contract)
    const weights = unpackHalf(bytes(contract.weights))
    let at = 0
    const take = n => weights.subarray(at, at += n)
    this.stack = contract.layers.map(([rows, columns]) => ({ rows, columns, weights: take(rows * columns), bias: take(rows), out: new Float32Array(rows) }))
  }

  bind(robot) {
    this.robot = robot
    this.motorOf = this.joints.map(joint => robot.joints.indexOf(joint)) // -1: a joint the network knows and this robot has not
    this.scaleOf = this.joints.map((_, k) => Array.isArray(this.action_scale) ? this.action_scale[k] : this.action_scale)
    this.rest = this.others && Object.entries(this.others.at).map(([joint, angle]) => [robot.joints.indexOf(joint), angle]) // joints the network does not know
    this.pose = this.hips ? toMotors([...this.q0], this.hips) : this.q0 // its zero, as angles of the motors
  }

  /** The motors it was trained with. */
  gains(model) {
    const gain = model.actuator_gainprm, bias = model.actuator_biasprm, limited = model.actuator_ctrllimited
    const set = (motor, kp, kd) => { gain[motor * 10] = kp; bias[motor * 10] = 0; bias[motor * 10 + 1] = -kp; bias[motor * 10 + 2] = -kd; limited[motor] = 0 }
    this.motorOf.forEach((motor, k) => motor >= 0 && set(motor, this.kp[k], this.kd[k]))
    this.rest?.forEach(([motor]) => set(motor, ...(this.others.joints?.[this.robot.joints[motor]] || [this.others.kp, this.others.kd])))
    for (const [joint, damping] of Object.entries(this.damping || {})) {
      const motor = this.robot.joints.indexOf(joint)
      if (motor >= 0) model.dof_damping[this.robot.vadr[motor]] = damping
    }
  }

  reset() { this.last = new Array(this.joints.length).fill(0); this.past = null; this.way = null; this.turn = [0, PI] }
  start(positions, robot) { this.motorOf.forEach((motor, k) => motor >= 0 && (positions[robot.qadr[motor]] = this.pose[k])); positions[2] = this.z0 }
  first(command) { this.motorOf.forEach((motor, k) => motor >= 0 && (command[motor] = this.pose[k])); this.keepRest(command) }
  keepRest(command) { this.rest?.forEach(([motor, angle]) => command[motor] = angle) }

  act(seen, robot, command) {
    if (this.prepare && this.goThere(seen, robot, command)) return
    let answer = this.run(this.input(seen, robot))
    if (this.acts) { // it only moves some of its joints
      const all = new Float32Array(this.joints.length)
      this.acts.forEach((joint, n) => all[joint] = answer[n])
      answer = all
    }
    this.last = Array.from(answer)
    this.keepRest(command)
    const targets = this.q0.map((zero, k) => zero + this.sign[k] * this.scaleOf[k] * answer[k])
    if (this.hips) toMotors(targets, this.hips)
    this.motorOf.forEach((motor, k) => {
      if (motor < 0) return
      const target = targets[k]
      command[motor] = this.clip_targets ? clamp(target, ...robot.range[motor]) : target
    })
    if (this.target_back) this.last = this.motorOf.map(motor => command[motor]) // it is told where the motors were sent, not what it said
  }

  /** Some only know how to begin from one pose: go there first. True while it is on its way. */
  goThere(seen, robot, command) {
    if (!this.way) {
      this.way = [[0, this.motorOf.map(motor => seen.q[robot.qadr[motor]])]]
      for (const { seconds, pose } of this.prepare[seen.down[0] > .6 ? 'prone' : 'supine']) this.way.push([this.way.at(-1)[0] + seconds, pose])
      this.ready = this.way.at(-1)[0] + this.prepare.wait
    }
    if (seen.t >= this.ready) return false
    const passed = this.way.slice(1).filter(([t]) => seen.t >= t).length, i = min(this.way.length - 2, passed)
    const [t0, from] = this.way[i], [t1, to] = this.way[i + 1]
    let share = min(1, (seen.t - t0) / (.75 * (t1 - t0)))
    share = share ** 3 * (10 - 15 * share + 6 * share * share) // starts and ends gently
    this.motorOf.forEach((motor, k) => command[motor] = from[k] + share * (to[k] - from[k]))
    return true
  }

  /** What the network is given, in the order of its contract. */
  input(seen, robot) {
    const [gravity, gyro, velocity] = this.sensor(seen), blind = this.unseen || []
    const joints = read => this.motorOf.map((motor, k) => motor < 0 || blind.includes(k) ? 0 : this.sign[k] * read(k))
    const angles = this.motorOf.map(motor => seen.q[robot.qadr[motor]]), speeds = this.motorOf.map(motor => seen.v[robot.vadr[motor]])
    if (this.hips) toStraight(angles, speeds, this.hips)
    const terms = {
      linear_velocity: () => velocity,
      gyro: () => gyro,
      gravity: () => gravity,
      command: () => seen.command,
      gait: () => this.beat(seen),
      joint_position: () => joints(k => angles[k] - this.q0[k]),
      joint_velocity: () => joints(k => speeds[k]),
      last_action: () => this.last,
      phase: () => [sin(2 * PI * seen.t / this.cycle), cos(2 * PI * seen.t / this.cycle)]
    }
    const now = this.observation.map(term => {
      const scale = this.scales[term] ?? 1
      return Array.from((terms[term] || terms.phase)(), (x, i) => x * (Array.isArray(scale) ? scale[i] : scale))
    })
    let given = now
    if (this.history > 1) given = this.past = this.past ? this.past.map((old, i) => [...old.slice(1), now[i]]) : now.map(term => Array(this.history).fill(term))
    const flat = given.flat(2)
    if (this.neighbour) flat.push(...beside(seen))
    return flat
  }

  /** Gravity, turning and speed where the motion sensor sits: on the hips, or further up when the contract says so. */
  sensor(seen) {
    let gravity = seen.down, gyro = seen.gyro, velocity = seen.lin
    for (const [offset, rotation, axis, position, speed] of this.chain || []) {
      const swing = cross(gyro, offset)
      velocity = into(rotation, velocity.map((v, n) => v + swing[n]))
      gyro = into(rotation, gyro)
      gravity = into(rotation, gravity)
      if (!axis) continue
      const joint = around(axis, seen.q[position])
      gravity = into(joint, gravity)
      gyro = into(joint, gyro).map((w, n) => w + axis[n] * seen.v[speed])
      velocity = into(joint, velocity)
    }
    return [gravity, gyro, velocity]
  }

  /** The beat of its steps, for networks that are given one. */
  beat(seen) {
    const { steps, faster, always } = this.gait, speed = hypot(...seen.command), goes = speed >= .01
    const phase = goes || always ? this.turn : [PI, PI]
    const ahead = 2 * PI * this.period * (steps + (goes ? (faster || 0) * min(speed, 1.5) / 1.5 : 0))
    this.turn = this.turn.map(angle => angle + ahead)
    return [cos(phase[0]), cos(phase[1]), sin(phase[0]), sin(phase[1])]
  }

  /** The network itself. This runs thousands of times a second in training: plain loops, and nothing new in memory. */
  run(x) {
    let values = this.given ||= new Float32Array(x.length)
    for (let i = 0; i < x.length; i++) {
      const v = this.mean ? (x[i] - this.mean[i]) / this.sd[i] : x[i]
      values[i] = this.clip ? max(-this.clip, min(this.clip, v)) : v
    }
    const bend = this.bend == 'swish' ? silu : elu, end = this.stack.at(-1)
    for (const layer of this.stack) {
      const { rows, columns, weights, bias, out } = layer
      for (let row = 0, at = 0; row < rows; row++) {
        let sum = bias[row]
        for (let column = 0; column < columns; column++) sum += weights[at++] * values[column]
        out[row] = layer == end ? sum : bend(sum)
      }
      values = out
    }
    return this.head ? values.subarray(0, values.length / 2).map(Math.tanh) : values
  }
}

/** Whoever stands nearest, as the falling network learned it: towards them in the axes of the hips (in 1.5 m), radius (in 0.3 m), height (in 2 m).
    Zeros when nobody is within reach. */
function beside(seen) {
  let nearest = null, gap = 1.8
  for (const other of seen.near || []) {
    const distance = hypot(other[0] - seen.q[0], other[1] - seen.q[1]) - other[2]
    if (distance <= gap) { gap = distance; nearest = other }
  }
  if (!nearest) return [0, 0, 0, 0, 0]
  const hips = matrix(seen.q[3], seen.q[4], seen.q[5], seen.q[6]), x = (nearest[0] - seen.q[0]) / 1.5, y = (nearest[1] - seen.q[1]) / 1.5
  return [hips[0] * x + hips[3] * y, hips[1] * x + hips[4] * y, hips[2] * x + hips[5] * y, nearest[2] / .3, nearest[3] / 2]
}

// ---- the half second after a lost push with somebody in the way: same numbers and rules as roblab/controllers/reflex.py ----
/** When the balance is lost and it would hit somebody: which way it falls and which way is free, in its own axes. Otherwise null. */
function lostTowardsSomebody(seen) {
  const [vx, vy] = seen.v, speed = hypot(vx, vy)
  if (!seen.near?.length || speed * sqrt(max(seen.q[2], .1) / 9.81) < .36) return null
  let gap = 1e9, them
  for (const other of seen.near) {
    const x = other[0] - seen.q[0], y = other[1] - seen.q[1], distance = hypot(x, y)
    if (distance < gap) { gap = distance; them = [x / distance, y / distance] }
  }
  const falls = [vx / speed, vy / speed], towards = falls[0] * them[0] + falls[1] * them[1]
  if (gap > 1.9 || towards < .2) return null
  let away = [towards * falls[0] - them[0], towards * falls[1] - them[1]]
  const length = hypot(...away)
  away = length > .05 ? [away[0] / length, away[1] / length] : [-falls[1], falls[0]]
  const hips = matrix(seen.q[3], seen.q[4], seen.q[5], seen.q[6]), yaw = atan2(hips[3], hips[0]), c = cos(yaw), s = sin(yaw)
  return [c * falls[0] + s * falls[1], -s * falls[0] + c * falls[1], c * away[0] + s * away[1], -s * away[0] + c * away[1]]
}

function reflexPose(numbers, robot, [ahead, side, awayAhead, awaySide]) {
  return robot.joints.map((name, motor) => {
    const which = name.startsWith('left') ? 1 : name.startsWith('right') ? -1 : 0
    const joint = name.replace(/^(left|right)_/, '').replace('_joint', ''), number = key => numbers[joint + ':' + key] || 0
    let angle = robot.q0[robot.qadr[motor]]
    if (which && joint + ':base' in numbers) {
      const change = number('base') + number('ahead') * ahead + number('side') * side * which
        + number('away_ahead') * awayAhead + number('away_side') * awaySide * which
      angle += change * (/roll|yaw/.test(joint) ? which : 1)
    } else if (joint.startsWith('waist')) {
      angle += number('base') + number('ahead') * ahead + number('side') * side + number('away_side') * awaySide + number('away_ahead') * awayAhead
    }
    return clamp(angle, ...robot.range[motor])
  })
}

// ---- advanced moves: networks that follow a movement given as data, same rules as roblab/controllers/moves.py ----
export async function loadMove(name, read) {
  const move = await read(`moves/${name}.json`), frames = unpackHalf(bytes(move.frames))
  return { ...move, F: frames, n: frames.length / move.width }
}

/** "gmt": one network for any movement, which sees two seconds ahead. Otherwise one network for one movement, which sees only the present picture. */
export class Follower extends Mind {
  constructor(contract) {
    super({ ...contract, layers: [], weights: '' })
    this.T = unpackTensors(contract.tensors, bytes(contract.weights))
  }

  begin(seen, move) { this.move = move; this.t0 = seen.t; this.last = new Float32Array(this.motorOf.length); this.past = null; this.turned = null }
  frame(seen) { return min(this.move.n - 1, round((seen.t - this.t0) / this.period)) }
  done(seen) { return this.frame(seen) >= this.move.n - 1 }
  picture(i) { return this.move.F.subarray(i * this.move.width, (i + 1) * this.move.width) }

  act(seen, robot, command) {
    const i = this.frame(seen), q = this.motorOf.map(motor => seen.q[robot.qadr[motor]]), v = this.motorOf.map(motor => seen.v[robot.vadr[motor]])
    const hips = matrix(seen.q[3], seen.q[4], seen.q[5], seen.q[6])
    const answer = this.follows == 'gmt' ? this.ahead(seen, i, q, v, hips) : this.present(seen, i, q, v, hips)
    this.last = answer
    this.keepRest(command)
    this.motorOf.forEach((motor, k) => command[motor] = this.q0[k] + this.scaleOf[k] * max(-10, min(10, answer[k])))
  }

  /** Given: twenty pictures of the next two seconds, how it is now, and how it was at the last twenty decisions. */
  ahead(seen, i, q, v, hips) {
    const end = this.move.n - 1, x = []
    for (let s = 0; s < 20; s++) {
      const wanted = i + (s ? s * 5 : 1), picture = Array.from(this.picture(min(wanted, end)).subarray(0, 30))
      if (wanted > end) picture[3] = picture[4] = picture[5] = picture[6] = 0 // after the end: stay as you are
      x.push(...picture)
    }
    const roll = atan2(hips[7], hips[8]), pitch = Math.asin(clamp(-hips[6], -1, 1))
    const speeds = v.map((speed, k) => this.joints[k].includes('ankle') ? 0 : speed * .05)
    const now = [...seen.gyro.map(w => w * .25), roll, pitch, ...q.map((angle, k) => angle - this.q0[k]), ...speeds, ...this.last]
    this.past ||= Array.from({ length: 20 }, () => new Array(now.length).fill(0))
    x.push(...now, ...this.past.flat())
    this.past = [...this.past.slice(1), now]

    const z = this.normal(x, 26), before = this.coder(z, 674, 74, 0), next = this.coder(z, 0, 30, 8)
    let y = Float32Array.from([...z.subarray(600, 674), ...z.subarray(0, 30), ...next, ...before])
    for (const layer of [16, 18, 20]) y = this.dense(y, layer, true)
    y = this.dense(y, 22, false)
    let middle = 0, spread = 0
    for (const value of y) middle += value
    middle /= y.length
    for (const value of y) spread += (value - middle) ** 2
    spread = sqrt(spread / y.length + 1e-5)
    y = y.map((value, j) => silu((value - middle) / spread * this.T[28][j] + this.T[29][j]))
    return this.dense(y, 24, false)
  }

  /** Given: the joints of the picture, how its trunk is turned against the picture's, and how it is now. */
  present(seen, i, q, v, hips) {
    const picture = this.picture(i), n = this.motorOf.length, wanted = matrix(...picture.subarray(2 * n, 2 * n + 4))
    let trunk = hips
    for (const [, rotation, axis, position] of this.chain) {
      trunk = product(trunk, rotation)
      if (axis) trunk = product(trunk, around(axis, seen.q[position]))
    }
    this.turned ??= atan2(trunk[3], trunk[0]) - atan2(wanted[3], wanted[0]) // the movement begins where the robot looks
    const c = cos(this.turned), s = sin(this.turned), W = product([c, -s, 0, s, c, 0, 0, 0, 1], wanted)
    const difference = [0, 1, 2].flatMap(r => [0, 1].map(k => trunk[r] * W[k] + trunk[3 + r] * W[3 + k] + trunk[6 + r] * W[6 + k]))
    let y = this.normal([...picture.subarray(0, 2 * n), ...difference, ...seen.gyro, ...q.map((angle, k) => angle - this.q0[k]), ...v, ...this.last], 8)
    for (const layer of [0, 2, 4]) y = this.dense(y, layer, false).map(elu)
    return this.dense(y, 6, false)
  }

  normal(x, at) { const middle = this.T[at], spread = this.T[at + 1]; return Float32Array.from(x, (value, k) => (value - middle[k]) / spread[k]) }

  dense(x, at, bends, from = 0) {
    const weights = this.T[at], bias = this.T[at + 1], rows = bias.length, columns = weights.length / rows, out = new Float32Array(rows)
    for (let row = 0; row < rows; row++) {
      let sum = bias[row]
      for (let column = 0; column < columns; column++) sum += weights[row * columns + column] * x[from + column]
      out[row] = bends ? silu(sum) : sum
    }
    return out
  }

  /** Twenty moments, each squeezed by the same layer, then read along time. */
  coder(x, from, width, at) {
    let moments = []
    for (let t = 0; t < 20; t++) moments.push(this.dense(x, at, true, from + t * width))
    for (const [layer, span] of [[at + 2, 6], [at + 4, 4]]) moments = this.alongTime(moments, layer, span)
    const n = moments.length, flat = new Float32Array(n * moments[0].length)
    moments.forEach((values, t) => values.forEach((value, channel) => flat[channel * n + t] = value))
    return this.dense(flat, at + 6, false)
  }

  alongTime(moments, at, span) {
    const weights = this.T[at], bias = this.T[at + 1], channels = moments[0].length, out = []
    for (let t = 0; t + span <= moments.length; t += 2) {
      const values = new Float32Array(bias.length)
      for (let row = 0; row < bias.length; row++) {
        let sum = bias[row]
        for (let channel = 0; channel < channels; channel++) {
          const first = (row * channels + channel) * span
          for (let j = 0; j < span; j++) sum += weights[first + j] * moments[t + j][channel]
        }
        values[row] = silu(sum)
      }
      out.push(values)
    }
    return out
  }

  /** How far its joints are from the picture, on average (radians). */
  apart(seen, robot) {
    const picture = this.picture(this.frame(seen)), first = this.follows == 'gmt' ? 7 : 0
    return this.motorOf.reduce((sum, motor, k) => sum + abs(seen.q[robot.qadr[motor]] - picture[first + k]), 0) / this.motorOf.length
  }

  /** How upright the picture is: 1 standing, 0 lying. */
  upright(seen) {
    const picture = this.picture(this.frame(seen)), n = this.motorOf.length
    return this.follows == 'gmt' ? cos(picture[1]) * cos(picture[2]) : 1 - 2 * (picture[2 * n + 1] ** 2 + picture[2 * n + 2] ** 2)
  }
}

const WAYS = [[false, -1], [false, 1], [true, 1], [true, -1]] // which way a leap turns over: backwards, forwards, to its left, to its right

/** A leap worked out by search, such as a backflip: no network, but a plan for every joint and how it answers to leaning and turning.
    Same rules as roblab/controllers/leap.py. */
export class Leap extends Mind {
  constructor(contract) { super({ ...contract, layers: [], weights: '' }) }

  begin(seen, plan) {
    this.plan = plan
    this.t0 = seen.t
    this.opening = plan.opening // first row of the tuck, first row of the opening, rad turned, s of foresight, s it may wait, and WAYS
    this.steps = -1
    this.shift = this.waited = 0
  }

  /** The row of the plan that is due now. */
  count(seen) {
    const steps = round((seen.t - this.t0) / this.period)
    if (steps != this.steps) {
      this.steps = steps
      if (this.opening) this.feel(seen)
    }
    return steps + this.shift
  }

  /** Is it time to open? The robot stays small until it feels that it has turned far enough, and then makes itself long for the landing. */
  feel(seen) {
    const [tuck, opens, turned, foresight, patience, way = 0] = this.opening, now = this.steps + this.shift
    if (now < tuck) return
    const [sideways, sign] = WAYS[way], [x, y, z] = seen.down, rate = sideways ? -seen.gyro[0] : seen.gyro[1]
    const soFar = (2 * PI + sign * atan2(sideways ? y : x, -z)) % (2 * PI)
    if (soFar + sign * rate * foresight >= turned) {
      this.shift += max(0, opens - now)
      this.opening = null
    } else if (now >= opens) {
      if (this.waited * this.period < patience - 1e-9) {
        this.waited++
        this.shift--
      } else this.opening = null
    }
  }

  done(seen) { return this.count(seen) >= this.plan.n }
  upright(seen) { return this.row(seen)[0] }

  row(seen) {
    const at = min(this.plan.n - 1, this.count(seen)), width = this.plan.width
    return this.plan.F.subarray(at * width, (at + 1) * width)
  }

  apart(seen, robot) {
    const row = this.row(seen)
    return this.motorOf.reduce((sum, motor, k) => sum + abs(seen.q[robot.qadr[motor]] - row[1 + k]), 0) / this.motorOf.length
  }

  act(seen, robot, command) {
    const row = this.row(seen), n = this.motorOf.length, [x, y, z] = seen.down
    const felt = [atan2(x, -z), seen.gyro[1], atan2(y, hypot(x, z)), seen.gyro[0]]
    this.motorOf.forEach((motor, k) => {
      let target = row[1 + k]
      felt.forEach((value, f) => target += value * row[1 + n * (1 + f) + k])
      command[motor] = clamp(target, ...robot.range[motor])
    })
  }
}

/** Whoever does the moves of this contract. */
export const follower = contract => contract.follows == 'leap' ? new Leap(contract) : new Follower(contract)

/** Shapes: [length] in 16 bits, or [rows, columns, bits]; with 8 bits every row has its own scale. */
function unpackTensors(shapes, buffer) {
  let at = 0
  const take = size => buffer.slice(at, at += size)
  return shapes.map(([rows, columns, bits], i) => {
    if (shapes[i].length == 1) return unpackHalf(take(rows * 2))
    if (bits != 8) return Float32Array.from(unpackHalf(take(rows * columns * 2)))
    const scale = new Float32Array(take(rows * 4)), whole = new Int8Array(take(rows * columns)), out = new Float32Array(rows * columns)
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) out[row * columns + column] = whole[row * columns + column] * scale[row]
    at += at % 2
    return out
  })
}

// ---- two and more, one after another: same rules as roblab/controllers/sequence.py ----
const motorSettings = model => [model.actuator_gainprm.slice(), model.actuator_biasprm.slice(), model.actuator_ctrllimited.slice()]

/** The first network works. After a fall the robot goes soft until it lies still, the second one gets it up, and the first goes on.
    `mode` says which it is: work, down, rise, move or reflex. */
export class Recover {
  constructor(work, rise) {
    this.a = work
    this.b = rise
    this.name = `${work.name}+${rise.name}`
    this.period = work.period
    this.keeps = rise.keeps // the walking network cannot stand still: the get-up network stands until the robot is told to go somewhere
    this.needs = rise.needs || (rise.catches ? 3 : 4.8) // s until its hips must have left the ground
    this.settles = rise.settles // s it stands still, not only upright, before the walking network takes over
    this.catches = rise.catches // trained from the middle of falls: it takes over while the robot is still falling and needs no soft phase
  }

  bind(robot) { this.a.bind(robot); this.b.bind(robot); this.robot = robot }
  start(positions, robot) { this.a.start(positions, robot) }
  first(command) { this.a.first(command) }

  /** Every network has its own motor settings; `sets` keeps them all. */
  gains(model) {
    this.model = model
    this.b.gains(model)
    const rise = motorSettings(model)
    this.a.gains(model)
    const work = motorSettings(model), down = work.map(values => values.slice())
    for (let i = 0; i < this.robot.joints.length; i++) { down[0][i * 10] = 0; down[1][i * 10] = down[1][i * 10 + 1] = 0; down[1][i * 10 + 2] = -4 }
    this.sets = { work, down, rise }
    this.errors = null
    if (!this.skills) return
    for (const name in this.skills.nets) {
      this.skills.nets[name].bind(this.robot)
      this.skills.nets[name].gains(model)
      this.sets[name] = motorSettings(model)
    }
    model.actuator_gainprm.set(work[0])
    model.actuator_biasprm.set(work[1])
    model.actuator_ctrllimited.set(work[2])
  }

  reset() {
    this.a.reset()
    this.b.reset()
    this.mode = 'work'
    this.since = this.calm = 0
    this.reacted = false // once for every fall
    this.tall = null // its usual height while it works
    this.asked = '' // the move it was last told to do
    this.off = null // how far it is from that move
  }

  go(name, t) {
    const gain = this.model.actuator_gainprm, bias = this.model.actuator_biasprm, [gains, biases, limited] = this.sets[name], n = this.robot.joints.length
    const usual = this.sets.work[0]
    this.errors ??= Array.from({ length: n }, (_, i) => usual[i * 10] ? gain[i * 10] / usual[i * 10] : 1) // weak and badly tuned motors stay so
    this.model.actuator_ctrllimited.set(limited)
    for (let i = 0; i < n; i++) {
      gain[i * 10] = gains[i * 10] * this.errors[i]
      for (let j = 0; j < 3; j++) bias[i * 10 + j] = biases[i * 10 + j] * this.errors[i]
    }
    this.meant = false // down because the move ends there, and not by a fall
    this.mode = name
    this.since = t
    this.calm = 0
  }

  rise(seen) { this.floor = seen.q[2]; this.b.reset(); this.go('rise', seen.t) }
  work(seen) { this.tall = null; this.a.reset(); this.go('work', seen.t) }

  act(seen, robot, command) {
    this.listen(seen)
    if (this.mode == 'move' && this.follow(seen, robot, command)) return
    if (this.mode == 'work') this.react(seen, robot)
    if (this.mode == 'reflex' && this.hold(seen, command)) return
    if (this.mode == 'work') this.watch(seen, robot)
    if (this.mode == 'down' && this.wait(seen)) return
    if (this.mode == 'rise' && this.getUp(seen, robot, command)) return
    this.a.act(seen, robot, command)
  }

  /** A new move was asked for. */
  listen(seen) {
    const asked = seen.move || ''
    if (!this.skills || asked == this.asked) return
    this.asked = asked
    const move = this.skills.moves[asked]
    if (!move || this.mode != 'work') return
    this.doing = this.skills.nets[move.net]
    this.doing.begin(seen, move)
    this.go(move.net, seen.t)
    this.mode = 'move'
  }

  follow(seen, robot, command) {
    this.off = this.doing.apart(seen, robot)
    const fallen = -seen.down[2] < this.doing.upright(seen) - .5
    if (!fallen && !this.doing.done(seen)) { this.doing.act(seen, robot, command); return true }
    this.off = null
    if (fallen) { this.rise(seen); return false }
    if (this.catches && this.tall != null && seen.q[2] < this.tall - .4 * robot.q0[2]) { // a move that ends on the floor: get up
      this.rise(seen)
      this.meant = true
      return false
    }
    const usual = min(seen.q[2], this.tall ?? Infinity) // a leap may end high in the air: that is not its usual height
    this.work(seen)
    this.tall = usual
    return false
  }

  /** The balance is lost and somebody stands in the way: a pose for half a second. */
  react(seen, robot) {
    if (!this.reflex || this.reacted || seen.low) return
    const way = lostTowardsSomebody(seen)
    if (!way) return
    this.pose = reflexPose(this.reflex, robot, way)
    this.go('rise', seen.t)
    this.mode = 'reflex'
    this.reacted = true
  }

  hold(seen, command) {
    if (seen.t - this.since >= max(.1, min(.9, .45 + .15 * this.reflex.seconds))) { this.rise(seen); return false }
    this.pose.forEach((angle, motor) => command[motor] = angle)
    return true
  }

  /** Has it fallen? */
  watch(seen, robot) {
    const upright = -seen.down[2], z = seen.q[2]
    this.tall = this.tall == null ? z : this.tall + .02 * (z - this.tall)
    const sinks = this.catches && z < this.tall - .4 * robot.q0[2]
    if (upright >= (this.catches || .5) && !sinks) return
    this.catches ? this.rise(seen) : this.go('down', seen.t)
  }

  wait(seen) {
    if (this.b.forever) return true
    this.calm = hypot(...seen.gyro) < 1 ? this.calm + this.period : 0
    if (this.calm < .3 && seen.t - this.since <= 3) return true
    this.rise(seen)
    return false
  }

  getUp(seen, robot, command) {
    const z = seen.q[2], height = robot.q0[2], t = seen.t - this.since
    this.floor = min(this.floor, z)
    const stands = -seen.down[2] > .96 && (z - this.floor > .62 * height || this.catches && this.inItsPose(seen))
    const sways = this.settles && hypot(...seen.gyro) > .7
    this.calm = stands && !sways ? this.calm + this.period : 0
    this.standing = this.keeps && this.calm >= .4 && hypot(...(seen.command || [0])) < .05
    if (this.standing) {
      this.since = seen.t - .4
      this.floor = z - .62 * height - .01
      this.b.act({ ...seen, t: .4 }, robot, command)
      return true
    }
    if (this.calm >= (this.settles || .4)) { this.work(seen); this.reacted = false; return false }
    const stuck = t > this.needs && z - this.floor < .3 * height
    if (t > Math.max(7, this.needs + 3) || stuck) this.go('down', seen.t) // soft, and once more
    else this.b.act({ ...seen, t }, robot, command)
    return true
  }

  /** Caught before it was down: then standing is told by the joints. */
  inItsPose(seen) {
    const { motorOf, q0 } = this.b
    const apart = motorOf.reduce((sum, motor, k) => sum + (motor < 0 ? 0 : abs(seen.q[this.robot.qadr[motor]] - q0[k])), 0) / motorOf.length
    return hypot(...seen.gyro) < 1 && apart < .3
  }
}

/** Told to go low, a third network takes it down to all fours and a fourth crawls; told to stand, or rolled over, the second gets it up. */
export class Postures extends Recover {
  constructor(work, rise, sink, crawl) {
    super(work, rise)
    this.sink = sink
    this.crawl = crawl
    this.name += `~${sink.name}~${crawl.name}`
  }

  bind(robot) { super.bind(robot); this.sink.bind(robot); this.crawl.bind(robot) }
  reset() { super.reset(); this.sink.reset(); this.crawl.reset() }

  gains(model) {
    this.sink.gains(model)
    const sink = motorSettings(model)
    this.crawl.gains(model)
    const crawl = motorSettings(model)
    super.gains(model)
    Object.assign(this.sets, { sink, crawl })
  }

  act(seen, robot, command) {
    if (this.mode == 'work' && seen.low && -seen.down[2] > (this.catches || .5)) { this.sink.reset(); this.go('sink', seen.t) }
    if (this.mode == 'sink' && this.goDown(seen, robot, command)) return
    if (this.mode == 'crawl') {
      if (seen.low && seen.down[0] >= .5) return this.crawl.act(seen, robot, command)
      this.rise(seen)
    }
    super.act(seen, robot, command)
  }

  goDown(seen, robot, command) {
    const there = seen.down[0] > .85 && seen.q[2] < .6 * robot.q0[2] && hypot(...seen.gyro) < 1.5
    this.calm = there ? this.calm + this.period : 0
    if (this.calm >= .3) { this.crawl.reset(); this.go('crawl', seen.t); return false }
    if (seen.t - this.since > 6) { this.rise(seen); return false }
    this.sink.act({ ...seen, command: [0, 0, 0] }, robot, command)
    return true
  }
}

/** A small learned correction on top of any controller: every joint of the legs and the middle listens to how far the robot leans and how fast it turns.
    Left and right share what they learn. */
export class Tune {
  static sizes = [.6, .6, .15, .15, .15, .05] // of leaning forward and sideways, turning around the three axes, and a constant
  static mirrored = [0, 1, 1, 0, 1, 0] // leaning forward and turning forward look the same in a mirror; sideways and round do not

  constructor(robot) { // which numbers there are to learn
    this.numbers = []
    const seen = new Set()
    for (const joint of robot.train) {
      if (seen.has(joint)) continue
      const twin = robot.twin[joint], sign = robot.sign[joint]
      seen.add(joint).add(twin)
      for (let input = 0; input < 6; input++) {
        const flip = Tune.mirrored[input] ? -1 : 1
        if (twin == joint && sign * flip < 0) continue // in the middle of the body: it has to stay the same in a mirror
        this.numbers.push({ joint, twin: sign && twin != joint ? twin : -1, input, sign: sign * flip })
      }
    }
    this.n = this.numbers.length
  }

  add(seen, command, weights) {
    const inputs = [seen.down[0], seen.down[1], seen.gyro[0], seen.gyro[1], seen.gyro[2], 1], change = new Float32Array(command.length)
    this.numbers.forEach(({ joint, twin, input, sign }, n) => {
      const part = weights[n] * Tune.sizes[input] * inputs[input]
      change[joint] += part
      if (twin >= 0) change[twin] += part * sign
    })
    for (let i = 0; i < change.length; i++) command[i] += max(-.35, min(.35, change[i]))
  }
}
