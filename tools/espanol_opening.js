// Renders Español Visual's opening: Lucía walks towards us at golden hour, the Puerta de Alcalá behind her.
// Runs in a browser, driven by tools/espanol_opening.py. The film loops without a seam: she walks on the spot while
// the paving and the lamps slide past by a whole number of their own spacings.
import * as T from 'three';
import { cast, monument } from '../espanol-visual/load.js';

const CYCLES = 3, SPEED = 1.21, noise = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 };
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] };
function setts() { // granite paving: colour, height and shine, repeating every tile
  const N = 1024, [c, g] = canvas(N), [b, k] = canvas(N), [r, q] = canvas(N), rnd = noise(77), row = 64; g.fillStyle = '#5d5148'; g.fillRect(0, 0, N, N); k.fillStyle = '#000'; k.fillRect(0, 0, N, N); q.fillStyle = '#fff'; q.fillRect(0, 0, N, N);
  for (let y = 0, i = 0; y < N; y += row, i++) for (let n = 0, x = i % 2 * 48; n < 11; n++) { const w = N / 10.6667, X = x + n * w - w, l = 52 + rnd() * 16, h = 24 + rnd() * 14, in_ = 3 + rnd() * 2; for (const [ctx, f] of [[g, `hsl(${h} ${12 + rnd() * 8}% ${l}%)`], [k, `hsl(0 0% ${62 + rnd() * 34}%)`], [q, `hsl(0 0% ${38 + rnd() * 26}%)`]]) { ctx.fillStyle = f; for (const dx of [0, N, -N]) { ctx.beginPath(); ctx.roundRect(X + dx + in_, y + in_, w - in_ * 2, row - in_ * 2, 9); ctx.fill() } } }
  const d = g.getImageData(0, 0, N, N); for (let i = 0; i < d.data.length; i += 4) { const v = (rnd() - .5) * 26; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v } g.putImageData(d, 0, 0);
  k.filter = 'blur(2.5px)'; k.drawImage(b, 0, 0); return [c, b, r].map((x, i) => { const t = new T.CanvasTexture(x); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 16; if (!i) t.colorSpace = T.SRGBColorSpace; return t });
}
const SUN = new T.Vector3(-.36, .2, -1).normalize();
const skyMat = () => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: SUN } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.;a*=.5;}return v;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(1.,.62,.33),vec3(.93,.55,.46),smoothstep(0.,.16,y));c=mix(c,vec3(.36,.42,.68),smoothstep(.1,.42,y));c=mix(c,vec3(.1,.17,.42),smoothstep(.36,.95,y));
float cl=smoothstep(.46,.78,fb(vec2(atan(v.x,-v.z)*3.2,y*13.)+3.))*smoothstep(.03,.12,y)*smoothstep(.75,.3,y);float a=max(dot(v,s),0.);c=mix(c,mix(vec3(.62,.38,.46),vec3(1.5,.86,.5),pow(a,5.)),cl*.65);c+=vec3(1.,.42,.16)*pow(a,9.)*.45+vec3(1.,.6,.3)*pow(a,90.)*.8+vec3(1.,.93,.75)*smoothstep(.9993,.9997,a)*6.;c=1.-exp(-c*1.02);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
export async function open(W, H) {
  const SS = 2, ren = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); ren.setSize(W * SS, H * SS, false); ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
  const wide = W > H, scene = new T.Scene(), cam = new T.PerspectiveCamera(wide ? 27 : 33, W / H, .1, 900), sky = new T.Mesh(new T.SphereGeometry(500, 48, 32), skyMat()); scene.add(sky);
  { const e = new T.Scene(); e.add(new T.Mesh(new T.SphereGeometry(50, 32, 24), skyMat()), new T.Mesh(new T.CircleGeometry(50, 32).rotateX(-Math.PI / 2).translate(0, -1, 0), new T.MeshBasicMaterial({ color: '#8a6a55' }))); const soft = new T.Mesh(new T.PlaneGeometry(26, 16), new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.75, 1.7), side: T.DoubleSide })); soft.position.set(14, 12, 22); soft.lookAt(0, 0, 0); e.add(soft); scene.environment = new T.PMREMGenerator(ren).fromScene(e, .02).texture; scene.environmentIntensity = .8 }
  scene.fog = new T.Fog('#f3a274', 40, 330);
  const sun = new T.DirectionalLight('#ffb673', 5.5); sun.position.copy(SUN).multiplyScalar(30).add(new T.Vector3(0, 3, 0)); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 70 }); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
  const fill = new T.DirectionalLight('#ffe6d6', 1.5); fill.position.set(3, 3.2, 6); const kick = new T.DirectionalLight('#9db4ff', .7); kick.position.set(6, 4, -2); scene.add(sun, fill, kick);
  const people = await cast(), who = 'f1'; await people.load(who); const p = people.make(who); scene.add(p.g); p.g.rotation.y = -.16; const body = []; p.g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; body.push(o); for (const m of [o.material].flat()) { m.envMapIntensity = 1; for (const k of ['map', 'normalMap']) if (m[k]) m[k].anisotropy = 16 } } });
  const T1 = (await people.length('fwalk')), D = CYCLES * T1, run = SPEED * D, tile = run / 2, [map, bump, rough] = setts();
  const ground = new T.Mesh(new T.PlaneGeometry(tile * 240, tile * 240).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 5, roughnessMap: rough, roughness: 1, envMapIntensity: 1.1 })); for (const t of [map, bump, rough]) t.repeat.set(240, 240); ground.receiveShadow = true; scene.add(ground);
  const gate = await monument('alcala'), box = new T.Box3().setFromObject(gate), mid = box.getCenter(new T.Vector3()); gate.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) m.envMapIntensity = 1.15 }); const far = new T.Group(); gate.position.set(-mid.x, -box.min.y - .12, -mid.z); far.add(gate); far.position.set(wide ? -9 : 2.2, 0, wide ? -74 : -92); scene.add(far);
  // the game's own street lamps, taken from Puerta del Sol
  const iron = new T.MeshStandardMaterial({ color: '#15171a', roughness: .45, metalness: .6 }), glass = new T.MeshStandardMaterial({ color: '#fff0d0', emissive: '#ffc56e', emissiveIntensity: 2.4 }), lamps = new T.Group(); scene.add(lamps);
  const post = () => { const g = new T.Group(), add = (geo, m, x, y, z = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q }, prof = [[.24, 0], [.24, .12], [.18, .2], [.19, .55], [.13, .72], [.075, .95], [.06, 2], [.085, 2.05], [.055, 2.12], [.045, 3.3], [.08, 3.36], [.03, 3.5]].map(a => new T.Vector2(...a)); add(new T.LatheGeometry(prof, 28), iron, 0, 0); const lant = (x, y) => { add(new T.CylinderGeometry(.17, .1, .4, 6), glass, x, y + .2); add(new T.ConeGeometry(.23, .2, 6), iron, x, y + .5); add(new T.SphereGeometry(.035, 12, 8), iron, x, y + .63); add(new T.CylinderGeometry(.11, .06, .06, 6), iron, x, y - .02); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = add(new T.CylinderGeometry(.008, .008, .41, 5), iron, x + Math.sin(a) * .137, y + .2, Math.cos(a) * .137); b.rotation.set(Math.cos(a) * .17, 0, -Math.sin(a) * .17) } }; lant(0, 3.5); for (const s of [-1, 1]) { const c = new T.CatmullRomCurve3([[0, 2.75], [s * .22, 2.62], [s * .5, 2.74], [s * .55, 2.98]].map(a => new T.Vector3(...a, 0))); add(new T.TubeGeometry(c, 24, .022, 8), iron, 0, 0); lant(s * .55, 3) } return g };
  for (let i = -1; i < 19; i++) for (const s of [-1, 1]) { const l = post(); l.position.set(s * (wide ? 4.6 : 3.3), 0, -i * run - 2.2); lamps.add(l) }
  cam.position.set(wide ? .5 : .34, wide ? 1.02 : .92, wide ? 5.6 : 5.9); cam.lookAt(wide ? -.95 : 0, wide ? 1.2 : 1.5, 0);
  const [out, g] = canvas(W, H), [layer, L] = canvas(W, H), show = v => body.forEach(o => [o.material].flat().forEach(m => { m.colorWrite = v; m.depthWrite = v }));
  const grab = () => { L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, W, H); L.imageSmoothingQuality = 'high'; L.drawImage(ren.domElement, 0, 0, W, H) };
  p.animate(0, SPEED, ''); 
  return { D, frame(t) {
    const u = t * D; p.pose('fwalk', u % T1); lamps.position.z = -t * run; const off = -t * run / tile; for (const x of [map, bump, rough]) x.offset.y = off; scene.updateMatrixWorld(true);
    cam.position.x = (wide ? .5 : .34) + Math.sin(t * Math.PI * 2) * .035;
    show(false); sky.visible = ground.visible = far.visible = lamps.visible = true; ren.setClearColor(0, 1); ren.render(scene, cam); grab();
    // what is far away goes softly out of focus
    g.filter = 'none'; g.drawImage(layer, 0, 0); const [z, Z] = canvas(W, H); Z.filter = `blur(${W * .0032}px)`; Z.drawImage(layer, 0, 0); Z.filter = 'none'; Z.globalCompositeOperation = 'destination-in'; const y0 = H * (wide ? .66 : .7), m = Z.createLinearGradient(0, y0, 0, y0 + H * .12); m.addColorStop(0, '#000'); m.addColorStop(1, '#0000'); Z.fillStyle = m; Z.fillRect(0, 0, W, H); g.drawImage(z, 0, 0);
    show(true); sky.visible = ground.visible = far.visible = lamps.visible = false; ren.setClearColor(0, 0); ren.render(scene, cam); grab(); g.drawImage(layer, 0, 0);
    // glow, then a gentle vignette
    const [s, S] = canvas(W / 4, H / 4); S.filter = 'brightness(.62) contrast(2.4) blur(5px)'; S.drawImage(out, 0, 0, W / 4, H / 4); g.globalCompositeOperation = 'screen'; g.globalAlpha = .38; g.drawImage(s, 0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; const v = g.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .45, W / 2, H * .5, Math.hypot(W, H) * .6); v.addColorStop(0, '#fff'); v.addColorStop(1, '#8f7f96'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    const [e, E] = canvas(W, H); E.filter = 'contrast(1.1) saturate(1.22)'; E.drawImage(out, 0, 0); return e.toDataURL('image/jpeg', .95).split(',')[1];
  } };
}
