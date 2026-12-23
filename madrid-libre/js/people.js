// Rigged people with motion-captured walk, run, idle and sit clips
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
export const CAST = ['m2', 'f1', 'm3', 'f2', 'biz', 'f3'];
export class People {
  async load(url) {
    const d = await (await fetch(url)).json(), L = new GLTFLoader(); this.src = {}; for (const k of ['hero', 'cop', ...CAST]) { const g = (await L.parseAsync(Uint8Array.from(atob(d[k]), c => c.charCodeAt(0)).buffer, '')).scene; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (o.material.normalScale) o.material.normalScale.set(.8, .8) } }); this.src[k] = g }
    this.clips = {}; for (const k in d.anim) { const a = d.anim[k], tr = [], tm = Array.from({ length: a.n }, (_, i) => i / (a.n - 1) * a.T); for (const n in a.tr) { const [bone, p] = n.split('|'), nm = bone.replace(/ /g, '_'), v = Float32Array.from(a.tr[n]), c = p == 'q' ? 4 : 3, t = v.length / c == a.n ? tm : Array.from({ length: v.length / c }, (_, i) => i / Math.max(1, v.length / c - 1) * a.T); if (p == 'p') for (let i = 0; i < v.length; i += 3) { v[i] = 0; v[i + 2] = 0 } tr.push(p == 'q' ? new T.QuaternionKeyframeTrack(nm + '.quaternion', t, v) : new T.VectorKeyframeTrack(nm + '.position', t, v)) } this.clips[k] = new T.AnimationClip(k, a.T, tr) }
  }
  make(k) { const g = clone(this.src[k]), o = new T.Group(); o.add(g); const mx = new T.AnimationMixer(g), act = {}; for (const c in this.clips) { act[c] = mx.clipAction(this.clips[c]); act[c].play(); act[c].setEffectiveWeight(0) } const fem = k[0] == 'f', wt = { idle: 1, walk: 0, run: 0, sit: 0 }; mx.setTime(Math.random() * 3);
    return { g: o, inner: g, mx, wt, k, animate(dt, sp, sit) { const run = T.MathUtils.smoothstep(sp, 2.4, 3.6), mv = Math.min(1, sp / .5), tgt = sit ? { sit: 1, idle: 0, walk: 0, run: 0 } : { sit: 0, idle: 1 - mv, walk: mv * (1 - run), run: mv * run }; for (const n in tgt) { wt[n] += (tgt[n] - wt[n]) * Math.min(1, dt * 9); act[n == 'walk' && fem ? 'fwalk' : n].setEffectiveWeight(wt[n]) } act[fem ? 'fwalk' : 'walk'].timeScale = Math.max(.6, sp / (fem ? 1.21 : 1.02)); act.run.timeScale = Math.max(.7, sp / 2.87); mx.update(dt) } } }
}
