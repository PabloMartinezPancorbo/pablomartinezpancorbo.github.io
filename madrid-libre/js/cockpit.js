// Player-only original 3D cabin: the real scene remains visible through the windscreen.
// Never changes collision geometry or the external model outside the main camera pass.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cabinLayout, isCabinVehicle, wheelAngle } from './road-feel.js';
import { ease } from './polish.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const v = (x, y, z) => new T.Vector3(x, y, z);
const mat = (color, roughness = .78, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
const box = (g, m, w, h, d, x, y, z, radius = .018) => { const geo = radius ? new RoundedBoxGeometry(w, h, d, 2, Math.min(radius, w * .45, h * .45, d * .45)) : new T.BoxGeometry(w, h, d), o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o };
const beam = (g, m, a, b, w, d = w) => { const o = box(g, m, w, a.distanceTo(b), d, 0, 0, 0, .009); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(v(0,1,0), b.clone().sub(a).normalize()); return o };
const disk = (g, m, r, h, x, y, z) => { const o = new T.Mesh(new T.CylinderGeometry(r,r,h,28).rotateX(Math.PI/2),m);o.position.set(x,y,z);g.add(o);return o };
// Merge static trim by material; only the steering wheel, hands and displays need separate draw calls.
function batchCabin(root, dynamic) {const groups=new Map();for(const o of root.children){if(!o.isMesh||dynamic.has(o)||o.material.map)continue;const list=groups.get(o.material)||[];list.push(o);groups.set(o.material,list)}for(const [m,list] of groups){if(list.length<2)continue;const geometries=list.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();return g.applyMatrix4(o.matrix)});const result=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());if(!result)continue;for(const o of list){o.removeFromParent();o.geometry.dispose()}root.add(new T.Mesh(result,m))}}
function screen(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; return { c, ctx: c.getContext('2d'), tex, m: new T.MeshBasicMaterial({ map: tex, toneMapped: false, side: T.DoubleSide }) } }
function display(g, s, w, h, x, y, z) { const mesh = new T.Mesh(new T.PlaneGeometry(w,h),s.m); mesh.position.set(x,y,z); mesh.rotation.y = Math.PI; g.add(mesh); }
function drawCluster(s, speed, gear, battery, limit, belt, night) {
  const X = s.ctx, w=s.c.width, h=s.c.height; X.fillStyle='#101820'; X.fillRect(0,0,w,h);
  X.strokeStyle='#354758';X.lineWidth=7;X.beginPath();X.arc(w*.46,h*.76,h*.53,Math.PI*1.12,Math.PI*1.88);X.stroke();
  X.strokeStyle=speed>limit+4?'#ff795c':'#76dccf';X.beginPath();X.arc(w*.46,h*.76,h*.53,Math.PI*1.12,Math.PI*(1.12+.76*clamp(speed/160,0,1)));X.stroke();
  X.textAlign='center';X.fillStyle='#edf5f4';X.font='600 55px sans-serif';X.fillText(Math.round(speed),w*.46,h*.64);X.font='16px sans-serif';X.fillStyle='#a5bbc4';X.fillText('km/h',w*.46,h*.79);
  X.font='bold 31px sans-serif';X.fillStyle='#e2f5ee';X.fillText(gear,w*.84,h*.45);
  X.fillStyle='#c8d4d7';X.fillRect(w*.76,h*.67,w*.17,h*.09);X.fillStyle='#152027';X.fillRect(w*.77,h*.68,w*.15,h*.07);X.fillStyle=battery<20?'#f7b454':'#70d6a5';X.fillRect(w*.77,h*.68,w*.15*clamp(battery/100,0,1),h*.07);
  if (!belt) {X.strokeStyle='#f0a466';X.lineWidth=3;X.beginPath();X.moveTo(w*.1,h*.7);X.lineTo(w*.15,h*.9);X.lineTo(w*.24,h*.69);X.stroke()}
  if(night>.6){X.fillStyle='rgba(0,0,0,.12)';X.fillRect(0,0,w,h)}s.tex.needsUpdate=true
}
function drawCentre(s, hour, rain, lamp) { const X=s.ctx,w=s.c.width,h=s.c.height;X.fillStyle='#13222b';X.fillRect(0,0,w,h);X.strokeStyle='#334853';X.lineWidth=2;for(let i=0;i<5;i++){X.beginPath();X.moveTo(0,i*38);X.lineTo(w,i*38+22);X.stroke()}for(let i=0;i<5;i++){X.beginPath();X.moveTo(i*52,0);X.lineTo(i*52+30,h);X.stroke()}X.fillStyle='#71cfbb';X.beginPath();X.moveTo(w*.5,h*.37);X.lineTo(w*.43,h*.58);X.lineTo(w*.5,h*.53);X.lineTo(w*.57,h*.58);X.closePath();X.fill();X.fillStyle='#e6edee';X.font='bold 26px sans-serif';X.textAlign='left';X.fillText(String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0'),12,31);X.fillStyle=rain>.1?'#77b9e8':'#eec78d';X.beginPath();X.arc(w-19,19,6,0,7);X.fill();X.fillStyle=lamp?'#83d0b1':'#63727a';X.fillRect(14,h-16,23,4);s.tex.needsUpdate=true }
export class Cockpit {
  constructor(G){this.G=G;this.on=false;this.yaw=this.pitch=0;this.p=v(0,0,0);this.target=v(0,0,0);this.q=new T.Quaternion();this.t=0}
  available(){const G=this.G;return isCabinVehicle(G.pl.car)&&!G.pl.pass&&!G.pl.remote&&!G.room&&!G.onb?.c&&!G.drv?.ej}
  label(){return this.on?'Exterior view':'Driver view'}
  button(){const b=document.getElementById('cockpit');if(!b)return;const ok=this.available();b.hidden=!ok;b.setAttribute('aria-pressed',String(this.on&&ok));const title=this.G.tr(this.label());b.title=title+' (V)';b.setAttribute('aria-label',title)}
  toggle(view){if(!this.available())return false;if(this.on){this.off(view);return true}this.on=true;this.yaw=this.pitch=0;this.button();return true}
  off(view){if(this.on&&view){view.yaw=this.G.pl.car?.yaw??view.yaw;view.pitch=.16;view.d=Math.max(2.5,Math.min(5,view.d));view.idle=2}this.on=false;this.end();this.button()}
  look(dx,dy){if(!this.on||!this.available())return false;this.yaw=clamp(this.yaw-dx*.0042,-1.25,1.25);this.pitch=clamp(this.pitch+dy*.0032,-.33,.50);return true}
  dispose(){this.end();if(!this.root)return;this.root.removeFromParent();const geos=new Set(),mats=new Set();this.root.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material)});geos.forEach(g=>g.dispose());mats.forEach(m=>{m.map?.dispose();m.dispose()});this.root=null;this.car=null}
  build(c){this.dispose();this.car=c;const G=this.G,L=this.layout=cabinLayout(c.s,c.type),{eye,dashY:Y,dashZ:Z,half:W,wheel:wh,roof,hood}=L,root=this.root=new T.Group();root.matrixAutoUpdate=false;root.visible=false;G.scene.add(root);
    const sport=c.s.h<1.35, dark=mat('#20262b'), upper=mat(sport?'#27232a':'#30383e'), plastic=mat('#14191e'), chrome=mat('#aeb6ba',.33,.65), leather=mat(sport?'#643d32':'#38414a'), cloth=mat('#424b53'), paint=mat(c.color||'#6b747a',.28,.25), pillar=mat('#44484a'), lit=mat('#7fb9bc',.5,.1);lit.emissive=new T.Color('#4c9f9e');lit.emissiveIntensity=.33;
    box(root,upper,W*1.94,.17,.48,0,Y,Z,.045);box(root,dark,W*1.92,.34,.29,0,Y-.20,Z-.03,.025);
    box(root,chrome,W*1.77,.018,.018,0,Y-.04,Z-.262,.003);box(root,plastic,W*1.62,.028,.08,0,Y+.09,Z+.14);
    for(const x of [W*.76,-W*.76,-.10,.10]){box(root,plastic,.145,.07,.040,x,Y-.07,Z-.27,.01);for(let i=-1;i<=1;i++)box(root,dark,.124,.006,.014,x,Y-.07+i*.018,Z-.294,.002)}
    box(root,dark,.38,.20,.10,eye.x,Y+.135,Z-.18,.032);this.cluster=screen(320,180);display(root,this.cluster,.33,.15,eye.x,Y+.14,Z-.238);
    box(root,plastic,.34,.25,.10,-.13,Y+.045,Z-.22,.026);this.centre=screen(256,160);display(root,this.centre,.30,.195,-.13,Y+.05,Z-.279);
    box(root,plastic,.29,.12,.19,-.12,Y-.21,Z-.22);for(let i=0;i<4;i++){box(root,lit,.032,.009,.012,-.22+i*.066,Y-.19,Z-.325,.003);disk(root,chrome,.020,.013,-.22+i*.066,Y-.23,Z-.324)}
    box(root,plastic,.25,.25,.90,0,Y-.42,eye.z+.05,.027);box(root,leather,.21,.08,.28,0,Y-.24,eye.z-.22);
    for(const side of [-1,1]){const x=side*W*.91;box(root,dark,.13,.36,1.55,x,Y-.23,eye.z-.15,.025);box(root,leather,.11,.08,.62,x*.98,Y-.055,eye.z-.06,.025);box(root,chrome,.025,.025,.13,x*.93,Y-.005,eye.z+.15);beam(root,pillar,v(side*W*.87,roof,L.frontRoof),v(side*W*.99,Y+.09,L.frontBase),.071,.085);beam(root,pillar,v(side*W*.87,roof,L.frontRoof-.95),v(side*W*.98,Y+.07,eye.z-.90),.075,.075)}
    box(root,pillar,W*1.76,.065,.66,0,roof,L.frontRoof-.34,.025);box(root,pillar,W*1.67,.07,.09,0,roof,L.frontRoof,.018);
    box(root,cloth,W*1.85,.09,1.65,0,Y-.66,eye.z-.12,.015);
    // Hood and wing-mirror housings retain the selected exterior paint.
    const nose=Math.max(.16,hood-L.frontBase);if(nose>.18){const bonnet=box(root,paint,W*1.89,.07,nose,0,Y-.01,L.frontBase+nose*.48,.02);bonnet.rotation.x=.09}
    for(const side of [-1,1]){const x=side*(W+.095),z=L.frontBase-.18;box(root,paint,.21,.115,.18,x,Y+.06,z,.027);box(root,chrome,.17,.085,.012,x,Y+.06,z-.098,.012)}
    const seat=box(root,leather,.44,.12,.42,-eye.x,Y-.49,eye.z-.18,.05);const back=box(root,leather,.43,.58,.12,-eye.x,Y-.24,eye.z-.40,.045);back.rotation.x=-.13;box(root,leather,.23,.17,.13,-eye.x,Y+.13,eye.z-.44,.035);
    // Rear-view mirror's existing live camera remains the HUD mirror, avoiding another render pass.
    beam(root,pillar,v(0,roof,L.frontRoof-.06),v(0,roof-.09,L.frontRoof+.14),.025);box(root,plastic,.25,.078,.055,0,roof-.11,L.frontRoof+.16,.018);box(root,chrome,.224,.056,.008,0,roof-.11,L.frontRoof+.127,.008);
    const wheelFrame=this.frame=new T.Group();wheelFrame.position.set(wh.x,wh.y,wh.z);wheelFrame.rotation.x=-.23;root.add(wheelFrame);this.wheel=new T.Group();wheelFrame.add(this.wheel);
    const rim=new T.Mesh(new T.TorusGeometry(wh.r,.023,10,42),plastic);this.wheel.add(rim);for(const a of [-Math.PI/2,.27,Math.PI-.27]){const x=Math.cos(a)*wh.r*.56,y=Math.sin(a)*wh.r*.56;const o=box(this.wheel,chrome,.042,wh.r*.73,.031,x,y,0,.009);o.rotation.z=a-Math.PI/2}
    disk(this.wheel,dark,.068,.047,0,0,-.013);box(this.wheel,chrome,.054,.018,.007,0,0,-.04,.002);
    // Hands rotate with the wheel; simple sleeves connect them to the driver's shoulders.
    const heroSkin=G.me?.skin, tone=G.people?.tone?.[G.me?.hd]?.h, skin=mat(heroSkin||'#b78b70',.88);if(!heroSkin&&tone?.length===3)skin.color.setRGB(...tone);const sleeve=mat('#34414d');this.hands=[];
    for(const side of [-1,1]){const hand=new T.Group();hand.position.set(side*wh.r*.91,wh.r*.34,-.03);hand.rotation.z=side*-.38;this.wheel.add(hand);box(hand,skin,.068,.094,.056,0,0,0,.024);for(let i=0;i<3;i++)box(hand,skin,.018,.049,.048,(i-1)*.018,.04,-.01,.008);const arm=new T.Mesh(new T.CylinderGeometry(.047,.063,1,10),sleeve);root.add(arm);this.hands.push({side,hand,arm})}
    batchCabin(root,new Set(this.hands.map(o=>o.arm)));this.wheel.rotation.z=wheelAngle(c.st);this.t=0
  }
  camera(cam,view,dt){if(!this.on)return false;if(!this.available()){this.off(view);return false}const G=this.G,c=G.pl.car;if(c!==this.car)this.build(c);const L=this.layout;c.b.updateWorldMatrix(true,false);this.root.matrix.copy(c.b.matrixWorld);this.root.matrixWorldNeedsUpdate=true;this.root.updateMatrixWorld(true);
    this.wheel.rotation.z+=(wheelAngle(c.st)-this.wheel.rotation.z)*ease(dt,15);this.root.updateMatrixWorld(true);for(const {side,hand,arm} of this.hands){const end=hand.getWorldPosition(this.p);this.root.worldToLocal(end);const start=v(L.eye.x+side*.22,L.eye.y-.50,L.eye.z-.20);arm.position.copy(start).lerp(end,.5);arm.quaternion.setFromUnitVectors(v(0,1,0),end.clone().sub(start).normalize());arm.scale.y=start.distanceTo(end)}
    this.t-=dt;if(this.t<=0){this.t=.12;const speed=Math.hypot(c.vx,c.vz)*3.6,gear=c.v<-.3?'R':speed<1&&!(G.thr>0)?'P':'D';drawCluster(this.cluster,speed,gear,Number.isFinite(c.bat)?c.bat*100:100,G.drv.limit,G.drv.belt,G.night||0);drawCentre(this.centre,G.hour,G.wx.rain,G.drv.lamp)}
    c.b.getWorldQuaternion(this.q);const pitch=this.pitch-.10;cam.position.copy(v(L.eye.x,L.eye.y,L.eye.z).applyMatrix4(c.b.matrixWorld));this.target.set(Math.sin(this.yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(this.yaw)*Math.cos(pitch)).applyQuaternion(this.q).add(cam.position);cam.lookAt(this.target);const fov=cam.aspect<1?79:68;if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*ease(dt,9);cam.updateProjectionMatrix()}cam.getWorldDirection(G.fwd);return true
  }
  begin(){if(!this.on||!this.available()||!this.root||this.car!==this.G.pl.car||this.G.px?.lens)return false;this.hidden=this.car.b;this.wasVisible=this.hidden.visible;this.hidden.visible=false;this.root.visible=true;return true}
  end(){if(this.hidden){this.hidden.visible=this.wasVisible;this.hidden=null}if(this.root)this.root.visible=false}
}
