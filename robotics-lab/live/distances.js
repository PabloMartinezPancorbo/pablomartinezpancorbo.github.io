// The scale on the floor: a ring for every metre from the place where a test begins, however far the robot goes.
// The lines are calculated for each point of the floor, so they stay sharp and never end. They fade out around the robot, as the floor does.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'
import { color } from './ui.js'
import { STRONG, ringsNear } from './measures.js'

const LABELS = 32          // as many as are ever in sight
const HEIGHT = .0015       // m above the floor

const VERTEX = `
varying vec2 place;
uniform mat4 toRoom;
void main() {
  place = (toRoom * vec4(position, 1.)).xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`

const FRAGMENT = `
varying vec2 place;
uniform vec2 centre;
uniform vec3 ink;
uniform float between, reach;

// 1 on a line of this half width, 0 beside it; far away it stays one pixel wide and gets paler
float line(float away, float halfWidth, float pixel) {
  float wide = max(halfWidth, .5 * pixel);
  return clamp((wide - away) / pixel + .5, 0., 1.) * min(1., .35 + halfWidth / wide);
}

void main() {
  float radius = length(place), pixel = max(fwidth(radius), 1e-5);
  float number = max(1., floor(radius / between + .5));
  bool strong = mod(number, ${STRONG}.) < .5;
  float shown = line(abs(radius - number * between), (strong ? .014 : .009) * between, pixel);

  // degrees, outside every strong ring: a mark for every ten, a longer one for every thirty
  float outside = radius - floor(radius / (${STRONG}. * between)) * ${STRONG}. * between;
  float degrees = degrees(atan(place.y, place.x)), ten = floor(degrees / 10. + .5) * 10.;
  float marks = mod(abs(ten), 30.) < .5 ? .2 : .1;
  if (radius > ${STRONG}. * between && outside < marks * between) {
    shown = max(shown, line(radians(abs(degrees - ten)) * radius, .008 * between, pixel));
  }

  float crowded = smoothstep(.2, .6, pixel / between);
  float far = smoothstep(.5, 1., distance(place, centre) / reach);
  gl_FragColor = vec4(ink, shown * (strong ? .75 : .5) * (1. - far) * (1. - crowded));
  #include <colorspace_fragment>
}`

export class Distances {
  constructor(room) {
    this.group = new T.Group()
    this.group.position.z = HEIGHT
    this.words = new Map()
    this.uniforms = { centre: { value: new T.Vector2() }, ink: { value: new T.Color() }, between: { value: 1 }, reach: { value: 10 }, toRoom: { value: new T.Matrix4() } }
    const material = new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: this.uniforms, transparent: true, depthWrite: false })
    material.polygonOffset = true
    material.polygonOffsetFactor = material.polygonOffsetUnits = -2
    this.sheet = new T.Mesh(new T.PlaneGeometry(2, 2), material)
    this.sheet.frustumCulled = false
    this.flat = this.sheet.geometry
    this.labels = Array.from({ length: LABELS }, () => this.label())
    this.group.add(this.sheet, ...this.labels)
    this.group.children.forEach(child => child.renderOrder = -1)
    room.add(this.group)
  }

  label() {
    const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
    material.polygonOffset = true
    material.polygonOffsetFactor = material.polygonOffsetUnits = -3
    const label = new T.Mesh(new T.PlaneGeometry(1, .25), material)
    label.visible = false
    return label
  }

  /** How far it is from ring to ring, and how far one can see, in metres. */
  lay(between, reach) {
    this.uniforms.between.value = between
    this.uniforms.reach.value = reach
    this.over(null)
  }

  /** Uneven ground: its shape, and how high it is at a place (NaN where there is none). Without them the floor is flat. */
  over(shape, height = () => 0) {
    this.sheet.geometry = shape || this.flat
    this.uneven = !!shape
    this.height = height
  }

  paint() {
    this.uniforms.ink.value.setStyle(color('--cell'))
    this.words.forEach(word => word.dispose())
    this.words.clear()
  }

  word(metres) {
    if (this.words.has(metres)) return this.words.get(metres)
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
    canvas.width = 256
    canvas.height = 64
    pen.fillStyle = color('--cell')
    pen.font = '600 50px Archivo,sans-serif'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.fillText(`${metres} m`, 128, 34)
    const word = new T.CanvasTexture(canvas)
    word.colorSpace = T.SRGBColorSpace
    word.anisotropy = 8
    this.words.set(metres, word)
    return word
  }

  /** x, y: where the robot is. look: which way the camera looks, so that no label is upside down. */
  update(x, y, look) {
    if (!this.group.visible) return
    const { between: { value: between }, reach: { value: reach }, centre, toRoom } = this.uniforms
    centre.value.set(x, y)
    if (!this.uneven) {
      this.sheet.position.set(x, y, 0)
      this.sheet.scale.set(reach, reach, 1)
    } else {
      this.sheet.position.set(0, 0, 0)
      this.sheet.scale.set(1, 1, 1)
    }
    this.sheet.updateMatrix()
    toRoom.value.copy(this.sheet.matrix)
    const places = ringsNear(x, y, between, reach).slice(0, LABELS)
    this.labels.forEach((label, i) => {
      const place = places[i]
      label.visible = !!place
      if (!place) return
      const { number, angle, radius, away } = place, strong = number % STRONG == 0
      const size = (strong ? .2 : .13) * between ** .6, outward = look.x * Math.cos(angle) + look.y * Math.sin(angle) >= 0
      const at = radius - size * .75, px = at * Math.cos(angle), py = at * Math.sin(angle)
      const ground = this.height(px, py)
      label.visible = Number.isFinite(ground)
      if (!label.visible) return
      label.position.set(px, py, ground + (this.uneven ? .02 : 0))
      label.rotation.z = angle + (outward ? -Math.PI / 2 : Math.PI / 2)
      label.scale.setScalar(size / .25 * 1.28)
      const word = this.word(Math.round(number * between))
      if (label.material.map != word) {
        label.material.map = word
        label.material.needsUpdate = true
      }
      label.material.opacity = (strong ? .95 : .7) * Math.min(1, Math.max(0, (.85 - away) / .3))
    })
  }
}
