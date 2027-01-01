// The lab's engine, without any drawing: the same MuJoCo, robots, networks and rules as roblab/. tests/test_lab.py holds the two against each other.
//
//   engine/scenario.js   a test written down
//   engine/rules.js      what counts as success, made from roblab/criteria.py
//   engine/world.js      the robot with its ground, loads and company
//   engine/minds.js      controllers
//   engine/measure.js    real motors, energy, knocks, who was hit
//   engine/judges.js     the verdicts
//   engine/bench.js      runs a test, step by step
export const ENGINE = 'https://cdn.jsdelivr.net/npm/@mujoco/mujoco@4.2.0/mujoco.js'
export { KINDS } from './company.js'
export { chance } from './engine/maths.js'
export { FALL_HEIGHT, FALL_TILT, RULES } from './engine/rules.js'
export { full, ground, told, usual } from './engine/scenario.js'
export { Follower, follower, Hold, Leap, Limp, loadMind, loadMove, Mind, Postures, Recover, Tune } from './engine/minds.js'
export { Motors, REGIONS, Toll, Touch } from './engine/measure.js'
export { Bench } from './engine/bench.js'
