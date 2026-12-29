// Cloth that hangs from the waist: skirts, dresses, long coats, tunics and robes. Rings round both legs, worked out from the bones, so they open with every step and
// fold over the knees of whoever sits. The light crowd keeps them baked with its movements (crowd.js); a full character carries one that follows it.
import * as T from 'three';
export const SPLIT = { hero: .975, m2: .9, m3: .9, m4: .89, m5: .95, m6: .9, biz: .965, suit: .83, courier: 1.02 }; // where the top ends on each man's outfit, metres
export const SEG = 20, RINGS = 11, HEM = { shirt: 4, short: 5, knee: 6, midi: 8, maxi: 10 }; // rings: 0 waist, 2 hips, 6 knees, 10 ankles
const V = () => new T.Vector3(), PI2 = Math.PI * 2, X = V(), N = V(), D = V(), d = V(), c = V(), p = V(), q = V(), P = Array.from({ length: 10 }, V), A = Array.from({ length: RINGS }, V), B_ = Array.from({ length: RINGS }, V), inv = new T.Matrix4();
const R = [.088, .098, .1, .099, .097, .094, .092, .092, .092, .093, .094];
// writes RINGS x SEG points into `out` from index `at`, in the space of `inv` (a matrix from the world)
export function rings(B, out, at, inv, o = {}) {
  const w = (b, v) => b.getWorldPosition(v).applyMatrix4(inv); w(B.L_Thigh, P[0]); w(B.R_Thigh, P[1]); w(B.L_Calf, P[2]); w(B.R_Calf, P[3]); w(B.L_Foot, P[4]); w(B.R_Foot, P[5]); w(B.Spine1 || B.Spine, P[6]);
  X.copy(P[0]).sub(P[1]).normalize(); p.copy(P[0]).add(P[1]).multiplyScalar(.5); q.copy(P[6]).sub(p).setLength(.15); P[7].copy(p).add(q); // the waist
  for (let j = 0; j < RINGS; j++) for (const s of [0, 1]) { const L = s ? B_[j] : A[j]; if (j < 2) L.copy(P[7]).addScaledVector(X, (s ? -1 : 1) * (.05 + j * .016)).lerp(P[s], j * .5); else if (j < 7) L.lerpVectors(P[s], P[2 + s], (j - 2) / 4); else L.lerpVectors(P[2 + s], P[4 + s], (j - 6) / 4 * .93) }
  const fat = o.fat || 0, fl = o.flare ?? .06, k = (o.k || 1);
  for (let j = 0; j < RINGS; j++) { const j0 = Math.max(0, j - 1), j1 = Math.min(RINGS - 1, j + 1); D.copy(A[j1]).add(B_[j1]).sub(A[j0]).sub(B_[j0]).normalize(); N.crossVectors(D, X).normalize(); c.copy(A[j]).add(B_[j]).multiplyScalar(.5); d.copy(A[j]).sub(B_[j]).multiplyScalar(.5); const u = j / (RINGS - 1), ax = d.dot(X), az = d.dot(N);
    for (let i = 0; i < SEG; i++) { const t = i / SEG * PI2, C = Math.cos(t), S = Math.sin(t), r = (R[j] + fl * u * u + fat * (.04 * Math.max(0, 1 - u * 1.5) + .014) + (S < 0 ? -S * .028 * Math.exp(-(((u - .2) / .16) ** 2)) : S * .024 * Math.max(0, 1 - u * 3.2))) * k, s = Math.sqrt((C * ax) ** 2 + (S * az) ** 2 + 2 * Math.abs(C * ax * S * az)) + r + Math.cos(t * 7) * .012 * u; const a = (at + j * SEG + i) * 3; out[a] = c.x + (X.x * C + N.x * S) * s; out[a + 1] = c.y + (X.y * C + N.y * S) * s; out[a + 2] = c.z + (X.z * C + N.z * S) * s } }
}
export const faces = (at = 0, far) => { const L = [], di = far ? 2 : 1, J = far ? [0, 2, 4, 5, 6, 8, 10] : Array.from({ length: RINGS }, (_, i) => i); for (let n = 0; n < J.length - 1; n++) for (let i = 0; i < SEG; i += di) { const a = at + J[n] * SEG + i, b = at + J[n] * SEG + (i + di) % SEG, e = at + J[n + 1] * SEG + i, f = at + J[n + 1] * SEG + (i + di) % SEG; L.push(a, b, e, b, f, e) } return L };
// prints and cuts of clothes, the same for the light crowd and the full characters. p: place on the body at rest (sideways, back, up); c: second colour
export const CLOTH = `
float ch2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec3 cloth(vec3 k,vec3 p,float n,vec3 c){float ax=abs(p.x),px=max(length(fwidth(p.xz)),.0008);
if(n<1.5)return mix(k,c,smoothstep(-px,px,abs(fract(p.z*17.)-.5)/17.-.012)*(1.-smoothstep(.008,.03,px))+.4*smoothstep(.008,.03,px)); // sailor stripes
if(n<2.5){vec2 g=abs(fract(p.xz*9.)-.5)*2.;vec2 h=smoothstep(vec2(.45),vec2(.55),g);vec3 r=mix(k,c,(h.x+h.y)*.42);return mix(r,vec3(.9,.86,.75),step(.93,max(g.x,g.y))*.45);} // checks
if(n<3.5){vec2 q=p.xz*15.,i=floor(q),f=fract(q)-.5;float r=ch2(i);vec2 o=(vec2(ch2(i+7.),ch2(i+13.))-.5)*.4;float a=atan(f.y-o.y,f.x-o.x),l=length(f-o);float fl=1.-smoothstep(.0,.06,l-(.2+.07*cos(a*5.+r*6.))*step(.25,r));k=mix(k,mix(c,c*vec3(1.2,.8,.7),step(.6,r)),fl);return mix(k,vec3(.95,.8,.35),(1.-smoothstep(.05,.09,l))*step(.25,r));} // flowers
if(n<4.5){float o=step(p.y,.02)*step(ax,.035+max(0.,p.z-1.2)*.16);return mix(k,c,o);} // an open jacket over a shirt
if(n<5.5)return p.z>1.27-.0*ax?k:c; // two colours
if(n<6.5){vec2 q=p.xz*7.;vec2 f=fract(q)-.5;float i=mod(floor(q.x)+floor(q.y),2.);float l=length(f);float r=smoothstep(.02,.06,abs(l-.3)-.05),e=smoothstep(.02,.06,abs(abs(f.x)+abs(f.y)-.42)-.04);k=mix(k,c,i>.5?1.-r:1.-e);return mix(k,vec3(.92,.72,.12),(1.-smoothstep(.1,.14,l))*.95);} // wax prints
if(n<7.5)return mix(k,c,smoothstep(.36,.44,abs(fract(p.x*26.)-.5))*.55); // thin stripes from top to bottom
if(n<8.5)return ax<.185?c*(.82+.18*smoothstep(.0,.25,abs(fract(p.z*17.)-.5))):k; // a padded waistcoat
if(n>10.5){vec2 q=vec2(p.x,p.z-1.24);float r=length(q),a=atan(q.y,q.x),st=1.-smoothstep(.0,.008,r-(.062+.026*cos(a*5.-1.57))),ri=1.-smoothstep(.0,.006,abs(r-.112)-.007);return p.y<.02?mix(k,c,max(st,ri)*step(ax,.15)):k;} // an invented badge on the chest
if(n>9.5)return mix(k,c,step(1.02,p.z)*step(p.z,1.2)); // a broad sash
float b=smoothstep(.055,.045,abs(p.x*.86+(p.z-1.2)*.62));return mix(k,mix(c,vec3(.9,.7,.2),step(.82,b)*step(b,.98)),max(b,step(1.37,p.z))); // a long scarf across the chest
}`;
const G0 = () => { const g = new T.BufferGeometry(), n = RINGS * SEG, a = new Float32Array(n * 3), r = new Float32Array(n * 3); for (let j = 0; j < RINGS; j++) for (let i = 0; i < SEG; i++) r.set([Math.cos(i / SEG * PI2), Math.sin(i / SEG * PI2), 1.03 - j / (RINGS - 1) * .95], (j * SEG + i) * 3); g.setAttribute('position', new T.BufferAttribute(a, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aR', new T.BufferAttribute(r, 3)); return g };
export const FOLD = `vec3 draped(vec3 k,vec3 r,float n,vec3 c2){float u=clamp((1.03-r.z)/.95,0.,1.),a=atan(r.y,r.x);if(n>3.5&&n<4.5&&abs(a-1.5708)<.05+.2*u)discard;if(n>.5&&(n<3.5||n>5.5&&n<7.5))k=cloth(k,vec3(a*(.16+.06*u),-1.,r.z),n,c2);return k*(.88-.13*u*cos(a*7.+3.14)-.08*u*cos(a*13.+1.));}`; // a coat is open in front; darker between the folds
export function follow(o, dr) { // gives a full character its skirt, coat or robe: dr = { hem, c, c2, pat, fat }
  const g = G0(), hem = dr.hem, F = faces().slice(0, hem * SEG * 6), m = new T.MeshStandardMaterial({ color: dr.c, roughness: .88, side: T.DoubleSide }), u = { uC2: { value: new T.Color(dr.c2 || '#ffffff') }, uPt: { value: dr.pat || 0 } }; g.setIndex(F);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aR;varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;uniform vec3 uC2;uniform float uPt;' + CLOTH + FOLD).replace('#include <map_fragment>', 'diffuseColor.rgb=draped(diffuseColor.rgb,vR,uPt,uC2);') }; m.customProgramCacheKey = () => 'drape1';
  const me = new T.Mesh(g, m); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; o.g.add(me); const step = () => { o.g.updateMatrixWorld(true); inv.copy(o.g.matrixWorld).invert(); rings(o.B, g.attributes.position.array, 0, inv, { fat: dr.fat, flare: dr.flare, k: dr.f ? 1 : 1.12 }); g.attributes.position.needsUpdate = true; g.computeVertexNormals() }, an = o.animate; o.animate = (...a) => { an.apply(o, a); step() }; o.drape = me; step(); return me
}
