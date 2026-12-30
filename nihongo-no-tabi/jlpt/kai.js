// The sword's true self: what each blade turns into while it is released. A solid heart, and round it an edge that moves: waves, flames, lightning, wind, frost, petals, moons or northern lights.
import * as T from './vendor/three.module.min.js';
import { edged } from './gear.js?v=20';
import { RELIC } from './relics.js?v=2';
const PI = Math.PI, V = (...a) => new T.Vector3(...a);
// k: which edge (see the shader); w: how wide it stands; n: how strong the solid part glows
export const KAI = { mizu: { k: 0, w: .34 }, honoo: { k: 1, w: .42 }, kaminari: { k: 2, w: .34 }, kaze: { k: 3, w: .4 }, yuki: { k: 4, w: .3 }, hana: { k: 5, w: .42 }, tsuki: { k: 6, w: .4 }, hikariken: { k: 7, w: .36 }, katana: { k: 8, w: .26 }, tsue: { k: 9, w: .26 }, bokuto: { k: 9, w: .3 }, mukade: { k: 10, w: .36, L: 1.3 }, tsugi: { k: 11, w: .3, L: 1.16 } };
export const LONG = 1.62;
// the heart of the blade, along -z from the hand. The edge looks down (-y)
const steel = (k, c, r = .03, bend = .1, L = LONG) => { k.tube([[0, 0, .14], [0, 0, -.12]], .027, '#1a1428', { n: 6 }); for (let i = 0; i < 6; i++) k.ring(.029, .007, c[1], { p: [0, 0, .11 - i * .042], r: [0, i % 2 ? .5 : -.5, 0], n: 10 }); const h = r * 1.5, y = u => bend * u * (.35 + .65 * u), t = u => u < .92 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - .92) / .08) ** 2)); edged(k, { a: .14, L: L + .1, w: r * .8, back: u => y(u) + h * t(u), edge: u => y(u) - h * (1 + .35 * Math.sin(u * PI)) * t(u) + (1 - t(u)) * h, c, shine: [c[1], '#ffffff'], glow: .7 }); return k };
const crown = (k, n, r, col, f) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; f(Math.cos(a) * r, Math.sin(a) * r, a, i) } };
export const HEART = {
  mukade: k => RELIC.mukade.blade(k, 1), tsugi: k => RELIC.tsugi.blade(k, 1),
  // three claws of a breaking wave for a guard
  mizu: k => { steel(k, ['#1f5fc8', '#d8f4ff'], .034, .16); crown(k, 3, .02, 0, (x, y, a) => k.tube([[x, y, -.15], [Math.cos(a) * .12, Math.sin(a) * .12, -.17], [Math.cos(a + .5) * .19, Math.sin(a + .5) * .19, -.12], [Math.cos(a + 1.1) * .17, Math.sin(a + 1.1) * .17, -.08]], .022, ['#2f7ad8', '#ffffff'], { n: 12, glow: .4 })) },
  honoo: k => { steel(k, ['#c8280a', '#ffd24a'], .036, .06); crown(k, 6, .06, 0, (x, y, a, i) => k.cone(.035, i % 2 ? .24 : .16, ['#e8401a', '#ffd84a'], { p: [Math.cos(a) * .13, Math.sin(a) * .13, -.15], r: [0, 0, a - PI / 2], n: 6, glow: .9 })) },
  // a bolt, frozen: the blade itself turns sharply left and right
  kaminari: k => { k.tube([[0, 0, .14], [0, 0, -.12]], .027, '#2a1c08', { n: 6 }); const P = [[0, -.14], [.1, -.5], [-.05, -.62], [.09, -1.02], [-.06, -1.14], [.04, -1.74]]; for (let i = 0; i < 5; i++) { const [a, b] = P[i], [c, d] = P[i + 1], L = Math.hypot(c - a, d - b); k.box(.03, .075 - i * .008, L + .05, ['#ffc81a', '#fffbd0'], { p: [0, (a + c) / 2, (b + d) / 2], r: [Math.atan2(c - a, -(d - b)), 0, 0], glow: .9 }) } for (const [y, z, r] of [[.12, -.56, .7], [-.1, -1.08, -.7]]) k.cone(.03, .26, ['#ffc81a', '#fffbd0'], { p: [0, y * 1.5, z - .06], r: [-PI / 2 + r, 0, 0], n: 5, glow: .9 }); k.ring(.1, .018, '#ffe04a', { p: [0, 0, -.14], n: 6, glow: .8 }) },
  // thin as a feather, with slits the wind sings through
  kaze: k => { steel(k, ['#1f9a78', '#e8fff4'], .022, .3, 1.5); for (let i = 0; i < 7; i++) k.tube([[0, .02 + i * .022, -.34 - i * .16], [0, .13 + i * .02, -.42 - i * .16], [0, .2 + i * .02, -.56 - i * .16]], .013, ['#3ac898', '#f4fffa'], { n: 7, glow: .5 }); k.ring(.09, .016, '#d8ffe8', { p: [0, 0, -.14], n: 22, arc: PI * 1.5 }) },
  yuki: k => { steel(k, ['#7ab0f0', '#ffffff'], .034, .02); for (let i = 0; i < 13; i++) { const z = -.26 - i * .105, s = i % 2 ? 1 : -1; k.cone(.034, .2 - i * .006, ['#a8d0ff', '#ffffff'], { p: [i % 3 ? 0 : .02 * s, s * .085, z], r: [s > 0 ? -.6 : PI + .6, 0, 0], n: 5, glow: .5 }) } crown(k, 6, 0, 0, (x, y, a) => k.box(.018, .15, .018, '#ffffff', { p: [Math.cos(a) * .08, Math.sin(a) * .08, -.14], r: [0, 0, a - PI / 2], glow: .5 }).cone(.022, .06, '#cfe6ff', { p: [Math.cos(a) * .17, Math.sin(a) * .17, -.14], r: [0, 0, a - PI / 2], n: 4, glow: .5 })) },
  // a flowering branch grown along the steel
  hana: k => { steel(k, ['#d85a90', '#fff0f6'], .028, .12); k.tube([[.03, 0, -.12], [-.04, .05, -.4], [.045, .02, -.7], [-.04, .1, -1.0], [.03, .1, -1.3]], .013, ['#5a3024', '#8a5040'], { n: 22 }); for (let i = 0; i < 9; i++) { const z = -.2 - i * .135, s = i % 2 ? 1 : -1; for (let j = 0; j < 5; j++) { const a = j * 1.2566 + i; k.blob(.03, ['#ff9cc4', '#fff4f8'], { p: [s * .055 + Math.cos(a) * .03, .05 + z * -.05 + Math.sin(a) * .03, z], k: [1, 1, .5], d: 1, glow: .3 }) } k.ball(.012, '#ffe06a', { p: [s * .065, .05 + z * -.05, z], glow: .6 }) } },
  // a crescent as long as his arm, held at its lower horn
  tsuki: k => { k.tube([[0, 0, .14], [0, 0, -.18]], .027, '#1a1040', { n: 6 }); const P = Array.from({ length: 15 }, (_, i) => { const a = -.15 + i / 14 * 2.75; return [0, .62 - Math.cos(a) * .72, -.2 - Math.sin(a) * .78 - i * .035] }); for (let i = 0; i < 14; i++) { const w = Math.sin((i + .6) / 14.2 * PI) * .085 + .012, [, a, b] = P[i], [, c, d] = P[i + 1]; k.box(.03, w, Math.hypot(c - a, d - b) + .02, ['#a07aff', '#fffbe0'], { p: [0, (a + c) / 2, (b + d) / 2], r: [Math.atan2(c - a, -(d - b)), 0, 0], glow: .7 }) } k.ring(.09, .015, '#fff6c8', { p: [0, 0, -.16], n: 24, glow: .6 }) },
  // three bars of light side by side
  hikariken: k => { k.tube([[0, 0, .14], [0, 0, -.16]], .032, ['#0c0a16', '#3a3658'], { n: 6 }); for (const [y, c, L] of [[-.055, '#ff2fa8', 1.35], [0, '#eaffff', 1.7], [.055, '#24f0ff', 1.35]]) edged(k, { a: .18, L, w: .012, back: u => y * (1 + .4 * u) + .021 * (u > .94 ? (1 - u) / .06 : 1), edge: u => y * (1 + .4 * u) - .021 * (u > .94 ? (1 - u) / .06 : 1), c: [c, c], shine: [c, '#ffffff'], glow: 1 }); k.box(.05, .26, .05, ['#1a1630', '#5a5488'], { p: [0, 0, -.17] }) },
  // long, black at the back and white at the edge, with a red cord
  katana: k => { steel(k, ['#101018', '#5a5a78'], .038, .14, 1.78); k.tube([[0, -.03, -.16], [0, -.018, -.62], [0, .03, -1.2], [0, .1, -1.76]], .014, ['#dfe8ff', '#ffffff'], { n: 24, glow: .9 }); k.box(.16, .16, .02, ['#1a1428', '#e2b04a'], { p: [0, 0, -.14], r: [0, 0, PI / 4] }); for (const a of [-1, 1]) k.tube([[a * .02, 0, .14], [a * .06, -.12, .2], [a * .04, -.32, .26]], .012, ['#e8403a', '#8f1020'], { n: 9, sway: .06, hang: true }) },
  // still a stick. A very big one
  tsue: k => { k.tube([[0, 0, .16], [.02, .01, -.5], [-.03, .06, -1.1], [.02, .16, -1.7]], .042, ['#4a2e1a', '#9a7248'], { n: 20 }); for (let i = 0; i < 6; i++) { const z = -.35 - i * .24, s = i % 2 ? 1 : -1; k.tube([[0, .03, z], [s * .1, .12, z - .1], [s * .2, .16, z - .22]], .015, ['#4a2e1a', '#9a7248'], { n: 7 }); for (let j = 0; j < 3; j++) k.blob(.05, ['#3a8a3a', '#b8e07a'], { p: [s * (.14 + j * .04), .14 + j * .02, z - .14 - j * .05], k: [1, .35, 1.6], d: 1, sway: .04 }) } },
  // the wooden sword remembers the shrine tree: rope, and white paper streamers
  bokuto: k => { k.tube([[0, 0, .16], [0, 0, -.12]], .03, ['#8a5428', '#f0c890'], { n: 4 }); edged(k, { a: .1, L: 1.7, w: .045, back: u => .15 * u * u + .05 * (u > .94 ? Math.sqrt((1 - u) / .06) : 1), edge: u => .15 * u * u - .05 * (u > .94 ? Math.sqrt((1 - u) / .06) : 1), c: ['#8a5428', '#f0c890'], shine: ['#c88c4c', '#ffe8c0'] }); for (let j = 0; j < 3; j++) { const z = -.3 - j * .4, y = .01 + j * .035; k.ring(.052, .02, ['#c8b070', '#fff0c0'], { p: [0, y, z], n: 16 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box(.05, .06, .006, '#ffffff', { p: [s * (.06 + (i % 2) * .025), y - .06 - i * .055, z], r: [0, 0, s * .5 * (i % 2 ? 1 : -1)], sway: .05, hang: true }) } }
};
// the moving edge: a strip that turns to face whoever is looking, drawn round the heart
export function edge(id, ink) {
  const q = KAI[id]; if (!q) return null; const N = 36, g = new T.BufferGeometry(), a = [], s = [], ix = [], hook = id === 'tsuki'; for (let i = 0; i <= N; i++) { const u = i / N, z = -.16 - u * ((q.L || LONG) + .18), y = hook ? .62 - Math.cos(-.15 + u * 2.75) * .72 : .1 * u * u, z2 = hook ? -.2 - Math.sin(-.15 + u * 2.75) * .78 - u * .49 : z; for (const v of [-1, 1]) { a.push(0, y, z2); s.push(u, v) } if (i) ix.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1) } g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(s, 2)); const d = []; for (let i = 0; i <= N; i++) { const p = V().fromArray(a, Math.min(N, i + 1) * 6), r = V().fromArray(a, Math.max(0, i - 1) * 6); p.sub(r).normalize(); d.push(p.x, p.y, p.z, p.x, p.y, p.z) } g.setAttribute('normal', new T.Float32BufferAttribute(d, 3)); g.setIndex(ix);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, w: { value: q.w }, g: { value: 1 }, A: { value: new T.Color(ink[0]) }, B: { value: new T.Color(ink[1]) }, C: { value: new T.Color(ink[2]) } }, defines: { K: q.k },
    vertexShader: 'uniform float w,g;varying vec2 u;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 d=normalize(normalMatrix*normal),s=cross(d,normalize(-p.xyz));s/=max(.25,length(s));float l=length(modelMatrix[0].xyz);p.xyz+=s*uv.y*w*l*g;gl_Position=projectionMatrix*p;}',
    fragmentShader: `uniform float t;uniform vec3 A,B,C;varying vec2 u;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){float x=u.x,s=u.y,d=abs(s),a=0.,end=smoothstep(0.,.08,x)*(1.-smoothstep(.93,1.,x));vec3 c=B;
#if K==0
 // breakers: each crest leans towards the tip and curls over, white where it breaks
 float off=s>0.?0.:.47,q=x*3.6-t*.95+off,p=fract(q-pow(d,1.6)*.42),h=.2+.72*pow(p,1.35)*(1.-smoothstep(.9,1.,p))+.05*sin(x*40.-t*7.);
 a=step(d,h);float e=h-d;c=mix(A,B,smoothstep(.1,.7,d/h));float ln=abs(fract((d/h)*2.6+.1*sin(q*6.283))-.5);c=mix(c,C,step(ln,.07)*.65*step(.25,d));c=mix(c,C,step(e,.075+.05*sin(x*90.)));
 float dr=length(vec2((fract(q*2.)-.5)*.5,(d-.86-.08*sin(q*9.))*1.));a=max(a,step(dr,.045));c=mix(c,C,step(dr,.045));
#elif K==1
 float n=ns(vec2(x*9.-t*3.4,s*2.5+t*.7))*.6+ns(vec2(x*21.-t*6.5,s*5.-t))*.4,h=.18+.95*n*n*(.55+.45*sin(x*3.1));a=step(d,h);float q=d/max(h,.01);c=mix(C,B,smoothstep(.15,.55,q));c=mix(c,A,smoothstep(.55,.9,q));
#elif K==2
 for(int i=0;i<3;i++){float f=float(i),r=floor(t*14.+f*3.7),z=x*9.+f*2.3,j=(mix(h1(vec2(floor(z),r)),h1(vec2(floor(z)+1.,r)),fract(z))-.5)*1.5;float k=abs(s-j);a=max(a,smoothstep(.09,.03,k));c=mix(c,C,smoothstep(.05,.015,k));}a=max(a,(1.-smoothstep(.1,.5,d))*.35);
#elif K==3
 float y=s+.35*sin(x*7.-t*5.),l=abs(fract(y*2.4+.15*sin(x*13.-t*9.))-.5);a=smoothstep(.12,.05,l)*(1.-d)*smoothstep(.1,.5,ns(vec2(x*5.-t*4.,floor(y*2.4)*3.)));c=mix(B,C,.6);
#elif K==4
 float z=x*13.,r=h1(vec2(floor(z),sign(s))),tr=1.-abs(fract(z)-.5)*2.,h=(.25+.75*r)*tr*.95;a=step(d,h);c=mix(B,C,step(.5,fract(z)));c=mix(c,C,step(.965,h1(floor(vec2(x*60.,s*12.))+floor(t*5.))));a=max(a*.92,smoothstep(.45,.0,d)*.3);
#elif K==5
 vec2 p=vec2(x*8.-t*1.3,s*2.2+.4*sin(x*6.+t*2.)),i=floor(p),f=fract(p)-.5;float r=h1(i),b=r*6.28+t*3.*(r-.3);f=mat2(cos(b),-sin(b),sin(b),cos(b))*f;float o=length(f*vec2(1.,1.9));a=step(o,.36)*step(.35,r)*step(o+.0,.36-.12*smoothstep(.0,.05,.06-abs(f.y))*step(.24,f.x));c=mix(C,B,o*2.6);a*=1.-smoothstep(.8,1.,d);
#elif K==6
 float p=fract(d*1.6-t*.55);a=smoothstep(.0,.08,p)*(1.-smoothstep(.1,.22,p))*(1.-d)*sin(x*3.14159);c=mix(B,C,1.-d);a=max(a,(1.-smoothstep(.05,.7,d))*.38);
#elif K==7
 float n=ns(vec2(x*5.+t*.6,t*.8)),h=.35+.6*n;a=(1.-smoothstep(h*.5,h,d))*(.55+.45*step(.4,fract(x*22.+sin(t)*2.)));c=.55+.45*cos(6.283*(x*1.1-t*.25+vec3(0.,.33,.67)));c=mix(c,vec3(1.),1.-smoothstep(0.,.35,d));
#elif K==8
 float y=s+.12*sin(x*18.-t*6.);a=smoothstep(.07,.02,abs(abs(y)-.35-.3*x*(.6+.4*sin(t*2.+x*4.))));c=C;a=max(a,(1.-smoothstep(.1,.55,d))*.35);c=mix(vec3(.05,.05,.1),C,a);
#elif K==10
 // poison: thick tongues that boil upwards, and drops that fall off the edge
 float up=s+.35*x,n=ns(vec2(x*8.-t*1.2,s*2.6-t*2.6))*.62+ns(vec2(x*19.-t*2.,s*6.-t*5.))*.38,h=.2+1.05*n*n*(.6+.5*step(0.,s));a=step(d,h);float q=d/max(h,.01);c=mix(C,B,smoothstep(.1,.42,q));c=mix(c,A,smoothstep(.62,.8,q));float bb=length((fract(vec2(x*9.,s*3.+t*1.4))-.5)*vec2(.7,1.));a=max(a,step(bb,.12)*step(d,.95));c=mix(c,C,step(bb,.12));
#elif K==11
 // gold: seams that run, branch and heal, and dust that hangs where they were
 float g9=0.;for(int i=0;i<3;i++){float f=float(i),r=floor(t*3.+f*1.3),z=x*6.+f*1.7,j=(mix(h1(vec2(floor(z),r)),h1(vec2(floor(z)+1.,r)),fract(z))-.5)*1.7*x,k=abs(s-j),w9=.05*(1.-fract(t*3.+f*1.3));g9=max(g9,smoothstep(w9+.02,w9*.4,k));}a=max(g9,(1.-smoothstep(.05,.6,d))*.3);c=mix(B,C,g9);float du=step(.985,h1(floor(vec2(x*46.-t*2.,s*9.))));a=max(a,du*(1.-d));
#else
 vec2 p=vec2(x*7.-t*.8,s*2.+.3*sin(x*5.+t)),i=floor(p),f=fract(p)-.5;float r=h1(i),b=r*6.28+t*2.;f=mat2(cos(b),-sin(b),sin(b),cos(b))*f;a=step(length(f*vec2(1.,2.6)),.34)*step(.5,r);c=mix(vec3(.25,.55,.2),vec3(.8,.92,.45),r);
#endif
 a*=end;if(a<.02)discard;gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}` }), o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
