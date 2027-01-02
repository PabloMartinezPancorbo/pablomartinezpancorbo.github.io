// A drone that flies because its propellers turn, and for no other reason: four, six or eight of them, from 27 g to 7 kg. No drawing here.
// battery -> motor current -> torque -> propeller speed -> air thrown down -> lift. Stop a propeller and its corner falls.
// Each propeller: blade-element theory for the blades, momentum theory for the air they move (Glauert), solved together 500 times a second. So lift changes with air density, wind, climbing and sinking.
// Weight, inertia and rotor places come from MuJoCo Menagerie. The propeller is calibrated to the lift and drag measured on a Crazyflie 2 (Förster 2015). Motor and battery: see MOTOR.
import { chance } from './engine.js'
const { PI, abs, max, min, hypot, sin, cos, sqrt, exp } = Math
export const G = 9.81
export const PROP = { R: .0231, blades: 2, chord: .006, lift: 5.7, kf: 2.88e-8 /* N per (rad/s)², standing still at sea level */, km: .005964 /* m: turning moment for each newton */, side: 9.18e-7 /* N per (rad/s)(m/s), being blown along */, J: 3.4e-8 /* kg m², with the motor's rotor */ }
export const MOTOR = { k: 60 / (2 * PI * 14000) /* V per rad/s, N m per A: 14,000 turns a minute per volt */, ohm: 2, idle: .06 /* A */, lost: .07 /* A from the battery for each running motor, in the switching: what was missing to the measured 2.0 A of a hover */, cell: [3.45, 4.2] /* V empty, full */, inside: .12 /* ohm */, Ah: .25, board: .24 /* A, measured at rest */ } // the currents: Bitcraze's own table of a Crazyflie 2 on a test stand. Near its greatest lift the real one draws less and pulls harder than this one
export const BODY = .0019 // N per (m/s)²: the frame in the wind

/** What belongs to one kind of drone, and what follows from it: the blade angle and blade drag that give exactly the measured lift and moment when it hovers.
 *  load: most and step of its slider in g. grow: where the growing load begins, and g a second. */
function craft(kind) {
  const { PROP, hover } = kind, area = PI * PROP.R ** 2, k = .5 * PROP.lift * PROP.chord * PROP.blades
  const lift = PROP.kf * hover ** 2, wind = sqrt(lift / (2 * SEA * area))
  const angle = (lift / (SEA * k) + hover * wind * PROP.R ** 2 / 2) / (hover ** 2 * PROP.R ** 3 / 3), rough = (lift * PROP.km - lift * wind / hover) / (SEA * hover ** 2)
  return { ...kind, area, k, angle, rough, degrees: angle * 180 / PI }
}
const SEA = 1.225
export const CRAFTS = {
  cf2: craft({ PROP, MOTOR, BODY, STRING: .18, hover: 1515, arm: [.0327, .0327], low: .05, most: Infinity, turn: { P: [210, 210, 40], W: [25, 25, 10], I: 60 }, place: { P: [2.2, 3], V: [4.6, 7], I: [4, 5] }, push: [-6, 13], sum: 12, blur: 700, top: 2400, lose: .25,
    frame: 'type="cylinder" size=".055 .012" pos="0 0 .002"', damping: .000002, box: () => .011, roam: 1, hit: [.03, 'Like a 10 g ball at 11 km/h.'], told: false,
    size: 1, high: [.8, .15, 3], load: [60, 1], grow: [1, .6], speed: [1.5, .6] }),
  // The weight, the shape, the greatest lift of a propeller (13 N) and its turning moment are in Skydio's own model. The rest is not published. These are usual values for 26 cm propellers and a battery of four cells.
  x2: craft({
    PROP: { R: .1323, blades: 2, chord: .023, lift: 5.7, kf: 1.56e-5, km: .0201, side: 1.6e-4, J: 9e-5 },
    MOTOR: { k: 60 / (2 * PI * 800), ohm: .09, idle: .6, lost: .05, cell: [13.2, 16.8], inside: .02, Ah: 4.9, board: 1 },
    BODY: .03, STRING: .6, hover: 456, arm: [.1426, .1824], low: .11, most: 13, turn: { P: [60, 60, 12], W: [13, 13, 6], I: 20 }, place: { P: [1.8, 2], V: [3.6, 5], I: [4, 3] }, push: [-6, 16], sum: 9, blur: 250, top: 1000, lose: .5,
    frame: 'type="box" size=".13 .05 .045" pos="0 0 -.01"', damping: .002, box: kg => .5 * (max(kg, .05) / 700) ** (1 / 3), roam: 2.5, hit: [1, 'Like a football at 8 km/h.'], told: true,
    size: 4, high: [1.5, .5, 6], load: [6000, 50], grow: [100, 100], speed: [5, 1.5] }),
  // Two aircraft from Madrid Libre. They were never built: everything here is a usual value for that size.
  hexa: craft({
    PROP: { R: .2, blades: 3, chord: .024, lift: 5.7, kf: 8.7e-5, km: .022, side: 5.6e-4, J: 4.5e-4 },
    MOTOR: { k: 60 / (2 * PI * 300), ohm: .06, idle: .6, lost: .05, cell: [19.8, 25.2], inside: .012, Ah: 16, board: 1 },
    BODY: .09, STRING: .9, hover: 291, low: .33, most: 25, turn: { P: [45, 45, 9], W: [11, 11, 5], I: 14 }, place: { P: [1.5, 2], V: [3, 5], I: [3, 3] }, push: [-6, 14], sum: 9, blur: 150, top: 620, lose: .6,
    frame: 'type="cylinder" size=".22 .14" pos="0 0 -.16"', damping: .01, box: kg => .5 * (max(kg, .05) / 700) ** (1 / 3), roam: 3.5, hit: [3, 'Like a basketball at 17 km/h.'], told: true,
    size: 7, high: [2, .7, 8], load: [12000, 100], grow: [200, 250], speed: [6, 1.5] }),
  octo: craft({
    PROP: { R: .17, blades: 2, chord: .026, lift: 5.7, kf: 4.56e-5, km: .02, side: 3.5e-4, J: 2.6e-4 },
    MOTOR: { k: 60 / (2 * PI * 330), ohm: .06, idle: .6, lost: .05, cell: [19.8, 25.2], inside: .01, Ah: 22, board: 1 },
    BODY: .1, STRING: 1, hover: 434, low: .28, most: 22, turn: { P: [45, 45, 9], W: [11, 11, 5], I: 14 }, place: { P: [1.5, 2], V: [3, 5], I: [3, 3] }, push: [-6, 14], sum: 9, blur: 200, top: 800, lose: .6,
    frame: 'type="cylinder" size=".24 .125" pos="0 0 -.125"', damping: .02, box: kg => .5 * (max(kg, .05) / 700) ** (1 / 3), roam: 3.5, hit: [4, 'Like a basketball at 23 km/h.'], told: true,
    size: 7, high: [2, .7, 8], load: [16000, 100], grow: [300, 300], speed: [6, 1.5] }),
}
const ring = (places, z) => places.map(([x, y]) => [x, y, z])
/** The aircraft that have no file of their own. hubs: the middle of each propeller, seen from the centre of mass; x ahead, y left. */
export const BUILT = {
  hexa: { name: 'hexa', mass: 4.5, inertia: [.19, .19, .32], hubs: ring([[.38, .22], [0, .445], [-.385, .22], [-.385, -.22], [0, -.445], [.38, -.22]], .285) },
  octo: { name: 'octo', mass: 7, inertia: [.32, .32, .5], hubs: ring([[.45, .19], [.19, .45], [-.19, .45], [-.45, .19], [-.45, -.19], [-.19, -.45], [.19, -.45], [.45, -.19]], -.105) },
}
export const STRING = .18
export const blade = { degrees: CRAFTS.cf2.degrees }
// lift and moment of one propeller turning at w, in air of density rho that comes at it with `up` along its axis (climbing is positive) and `side` across
export function propeller(w, rho, up, side, c = CRAFTS.cf2) {
  if (w < 1) return { T: 0, Q: 0, air: 0 }
  const R = c.PROP.R, lift = v => rho * c.k * (c.angle * (w * w * R ** 3 / 3 + side * side * R / 2) - w * R * R / 2 * (v + up)); let a = -2, b = 40
  for (let i = 0; i < 22; i++) { const v = (a + b) / 2, T = lift(v), M = 2 * rho * c.area * v * hypot(side, v + up, .3); T > M ? a = v : b = v }
  const v = (a + b) / 2, T = lift(v); return { T, Q: max(0, T * (v + up) / w) + rho * c.rough * w * w, air: v }
}
export const density = km => SEA * (1 - .0225577 * km) ** 4.2559 // the standard atmosphere
// where it begins: on the floor, or above its load when that hangs on a long string
const start = (s, c) => c.told && s.grams ? c.STRING + c.low + .15 : c.told ? c.low + .01 : .02
// Walls across the way, in metres for the small drone; the others get larger ones. The drone does not know them: it has to see them.
export const WALLS = { gap: 1.5, thick: .05, wide: .9, low: .45, high: 1.35, sight: 1.6, clear: .16, pace: .55 }
/** As many walls as asked for, each of another height. */
export function walls(count, seed, roam) { const u = chance(seed * 977 + 5), W = WALLS; return Array.from({ length: count }, (_, i) => ({ x: (i + 1) * W.gap * roam, high: (W.low + (W.high - W.low) * u()) * roam, thick: W.thick * roam, wide: W.wide * roam })) }
const brick = (w, i) => `<geom name="wall${i}" type="box" size="${w.thick / 2} ${w.wide / 2} ${w.high / 2}" pos="${w.x} 0 ${w.high / 2}"/>`
const scene = (R, s, c) => `<mujoco model="crazyflie room"><compiler autolimits="true"/><option timestep=".002" integrator="implicitfast"/><worldbody><geom name="floor" type="plane" size="50 50 .1"/>${(s.walls || []).map(brick).join('')}<body name="drone" pos="0 0 ${start(s, c)}"><freejoint/><inertial pos="0 0 0" mass="${R.mass}" diaginertia="${R.inertia.join(' ')}"/><geom name="frame" ${c.frame} friction=".5 .005 .0001" solref=".004 1"/>${s.grams ? `<body name="load" pos="0 0 -.01"><joint type="ball" damping="${c.damping}"/><geom name="load" type="box" size="${Array(3).fill(c.box(s.grams / 1000)).join(' ')}" pos="0 0 ${-c.STRING}" mass="${s.grams / 1000}" friction=".6 .005 .0001"/></body>` : ''}</body></worldbody></mujoco>`
const mat = (w, x, y, z) => [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = hypot(...a) || 1; return a.map(v => v / n) }, out = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]], into = (R, v) => [R[0] * v[0] + R[3] * v[1] + R[6] * v[2], R[1] * v[0] + R[4] * v[1] + R[7] * v[2], R[2] * v[0] + R[5] * v[1] + R[8] * v[2]]

// Paths: where to be, how fast and how quickly changing at time t after the start.
export const PATHS = {
  eight: (t, k) => { const w = .75 * k, a = w * t; return { p: [.9 * sin(a), .55 * sin(2 * a), 1 + .18 * sin(a)], v: [.9 * w * cos(a), 1.1 * w * cos(2 * a), .18 * w * cos(a)], a: [-.9 * w * w * sin(a), -2.2 * w * w * sin(2 * a), -.18 * w * w * sin(a)] } },
  ring: (t, k) => { const w = .9 * k, a = w * t; return { p: [.8 * cos(a), .8 * sin(a), 1], v: [-.8 * w * sin(a), .8 * w * cos(a), 0], a: [-.8 * w * w * cos(a), -.8 * w * w * sin(a), 0] } }
}

/** Solves a small set of equations: Gauss, with the largest number first. */
function solve(rows, right) {
  const n = rows.length, m = rows.map((row, i) => [...row, right[i]])
  for (let i = 0; i < n; i++) {
    const best = m.slice(i).reduce((k, row, j) => abs(row[i]) > abs(m[k][i]) ? i + j : k, i);
    [m[i], m[best]] = [m[best], m[i]]
    for (let j = 0; j < n; j++) if (j != i) { const share = m[j][i] / m[i][i]; for (let k = i; k <= n; k++) m[j][k] -= share * m[i][k] }
  }
  return m.map((row, i) => row[n] / row[i])
}
const wider = (r, k) => k == 1 ? r : { p: r.p.map(v => v * k), v: r.v.map(v => v * k), a: r.a.map(v => v * k) }

export class Flight {
  constructor(mj, robot, c = CRAFTS[robot.name] || CRAFTS.cf2) { Object.assign(this, { mj, R: robot, c, n: robot.hubs.length, spin: robot.hubs.map((_, i) => i % 2 ? 1 : -1) }) }
  // wind in m/s, gust: how much it changes, grams on the string, battery 0..1, noise ×, km above the sea
  reset(o = {}) {
    const s = this.s = { wind: 0, from: 90, gust: .3, grams: 0, battery: 1, noise: 1, km: 0, seed: 1, ...o }, { mj } = this; this.d?.delete(); this.m?.delete(); this.m = mj.MjModel.from_xml_string(scene(this.R, s, this.c)); this.d = new mj.MjData(this.m); mj.mj_forward(this.m, this.d)
    Object.assign(this, { dt: .002, k: 0, goal: [0, 0, .8], path: null, pace: 1, lead: [0, 0, 0], flow: [0, 0, 0], ...Object.fromEntries(['w', 'angle', 'f', 'amps', 'duty', 'want', 'air1'].map(name => [name, Array(this.n).fill(0)])), dead: Array(this.n).fill(1), failed: Array(this.n).fill(null), sumI: [0, 0, 0], sumR: [0, 0, 0], charge: s.battery, volts: this.c.MOTOR.cell[1], amp: 0, energy: 0, power: 0, hits: [], air: [0, 0, 0], gusts: [0, 0, 0], state: 'flying', worst: 0, error: 0, sq: 0, count: 0, u: chance(s.seed), tilted: 0, up: 1 }); this.grow = 0; this.held = null; this.course = null; this.touched = 0; this.nearest = Infinity; this.mass = this.R.mass; this.tell(); if (this.c.told && s.grams) this.w.fill(sqrt(this.mass * G / this.n / this.c.PROP.kf)); return this
  }
  /** The larger one is told what it carries, as by a scale in its hook. The small one has to find out. */
  tell() { if (this.c.told) this.mass = this.R.mass + this.s.grams / 1000 }
  /** Another weight on the string, while it flies. */
  hang(grams) {
    const { m, s } = this, share = grams / s.grams
    m.body_mass[2] *= share
    for (let i = 6; i < 9; i++) m.body_inertia[i] *= share
    s.grams = grams
    this.tell()
  }
  /** Ever heavier: grams a second. When it has sunk too far, `held` is what it could last carry at its height. */
  add() {
    if (!this.grow || this.t < 3) return
    if (this.error < .1) this.carried = this.s.grams
    if (this.error > this.c.lose || this.state == 'down') { this.held = this.carried || 0; this.grow = 0 }
    else this.hang(this.s.grams + this.grow * this.dt)
  }
  get reach() { return [0, 1].map(axis => this.R.hubs.reduce((sum, hub) => sum + hub[axis] ** 2, 0)) }
  /** Lets go of the stick: it comes to rest a little further on. */
  rest() { const { qpos, qvel } = this.d; this.goal = [0, 1, 2].map(i => this.lead[i] ? qpos[i] + .4 * qvel[i] : this.goal[i]); this.goal[2] = max(this.c.high[1], min(this.c.high[2], this.goal[2])); this.lead = [0, 0, 0] }
  /** Flies on with this speed (m/s: x, y, z) until it is told another. The place it aims at never runs far ahead of it. */
  steer() { // flow: the speed it aims at now; 0 at the lowest and highest place it may go
    const { lead, goal, d, c } = this, far = .5 * c.roam
    for (let i = 0; i < 3; i++) {
      const next = goal[i] + lead[i] * this.dt, ends = i == 2 && (next < c.high[1] || next > c.high[2])
      const goes = lead[i] && !ends && (goal[i] - d.qpos[i]) * Math.sign(lead[i]) < far
      if (goes) goal[i] = next
      this.flow[i] = ends ? 0 : lead[i]
    }
  }
  /** Flies over the walls to the far side and lands there. It knows no wall before it comes into sight, and then only how high it is. */
  over(pace = 1) { const { roam, high } = this.c; this.pace = pace; this.path = null; this.goal = [0, 0, high[0] * .75]; this.course = { end: this.s.walls.at(-1).x + WALLS.gap * roam, from: this.t + 2, phase: 'flying', seen: 0, scale: roam } }
  /** Where to next on the way over the walls: a speed ahead, and a height that clears what it sees. */
  guide() {
    const { course, c, d, s } = this, x = d.qpos[0], W = WALLS, k = course.scale, far = W.sight * (s.sight || 1) * k, safe = W.clear * k + (s.grams ? c.STRING + .05 * k : 0), base = c.high[0] * .75 + (s.grams ? c.STRING : 0)
    const near = s.walls.filter(w => w.x - x < far && w.x - x > -.28 * k)   // behind it the tail has to be clear too
    course.seen = max(course.seen, s.walls.filter(w => w.x - x < far).length)
    const height = min(c.high[2] + safe, max(base, ...near.map(w => w.high + safe))), missing = height - d.qpos[2], next = near.find(w => w.x > x)
    let pace = this.t < course.from ? 0 : W.pace * this.pace * k ** .75
    if (next && missing > .05 * k) pace = min(pace, max(0, next.x - x - .4 * k) * 1.1)                       // too low still: wait in front of it
    if (course.phase == 'flying' && x > course.end - .15 * k) { course.phase = 'landing'; course.at = this.t }
    const landing = course.phase != 'flying', { goal } = this, step = (i, to, most) => { const v = max(-most, min(most, (to - goal[i]) * 3)); goal[i] += v * this.dt; this.flow[i] = v }
    step(0, landing ? course.end : min(course.end, x + 1.2 * k), landing ? .5 * k : pace)
    if (!landing) goal[0] = min(goal[0], x + .35 * k)
    step(1, 0, .3 * k)
    step(2, landing && this.t > course.at + 1.5 ? c.low + (s.grams ? c.STRING : 0) : height, c.speed[1] * (landing ? .35 : 1))
    if (landing && d.qpos[2] < c.low + (s.grams ? c.STRING : 0) + .05 * k && hypot(...Array.from(d.qvel.subarray(0, 3))) < .1 * k) course.phase = 'there'
    for (const w of s.walls) if (abs(w.x - x) < w.thick / 2 + .05) this.nearest = min(this.nearest, d.qpos[2] - w.high - (s.grams ? c.STRING : 0))
  }
  /** Is it, or what it carries, against a wall? */
  bumps() { if (!this.s.walls?.length) return; const { d, mj, m } = this, first = this.wall0 ??= mj.mj_name2id(m, 5, 'wall0'), last = first + this.s.walls.length, c = d.contact; let hit = false; for (let j = 0; j < d.ncon; j++) { const k = c.get(j); if (k.geom1 >= first && k.geom1 < last || k.geom2 >= first && k.geom2 < last) hit = true; k.delete?.() } c.delete?.(); if (hit && !this.against) this.touched++; this.against = hit }
  get t() { return this.k * this.dt }
  get p() { return Array.from(this.d.qpos.subarray(0, 3)) }
  get open() { const { cell } = this.c.MOTOR; return cell[0] + (cell[1] - cell[0]) * this.charge ** .8 } // V with nothing connected
  get rho() { return density(this.s.km) }
  get spare() { const left = 1 - max(...this.duty); return this.c.most < Infinity ? min(left, 1 - max(...this.want) / this.most) : left }
  get minutes() { return this.amp > .05 ? this.charge * this.c.MOTOR.Ah * 60 / this.amp : 0 }
  follow(name, pace = 1) { this.course = null; this.path = name ? { name, t: this.t } : null; this.pace = pace; if (!name) this.goal = this.ref().p; this.sq = this.count = this.worst = 0 }
  ref() { return this.path ? wider(PATHS[this.path.name](this.t - this.path.t, this.pace / sqrt(this.c.roam)), this.c.roam) : { p: this.goal, v: this.flow } }
  shove(dir, Ns, at = [0, 0, .005]) { const n = 15; this.hits.push({ a: this.k, b: this.k + n, f: dir.map(v => v * Ns / (n * this.dt)), at }) }
  fail(i) { this.dead[i] = 0; this.failed[i] ??= this.k }
  /** Propellers it can count on. After a tenth of a second without current it knows that a motor is gone. */
  get alive() { return this.R.hubs.map((_, i) => i).filter(i => this.failed[i] == null || this.k - this.failed[i] < 50) }

  control() { // the usual cascade: place, speed, tilt, turning rate, then how fast each propeller has to turn. It never pushes the drone itself
    const { d, s, u, c } = this, { PROP, MOTOR } = c, n = s.noise, q = Array.from(d.qpos.subarray(0, 7)), v = Array.from(d.qvel.subarray(0, 6)), R = mat(...q.slice(3)), z = [R[2], R[5], R[8]]
    const calm = (this.R.mass / this.mass) ** .6   // with a heavy load that swings it goes gently
    if (this.k % 5 == 0) { // 100 times a second: place and speed, as an onboard estimate sees them
      const r = this.ref(), e = r.p.map((g, i) => max(-.8, min(.8, g - q[i] - .004 * n * u.n()))), a = e.map((x, i) => { const up = +(i == 2), dv = r.v[i] + c.place.P[up] * (up || calm) * x - v[i] - .01 * n * u.n(), most = i == 2 ? c.sum : 5.5; this.sumI[i] = max(-most, min(most, this.sumI[i] + c.place.I[up] * (up || calm) * x * .01)); return c.place.V[up] * (up || calm) * dv + this.sumI[i] + (r.a?.[i] || 0) }); const side = hypot(a[0], a[1]), most = 6.9 /* 35 degrees */; if (side > most) { a[0] *= most / side; a[1] *= most / side } a[2] = max(c.push[0], min(c.push[1], a[2])) + G; const A = [a[0], a[1], max(1, a[2])]
      const b3 = unit(A), b2 = unit(cross(b3, [1, 0, 0])), b1 = cross(b2, b3); this.aim = [b1[0], b2[0], b3[0], b1[1], b2[1], b3[1], b1[2], b2[2], b3[2]]; this.pull = this.mass * max(0, A[0] * z[0] + A[1] * z[1] + A[2] * z[2])
    }
    // 500 times a second: tilt and turning
    const D = this.aim, dot = (A, i, B, j) => A[i] * B[j] + A[3 + i] * B[3 + j] + A[6 + i] * B[6 + j], eR = [.5 * (dot(D, 2, R, 1) - dot(R, 2, D, 1)), .5 * (dot(D, 0, R, 2) - dot(R, 0, D, 2)), .5 * (dot(D, 1, R, 0) - dot(R, 1, D, 0))], w = [3, 4, 5].map(i => v[i] + .03 * n * u.n()), I = this.R.inertia, { P, W } = c.turn
    for (let i = 0; i < 3; i++) this.sumR[i] = max(-8, min(8, this.sumR[i] - c.turn.I * eR[i] * this.dt)); const T = [0, 1, 2].map(i => I[i] * (-P[i] * eR[i] - W[i] * w[i] + this.sumR[i]))
    // share it out: turning comes first, height second. That is why a weak battery costs height before it costs balance
    const H = this.R.hubs, [sx, sy] = this.reach, part = H.map(([x, y], i) => ({ tilt: c.arm ? T[0] * Math.sign(y) / (4 * c.arm[1]) - T[1] * Math.sign(x) / (4 * c.arm[0]) : T[0] * y / sy - T[1] * x / sx, yaw: -T[2] * this.spin[i] / (this.n * PROP.km) })), V = this.volts, k = MOTOR.k, top = this.most = min(c.most, PROP.kf * topspeed(V, c) ** 2); let y = 1, base = this.pull / this.n; const lo = () => min(...part.map(p => p.tilt + y * p.yaw)), hi = () => max(...part.map(p => p.tilt + y * p.yaw)); if (hi() - lo() > top * .6) y = .3; base = max(-lo(), min(top - hi(), base)); this.want = part.map(p => max(0, min(top, base + p.tilt + y * p.yaw)))
    if (this.n > 4 && this.alive.length < this.n) this.want = this.shared([this.pull, ...T], top)
    // the board knows its battery and a table of lift against voltage, nothing else: it does not measure the propellers
    this.duty = this.want.map((f, i) => { const a = sqrt(f / PROP.kf); return this.dead[i] * max(0, min(1, (a * k + MOTOR.ohm * (f * PROP.km / k + MOTOR.idle)) / V)) })
  }
  /** Shares lift and turning out among the propellers that are left, as evenly as it goes. Keeping its heading comes last: with too few left it gives that up. */
  shared([lift, ...turn], top) {
    const { hubs } = this.R, { km } = this.c.PROP, left = this.alive, out = Array(this.n).fill(0)
    const rows = [() => 1, i => hubs[i][1], i => -hubs[i][0], i => -this.spin[i] * km], wanted = [lift, ...turn]
    for (const count of [4, 3]) {
      const does = rows.slice(0, count).map(row => left.map(row)), by = solve(does.map(a => does.map(b => a.reduce((sum, v, i) => sum + v * b[i], 0))), wanted.slice(0, count))
      const pulls = left.map((_, i) => by.reduce((sum, v, k) => sum + v * does[k][i], 0))
      if (count == 4 && (min(...pulls) < 0 || max(...pulls) > top)) continue
      left.forEach((i, j) => out[i] = max(0, min(top, pulls[j])))
      return out
    }
  }
  step() {
    this.add()
    if (this.course && this.course.phase != 'there') this.guide()
    else if (!this.path && this.lead.some(v => v)) this.steer()
    else this.flow = [0, 0, 0]
    const { mj, m, d, s, w, u, dt } = this, { PROP, MOTOR, BODY } = this.c, rho = this.rho, q = d.qpos, v = d.qvel, R = mat(q[3], q[4], q[5], q[6]), X = d.xfrc_applied; X.fill(0); if (this.state == 'down') this.duty.fill(0); else this.control()
    const a = s.from * PI / 180, g = dt / .7; for (let i = 0; i < 3; i++) this.gusts[i] += -this.gusts[i] * g + sqrt(2 * g) * u.n(); this.air = [-cos(a) * s.wind, -sin(a) * s.wind, 0].map((x, i) => x + s.gust * s.wind * this.gusts[i] * (i == 2 ? .3 : 1))
    const H = this.R.hubs, om = [v[3], v[4], v[5]], F = [0, 0, 0], M = [0, 0, 0], rel = into(R, [0, 1, 2].map(i => v[i] - this.air[i])); let draw = MOTOR.board, P = 0
    for (let i = 0; i < this.n; i++) {
      const h = H[i], r = cross(om, h), c = [rel[0] + r[0], rel[1] + r[1], rel[2] + r[2]], { T, Q, air } = propeller(w[i], rho, c[2], hypot(c[0], c[1]), this.c), high = max(.02, q[2] + R[6] * h[0] + R[7] * h[1] + R[8] * h[2]), near = R[8] > .5 ? min(1.35, 1 / (1 - (PROP.R / (4 * high)) ** 2)) : 1, f = T * near, H1 = PROP.side * w[i] * rho / SEA
      // motor: what the battery gives, less what its own turning gives back
      const on = this.duty[i] > 0, A = on ? max(0, (this.duty[i] * this.volts - MOTOR.k * w[i]) / MOTOR.ohm) : 0, tm = MOTOR.k * max(0, A - (w[i] > 1 ? MOTOR.idle : 0)), dw = (tm - Q) / PROP.J; w[i] = max(0, w[i] + dw * dt); this.angle[i] += this.spin[i] * w[i] * dt; this.amps[i] = A; this.f[i] = f; this.air1[i] = air; draw += A * this.duty[i] + (on ? MOTOR.lost : 0); P += tm * w[i]
      const B = [-H1 * c[0], -H1 * c[1], f], t = cross(h, B); for (let j = 0; j < 3; j++) { F[j] += B[j]; M[j] += t[j] }
      M[2] -= this.spin[i] * (tm) /* the motor pushes the frame the other way */; const L = PROP.J * w[i] * this.spin[i]; M[0] -= om[1] * L; M[1] += om[0] * L // a spinning thing resists being tilted
    }
    const sp = hypot(...rel); for (let j = 0; j < 3; j++) F[j] -= BODY * rho / SEA * sp * rel[j]; const fw = out(R, F), mw = out(R, M); for (let i = 0; i < 3; i++) { X[6 + i] = fw[i]; X[9 + i] = mw[i] } for (const h of this.hits) if (h.a <= this.k && this.k < h.b) { const t = cross(h.at, h.f); for (let i = 0; i < 3; i++) { X[6 + i] += h.f[i]; X[9 + i] += t[i] } } this.hits = this.hits.filter(h => this.k < h.b)
    this.amp += (draw - this.amp) * dt / .1; this.volts = max(2.4, this.open - MOTOR.inside * this.amp); this.charge = max(0, this.charge - draw * dt / 3600 / MOTOR.Ah); this.power += (draw * this.volts - this.power) * dt / .1; this.energy += draw * this.volts * dt; this.shaft = P
    mj.mj_step(m, d); this.k++; this.bumps(); const r = this.ref(), e = hypot(...r.p.map((g, i) => g - d.qpos[i])); this.error = e; this.up = 1 - 2 * (d.qpos[4] ** 2 + d.qpos[5] ** 2); if (this.t > (this.path?.t || 0) + 2) { this.sq += e * e; this.count++; this.worst = max(this.worst, e) }
    if (d.qpos[2] < this.c.low && this.t > 1 && (this.up < .6 || e > .25)) { this.tilted++; if (this.tilted > 60) this.state = 'down' } else this.tilted = 0; return Number.isFinite(d.qpos[2])
  }
  get rms() { return this.count ? sqrt(this.sq / this.count) : 0 }
  dispose() { this.d?.delete(); this.m?.delete() }
}
// the speed at which a full battery can no longer push harder than the air pushes back
export function topspeed(V, { PROP, MOTOR } = CRAFTS.cf2) { const k = MOTOR.k, c = PROP.kf * PROP.km; const A = MOTOR.ohm * c / k, B = k, C = MOTOR.ohm * MOTOR.idle - V; return (-B + sqrt(B * B - 4 * A * C)) / (2 * A) }
