// A small 3D stage in the look of the road, for films and sports: one canvas, lights, people and props. Only one is on at a time.
import * as KAO from './kao.js?v=4'; import * as T from './vendor/three.module.min.js';
import { kit, merge, landmark } from './landmarks.js?v=10';
import { painter } from './paint.js?v=7';
import { FOLK } from './people.js?v=17'; import './foes.js?v=15'; import './guards.js?v=13';
import { rig, RIGS } from './creatures.js?v=7'; import { AIR } from './pelt.js?v=4';
export { T, kit, merge };
export const soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }, mix = (a, b, t) => a + (b - a) * t;
const V = (...a) => new T.Vector3(...a);
let one = null;
export function stage3(calm) {
  if (one) return one; const canvas = document.createElement('canvas'), ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }), { U, paint, inkLine } = painter(); ren.outputColorSpace = T.SRGBColorSpace; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; canvas.className = 's3'; const cam = new T.PerspectiveCamera(34, 1, .05, 400);
  const thing = paint({ vertexColors: true, side: T.DoubleSide }, true), plain = {}; let scene = null, tick = null, box = null, last = 0, id = 0, sun = null, folk = [], watch = null;
  const S = one = { canvas, cam, U, ren, V, get scene() { return scene },
    // colour of one flat material, shared
    flat: (c, o = {}) => plain[c + JSON.stringify(o)] ||= paint({ color: c, ...o }),
    // an empty stage. sky: [top, low], ground: colour or null, light: [colour, strength], from: where the sun stands
    open({ sky = ['#7ab8e8', '#fbe6cc'], ground = '#a8c078', light = ['#fff0d8', 2.6], from = [-6, 11, 8], far = 90, lamps = .3, fog = true, reach = 9 } = {}) {
      S.clear(); S.gen = (S.gen || 0) + 1; scene = new T.Scene(); const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, sky[0]); q.addColorStop(.62, sky[1]); q.addColorStop(1, sky[1]); g.fillStyle = q; g.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; scene.background = t; if (fog) scene.fog = new T.Fog(sky[1], far * .35, far);
      sun = new T.DirectionalLight(...light); sun.position.set(...from); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const k = sun.shadow.camera; k.left = k.bottom = -reach; k.right = k.top = reach; k.far = 60; sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(sun, sun.target, new T.HemisphereLight('#e6ecff', '#8a7466', 1.75)); U.lamps.value = lamps; if (ground) { const m = new T.Mesh(new T.CircleGeometry(far, 48).rotateX(-Math.PI / 2), S.flat(ground)); m.receiveShadow = true; scene.add(m) } S.sun = sun; return S },
    clear() { tick = null; for (const f of folk) f.gone?.(); folk = []; scene?.traverse(o => { if (o.geometry && !o.geometry.userData.kept) o.geometry.dispose() }); scene?.background?.dispose?.(); scene = null },
    // draw(k): shapes in a kit. Returns a mesh with its ink outline, standing at p
    prop(draw, p = [0, 0, 0], { turn = 0, k = 1, ink = .012, cast = true, seed = 3, mat = thing } = {}) { const q = kit(seed); draw(q); const g = merge(q.parts), o = new T.Group(), a = new T.Mesh(g, mat); a.castShadow = cast; a.receiveShadow = true; o.add(a); if (ink) o.add(new T.Mesh(g, inkLine(ink))); o.position.set(...p); o.rotation.y = turn; o.scale.setScalar(k); scene.add(o); return o },
    mark(name, p, { k = 1, turn = 0, seed = 5 } = {}) { const m = landmark(name, seed, k), o = new T.Group(), a = new T.Mesh(m.geometry, thing); a.castShadow = a.receiveShadow = true; o.add(a, new T.Mesh(m.geometry, inkLine(.03))); o.position.set(...p); o.rotation.y = turn; o.scale.setScalar(k); scene.add(o); return o },
    // somebody of the road. talk: 0..1 while speaking; look: angle to turn to
    actor(name, p, turn = 0, k = 1) { const own = { bend: { value: new T.Vector2(0, name === 'ko' ? .6 : .9) }, wave: { value: 0 } }, o = new T.Group(); let R = null; if (RIGS[name]) { R = rig(name, g => { const m = new T.Mesh(g, thing), l = new T.Mesh(g, inkLine(.0055)); m.castShadow = true; m.frustumCulled = l.frustumCulled = false; return [m, l] }); R.root.scale.setScalar(RIGS[name][1] || 1); o.add(R.root) } else { const q = kit(3); FOLK[name](q); const P = KAO.parts(q.parts), g = P.g, m = new T.Mesh(g, paint({ vertexColors: true, side: T.DoubleSide }, true, false, own)); m.castShadow = true; o.add(m, new T.Mesh(g, inkLine(.0055, own))); KAO.wear(o, P, { paint, inkLine, own, still: calm }) } o.position.set(...p); o.rotation.y = turn; o.scale.setScalar(k); scene.add(o); const A = { o, R, own, talk: 0, want: turn, y0: p[1], hop: 0, name, update(dt, t, i) { o.rotation.y += (A.want - o.rotation.y) * (1 - Math.exp(-dt * 6)); if (R) { R.s.talk = A.talk > .3; R.update(calm ? 0 : dt, t) } else { const s = own.say = A.talk; own.bend.value.x = .025 * Math.sin(t * 1.3 + i * 2) + s * (.07 * Math.sin(t * 6.1) + .035 * Math.sin(t * 9.7)); o.scale.set(k * (1 + .012 * s * Math.sin(t * 12)), k * (1 + .02 * s * Math.sin(t * 12 + 2)), k); o.rotation.z = .012 * Math.sin(t * .9 + i) } A.hop = Math.max(0, A.hop - dt * 2.6); o.position.y = A.y0 + .16 * Math.sin(Math.PI * A.hop) } }; const b = new T.Box3().setFromObject(o); A.tall = R ? 3.1 * (RIGS[name][1] || 1) * k : b.max.y - p[1]; folk.push(A); return A },
    mount(el, f) { box = el; el.prepend(canvas); tick = f; S.size(); watch?.disconnect(); watch = new ResizeObserver(() => S.size()); watch.observe(el); last = 0; const me = ++id, loop = now => { if (me !== id || !canvas.isConnected) return; const t = now / 1e3, dt = Math.min(.05, last ? t - last : .016); last = t; if (scene) { U.t.value = t; AIR.t.value = t; folk.forEach((a, i) => a.update(dt, t, i)); tick?.(dt, t); ren.render(scene, cam) } requestAnimationFrame(loop) }; requestAnimationFrame(loop); return S },
    size() { if (!box) return; const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.setSize(w, h, false); cam.aspect = w / h; S.fit?.(cam.aspect); cam.updateProjectionMatrix() },
    // where a point of the stage is on the screen, in pixels of the box
    at(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * (box?.clientWidth || 1), (1 - p.y) / 2 * (box?.clientHeight || 1)] },
    close() { id++; S.clear(); S.fit = null; canvas.remove(); watch?.disconnect() } };
  return S
}
