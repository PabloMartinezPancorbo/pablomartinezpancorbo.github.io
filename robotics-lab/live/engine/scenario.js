// A test, written down: what happens, on what ground, with which faults. Same as roblab/scenario.py and roblab/criteria.py.
const { PI, abs, ceil, cos, floor, hypot, max, min, sin } = Math

/** What counts as success. The same numbers as roblab/criteria.py. */
export const RULES = {
  balance: { drift: .5, speed: .1, tilt: 10, time: 2 },
  walk: { speed: .25, turn: .35, warm: 2 },
  stages: { speed: .25, turn: .35, settle: 1.5, calm: .1, tilt: 10 },
  recover: { height: .85, end: 2, speed: .25, turn: .35, calm: .15, tilt: 12 },
  moves: { height: .85, tilt: 15, calm: .25, rest: 1 },
  ladder: { share: .8, run: .7, air: .02 },
  crawl: { speed: .25, turn: .35, warm: 2, roll: 45, belly: .02 },
  postures: { speed: .25, turn: .35, calm: .15, height: .85, tilt: 15, roll: 45 }
}
export const FALL_TILT = 45, FALL_HEIGHT = .45 // degrees; share of the standing height
export const STANDING_TILT = 20 // degrees: a robot that got up again counts as standing below this
export const NEAR_FOOT = .06 // m: a shin that brushes the floor right above its foot is no fall

// ---- what is not said has these values ----
export const usual = {
  task: 'balance', seconds: 8, pushes: [], slope: 0, slope_direction: 0, friction: 1, payload: 0, command: [0, 0, 0], realism: {}, seed: 0,
  terrain: {}, loads: [], stages: [], weak: {}, others: [], low: false, leg_speeds: false
}
export const usualPush = { at: 2, duration: .1, direction: 0, dv: 0, body: '', up: 0, times: 1, gap: .5 }
const usualRealism = { motor_delay: 0, sensor_delay: 0, noise: 0, dropout: 0, motor_strength: 1, mass_error: 0, gain_error: 0, real_motors: false }
const usualTerrain = { kind: 'flat', height: .05, size: .4, flat: .4, seed: 0 }

/** The test with everything that was left out. */
export const full = test => ({
  ...usual, ...test,
  pushes: (test.pushes || []).map(push => ({ ...usualPush, ...push })),
  realism: { ...usualRealism, ...test.realism },
  terrain: { ...usualTerrain, ...test.terrain },
  loads: (test.loads || []).map(load => ({ swing: 0, offset: [0, 0, 0], ...load })),
  stages: (test.stages || []).map(stage => ({ command: [0, 0, 0], low: false, ramp: 0, move: '', ...stage })),
  others: (test.others || []).map(other => ({ kind: 'person', x: 1.1, y: 0, facing: 180, ...other }))
})

/** How many stages have begun at time t. */
export const stageAt = (test, t) => test.stages.filter(stage => stage.at <= t + 1e-9).length

/** What it is told to do at time t. `unit` is the speed that fits its legs. */
export function told(test, t, unit) {
  let command = test.command
  for (const stage of test.stages) {
    if (stage.at > t + 1e-9) break
    const share = stage.ramp > 0 ? min(1, (t - stage.at) / stage.ramp) : 1
    command = command.map((v, i) => v + share * (stage.command[i] - v))
  }
  const scale = test.leg_speeds ? unit : 1
  return [command[0] * scale, command[1] * scale, command[2]]
}

/** Height of the ground in metres. The same formula as in roblab/scenario.py. */
export function ground(terrain, x, y) {
  const { kind, height, size, flat } = terrain, k = 2 * PI / max(size, .05), shift = 1.7 * terrain.seed
  const away = max(0, min(1, (hypot(x, y) - flat) / max(size, .05))), soft = away * away * (3 - 2 * away)
  if (kind == 'bumps') return height * soft * .5 * (1 + .6 * sin(k * x + shift) * sin(k * y + 2 * shift) + .4 * sin(1.7 * k * x - .8 * k * y + 3 * shift))
  if (kind == 'waves') return height * soft * .5 * (1 - cos(k * max(0, abs(x) - flat)))
  if (kind == 'stairs') { // five up, five down
    const step = ceil(max(0, abs(x) - flat) / size)
    return height * (step > 5 ? max(0, 10 - step) : step)
  }
  if (kind == 'tiles') {
    const i = floor(x / size), j = floor(y / size), random = sin(i * 12.9898 + j * 78.233 + shift) * 43758.5453
    const under_the_start = hypot((i + .5) * size, (j + .5) * size) < flat + .7 * size
    return under_the_start ? 0 : height * (random - floor(random))
  }
  return 0
}
