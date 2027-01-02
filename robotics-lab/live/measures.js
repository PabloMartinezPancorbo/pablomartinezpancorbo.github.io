// Numbers for the scale on the floor, the size of a robot and its weight, and what keeps them calm. No drawing here, so that it can be tested without a screen.
export const STRONG = 5    // every fifth ring is stronger, with degrees on it
const APART = 4.7          // about so many rings' width from one label to the next along a ring

/** Three figures, always as many: 3.10, 31.0, 310. So a number that changes keeps its width. */
function three(value) {
  const size = Math.abs(value)
  return size >= 999.5 ? Math.round(value).toLocaleString('en-GB') : value.toFixed(size >= 99.95 ? 0 : size >= 9.995 ? 1 : 2)
}

/** A length as people say it: 1.29 m, 49.0 cm, 3.10 cm. */
export const say = metres => metres >= .995 ? `${metres.toFixed(2)} m` : `${three(metres * 100)} cm`

/** A weight as people say it: 1,500 kg, 33.3 kg, 3.10 kg, 450 g, 27.0 g. */
export const sayWeight = kilos => kilos >= .9995 ? `${three(kilos)} kg` : `${three(kilos * 1000)} g`

const NUMBER = /\d[\d,]*(?:\.\d+)?/g
const numbersIn = text => (text.match(NUMBER) || []).map(part => +part.replaceAll(',', ''))
const wordsOf = text => text.replace(/-(?=\d)/g, '').replace(NUMBER, '#')
const signsOf = text => [...text.matchAll(/(-?)\d[\d,]*(?:\.\d+)?/g)].map(found => found[1] ? -1 : 1)

/** Turns a text that changes many times a second into one that can be read: the average of the last second, and the old one as long as it is as good as right. */
export class Calm {
  /** every: s between two changes. same: a change by less than this share is none. */
  constructor(every = 1, same = .01) { Object.assign(this, { every, same }); this.clear() }

  clear() { this.shown = null; this.gather(null) }

  gather(text) {
    this.words = text == null ? null : wordsOf(text)
    this.sums = null
    this.count = 0
  }

  /** text: what is true now. now: s. Returns what to show. */
  take(text, now) {
    if (this.shown == null || now < this.since) return this.change(text, now)
    if (wordsOf(text) != this.words) this.gather(text)
    const signs = signsOf(text), values = numbersIn(text).map((value, i) => value * signs[i])
    this.sums = this.sums ? this.sums.map((sum, i) => sum + values[i]) : values
    this.count++
    if (now - this.since < this.every) return this.shown
    const means = this.sums.map(sum => sum / this.count), average = this.write(text, means)
    return this.near(average) ? (this.gather(text), this.shown) : this.change(average, now)
  }

  change(text, now) {
    this.shown = text
    this.since = now
    this.gather(text)
    return text
  }

  /** The text with other numbers in it, each with as many decimals as before. */
  write(text, means) {
    let i = 0
    return text.replace(/-?\d[\d,]*(?:\.\d+)?/g, old => {
      const decimals = old.split('.')[1]?.length || 0, value = means[i++]
      const out = Math.abs(value).toLocaleString('en-GB', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: Math.abs(value) >= 1000 })
      return (value < 0 && +out.replaceAll(',', '') ? '-' : '') + out
    })
  }

  near(text) {
    if (wordsOf(text) != wordsOf(this.shown)) return false
    const old = numbersIn(this.shown), oldSigns = signsOf(this.shown), signs = signsOf(text)
    return numbersIn(text).every((value, i) => Math.abs(value * signs[i] - old[i] * oldSigns[i]) <= this.same * Math.max(value, old[i]))
  }
}

const LEAVE = 30, THERE = 2, FAR = 140   // pixels
/** Something that rests on the screen while the place it belongs to only trembles. When that is really gone it follows in one calm move. */
export class Resting {
  constructor() { this.clear() }
  clear() { this.at = null; this.moving = false }

  /** place: where it belongs now. passed: s since the last time. Returns where it is. */
  follow(place, passed) {
    if (!this.at) return this.at = place
    const gap = Math.hypot(place[0] - this.at[0], place[1] - this.at[1])
    if (gap > LEAVE) this.moving = true
    if (gap < THERE) this.moving = false
    if (!this.moving) return this.at
    const share = 1 - Math.exp(-passed / (gap > FAR ? .12 : .3))
    return this.at = this.at.map((value, i) => value + (place[i] - value) * share)
  }
}

/** The parts of a body that people have a word for, worked out from how it is joined together. `bodies` are names, `parent` the body each hangs on,
 *  `ends` places like "@left_hand".
 *  Returns [{ name, members, inner: [{ name, members }] }]; together they are every body once. */
export function limbs(bodies, parent, ends) {
  const inside = (body, top) => { while (body > top) body = parent[body]; return body == top }
  const all = bodies.map((_, body) => body).slice(1), under = top => all.filter(body => inside(body, top))
  const tips = Object.entries(ends).filter(([place]) => /_(hand|foot)$/.test(place)), found = [], taken = new Set
  for (const [place, tip] of tips) {
    let top = tip
    while (parent[top] && !tips.some(([, other]) => other != tip && inside(other, parent[top]))) top = parent[top]
    const side = place.slice(1).replace(/_(hand|foot)$/, '').replaceAll('_', ' '), arm = /hand$/.test(place)
    const members = under(top), middle = ends[place.replace(/_(hand|foot)$/, arm ? '_elbow' : '_knee')]
    const lower = middle > top ? under(middle) : [], upper = members.filter(body => !lower.includes(body))
    const names = arm ? ['upper arm', 'forearm'] : ['thigh', 'shin'], title = word => (side + ' ' + word).replace(/^./, letter => letter.toUpperCase())
    const halves = [{ name: title(names[0]), members: upper }, { name: title(names[1]), members: lower }]
    found.push({ name: title(arm ? 'arm' : 'leg'), members, inner: lower.length ? halves : [] })
    members.forEach(body => taken.add(body))
  }
  const rest = all.filter(body => !taken.has(body)), head = rest.filter(body => /head|neck|^H\d$/.test(bodies[body])), body = rest.filter(body => !head.includes(body))
  return [{ name: 'Body', members: body, inner: [] }, ...(head.length ? [{ name: 'Head', members: head, inner: [] }] : []), ...found].filter(({ members }) => members.length)
}

/** Where the rings around the start get their labels, seen from x, y: nearest first. `between`: metres from ring to ring. `away`: 0 here, 1 as far as one can see. */
export function ringsNear(x, y, between, reach) {
  const from = Math.hypot(x, y), sight = reach * .85, found = []
  for (let number = Math.max(1, Math.ceil((from - sight) / between)); number * between <= from + sight; number++) {
    const around = 4 * 2 ** Math.max(0, Math.round(Math.log2(2 * Math.PI * number / APART / 4)))
    for (let i = 0; i < around; i++) {
      const angle = i / around * 2 * Math.PI, radius = number * between
      const away = Math.hypot(radius * Math.cos(angle) - x, radius * Math.sin(angle) - y)
      if (away < sight) found.push({ number, angle, radius, away: away / reach })
    }
  }
  return found.sort((a, b) => a.away - b.away)
}
