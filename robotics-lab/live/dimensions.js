// How high, wide and deep a robot is, drawn beside it as on an engineer's drawing. Measured on the shapes that are shown, in the pose they have now:
// a robot that crouches gets lower. Depth runs from its back to its front, width from side to side.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
import { draw, Label, layer, TALL } from './labels.js'
import { say } from './measures.js'

const NAMES = ['Height', 'Width', 'Depth']
const CALM = .35      // s: the lines follow the size this slowly, so that swinging arms do not make them tremble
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

function circles(part) {
  return (part.userData.reach || []).flatMap(({ at, radius }) => Array.from({ length: 24 }, (_, i) => i / 12 * Math.PI)
    .map(angle => new T.Vector3(at.x + radius * Math.cos(angle), at.y + radius * Math.sin(angle), at.z)))
}

export class Dimensions {
  constructor(canvas) {
    this.svg = layer(canvas, 'size')
    this.lines = NAMES.map(name => ({ path: draw('path', this.svg), label: new Label(this.svg, name) }))
    this.clear()
  }

  clear() {
    this.parts = null
    this.svg.style.display = 'none'
  }

  /** parts: what belongs to the robot. lead: the part whose front is the robot's front; without one, the room's directions count. scale: real metres for one drawn metre.
   *  What turns fast, like a propeller, is better left out; the part that carries it then says in userData.reach how far it gets: [{ at, radius }], level circles. */
  measure(parts, lead = null, scale = 1) {
    parts.forEach(part => part.updateWorldMatrix(true, true))
    this.parts = parts.map(part => ({ part, points: [...outline(part), ...circles(part)] })).filter(({ points }) => points.length)
    this.lead = lead
    this.scale = scale
    this.heading = 0
    this.shown = null
    this.lines.forEach(({ label }) => label.reset())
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

  /** room: the group everything stands in, which may be tilted. around: see Label.put. labelled: false when the lines have to make room for something else. */
  update(room, camera, around, labelled = true) {
    this.svg.style.display = this.parts?.length && labelled ? '' : 'none'
    if (!this.parts?.length) return
    const { width, height } = around
    const real = this.box(room.matrixWorld.clone().invert()), middle = real.getCenter(new T.Vector3()), size = this.settle(real.getSize(new T.Vector3()), around.passed)
    const box = new T.Box3().setFromCenterAndSize(middle, size)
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
    const seen = [box.min.x, box.max.x].flatMap(x => [box.min.y, box.max.y].flatMap(y => [box.min.z, box.max.z].map(z => screen(point(x, y, z)))))
    const [across, down] = [0, 1].map(i => seen.map(at => at[i]))
    this.extent = { left: Math.min(...across), right: Math.max(...across), top: Math.min(...down), bottom: Math.max(...down) }
    if (!labelled) return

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
    const words = [size.z, size.y, size.x].map(metres => say(metres * this.scale)), centre = screen(middle)
    drawn.forEach((place, i) => {
      this.lines[i].label.say(words[i], around.now)
      this.draw(this.lines[i], place, screen, centre, around, i == 0)
    })
    const all = this.lines.map(({ label }) => label.text.textContent).join(', ')
    if (this.svg.getAttribute('aria-label') != all) this.svg.setAttribute('aria-label', all)
  }

  settle(size, passed) {
    this.shown = this.shown ? this.shown.lerp(size, 1 - Math.exp(-passed / CALM)) : size.clone()
    return this.shown.clone()
  }

  draw({ path, label }, { from, to, across }, screen, centre, around, upright) {
    const a = screen(from), b = screen(to)
    const end = at => [screen(at.clone().add(across)), screen(at.clone().sub(across))]
    const stroke = (p, q) => `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`
    path.setAttribute('d', stroke(a, b) + stroke(...end(from)) + stroke(...end(to)))
    const at = label.put(half => this.wishes(a, b, half, centre, upright, around.height), around)
    if (upright) this.list = at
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
