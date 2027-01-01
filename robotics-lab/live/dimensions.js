// How high, wide and deep a robot is, drawn beside it as on an engineer's drawing. Measured on the shapes that are shown, in the pose they have now:
// a robot that crouches gets lower. Depth runs from its back to its front, width from side to side.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
import { say } from './measures.js'

const SVG = 'http://www.w3.org/2000/svg'
const NAMES = ['Height', 'Width', 'Depth']
const CALM = .25      // s: numbers follow this slowly, so that swinging arms do not make them flicker
const EDGE = 6        // pixels a label keeps from the edge of the picture and from other things
const TALL = 20       // pixels: the plate behind a label
const OTHERS = '#say, #tools, #read > div, .stick'   // what stands on the picture already
const LOOK_AGAIN = 400   // ms: how often to look where those are
const STAY = 1500     // ms a label keeps its place, unless something else needs it
const GAP = .09       // between robot and line, as a share of its size

/** The directions in which a part is measured: a cube's faces, edges and corners. */
const DIRECTIONS = []
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) DIRECTIONS.push(new T.Vector3(x, y, z))

/** The outermost points of a part, in its own frame. A few dozen stand for thousands. */
function outline(part) {
  const best = DIRECTIONS.map(() => -Infinity), points = DIRECTIONS.map(() => new T.Vector3()), at = new T.Vector3()
  const back = part.matrixWorld.clone().invert(), into = new T.Matrix4()
  let any = false
  part.traverse(piece => {
    if (!piece.isMesh || piece.userData.ghost) return
    const places = piece.geometry.attributes.position
    into.multiplyMatrices(back, piece.matrixWorld)
    any = true
    for (let i = 0; i < places.count; i++) {
      at.fromBufferAttribute(places, i).applyMatrix4(into)
      DIRECTIONS.forEach((direction, k) => {
        const far = at.dot(direction)
        if (far > best[k]) { best[k] = far; points[k].copy(at) }
      })
    }
  })
  return any ? points : []
}

export class Dimensions {
  constructor(canvas) {
    this.svg = document.createElementNS(SVG, 'svg')
    this.svg.id = 'size'
    this.svg.setAttribute('role', 'img')
    canvas.after(this.svg)
    this.lines = NAMES.map(name => {
      const group = document.createElementNS(SVG, 'g'), path = document.createElementNS(SVG, 'path'), text = document.createElementNS(SVG, 'text')
      const title = document.createElementNS(SVG, 'tspan'), value = document.createElementNS(SVG, 'tspan')
      title.textContent = name + ' '
      value.setAttribute('class', 'value')
      text.append(title, value)
      const plate = document.createElementNS(SVG, 'rect')
      plate.setAttribute('height', TALL)
      plate.setAttribute('rx', 6)
      group.append(path, plate, text)
      this.svg.append(group)
      return { path, plate, text, value, wish: 0, until: 0 }
    })
    this.clear()
  }

  clear() {
    this.parts = null
    this.svg.style.display = 'none'
  }

  /** parts: what belongs to the robot. lead: the part whose front is the robot's front; without one, the room's directions count. scale: real metres for one drawn metre. */
  measure(parts, lead = null, scale = 1) {
    parts.forEach(part => part.updateWorldMatrix(true, true))
    this.parts = parts.map(part => ({ part, points: outline(part) })).filter(({ points }) => points.length)
    this.lead = lead
    this.scale = scale
    this.heading = 0
    this.shown = null
    this.svg.style.display = ''
  }

  /** Where the front is, also when the robot lies on its face or its back or turns over in the air. */
  turn(room) {
    if (!this.lead) return 0
    const own = new T.Matrix4().multiplyMatrices(room, this.lead.matrixWorld).elements
    const size = Math.hypot(own[0], own[1], own[2]) || 1
    const x = (own[0] - own[2] * own[8] / size) / size, y = (own[1] - own[2] * own[9] / size) / size
    if (Math.hypot(x, y) > .2) this.heading = Math.atan2(y, x)
    return this.heading
  }

  /** The smallest upright box around the robot that is turned as the robot is. */
  box(room) {
    const turned = new T.Matrix4().makeRotationZ(-this.turn(room)).multiply(room), into = new T.Matrix4(), at = new T.Vector3()
    const box = new T.Box3()
    for (const { part, points } of this.parts) {
      into.multiplyMatrices(turned, part.matrixWorld)
      for (const point of points) box.expandByPoint(at.copy(point).applyMatrix4(into))
    }
    return box
  }

  /** room: the group everything stands in, which may be tilted. */
  update(room, camera, width, height, now) {
    if (!this.parts?.length) return
    const box = this.box(room.matrixWorld.clone().invert()), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3())
    const toWorld = room.matrixWorld.clone().multiply(new T.Matrix4().makeRotationZ(this.heading))
    const eye = camera.position.clone().applyMatrix4(toWorld.clone().invert())
    const gap = GAP * Math.max(size.x, size.y, size.z), tick = gap * .32
    const nearX = eye.x > middle.x ? 1 : -1, nearY = eye.y > middle.y ? 1 : -1
    const side = (axis, sign, more = gap) => sign > 0 ? box.max[axis] + more : box.min[axis] - more
    const floor = box.min.z, point = (x, y, z) => new T.Vector3(x, y, z)
    const screen = at => {
      const seen = at.clone().applyMatrix4(toWorld).project(camera)
      return [(seen.x + 1) / 2 * width, (1 - seen.y) / 2 * height]
    }

    // height: at the corner of the box that is leftmost on the screen. Width and depth: on the floor, on the sides nearest to the eye
    const corners = [[nearX, -nearY], [-nearX, nearY]]
    const left = corners.sort((a, b) => screen(point(side('x', a[0]), side('y', a[1]), floor))[0] - screen(point(side('x', b[0]), side('y', b[1]), floor))[0])[0]
    const hx = side('x', left[0], gap * .6), hy = side('y', left[1], gap * .6), wx = side('x', nearX), dy = side('y', nearY)
    const out = new T.Vector3(left[0], left[1], 0).multiplyScalar(tick * .7)
    const drawn = [
      { from: point(hx, hy, floor), to: point(hx, hy, box.max.z), across: out },
      { from: point(wx, box.min.y, floor), to: point(wx, box.max.y, floor), across: point(tick, 0, 0) },
      { from: point(box.min.x, dy, floor), to: point(box.max.x, dy, floor), across: point(0, tick, 0) },
    ]
    this.settle([size.z, size.y, size.x], now)
    const taken = [...this.others(now)], centre = screen(middle)
    drawn.forEach((place, i) => this.draw(this.lines[i], place, screen, { centre, width, height, taken, upright: i == 0, now }))
  }

  /** The places of the buttons and numbers on the picture. Asked for seldom, because the browser has to work them out. */
  others(now) {
    if (this.seen && now - this.looked < LOOK_AGAIN) return this.seen
    const view = this.svg.getBoundingClientRect()
    this.looked = now
    this.seen = [...this.svg.parentElement.querySelectorAll(OTHERS)].map(thing => thing.getBoundingClientRect()).filter(place => place.width && place.height)
      .map(place => ({ x: place.x - view.x + place.width / 2, y: place.y - view.y + place.height / 2, half: place.width / 2, tall: place.height / 2 }))
    return this.seen
  }

  settle(sizes, now) {
    const passed = Math.min(1, Math.max(0, (now - this.at) / 1000)) || 0
    this.at = now
    this.shown = this.shown ? this.shown.map((old, i) => old + (sizes[i] - old) * (1 - Math.exp(-passed / CALM))) : sizes
    const words = this.shown.map(metres => say(metres * this.scale))
    this.lines.forEach((line, i) => { if (line.value.textContent != words[i]) line.value.textContent = words[i] })
    const all = NAMES.map((name, i) => `${name} ${words[i]}`).join(', ')
    if (this.svg.getAttribute('aria-label') != all) this.svg.setAttribute('aria-label', all)
  }

  draw(line, { from, to, across }, screen, { centre, width, height, taken, upright, now }) {
    const { path, plate, text } = line
    const a = screen(from), b = screen(to)
    const end = at => [screen(at.clone().add(across)), screen(at.clone().sub(across))]
    const stroke = (p, q) => `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`
    path.setAttribute('d', stroke(a, b) + stroke(...end(from)) + stroke(...end(to)))

    const half = text.getComputedTextLength() / 2 + 7, tall = TALL / 2
    const inside = ([x, y]) => [Math.min(width - half - EDGE, Math.max(half + EDGE, x)), Math.min(height - tall - EDGE, Math.max(tall + EDGE, y))]
    const free = ([x, y]) => taken.every(other => Math.abs(other.x - x) >= other.half + half + 3 || Math.abs(other.y - y) >= other.tall + tall + 3)
    const wishes = this.wishes(a, b, half, centre, upright, height).map(inside)
    if (now > line.until || !wishes[line.wish] || !free(wishes[line.wish])) {
      line.wish = Math.max(0, wishes.findIndex(free))
      line.until = now + STAY
    }
    const [x, y] = wishes[line.wish]
    taken.push({ x, y, half, tall })
    if (upright) this.list = [x, y]
    text.setAttribute('x', x.toFixed(1))
    text.setAttribute('y', (y + .5).toFixed(1))
    plate.setAttribute('x', (x - half).toFixed(1))
    plate.setAttribute('y', (y - tall).toFixed(1))
    plate.setAttribute('width', (2 * half).toFixed(1))
  }

  /** Where a label would like to be, best first: beside its line, away from the robot; then in a list with the height. */
  wishes(a, b, half, centre, upright, height) {
    const at = share => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share]
    if (upright) {
      const heights = [.5, .35, .65, .2, .8].map(at)
      const under = [1, 2, 3].map(row => [a[0], a[1] + row * (TALL + 4)])
      return [...heights, ...under].flatMap(([x, y]) => [[x - half - 7, y], [x + half + 7, y]])
    }
    const along = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, steep = Math.abs(b[1] - a[1]) / along
    const beside = [.5, .3, .7].map(share => {
      const [x, y] = at(share)
      return [x + (x < centre[0] ? -1 : 1) * steep * (half + 8), y + TALL / 2 + 4 + 6 * (1 - steep)]
    })
    const step = TALL + 4, listed = [1, 2, -1, -2, 3, -3].map(row => [this.list[0], this.list[1] + row * step])
    return [...beside, ...listed.filter(([, y]) => y > TALL && y < height - TALL)]
  }
}
