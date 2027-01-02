// The heads of the children in a crowd: the sculpted child of the family in a light version (kidhead.json), with round cheeks, a small chin and big eyes drawn on the skin. Up to ten years old they look like this; only then does a face begin to look grown-up.
import * as T from 'three';
import { HEAD } from './wear.js';
import { childHead, loadChild, ready } from './child.js';
const S = .00115, EY = 1.655, EZ = .034, b = (s, C) => new C(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), G = {};
export const KID = /^kidl?$/;
export const withKids = D => loadChild().catch(() => 0).then(() => fetch('kidhead.json')).then(r => r.json()).then(K => { D.h.kid = K.short; D.h.kidl = K.long; K.long.long = 1; return D }).catch(() => D);
export const FACE = `vec3 kidface(vec3 c,vec3 r,vec3 skin,vec3 hair){vec3 p=vec3(abs(r.x),r.y,r.z)/.00115;if(r.z<-.02)return c;
c=mix(c,skin*vec3(1.1,.74,.7),.34*exp(-dot(p.xy-vec2(38.,-24.),p.xy-vec2(38.,-24.))/190.));c=mix(c,skin*vec3(1.05,.8,.76),.3*exp(-dot(p.xy-vec2(0.,-17.),p.xy-vec2(0.,-17.))/70.));
float bx=(p.x-28.5)/14.,by=p.y-(18.5-2.6*bx*bx+1.2*bx);c=mix(c,hair*.6,smoothstep(2.7,.7,abs(by)+.8*max(bx,0.))*(1.-smoothstep(.82,1.08,abs(bx)))*.75);
float ex=(p.x-28.5)/13.6,up=8.2*(1.-pow(abs(ex),2.4)),lo=-6.4*(1.-pow(abs(ex),2.2));if(abs(ex)<1.05){float in_=smoothstep(-.6,.6,up-p.y)*smoothstep(-.6,.6,p.y-lo);float d=length(vec2(p.x-27.8,p.y-.6));vec3 iris=mix(vec3(.16,.075,.035),vec3(.13,.26,.36),step(.16,hair.r)*step(.4,fract(hair.g*37.)));vec3 e=mix(vec3(.93,.91,.89),iris*(1.+.9*smoothstep(3.,6.5,d)*step(p.y,1.)),smoothstep(7.4,6.6,d));e=mix(e,vec3(.012),smoothstep(3.6,2.9,d));e=mix(e,vec3(1.),smoothstep(1.7,.9,length(vec2(r.x/.00115-sign(r.x)*28.5-2.4,p.y-3.4))));e*=mix(.62,1.,smoothstep(up,up-4.5,p.y));c=mix(c,e,in_);c=mix(c,vec3(.05,.03,.025),smoothstep(1.5,.3,abs(p.y-up))*.85*step(abs(ex),1.02));}
float mx=p.x/17.,mu=-41.2+2.2*mx*mx;c=mix(c,skin*vec3(.98,.55,.52),smoothstep(1.05,.8,mx)*smoothstep(4.6,3.2,abs(p.y-mu+.2)));c=mix(c,skin*vec3(.45,.2,.18),smoothstep(1.,.85,mx)*smoothstep(1.,.3,abs(p.y-mu)));return c;}`;
export function kidGeo(d) { // positions of a grown head at rest, so that every body takes it like any other
  if (G[d.p.length]) return G[d.p.length]; const P = b(d.p, Int16Array), k = b(d.k, Uint8Array), c = b(d.c, Uint8Array), t = b(d.t, Uint16Array), f = b(d.f, Uint16Array), pos = [], kind = [], col = [], tri = [...t], far = [...f]; for (let i = 0; i < k.length; i++) { pos.push(P[i * 3] / 10 * S, EY + P[i * 3 + 1] / 10 * S, EZ + P[i * 3 + 2] / 10 * S); kind.push(k[i]); const v = .55 + .45 * c[i] / 238; col.push(v, v, v) }
  for (const x of [-1, 1]) { const g = new T.SphereGeometry(13.1, 9, 7, 0, 6.2832, 0, 1.45).rotateX(Math.PI / 2), n = pos.length / 3, q = g.attributes.position; for (let i = 0; i < q.count; i++) { pos.push((28.5 * x + q.getX(i)) * S, EY + q.getY(i) * S, EZ + (41 + q.getZ(i)) * S); kind.push(1); col.push(1, 1, 1) } const I = Array.from(g.index.array, v => v + n); tri.push(...I); far.push(...I) } // the eyes
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(tri); g.computeVertexNormals(); return G[d.p.length] = { g, pos: new Float32Array(pos), nrm: g.attributes.normal.array, col: new Float32Array(col), kind, tri: Uint16Array.from(tri), far: Uint16Array.from(far) }
}
export function kidSkull(d, src) { const q = kidGeo(d); let B; src.updateMatrixWorld(true); src.traverse(o => { if (o.name.replace(/ /g, '_') == 'Bip01_Head') B = o }); const pv = B.getWorldPosition(new T.Vector3()), N = q.kind.length, Q = new Float32Array(N * 3); for (let i = 0; i < N; i++) { Q[i * 3] = q.kind[i]; Q[i * 3 + 1] = Math.min(1, Math.max(0, (q.pos[i * 3 + 1] - pv.y + .05) / .07)); Q[i * 3 + 2] = 1 } return { tri: q.tri, far: q.far, pv, f: 0, u: { uPv: { value: pv }, uEz: { value: new T.Vector2(EY, EZ) }, uLn: { value: HEAD.m.line } }, at: { position: [q.pos, 3], normal: [q.nrm, 3], color: [q.col, 3], aK: [Q, 3] } } }
// the full character that comes near: the grown face makes way for the child's
export function kidFace(o, d, skin, hair) {
  if (o.kid_ || !d?.p) return; /* an older child keeps the grown head */
  if (ready()) return sculpted(o, d, skin, hair); const q = kidGeo(d), g = q.g; if (!g.attributes.color) { g.setAttribute('color', new T.BufferAttribute(q.col, 3)); g.setAttribute('kd', new T.Float32BufferAttribute(q.kind, 1)) } const kill = []; o.g.traverse(m => { if (m.isMesh && (/head|opacity/.test(m.material.name) || m.name == 'wig' || m.userData.soft)) kill.push(m) }); for (const m of kill) m.visible = false;
  const u = { uSk: { value: new T.Vector3(...skin) }, uHa: { value: new T.Vector3(...hair) } }, m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kd;varying float vD;varying vec3 vQ;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvD=kd;vQ=position-vec3(0.,${EY},${EZ});`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD;varying vec3 vQ;uniform vec3 uSk,uHa;' + FACE).replace('#include <color_fragment>', 'vec3 kc=vColor.rgb*(vD>1.5?uHa:uSk);if(vD<1.5)kc=kidface(kc,vQ,uSk,uHa);else kc*=.8+.3*sin(atan(vQ.x,vQ.z+.02)*70.);diffuseColor.rgb=kc;') }; m.customProgramCacheKey = () => 'kid'; const h = new T.Mesh(g, m); h.castShadow = h.receiveShadow = true; h.matrixAutoUpdate = false; return h
}
// the sculpted child's own head, with eyes that have lids: for the ones close enough to look at
function sculpted(o, d, skin, hair) {
  o.g.traverse(m => { if (m.isMesh && (/head|opacity/.test(m.material.name) || m.name == 'wig' || m.userData.soft)) m.visible = false });
  const U = { uSkin: { value: new T.Color().setRGB(...skin) }, uHair: { value: new T.Color().setRGB(...hair) } }, K = childHead(U, d.long), h = new T.Group(), q = K.hd;
  q.scale.setScalar(S); q.position.set(0, EY, EZ); h.add(q);
  const neck = new T.Mesh(new T.CylinderGeometry(26, 30, 60, 14), new T.MeshStandardMaterial({ color: U.uSkin.value, roughness: .6 })); neck.position.set(0, -78, -4); q.add(neck);
  h.matrixAutoUpdate = false; return h;
}
