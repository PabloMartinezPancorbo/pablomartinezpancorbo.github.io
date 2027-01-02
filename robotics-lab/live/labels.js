// Words beside a machine: a name and a value on a plate, near what they are about, off the buttons and off each other, and calm enough to read.
import { Calm, Resting } from './measures.js'

const SVG = 'http://www.w3.org/2000/svg'
const EDGE = 6               // pixels a label keeps from the edge of the picture
const STAY = 5000            // ms before a label looks for a better place, unless something else needs this one
const LOOK_AGAIN = 400       // ms: how often to look where the buttons are
const OTHERS = '#say, #tools, #read > div, .stick, #live:not([hidden])'   // what stands on the picture already
export const TALL = 20       // pixels: the plate behind a label

export const draw = (kind, parent, attributes = {}) => {
  const element = document.createElementNS(SVG, kind)
  for (const name in attributes) element.setAttribute(name, attributes[name])
  parent?.append(element)
  return element
}

export function layer(canvas, id) {
  const svg = draw('svg', null, { id, class: 'labels', role: 'img' })
  canvas.parentElement.append(svg)
  return svg
}

/** The places of the buttons and numbers on the picture. Asked for seldom, because the browser has to work them out. */
export class Around {
  constructor(view) { this.view = view }
  at(now) {
    if (this.seen && now - this.looked < LOOK_AGAIN) return [...this.seen]
    const view = this.view.getBoundingClientRect()
    this.looked = now
    this.seen = [...this.view.querySelectorAll(OTHERS)].map(thing => thing.getBoundingClientRect()).filter(place => place.width && place.height)
      .map(place => ({ x: place.x - view.x + place.width / 2, y: place.y - view.y + place.height / 2, half: place.width / 2, tall: place.height / 2 }))
    return [...this.seen]
  }
}

export class Label {
  constructor(parent, name, kind = '') {
    this.group = draw('g', parent, { class: kind })
    this.plate = draw('rect', this.group, { height: TALL, rx: 6 })
    this.text = draw('text', this.group)
    this.title = draw('tspan', this.text)
    this.value = draw('tspan', this.text, { class: 'value' })
    this.calm = new Calm()
    this.rest = new Resting()
    this.name(name)
    this.reset()
  }

  name(name) {
    if (this.title.textContent == name + ' ') return
    this.title.textContent = name + ' '
    this.half = 0
  }

  reset() {
    this.calm.clear()
    this.rest.clear()
    this.wish = this.until = this.half = 0
  }

  show(yes) {
    if (this.hidden === !yes) return
    this.hidden = !yes
    this.group.style.display = yes ? '' : 'none'
    if (!yes) this.rest.clear()
  }

  /** The value is shown as it was on average in the last second. */
  say(text, now) {
    const shown = this.calm.take(text, now / 1000)
    if (this.value.textContent == shown) return
    if (this.value.textContent.length != shown.length) this.half = 0
    this.value.textContent = shown
  }

  /** wishes: where its middle would like to be, best first; called with half its width. around: { width, height, taken, now, passed }.
   *  modest: it rather stays away than cover something. Returns where it is, or nothing. */
  put(wishes, around, modest = false) {
    const { width, height, taken, now, passed } = around, tall = TALL / 2
    if (!this.half) {
      this.half = Math.ceil(this.text.getComputedTextLength() / 2) + 8
      this.rest.clear()   // it has another width now
    }
    const half = this.half
    const inside = ([x, y]) => [Math.min(width - half - EDGE, Math.max(half + EDGE, x)), Math.min(height - tall - EDGE, Math.max(tall + EDGE, y))]
    const free = ([x, y]) => taken.every(other => Math.abs(other.x - x) >= other.half + half + 3 || Math.abs(other.y - y) >= other.tall + tall + 3)
    const places = wishes(half).map(inside), { at } = this.rest, lost = !places[this.wish] || !free(places[this.wish])
    if (lost || now > this.until) {
      const open = places.map((place, i) => i).filter(i => free(places[i])), far = i => Math.hypot(places[i][0] - at[0], places[i][1] - at[1])
      this.crowded = !open.length
      if (lost && at && open.length) this.wish = open.reduce((best, i) => far(i) < far(best) ? i : best)   // the shortest move
      else if (lost || open[0] < this.wish) this.wish = open[0] ?? 0
      this.until = now + STAY
    }
    if (at && !free(at)) this.rest.moving = true
    this.group.style.visibility = this.crowded && modest ? 'hidden' : ''
    if (this.crowded && modest) return this.rest.clear()
    const [x, y] = this.rest.follow(places[this.wish], passed)
    taken.push({ x, y, half, tall })
    this.text.setAttribute('x', x.toFixed(1))
    this.text.setAttribute('y', (y + .5).toFixed(1))
    this.plate.setAttribute('x', (x - half).toFixed(1))
    this.plate.setAttribute('y', (y - tall).toFixed(1))
    this.plate.setAttribute('width', (2 * half).toFixed(1))
    return [x, y]
  }
}
