// The verdicts: what went wrong in a test that ran to its end, or nothing. Same rules as roblab/judges.py.
// The bench has written down what happened: `V` at every check of the last part, `rows` for every stage, `x` the numbers so far.
import { mean } from './maths.js'
import { RULES, STANDING_TILT } from './rules.js'
const { abs, hypot, max } = Math

const off = why => [why ? 'off_target' : 'pass', why]
const lastPart = (rows, seconds) => rows.filter(row => row[0] > rows.at(-1)[0] - seconds)
const moves = command => command.some(v => v)

/** Rows of time, forward, left and turning, and from column 5 on what it was told. */
function offCommand(rows, rules) {
  const told = rows.at(-1).slice(5, 8), column = k => mean(rows, k)
  return hypot(column(1) - column(5), column(2) - column(6)) > (moves(told) ? rules.speed_error : rules.calm_speed) || abs(column(3) - column(7)) > rules.turn_error
}

function goesWhereTold(bench, rules) {
  const speed = [0, 1, 2].map(k => mean(bench.V, k)), { command } = bench.s
  bench.x.speed = speed.map(v => +v.toFixed(3))
  return !(hypot(speed[0] - command[0], speed[1] - command[1]) > rules.speed_error || abs(speed[2] - command[2]) > rules.turn_error)
}

function countStages(bench, bad) {
  const { x } = bench
  x.stages = Object.keys(bench.rows).length
  x.stages_ok = x.stages - bad.length
}

export const VERDICTS = {
  balance({ x, back }) {
    if (x.drift > RULES.balance.max_drift) return off('moved too far')
    const late = back == null || back > RULES.balance.back_time + 1e-9
    return late ? ['slow', 'stayed up but was not calm in time'] : off('')
  },

  walk: bench => off(goesWhereTold(bench, RULES.walk) ? '' : 'did not go where it was told'),

  crawl(bench) {
    const { x } = bench, follows = goesWhereTold(bench, RULES.crawl)
    return off(x.belly > RULES.crawl.belly ? 'dragged its body' : follows ? '' : 'did not go where it was told')
  },

  recover({ V, command, s }) {
    const rules = RULES.recover, [ahead, left, turning, tilt] = [0, 1, 2, 3].map(k => mean(V, k)), told = moves(command)
    if (V.some(row => !row[4])) return off('was not on its feet at the end')
    const wrongSpeed = hypot(ahead - command[0], left - command[1]) > (told ? rules.speed_error : rules.calm_speed), wrongTurn = abs(turning - command[2]) > rules.turn_error
    const leans = !told && tilt > (s.loads.length || s.payload ? STANDING_TILT : rules.calm_tilt) // a load is balanced by leaning
    return off(wrongSpeed || wrongTurn || leans ? 'did not go on with its task' : '')
  },

  moves({ x, rows, s }) {
    const rules = RULES.moves, restless = []
    let skipped = ''
    x.apart = {}
    for (const [i, all] of Object.entries(rows)) {
      const end = lastPart(all, rules.rest), move = s.stages[i - 1]?.move
      if (move) {
        const followed = all.filter(row => row[3] >= 0)
        if (followed.length) x.apart[move] = mean(followed, 3)
        else skipped ||= move
      }
      if (end.some(row => !row[1]) || mean(end, 2) > rules.calm_speed) restless.push(move || 'standing')
    }
    if (skipped) return off(`never did the ${skipped}`)
    if (x.down_) return off('went down during it')
    return off(restless.length ? `not standing calmly after the ${restless[0]}` : '')
  },

  postures(bench) {
    const bad = []
    for (const [i, all] of Object.entries(bench.rows)) {
      const end = lastPart(all, 1)
      if (end.some(row => !row[4]) || offCommand(end, RULES.postures)) bad.push(+i)
    }
    countStages(bench, bad)
    return off(bad.length ? `not where it was told to be in stage ${bad[0]}` : '')
  },

  stages(bench) {
    const rules = RULES.stages, bad = []
    for (const [i, all] of Object.entries(bench.rows)) {
      const settled = max(all[0][0] + rules.settle, all.at(-1)[0] - 1), end = all.filter(row => row[0] > settled)
      if (!end.length) continue // too short to judge
      if (offCommand(end, rules) || mean(end, 4) > rules.calm_tilt) bad.push(+i)
    }
    countStages(bench, bad)
    const startsLater = bench.s.stages[0]?.at > 0 // then the time before the first stage counts as one
    return off(bad.length ? `not steady at the end of stage ${bad[0] + (startsLater ? 1 : 0)}` : '')
  }
}

/** Faster and faster: also worth something when it fell in the end. How fast was it before, and did it run? */
export function climb(bench) {
  const rules = RULES.ladder, { x, steps, fell } = bench, numbers = Object.keys(steps).map(Number), last = max(...numbers, 0)
  x.top = 0
  x.steps = numbers.map(i => {
    const [speed, told, air] = [0, 1, 2].map(k => mean(steps[i], k)), finished = fell == null || i < last
    const held = finished && speed >= rules.share * told
    if (held) x.top = max(x.top, speed)
    return { told, speed, air, held }
  })
  const runs = x.steps.some(step => step.held && step.told >= rules.run * bench.unit - 1e-6 && step.air >= rules.air)
  return runs ? ['pass', ''] : bench.end || ['off_target', 'never ran']
}
