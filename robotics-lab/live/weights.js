// What a machine weighs, and what it carries. From afar: the whole. Closer: each limb, and closer still its halves,
// while the dark plate keeps saying what all of it weighs together.
// The quartered circle is the centre of mass, where the whole weight seems to hang. It moves with the limbs.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
import { draw, Label, layer, TALL } from './labels.js'
import { sayWeight } from './measures.js'

const CLOSER = [.76, .5], BACK = .06   // the zoom at which limbs, and then their halves, get a label; and how much further out they lose it again
const MARK = 6                         // pixels
const ROW = TALL + 5

export class Weights {
  constructor(canvas) {
    this.svg = layer(canvas, 'weights')
    this.lines = draw('g', this.svg)
    this.balance = draw('g', this.svg, { class: 'balance' })
    draw('circle', this.balance, { r: MARK })
    draw('path', this.balance, { d: `M0 0V${-MARK}A${MARK} ${MARK} 0 0 1 ${MARK} 0ZM0 0V${MARK}A${MARK} ${MARK} 0 0 1 ${-MARK} 0Z` })
    this.plates = draw('g', this.svg)
    this.clear()
  }

  clear() {
    this.machine = null
    this.level = 0
    this.plates.replaceChildren()
    this.lines.replaceChildren()
    this.svg.style.display = 'none'
  }

  /** pieces: [{ part, kg, at: [x, y, z] of its centre of mass }]. groups: [{ name, members: numbers of pieces, inner: groups }].
   *  loads: a function that gives [{ name, part, kg, at }] of what is carried now. */
  weigh({ whole = 'Whole robot', pieces = [], groups = [], loads = () => [] }) {
    this.clear()
    const kilos = pieces.reduce((sum, { kg }) => sum + kg, 0)
    this.machine = { pieces: pieces.map(piece => ({ ...piece, at: new T.Vector3(...(piece.at || [0, 0, 0])) })), kilos, whole, loads }
    const layers = [[], groups, groups.flatMap(group => group.inner?.length ? group.inner : [group])]
    this.layers = layers.map(list => list.map(group => ({ ...group, kg: group.members.reduce((sum, i) => sum + pieces[i].kg, 0), ...this.sign('part', group.name) })))
    this.total = this.sign('whole', 'Weight')
    this.carried = []
  }

  /** A plate, the line to what it is about, and a dot there. */
  sign(kind, name) {
    const group = draw('g', this.lines, { class: kind })
    return { line: draw('path', group), dot: draw('circle', group, { r: 2.5 }), label: new Label(this.plates, name, kind) }
  }

  /** How close the camera is, in steps. */
  step(zoom) {
    while (this.level < 2 && zoom < CLOSER[this.level]) this.level++
    while (this.level && zoom > CLOSER[this.level - 1] + BACK) this.level--
    return this.layers?.[1].length ? this.level : 0
  }

  /** The centre of mass of some pieces, in the world. */
  centre(members) {
    const sum = new T.Vector3()
    let kilos = 0
    for (const i of members) {
      const { part, kg, at } = this.machine.pieces[i]
      sum.addScaledVector(at.clone().applyMatrix4(part.matrixWorld), kg)
      kilos += kg
    }
    return sum.divideScalar(kilos || 1)
  }

  /** extent: where the machine is on the screen: { left, right, top, bottom }. around: see Label.put. */
  update(camera, extent, around) {
    this.svg.style.display = this.machine ? '' : 'none'
    if (!this.machine) return
    const { width, height, now } = around, level = this.layers[1].length ? this.level : 0
    const screen = at => {
      const seen = at.clone().project(camera)
      return [(seen.x + 1) / 2 * width, (1 - seen.y) / 2 * height]
    }
    const seen = ([x, y]) => x > 0 && x < width && y > 0 && y < height
    const loads = this.machine.loads().filter(({ kg }) => kg > 0), { kilos } = this.machine

    // the whole
    const has = kilos > 0, middle = has ? screen(this.centre(this.machine.pieces.map((_, i) => i))) : null
    this.show(this.total, has)
    this.balance.style.display = has ? '' : 'none'
    const extra = loads.reduce((sum, { kg }) => sum + kg, 0)
    if (has) {
      const words = sayWeight(kilos) + (extra ? ' + ' + sayWeight(extra) : '')
      this.balance.setAttribute('transform', `translate(${middle[0].toFixed(1)} ${middle[1].toFixed(1)})`)
      this.total.label.name(level ? this.machine.whole : 'Weight')
      this.total.label.say(words, now)
      this.tie(this.total, middle, this.beside(middle, extent, width), around, MARK)
      this.total.dot.style.display = 'none'
    }

    // what it carries
    while (this.carried.length < loads.length) this.carried.push(this.sign('load', ''))
    this.carried.forEach((sign, i) => {
      const load = loads[i], at = load && screen(new T.Vector3(...(load.at || [0, 0, 0])).applyMatrix4(load.part.matrixWorld)), there = !!load && seen(at)
      this.show(sign, there)
      if (!there) return
      sign.label.name(load.name)
      sign.label.say(sayWeight(load.kg), now)
      this.tie(sign, at, this.near(at, extent), around)
    })

    // its parts
    this.layers.forEach((signs, step) => signs.forEach(sign => {
      const at = step == level ? screen(this.centre(sign.members)) : null, there = !!at && seen(at)
      this.show(sign, there)
      if (!there) return
      sign.label.say(sayWeight(sign.kg), now)
      this.tie(sign, at, this.near(at, extent), around, 0, true)
    }))
    const words = [this.total, ...this.carried, ...this.layers[level]].filter(({ label }) => !label.hidden).map(({ label }) => label.text.textContent).join(', ')
    if (this.svg.getAttribute('aria-label') != words) this.svg.setAttribute('aria-label', words)
  }

  show({ line, dot, label }, yes) {
    label.show(yes)
    line.style.display = dot.style.display = yes ? '' : 'none'
  }

  /** Puts a plate near a place and draws the line between the two. */
  tie(sign, at, wishes, around, from = 0, modest = false) {
    const { line, dot, label } = sign
    const place = label.put(wishes, around, modest)
    line.style.visibility = dot.style.visibility = place ? '' : 'hidden'
    if (!place) return
    const [x, y] = place, half = label.half
    const end = [Math.max(x - half, Math.min(x + half, at[0])), Math.max(y - TALL / 2, Math.min(y + TALL / 2, at[1]))]
    const long = Math.hypot(end[0] - at[0], end[1] - at[1])
    const begin = [0, 1].map(i => at[i] + (end[i] - at[i]) * from / long), write = point => point.map(value => value.toFixed(1)).join(' ')
    line.setAttribute('d', long > from + 2 ? `M${write(begin)}L${write(end)}` : '')
    dot.setAttribute('cx', at[0].toFixed(1))
    dot.setAttribute('cy', at[1].toFixed(1))
  }

  /** For the whole: beside the machine at the height of its centre, or above it. */
  beside([x, y], { left, right, top, bottom }) {
    const middle = (left + right) / 2
    return half => [0, -ROW, ROW, -2 * ROW, 2 * ROW].flatMap(row => [[right + half + 16, y + row], [left - half - 16, y + row]])
      .concat([[middle, top - 18], [middle, bottom + 18], [x + half + 30, y], [x - half - 30, y]])
  }

  /** For a part or a load: on its own side of the machine, close to it. */
  near([x, y], { left, right }) {
    const out = x < (left + right) / 2 ? -1 : 1, rows = [0, 1, -1, 2, -2, 3, -3, 4, -4].map(row => row * ROW)
    return half => [out, -out].flatMap(way => [26, 60].flatMap(off => rows.map(row => [x + way * (half + off), y + row])))
  }
}
