// Fire, lanterns and street lamps give real light: warm on the ground, on walls and on whoever stands near, with soft shadows that fall away from the flame.
// Everything is worked out in the shader, in the camera's space: no extra pictures of the scene are needed, so it also runs on a modest phone.
import * as T from './vendor/three.module.min.js';
const NL = 7, NC = 7, v4 = n => Array.from({ length: n }, () => new T.Vector4(0, 0, 0, 0)), v3 = n => Array.from({ length: n }, () => new T.Vector3());
export const GLOW = { gP: { value: v4(NL) }, gC: { value: v3(NL) }, cA: { value: v4(NC) }, cB: { value: v3(NC) }, gS: { value: new T.Vector4(0, 1, 0, 0) } };
// how much a body, taken as a capsule from a to b, hides the light in direction l
const HEAD = `uniform vec4 gP[${NL}],cA[${NC}],gS;uniform vec3 gC[${NL}],cB[${NC}];
float hide1(vec3 p,vec3 l,float D,vec4 a,vec3 b){vec3 u=b-a.xyz,w=p-a.xyz;float uu=dot(u,u)+1e-4,lu=dot(l,u),wl=dot(w,l),wu=dot(w,u),s=clamp((wu-wl*lu)/max(uu-lu*lu,1e-3),0.,1.),t=clamp(s*lu-wl,0.,D);s=clamp((wu+t*lu)/uu,0.,1.);float d=length(w+l*t-u*s),f=.05+t*.13;return (1.-smoothstep(a.w-f*.7,a.w+f,d))*smoothstep(.03,.2,t)/(1.+t*.10);}
float hide(vec3 p,vec3 l,float D){float o=1.;for(int i=0;i<${NC};i++){if(cA[i].w<=0.)continue;o*=1.-hide1(p,l,D,cA[i],cB[i]);}return o;}
vec3 lampsOn(vec3 p,vec3 n){vec3 c=vec3(0.);for(int i=0;i<${NL};i++){vec3 q=gP[i].xyz-p;float D=length(q),R=gP[i].w;if(D>=R)continue;vec3 l=q/D;float a=1.-D/R;a*=a;a=a/(1.+D*D*.055);float k=max(0.,dot(n,l)*.72+.28);if(i<4&&k>0.)k*=mix(1.,hide(p+n*.02,l,D),.94);c+=gC[i]*a*k;}return c;}`;
export function glowing(s, shadows = true) { Object.assign(s.uniforms, GLOW); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (shadows ? HEAD : HEAD.replace('if(i<4&&k>0.)k*=mix(1.,hide(p+n*.02,l,D),.94);', ''))).replace('#include <opaque_fragment>', `{vec3 gp=-vViewPosition,gn=normalize(normal);if(gS.w>.0)outgoingLight*=1.-gS.w*(1.-hide(gp+gn*.02,gS.xyz,40.));outgoingLight+=diffuseColor.rgb*lampsOn(gp,gn);}\n#include <opaque_fragment>`) }

// Which lamps matter just now. Each keeps its place and fades in or out, so that nothing jumps
const tmp = new T.Vector3(), WARM = [1, .56, .22];
export function lamplighter(U) {
  const slots = Array.from({ length: NL }, () => ({ at: null, w: 0 })); let wait = 0;
  return {
    // all: lamps as [x, y, z, size, flame?, colour?]. eye: camera. x, z: where he stands. bodies: [x, y, z, x2, y2, z2, r]
    light(dt, t, list, eye, x, z, bodies, calm, dimmed) {
      if ((wait -= dt) <= 0 || calm) { wait = .12; const all = list(), near = []; for (const l of all) { const dz = z - l[2], dx = l[0] - x; if (dz < -9 || dz > 34 || Math.abs(dx) > 24) continue; near.push([Math.hypot(dx, dz - 3) / (.7 + Math.min(1.6, l[3]) * .5), l]) } near.sort((a, b) => a[0] - b[0]); const pick = []; for (const [, l] of near) { if (pick.some(p => Math.hypot(p[0] - l[0], p[2] - l[2]) < 2.1)) continue; pick.push(l); if (pick.length === NL) break }
        for (const s of slots) if (s.at && !pick.includes(s.at)) s.out = true; else s.out = false; for (const p of pick) if (!slots.some(s => s.at === p)) { const s = slots.find(q => !q.at); if (s) { s.at = p; s.w = 0; s.out = false } }
        // the nearest come first: those are the ones that throw shadows
        slots.sort((a, b) => (a.at ? Math.hypot(a.at[0] - x, a.at[2] - z) : 1e9) - (b.at ? Math.hypot(b.at[0] - x, b.at[2] - z) : 1e9)) }
      const on = U.lamps.value, much = Math.max(0, on - .1) ** 1.25 * 1.34 * (dimmed ?? 1); slots.forEach((s, i) => { const P = GLOW.gP.value[i], C = GLOW.gC.value[i]; if (s.at) { s.w = calm ? +!s.out : s.w + ((s.out ? 0 : 1) - s.w) * (1 - Math.exp(-dt * 5)); if (s.out && s.w < .02) s.at = null } if (!s.at) { P.set(0, 0, 0, 0); C.set(0, 0, 0); return } const [lx, ly, lz, k, fire, c] = s.at, q = lx * 9 + lz * 5, f = fire && !calm ? .88 + .09 * Math.sin(t * 9.3 + q) + .07 * Math.sin(t * 21.7 + q * 1.7) : 1, size = Math.min(1.7, k); tmp.set(lx + (fire && !calm ? Math.sin(t * 7.1 + q) * .05 : 0), ly, lz).applyMatrix4(eye.matrixWorldInverse); P.set(tmp.x, tmp.y, tmp.z, 4.6 + size * 3.4); const b = much * s.w * f * (1.0 + size * 1.35); C.set(...(c || WARM)).multiplyScalar(b) });
      GLOW.cA.value.forEach((A, i) => { const b = bodies[i], B = GLOW.cB.value[i]; if (!b) { A.set(0, 0, 0, 0); return } tmp.set(b[0], b[1], b[2]).applyMatrix4(eye.matrixWorldInverse); A.set(tmp.x, tmp.y, tmp.z, b[6]); B.set(b[3], b[4], b[5]).applyMatrix4(eye.matrixWorldInverse) })
    },
    // without a shadow map, the sun's shadows of living things are drawn the same way
    sun(dir, much, eye) { tmp.copy(dir).transformDirection(eye.matrixWorldInverse); GLOW.gS.value.set(tmp.x, tmp.y, tmp.z, much) }
  }
}
