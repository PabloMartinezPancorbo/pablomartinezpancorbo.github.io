// Loads what tools/espanol_bake.py prepared: gzipped monuments and characters, each in a file of its own.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const file = async name => { const r = await fetch(new URL(`./3d/${name}?v=14`, import.meta.url)); if (!r.ok) throw new Error(name + ' ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))) };

export async function monument(name) {
  const buf = await (await file(name + '.bin')).arrayBuffer(), len = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), base = 4 + len, view = (A, [at, n]) => new A(buf, base + at, n), g = new T.Group();
  const pics = await Promise.all(H.pics.map(p => createImageBitmap(new Blob([view(Uint8Array, p)], { type: 'image/webp' }), { imageOrientation: 'flipY', premultiplyAlpha: 'none' })));
  const tex = d => { const t = new T.Texture(pics[d.i]); t.flipY = false; t.colorSpace = T.SRGBColorSpace; [t.wrapS, t.wrapT] = d.wrap; t.repeat.fromArray(d.repeat); t.anisotropy = 8; t.needsUpdate = true; return t };
  const mats = H.mats.map(d => { const o = { color: d.color, side: d.side, transparent: !!d.tr, opacity: d.op, depthWrite: d.dw, vertexColors: !!d.vc, alphaTest: d.at || 0 }; if (d.map) o.map = tex(d.map); if (d.po) Object.assign(o, { polygonOffset: true, polygonOffsetFactor: d.po[0], polygonOffsetUnits: d.po[1] }); if (d.basic) return new T.MeshBasicMaterial(o); Object.assign(o, { roughness: d.rough, metalness: d.metal, flatShading: !!d.flat }); if (d.em) { o.emissive = d.em[0]; o.emissiveIntensity = d.em[1]; if (d.emap) o.emissiveMap = tex(d.emap) } const m = new T.MeshStandardMaterial(o); if (d.glow != null) m.userData.glow = d.glow; if (d.name) m.name = d.name; return m });
  const sum = a => { for (let i = 1; i < a.length; i++) a[i] += a[i - 1]; return a };
  for (const e of H.parts) {
    const n = e.n, geo = new T.BufferGeometry(), p = sum(view(Uint16Array, e.p)), r = view(Int8Array, e.r), P = new Float32Array(n * 3), R = new Int8Array(n * 4), k = [0, 1, 2, 3, 4].map(c => (e.hi[c] - e.lo[c]) / 65535);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { P[i * 3 + c] = e.lo[c] + p[c * n + i] * k[c]; R[i * 4 + c] = r[c * n + i] }
    geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(R, 4), 3, 0, true));
    if (e.t) { const t = sum(view(Uint16Array, e.t)), Q = new Float32Array(n * 2); for (let i = 0; i < n; i++) { Q[i * 2] = e.lo[3] + t[i] * k[3]; Q[i * 2 + 1] = e.lo[4] + t[n + i] * k[4] } geo.setAttribute('uv', new T.BufferAttribute(Q, 2)) }
    if (e.c) geo.setAttribute('color', new T.BufferAttribute(view(Uint8Array, e.c), 3, true));
    geo.setIndex(new T.BufferAttribute(sum(view(e.wide ? Uint32Array : Uint16Array, e.i)), 1));
    let m; if (e.M) { m = new T.InstancedMesh(geo, mats[e.m], e.M[1] / 16); m.instanceMatrix = new T.InstancedBufferAttribute(view(Float32Array, e.M), 16); if (e.C) m.instanceColor = new T.InstancedBufferAttribute(view(Float32Array, e.C), 3) } else m = new T.Mesh(geo, mats[e.m]); m.matrixAutoUpdate = false; g.add(m);
  }
  return g;
}

// the walker and the guides: idle, walk, run and talk, blended; `more` names files with further movements
export async function cast(more = []) {
  const src = {}, clips = {}, busy = {}, L = new GLTFLoader(), j = Object.assign({}, ...await Promise.all(['anim.bin', ...more].map(async f => (await file(f)).json())));
  for (const k in j) { const a = j[k], tr = []; for (const n in a.tr) { const [bone, p] = n.split('|'), nm = bone.replace(/ /g, '_'), v = Float32Array.from(a.tr[n]), w = p === 'q' ? 4 : 3, c = v.length / w, t = Array.from({ length: c }, (_, i) => i / Math.max(1, c - 1) * a.T); if (p === 'p') for (let i = 0; i < v.length; i += 3) v[i] = v[i + 2] = 0; tr.push(p === 'q' ? new T.QuaternionKeyframeTrack(nm + '.quaternion', t, v) : new T.VectorKeyframeTrack(nm + '.position', t, v)) } clips[k] = new T.AnimationClip(k, a.T, tr) }
  return {
    length: n => clips[n].duration,
    load: k => busy[k] ||= (async () => { const g = (await L.parseAsync(await (await file(k + '.bin')).arrayBuffer(), '')).scene; g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material.normalScale?.set(.8, .8) } }); src[k] = g })().catch(e => { delete busy[k]; throw e }),
    make(k) {
      const o = new T.Group(), g = clone(src[k]), mx = new T.AnimationMixer(g), act = {}, wt = {}, stride = k[0] === 'f' ? ['fwalk', 1.21] : ['walk', 1.02]; o.add(g);
      const get = n => act[n] ||= (() => { const x = mx.clipAction(clips[n]); x.play(); x.time = Math.random() * clips[n].duration; wt[n] = 0; return x })(); let begun = false;
      return { g: o, pose(n, time) { for (const a in act) act[a].setEffectiveWeight(0); const x = get(n); x.enabled = true; x.setEffectiveWeight(1); x.timeScale = 1; x.time = time; mx.update(0) }, animate(dt, speed, pose) {
        const run = T.MathUtils.smoothstep(speed, 2.4, 3.6), go = Math.min(1, speed / .5), want = clips[pose] && pose !== 'idle' ? { [pose]: 1 } : { idle: 1 - go, [stride[0]]: go * (1 - run), run: go * run }, ease = begun ? 1 - Math.exp(-dt * 9) : 1; begun = true;
        for (const n in want) if (want[n] > 0) get(n); for (const n in act) { wt[n] += ((want[n] || 0) - wt[n]) * ease; act[n].enabled = wt[n] > .004; act[n].setEffectiveWeight(wt[n] > .004 ? wt[n] : 0) }
        if (act[stride[0]]) act[stride[0]].timeScale = Math.max(.6, speed / stride[1]); if (act.run) act.run.timeScale = Math.max(.7, speed / 2.87); mx.update(dt);
      } };
    },
  };
}
