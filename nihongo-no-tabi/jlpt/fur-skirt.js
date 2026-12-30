// A piece of hide or cloth that hangs from a belt: a net of points with weight, held together by threads that don't stretch, pushed by the legs under it, blown by the wind and left behind when its owner turns.
// Nothing here knows about demons: give it the bone it hangs from and the limbs it must not pass through.
import * as T from './vendor/three.module.min.js'; import { glowing } from './light.js?v=1'; import { AIR, NOISE } from './pelt.js?v=4';
const V = () => new T.Vector3(), PI = Math.PI, clamp = T.MathUtils.clamp, mix = T.MathUtils.lerp;
// belt: [half width, half depth] of the ring it hangs from. drop(u): how long it is at u, 0 to 1 from one edge to the other. flare: how much wider the hem is. lap: how far the edges overlap, in turns. from: where the opening is
export function skirt({ cols = 44, rows = 13, belt = [.335, .27], y0 = .1, z0 = 0, drop = () => .6, flare = 1.5, lap = .09, from = .35, limbs, floor = .025, layers = 6, fur = .024, look }) {
  const n = cols * rows, X = new Float32Array(n * 3), O = new Float32Array(n * 3), N = new Float32Array(n * 3), PIN = [], C = [], rest = [], uv = new Float32Array(n * 2), at = (c, r) => r * cols + c;
  // how it lies when nobody wears it: this gives every thread its length
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const u = c / (cols - 1), v = r / (rows - 1), a = from + (u - .5) * 2 * PI * (1 + lap) + PI, L = drop(u) * v, k = 1 + (flare - 1) * v ** .8 + (u - .5) * .10, fold = .035 * v * Math.sin(a * 7 + Math.sin(a * 3) * 1.5); rest.push([Math.sin(a) * (belt[0] * k + fold), y0 - L * .93, z0 + Math.cos(a) * (belt[1] * k + fold)]); uv[at(c, r) * 2] = u; uv[at(c, r) * 2 + 1] = v; if (!r) PIN.push(V().set(...rest[c])) }
  const tie = (a, b, k) => C.push(a, b, Math.hypot(rest[a][0] - rest[b][0], rest[a][1] - rest[b][1], rest[a][2] - rest[b][2]), k);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = at(c, r); if (r + 1 < rows) tie(i, at(c, r + 1), 1); if (c + 1 < cols) tie(i, at(c + 1, r), 1); if (r + 1 < rows && c + 1 < cols) { tie(i, at(c + 1, r + 1), .5); tie(at(c + 1, r), at(c, r + 1), .5) } if (r + 2 < rows) tie(i, at(c, r + 2), .22); if (c + 2 < cols) tie(i, at(c + 2, r), .12) }
  const K = new Float32Array(C), ix = []; for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) { const a = at(c, r), b = at(c + 1, r), d = at(c, r + 1), e = at(c + 1, r + 1); ix.push(a, d, b, b, d, e) }
  const g = new T.BufferGeometry(), pa = new T.BufferAttribute(X, 3), na = new T.BufferAttribute(N, 3); pa.setUsage(T.DynamicDrawUsage); na.setUsage(T.DynamicDrawUsage); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix);
  const group = new T.Group(), mats = Array.from({ length: layers + 1 }, (_, i) => look(i / layers, fur)); for (const [i, m] of mats.entries()) { const o = new T.Mesh(g, m); o.frustumCulled = false; o.castShadow = i === 0; o.receiveShadow = true; o.renderOrder = i ? 1 : 0; group.add(o) }
  const M = new T.Matrix4(), was = new T.Matrix4(), D = new T.Matrix4(), I = new T.Matrix4(), H = new T.Matrix4(), q = V(), q2 = V(), P0 = limbs.map(() => V()), P1 = limbs.map(() => V()); let born = false, left = 0;
  const local = (o, out) => out.setFromMatrixPosition(o.matrixWorld).applyMatrix4(I);
  const normals = () => { for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const l = at(Math.max(0, c - 1), r) * 3, m = at(Math.min(cols - 1, c + 1), r) * 3, u = at(c, Math.max(0, r - 1)) * 3, d = at(c, Math.min(rows - 1, r + 1)) * 3, ax = X[m] - X[l], ay = X[m + 1] - X[l + 1], az = X[m + 2] - X[l + 2], bx = X[d] - X[u], by = X[d + 1] - X[u + 1], bz = X[d + 2] - X[u + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const k = 1 / (Math.hypot(x, y, z) || 1), i = at(c, r) * 3; N[i] = x * k; N[i + 1] = y * k; N[i + 2] = z * k } };
  // hips: the bone it hangs from. root: the owner. sit: 1 when he's on the ground, so it lies down on him
  const step = (h, wind, t) => {
    const G = 9.8 * h * h, air = Math.exp(-h * 1.9);
    for (let i = cols; i < n; i++) { const j = i * 3, u = uv[i * 2], v = uv[i * 2 + 1], w = wind * h * h * v * 2.2 * (Math.sin(t * 1.9 + u * 9) + .6 * Math.sin(t * 4.3 + u * 23 + v * 3)); for (let k = 0; k < 3; k++) { const x = X[j + k], d = clamp((x - O[j + k]) * air, -.09, .09); O[j + k] = x; X[j + k] = x + d } X[j + 1] -= G; X[j] += N[j] * w; X[j + 2] += N[j + 2] * w }
    for (let e = 0; e < cols; e++) { q.copy(PIN[e]).applyMatrix4(H); const j = e * 3; X[j] = O[j] = q.x; X[j + 1] = O[j + 1] = q.y; X[j + 2] = O[j + 2] = q.z }
    for (let it = 0; it < 7; it++) {
      for (let c = 0; c < K.length; c += 4) { const a = K[c] * 3, b = K[c + 1] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, wa = a < cols * 3 ? 0 : 1, wb = b < cols * 3 ? 0 : 1; if (!(wa + wb)) continue; const s = (l - K[c + 2]) / l * K[c + 3] / (wa + wb); if (wa) { X[a] += x * s; X[a + 1] += y * s; X[a + 2] += z * s } if (wb) { X[b] -= x * s; X[b + 1] -= y * s; X[b + 2] -= z * s } }
      if (it % 2 === 0 || it === 6) for (let i = cols; i < n; i++) { const j = i * 3; for (let m = 0; m < limbs.length; m++) { const A = P0[m], B = P1[m], L = limbs[m], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, px = X[j] - A.x, py = X[j + 1] - A.y, pz = X[j + 2] - A.z, s = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz + 1e-6), 0, 1), R = mix(L[2], L[3], s), ex = px - dx * s, ey = py - dy * s, ez = pz - dz * s, l2 = ex * ex + ey * ey + ez * ez; if (l2 < R * R) { const l = Math.sqrt(l2) || 1e-5, k = (R - l) / l; X[j] += ex * k; X[j + 1] += ey * k; X[j + 2] += ez * k; for (let e = 0; e < 3; e++) O[j + e] += (X[j + e] - O[j + e]) * .35 } } if (X[j + 1] < floor) { X[j + 1] = floor; O[j] += (X[j] - O[j]) * .6; O[j + 2] += (X[j + 2] - O[j + 2]) * .6 } }
    }
  };
  return {
    group, mats, X, cols, rows,
    update(root, hips, dt, t) {
      root.updateWorldMatrix(true, true); M.copy(root.matrixWorld); I.copy(M).invert(); H.multiplyMatrices(I, hips.matrixWorld); limbs.forEach(([a, b], m) => { local(a, P0[m]); if (Array.isArray(b)) P1[m].set(...b).applyMatrix4(q2 && D.multiplyMatrices(I, a.matrixWorld)); else local(b, P1[m]) });
      if (born) { D.copy(I).multiply(was); const e = D.elements, far = Math.hypot(e[12], e[13], e[14]); if (far > 1.5) born = false; else if (far > 1e-6 || Math.abs(e[8]) > 1e-6) for (let i = cols; i < n; i++) for (const A of [X, O]) { const j = i * 3; q.set(A[j], A[j + 1], A[j + 2]).applyMatrix4(D); A[j] = q.x; A[j + 1] = q.y; A[j + 2] = q.z } } was.copy(M);
      if (!born) { for (let i = 0; i < n; i++) { q.set(...rest[i]).applyMatrix4(H); X[i * 3] = O[i * 3] = q.x; X[i * 3 + 1] = O[i * 3 + 1] = q.y; X[i * 3 + 2] = O[i * 3 + 2] = q.z } normals(); for (let k = 0; k < 70; k++) step(1 / 70, 0, 0); born = true }
      left = Math.min(.05, left + dt); while (left >= 1 / 90) { step(1 / 90, AIR.wind.value, t); left -= 1 / 90 }
      normals(); pa.needsUpdate = na.needsUpdate = true
    }
  }
}
// ---------- the skin of a tiger. h: 0 the hide itself, up to 1 the tips of the hair. [deep, bright, pale]: the colours of the fur; ink: the stripes and the drawn edge
export function tigerSkin([deep, bright, pale] = ['#b85a10', '#f0a030', '#f6e6c4'], ink = '#140c10', len = [2.5, .62]) {
  return (h, fur) => {
    const m = new T.MeshPhongMaterial({ side: T.DoubleSide, shininess: 14, specular: '#3a2c1c' }), hair = h > 0; if (hair) m.side = T.FrontSide;
    m.onBeforeCompile = s => { glowing(s, false); Object.assign(s.uniforms, { uH: { value: h }, uF: { value: fur }, uA: { value: new T.Color(deep) }, uB: { value: new T.Color(bright) }, uC: { value: new T.Color(pale) }, uI: { value: new T.Color(ink) }, uL: { value: new T.Vector2(...len) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uH,uF;varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=uv;transformed+=normal*uF*uH+vec3(0.,-uF*.7*uH*uH,0.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vQ;uniform float uH;uniform vec3 uA,uB,uC,uI;uniform vec2 uL;${NOISE}
float edgeAt(vec2 p){float hem=(1.-vQ.y)*uL.y-.030-.034*pN(vec3(p.x*13.,3.,1.))-.020*pN(vec3(p.x*47.,3.,5.)),side=min(vQ.x,1.-vQ.x)*uL.x-.012-.03*pN(vec3(p.y*15.,9.,2.));return min(hem,side);}
float stripe(vec2 p){float w=pN(vec3(p.x*3.1,p.y*2.6,4.)),w2=pN(vec3(p.x*7.,p.y*5.,8.)),y=p.y*8.6+(w-.5)*2.7+(w2-.5)*.7+abs(fract(p.x*.8+.1)-.5)*2.2,f=abs(fract(y)-.5)*2.,brk=pN(vec3(p.x*3.7+floor(y)*7.7,floor(y)*3.1,2.));return smoothstep(-.05,.05,f-(1.06-.62*smoothstep(.30,.62,brk)));}`)
        .replace('#include <color_fragment>', `vec2 p=vQ*uL;float ed=edgeAt(p);if(ed<${hair ? '.004' : '0.'})discard;
{float s=stripe(p),br=pN(vec3(p.x*2.,p.y*3.,6.)),strand=pN(vec3(p.x*190.,p.y*26.,1.)),pal=smoothstep(.70,1.02,abs(vQ.x-.5)*2.+.25*(br-.5));vec3 c=mix(uA,uB,clamp(.62*br+.55*strand+.10*uH-.05,0.,1.));c=mix(c,uC*(.75+.3*strand),pal*.85);c=mix(c,uI*(.7+.9*strand),s);
${hair ? 'vec2 g=vec2(p.x*230.,p.y*62.+2.*pN(vec3(p*30.,1.)));vec2 i=floor(g);float a=pH(vec3(i,1.)),b=pH(vec3(i,7.));if(a<uH*.85||length((fract(g)-.5+(vec2(b,a)-.5)*.5)*vec2(1.,.7))>.60-.40*uH)discard;c*=.62+.5*uH;' : 'if(!gl_FrontFacing)c=mix(vec3(.30,.17,.085),vec3(.42,.27,.15),br)*(.8+.3*strand);else c*=.62;c=mix(uI,c,smoothstep(.004,.012,ed));'}diffuseColor.rgb=c;}`)
        .replace('#include <opaque_fragment>', `{float e=abs(dot(normalize(normal),normalize(vViewPosition)));${hair ? 'outgoingLight+=diffuseColor.rgb*pow(1.-e,3.)*.6;' : ''}outgoingLight=mix(uI*.5,outgoingLight,smoothstep(.07,.17,e));}\n#include <opaque_fragment>`) };
    m.customProgramCacheKey = () => 'tiger' + hair; return m }
}
// a rope of three strands twisted round one another, along the points P. r: how thick
export function rope(k, P, r, col, { twist = 9, n = 60, closed = false } = {}) {
  const c = new T.CatmullRomCurve3(P.map(p => V().set(...p)), closed), F = c.computeFrenetFrames(n, closed); for (let s = 0; s < 3; s++) { const Q = []; for (let i = 0; i <= n; i++) { const u = i / n, a = u * twist * 2 * PI + s * 2.0944, p = c.getPointAt(u); Q.push(p.addScaledVector(F.normals[i], Math.cos(a) * r * .52).addScaledVector(F.binormals[i], Math.sin(a) * r * .52).toArray()) } k.tube(Q, r * .60, col, { n: n * 2 }) } return k
}
