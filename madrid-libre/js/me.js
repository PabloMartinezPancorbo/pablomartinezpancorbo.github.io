// Who you are: face and hairstyle, skin and hair colour, build, height and accessories. Clothes come and go on top of it.
// Textures carry a mask in their alpha channel: 1 = skin, .75 = cloth or eyes, .5 = hair (made by tools/pack.py).
import * as T from 'three';
export const SKIN = ['#f9e3d3', '#f4d6c0', '#efc9ab', '#e8bb98', '#dfad84', '#d39c71', '#c68d5f', '#b97c50', '#a86c43', '#965d38', '#834f30', '#704229', '#5d3622', '#4b2b1c', '#3b2217', '#2c1a13'];
export const HAIR = ['#0f0d0d', '#2a1a12', '#4a2c1a', '#6e4425', '#93602f', '#b98a4a', '#d9b878', '#efe0bd', '#8a3114', '#b8481c', '#8d8d8f', '#e4e4e6', '#b0244f', '#e46aa0', '#6b3fa8', '#2459b8', '#1c8a86', '#3f8f3a'];
// b: which cut of clothes the figure takes. hat: the head that fits under a hat
export const HEADS = { m2: 'm', m3: 'm', m4: 'm', hero: 'm', m7: 'm', m8: 'm', m9: 'm', m5: 'm', suit: 'm', m6: 'm', courier: 'm', cop: 'm', biz: 'm', f1: 'f', f3: 'f', f5: 'f', f4: 'f', f2: 'f', f8: 'f', w1: 'f', f7: 'f', f9: 'f', f6: 'f', f10: 'f' };
export const GLASSES = ['', 'round', 'square', 'sun'], EXTRAS = { ear: 'Earrings', chain: 'Necklace', watch: 'Watch', phones: 'Headphones', cap: 'Cap', sunhat: 'Sun hat' };
export const fresh = () => ({ g: 'm', hd: 'hero', skin: '', hair: '', gl: '', x: [], fat: 0, mus: 0, h: 1.8 });
const F = { hero: ['f1', '#4d6683'], m2: ['f3'], m3: ['f3'], m4: ['f4'], m5: ['f6'], m6: ['f9'], biz: ['f5'], suit: ['w1'], cop: ['w2'], courier: ['f4', '#a3241d'] }; // the same outfit in a women's cut
export function fit(me, look, src) { // clothes for this figure: [body, top colour]
  const b = look.body || 'hero'; if (HEADS[me.hd] == 'm') return [src[b] ? b : 'hero', look.top]; const [k, c] = F[b] || [b]; return [src[k] ? k : 'f1', look.top || c || ''];
}
const c3 = h => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b) }, lum = v => v.x * .3 + v.y * .5 + v.z * .2, v3 = a => new T.Vector3(...a);
// Hair cards are drawn twice: solid strands first, then their soft edges blended over what is behind
export const wisps = m => { const s = m.clone(); s.onBeforeCompile = m.onBeforeCompile; s.alphaTest = .03; s.transparent = true; s.depthWrite = false; s.customProgramCacheKey = () => 'me7opacityt'; return s };
export class Flesh { // one set of uniforms shared by body, head and hair cards, so sliders act at once
  constructor() { const v = () => ({ value: new T.Vector3(1, 1, 1) }), n = () => ({ value: 0 }); this.u = { uSk: v(), uBb: v(), uBh: v(), uHr: v(), uH0: v(), uSo: n(), uSe: { value: 1 }, uHo: n(), uFa: n(), uMu: n(), uCut: n(), uH1: { value: new T.Vector4(0, 0, 0, 0) }, uH2: { value: new T.Vector4(0, 0, 0, 0) }, uBd: { value: new T.Vector4(0, 0, 0, 0) }, uBz: n(), uSc: n() } }
  room({ line, c, k, a, b, H, lid }) { this.u.uH1.value.set(line, k, -c, 1); this.u.uH2.value.set(a, b, H, lid) } // the space under a hat (wear.js)
  band({ w, top, y, z }) { this.u.uBd.value.set(w, top - y, -z, 1); this.u.uBz.value = y }
  set(me, tone, body) { const u = this.u; u.uSc.value = me.hd == 'f10' ? 1 : 0; u.uCut.value = /^[fw]/.test(body) ? 1 : 0; const h = tone[me.hd], b = tone[body] || tone.hero; const s = me.skin ? c3(me.skin) : v3(h.h); if (me.skin) { const l = lum(s), t = Math.min(1, Math.max(0, (l - .2) / .5)), e = 1 + t; s.set(s.x ** e, s.y ** e, s.z ** e).multiplyScalar(1.15 - .4 * t) } /* a swatch is flat colour; skin needs more saturation to look the same in light */ u.uSk.value.copy(s); u.uBb.value.set(...(b.b || b.h)); u.uBh.value.set(...h.h); u.uSo.value = me.skin ? 1 : 0; u.uSe.value = lum(s) > lum(u.uBh.value) * 1.4 ? .72 : .95; u.uHo.value = me.hair && h.r ? 1 : 0; if (me.hair) u.uHr.value.copy(c3(me.hair)); if (h.r) u.uH0.value.set(...h.r); u.uFa.value = me.fat || 0; u.uMu.value = me.mus || 0 }
  wear(m, look, top) { // returns the material with the shader patched in
    m = m.clone(); const kind = m.name, body = kind == 'body', col = v => { const x = new T.Color(v || '#fff'); return { value: new T.Vector4(x.r, x.g, x.b, v ? 1 : 0) } }, u = { ...this.u, uT: col(top), uL: col(look.leg), uF: col(look.shoe), uP: { value: look.pat || 0 } }; if (!/^(body|head|opacity)$/.test(kind)) return m;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vQ;uniform float uFa,uMu,uCut,uSc,uBz;uniform vec4 uH1,uH2,uBd;').replace('#include <begin_vertex>', `#include <begin_vertex>
vB=position;${body ? `{float z=position.z,ax=abs(position.x),ar=smoothstep(.2,.3,ax),tr=1.-ar,fr=.5+.5*clamp(-objectNormal.y,-1.,1.);
float be=smoothstep(.86,1.06,z)*(1.-smoothstep(1.1,1.42,z))*tr,th=smoothstep(.42,.8,z)*(1.-smoothstep(.86,1.0,z))*tr,ch=smoothstep(1.12,1.26,z)*(1.-smoothstep(1.36,1.46,z))*tr,am=ar*(1.-smoothstep(.5,.62,ax)),up=ar*(1.-smoothstep(.38,.5,ax));
float fa=uFa>0.?uFa*(be*(.035+.05*fr)+th*.032+ch*.016+am*.014):uFa*(be*.02+th*.014+ch*.012+am*.008)*(1.-.45*uCut);transformed+=objectNormal*(fa+uMu*(ch*(.012+.016*fr)+up*.017+am*.004+th*.01));}` : `vec3 q=transformed;if(uSc>.5){float z=position.z,o=smoothstep(1.55,1.4,z);q+=objectNormal*(o*.011+max(uFa,0.)*o*.018+uMu*o*.016);}
if(uBd.w>0.){float dy=abs(q.y-uBd.z),z=q.z-uBz,w=1.-smoothstep(.018,.06,dy);float r=length(vec2(q.x/uBd.x,max(z,0.)/uBd.y));if(z>0.&&r>.965){float k=mix(1.,.965/r,w);q.x*=k;q.z=uBz+z*k;}float e=1.-smoothstep(.026,.05,length(vec2(q.y-uBd.z,z*.86)));q.x=sign(q.x)*mix(abs(q.x),min(abs(q.x),uBd.x-.0075),e);}
if(uH1.w>0.){vec2 d=(q.xy-vec2(0.,uH1.z))/uH2.xy;float r=length(d),h=q.z-(uH1.x-uH1.y*(q.y-uH1.z)*(1.-clamp((q.z-uH1.x)/uH2.z,0.,.85)));if(h>-.055){float t=clamp(h/uH2.z,0.,.9),R=h>0.?.955*pow(1.-pow(t,2.6),1./2.1):mix(.955,mix(1.7,1.12,smoothstep(.15,-.45,d.y)),smoothstep(.004,.055,-h));if(r>R)d*=R/r;q.xy=vec2(0.,uH1.z)+d*uH2.xy;if(h>uH2.w*uH2.z)q.z-=h-uH2.w*uH2.z;}}
transformed=q;vQ=q;`}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB,vQ;uniform vec4 uH1,uH2,uBd;uniform float uBz;uniform vec4 uT,uL,uF;uniform float uP,uCut,uSc,uSo,uSe,uHo;uniform vec3 uSk,uBb,uBh,uHr,uH0;').replace('#include <map_fragment>', `#include <map_fragment>
{${kind == 'opacity' ? 'vec2 px=vMapUv*vec2(textureSize(map,0));float mp=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a=min(1.,diffuseColor.a*(1.+mp*.22));' : ''}${body ? '' : `if(uH1.w>0.){float h=vQ.z-(uH1.x-uH1.y*(vQ.y-uH1.z)*(1.-clamp((vQ.z-uH1.x)/uH2.z,0.,.85))),r=length((vQ.xy-vec2(0.,uH1.z))/uH2.xy);if((h>-.003&&r>1.)${kind == 'opacity' ? '||h>.008' : ''})discard;}
${kind == 'opacity' ? 'if(uBd.w>0.&&vQ.z>uBz+.03&&abs(vQ.y-uBd.z)<.0165&&length(vec2(vQ.x/uBd.x,(vQ.z-uBz)/uBd.y))>.972)discard;' : ''}`}float mk=diffuseColor.a;vec3 c=diffuseColor.rgb;${kind == 'opacity' ? 'float sk=0.,hr=1.;' : 'float sk=clamp((mk-.77)*5.,0.,1.),hr=clamp((.73-mk)*5.,0.,1.);'}
${body ? `float tp=uCut>.5?1.-step(.55,vMapUv.y)*step(.19,abs(vMapUv.x-.5)):step(.985,vB.z);vec4 z=vB.z<.085?uF:tp>.5?uT:uL;float l=dot(c,vec3(.33));vec3 k=z.rgb;if(uP>.5&&tp>.5)k=mix(k,vec3(.05,.08,.2),step(.55,fract((abs(vB.x)>.25?vB.x:vB.z)*22.))*step(uP,1.5));if(uP>1.5&&tp>.5){float ax=abs(vB.x),b=step(1.205,vB.z)*step(ax,.27),r=(step(1.145,vB.z)*step(vB.z,1.195)+step(1.06,vB.z)*step(vB.z,1.11))*step(ax,.24);k=mix(mix(k,vec3(1.,.2,.015),b),vec3(.62,.65,.68),r);}vec3 d=mix(c,k*(.55+min(l*2.4,.75)),z.a*step(abs(vB.x),.66));c=mix(d,uSk*pow(clamp(c/uBb,.03,1.9),vec3(uSe)),sk);`
        : `c=mix(c,uSk*pow(clamp(c/uBh,.02,2.),vec3(uSe)),sk*uSo);float l=dot(c,vec3(.3,.5,.2))/dot(uH0,vec3(.3,.5,.2));c=mix(c,uHr*clamp(.5+.5*l,.4,1.7),hr*uHo);if(uSc>.5)c*=mix(vec3(1.),vec3(.66,.64,.61),hr);`}
diffuseColor.rgb=c;}`)
    }; if (body) { m.side = T.DoubleSide; m.shadowSide = T.FrontSide } if (kind == 'opacity') { m.alphaTest = .5; m.roughness = .82; m.envMapIntensity = .55 } m.customProgramCacheKey = () => 'me7' + kind + (m.transparent ? 't' : ''); return m;
  }
}
const M = (g, c, r = .5, m = 0) => new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }));
export function extras(me, on) { // jewellery and the rest; `on(bone, mesh, x, y, z)` pins it to the figure
  const has = k => me.x?.includes(k), f = HEADS[me.hd] == 'f'; if (has('ear')) for (const s of [-1, 1]) on('Head', M(new T.TorusGeometry(.013, .0022, 6, 20).rotateY(Math.PI / 2), '#e2b95a', .2, 1), s * (f ? .073 : .079), 1.632, .012);
  if (has('chain')) { const g = new T.Group(), r = M(new T.TorusGeometry(.074, .0024, 6, 40).rotateX(Math.PI / 2 + .62).scale(1, 1, .95), '#e2b95a', .2, 1); g.add(r); const p = M(new T.SphereGeometry(.0085, 12, 8), '#e2b95a', .2, 1); p.position.set(0, -.043, .063); g.add(p); on('Neck', g, 0, 1.49, f ? .04 : .03) }
}
