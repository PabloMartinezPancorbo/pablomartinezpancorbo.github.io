// A dog: sculpted by tools/dog.py, with fur grown in layers and a coat of its own. It trots, sits, wags, pants, blinks and looks at you.
import * as T from 'three';
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
const NOISE = 'float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n1(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
let data; export const loadDog = () => data ||= fetch('dog.json').then(r => r.json()).then(D => Object.fromEntries(Object.entries(D).map(([k, d]) => {
  const P = new T.BufferAttribute(Float32Array.from(new Int16Array(b64(d.p)), v => v * d.s), 3), N = new T.BufferAttribute(new Int8Array(b64(d.n)), 3, true), K = new T.BufferAttribute(new Uint8Array(b64(d.c)), 3, true), I = new T.BufferAttribute(new Uint16Array(b64(d.i)), 1);
  const mk = n => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', P); g.setAttribute('normal', N); g.setAttribute('k', K); g.setIndex(I); g.setAttribute('ly', new T.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => n == 1 ? 0 : (i + 1) / n), 1)); g.instanceCount = n; return g };
  return [k, { skin: mk(1), fur: mk }];
})));
const HEAD = { stand: [0, 622, 268], sit: [0, 604, 150] };
// the dogs waiting at the shelter: size, build, ears, coat colours, how the colours lie, length of fur
export const BREEDS = [
  { id: 'lola', n: 'Lola', she: 1, kind: 'Crossbreed', size: 1, w: 1, ears: 'flop', c: ['#b9803f', '#7a4a22'], pat: 0, fur: 9 },
  { id: 'trasto', n: 'Trasto', she: 0, kind: 'Podenco', size: 1.06, w: .84, ears: 'prick', c: ['#c4692a', '#8f4417'], pat: 0, fur: 5 },
  { id: 'bruno', n: 'Bruno', she: 0, kind: 'Shepherd cross', size: 1.16, w: 1.08, ears: 'prick', c: ['#b07a3c', '#1e1815'], pat: 1, fur: 17 },
  { id: 'pipa', n: 'Pipa', she: 1, kind: 'Terrier cross', size: .66, w: 1.12, ears: 'flop', c: ['#e9e2d4', '#8a5a33'], pat: 2, fur: 15 },
];
export class Dog {
  constructor(geo, b, layers = 10) {
    this.b0 = b; this.g = new T.Group(); this.b = new T.Group(); this.b.scale.set(.001 * b.size * b.w, .001 * b.size, .001 * b.size); this.g.add(this.b); this.t = Math.random() * 9; this.bl = 2; this.P = {};
    const U = this.U = { uT: { value: 0 }, uA: { value: 0 }, uS: { value: 0 }, uWag: { value: 1 }, uL: { value: new T.Vector2() }, uC1: { value: new T.Color(b.c[0]) }, uC2: { value: new T.Color(b.c[1]) }, uW: { value: new T.Color('#eee8dc') }, uPat: { value: b.pat }, uFur: { value: b.fur } };
    const mat = (pose, fur, hd) => {
      const m = new T.MeshPhysicalMaterial({ roughness: .9, sheen: .3, sheenRoughness: .5, sheenColor: new T.Color('#d9d2c4') });
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, U, { uH: { value: new T.Vector3(...HEAD[pose]) } });
        s.vertexShader = 'attribute vec3 k;attribute float ly;varying vec3 vK,vQ;varying float vL;uniform float uT,uA,uS,uWag,uFur;uniform vec2 uL;uniform vec3 uH;mat3 turn(){float a=uL.x,b=uL.y;return mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));}\n' + s.vertexShader
          .replace('#include <beginnormal_vertex>', `vec3 objectNormal=normal;vec3 hr=position${hd ? '' : '-uH'};float hw=${hd ? '1.' : 'smoothstep(-110.,-30.,dot(hr,normalize(vec3(0.,.75,.45))))*smoothstep(-170.,-60.,hr.z)'};objectNormal=mix(objectNormal,turn()*objectNormal,hw);`)
          .replace('#include <begin_vertex>', `vec3 ps=position${hd ? '+uH' : ''};vK=k;vQ=${hd ? 'position' : 'ps'};vL=ly;
float ln=uFur*${hd ? 'mix(.75,.22,smoothstep(40.,95.,position.z))' : 'mix(.45,1.,smoothstep(60.,200.,ps.y))'};
vec3 comb=${hd ? 'vec3(0.,-.25,-.9)' : 'vec3(0.,-.55,-.65)'};vec3 transformed=ps+(normal*ly+comb*ly*ly*.9)*ln;transformed=mix(transformed,uH+turn()*(transformed-uH),hw);
${pose == 'stand' && !hd ? `if(ps.y<340.&&ps.z>-240.&&ps.z<230.){float f=ps.z>0.?0.:1.9,q=uT+f+(ps.x>0.?0.:3.1416),d=(340.-ps.y)/340.;transformed.z+=sin(q)*120.*uA*d;transformed.y+=max(0.,cos(q))*70.*uA*d*d;}transformed.y+=abs(sin(uT))*14.*uA;
if(ps.z<-232.&&ps.y>470.){float w=smoothstep(-232.,-300.,ps.z)+smoothstep(600.,700.,ps.y);transformed.x+=sin(uS*11.-ps.y*.012)*34.*w*uWag;}` : pose == 'sit' && !hd ? 'if(ps.y<60.&&ps.x>60.&&ps.z<-30.){float w=smoothstep(60.,190.,ps.x);transformed.z+=sin(uS*9.)*38.*w*uWag;}' : ''}`);
        s.fragmentShader = 'varying vec3 vK,vQ;varying float vL;uniform vec3 uC1,uC2,uW;uniform float uPat;' + NOISE + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vec3 cq=vQ+n1(vQ*.07)*3.;float px=length(fwidth(cq));${fur ? 'float rn=h1(floor(cq*.9));float al=mix(step(vL*.95,rn),1.-vL,smoothstep(.8,1.9,px));if(al<.36)discard;' : ''}
float wob=n1(vQ*.028)*1.6+n1(vQ*.09)*.5;vec3 c=uC1;
if(uPat>.5&&uPat<1.5){float sd=${hd ? 'smoothstep(.9,1.5,(vQ.y-2.)/22.+wob-1.+smoothstep(20.,-30.,vQ.z))*.7+smoothstep(55.,95.,vQ.z)' : 'smoothstep(-20.,40.,vQ.y-470.+wob*46.-46.)*smoothstep(200.,130.,vQ.z)'};c=mix(uC1,uC2,clamp(sd,0.,1.));}
else if(uPat>1.5){float pa=n1(vQ*${hd ? '.021' : '.0105'}+4.);c=mix(uC1,uC2,smoothstep(.52,.56,pa));}
else{c=mix(uC1,uC2,${hd ? 'smoothstep(20.,60.,vQ.y)*.35' : 'smoothstep(470.,560.,vQ.y+wob*30.)*smoothstep(160.,60.,vQ.z)*.4'});}
float wh=smoothstep(.35,.65,vK.y+(n1(vQ*.11)-.5)*.5);if(uPat<1.5||${hd ? '1' : '0'}==1)c=mix(c,uPat>.5&&uPat<1.5?mix(c,uC1*1.25,.8):uW,wh*${hd ? '.94' : '.9'});
c*=.86+.28*n1(vec3(vQ.x*.45,vQ.y*.16,vQ.z*.35))*n1(vQ*.6+3.)*2.;
${hd ? 'c=mix(c,vec3(.028,.024,.024)*(1.+.9*h1(floor(vQ*.7))),vK.z);' : 'c=mix(c,vec3(.09,.07,.065),vK.z);'}
diffuseColor.rgb=c*mix(.28,1.,smoothstep(0.,.92,vK.x))${fur ? '*mix(.6,1.1,vL)' : '*.72'};`);
      };
      m.customProgramCacheKey = () => 'dog' + pose + fur + hd; return m;
    };
    const eyeMat = new T.MeshPhysicalMaterial({ color: '#2a140a', roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), black = new T.MeshPhysicalMaterial({ color: '#050302', roughness: .03, clearcoat: 1 }), glint = new T.MeshBasicMaterial({ color: '#fff' });
    const eyeG = new T.SphereGeometry(11.5, 20, 14), pupG = new T.SphereGeometry(6.2, 14, 10), lidG = new T.SphereGeometry(12.6, 18, 8, 0, 6.283, 0, 1.2), dotG = new T.SphereGeometry(1.6, 6, 5), lidM = new T.MeshStandardMaterial({ color: new T.Color(b.pat == 2 ? b.c[1] : b.c[0]).multiplyScalar(.55), roughness: .9 });
    for (const pose in HEAD) {
      const p = this.P[pose] = new T.Group(), add = (g, fur, hd) => { const m = new T.Mesh(g, mat(pose, fur, hd)); m.receiveShadow = true; m.castShadow = !fur; m.frustumCulled = false; p.add(m) };
      add(geo[pose].skin, 0, 0); add(geo[pose].fur(layers), 1, 0); add(geo[b.ears].skin, 0, 1); add(geo[b.ears].fur(layers), 1, 1);
      const h = p.h = new T.Group(); h.position.set(...HEAD[pose]); h.rotation.order = 'YXZ'; p.add(h);
      p.l = [1, -1].map(x => {
        const e = new T.Group(); e.position.set(27 * x, 13, 50); e.rotation.y = .3 * x; h.add(e); e.add(new T.Mesh(eyeG, eyeMat));
        const pup = new T.Mesh(pupG, black); pup.position.z = 7; e.add(pup); const dot = new T.Mesh(dotG, glint); dot.position.set(-2.5, 3.5, 12.6); e.add(dot);
        const lid = new T.Mesh(lidG, lidM); lid.rotation.x = -.35; e.add(lid); return lid;
      });
      // tongue, collar and tag
      p.tongue = new T.Mesh(new T.SphereGeometry(1, 16, 10), new T.MeshStandardMaterial({ color: '#d4626c', roughness: .45 })); p.tongue.scale.set(11, 3.5, 30); p.tongue.position.set(0, -34, 112); p.tongue.rotation.x = .45; p.tongue.visible = false; h.add(p.tongue);
      const col = new T.Mesh(new T.TorusGeometry(1, .085, 8, 40), new T.MeshStandardMaterial({ color: '#c3242c', roughness: .55 })), C = pose == 'stand' ? [557, 212, -.9, 519, 262] : [541, 125, -1.28, 524, 187];
      col.position.set(0, C[0], C[1]); col.rotation.x = C[2]; col.scale.set(62, 62, 62); p.add(col);
      const tag = new T.Mesh(new T.CylinderGeometry(13, 13, 4, 14).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#d9b648', metalness: .85, roughness: .3 })); tag.position.set(0, C[3], C[4]); p.add(tag);
      this.b.add(p);
    }
    this.pose('stand');
  }
  pose(k) { this.k = k; for (const q in this.P) this.P[q].visible = q == k }
  // where the lead is clipped, in the world
  collar(out) { const a = this.k == 'stand' ? [0, 640, 215] : [0, 610, 110]; return this.b.localToWorld(out.set(...a)) }
  update(dt, v = 0, at, o = {}) { // v: metres a second; at: what it looks at, in the world; o: { wag, pant, sad }
    this.t += dt; const U = this.U, p = this.P[this.k], k = Math.min(1, dt * 7); U.uS.value = this.t; U.uWag.value += ((o.wag ?? .5) - U.uWag.value) * k;
    U.uT.value += dt * (3 + v * 5.2 / this.b0.size); U.uA.value += (Math.min(1, v / 1.6) - U.uA.value) * k;
    let a = Math.sin(this.t * .45) * .3, b = o.eat ? .74 + Math.sin(this.t * 9) * .06 : o.sad ? .42 : -.04 + Math.sin(this.t * .6) * .05;
    if (o.eat) a = 0; else if (at) { const d = this.g.worldToLocal(at.clone()), w = Math.atan2(d.x, d.z); if (Math.abs(w) < 1.8) { a = Math.max(-1, Math.min(1, w)); if (!o.sad) b = Math.max(-.6, Math.min(.3, -Math.atan2(d.y - .62 * this.b0.size, Math.hypot(d.x, d.z)))) } }
    const L = U.uL.value; L.x += (a - L.x) * k; L.y += (b - L.y) * k; for (const q of Object.values(this.P)) q.h.rotation.set(L.y, L.x, 0);
    this.b.scale.y = .001 * this.b0.size * (1 + Math.sin(this.t * (o.pant ? 13 : 2.6)) * (o.pant ? .008 : .004));
    for (const q of Object.values(this.P)) { q.tongue.visible = !!o.pant; q.tongue.position.z = 112 + (o.pant ? Math.sin(this.t * 13) * 4 : 0) }
    if ((this.bl -= dt) < -.14) this.bl = 2 + Math.random() * 5; for (const e of p.l) e.rotation.x = this.bl < 0 || o.sleep ? 1.15 : o.sad ? -.05 : -.35;
  }
  dispose() { this.g.removeFromParent(); this.g.traverse(o => { if (o.material) o.material.dispose() }) }
}
