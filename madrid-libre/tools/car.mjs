import fs from 'fs';import * as T from 'three';import {MeshoptSimplifier as S} from 'meshoptimizer';
const D='../ks/Models/CarConcept/glTF-JPG/';const j=JSON.parse(fs.readFileSync(D+'CarConcept.gltf'));const bin=fs.readFileSync(D+'CarConcept.data.bin');
await S.ready;
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],o=(v.byteOffset||0)+(a.byteOffset||0);const C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType],bs=C.BYTES_PER_ELEMENT,st=v.byteStride||bs*n;const out=new C(a.count*n);const dv=new DataView(bin.buffer,bin.byteOffset);for(let k=0;k<a.count;k++)for(let c=0;c<n;c++){const p=o+k*st+c*bs;out[k*n+c]=C===Float32Array?dv.getFloat32(p,true):C===Uint16Array?dv.getUint16(p,true):C===Uint32Array?dv.getUint32(p,true):dv.getUint8(p)}return out};
const G={};const skip=/Wiper|Engine|Pedal|BrakePad|Emblem|HoodInterior|HoodUnder|RearHatch|Handle0|Column|Floormat|DoorR0|DoorL0|SeatsFrame|Cylinder|SteeringBase|Dash$|HandleL|HandleR/;
const group=(m,n)=>{m=m||'';if(/Paint 1/.test(m))return'paint';if(/Paint 2/.test(m))return'paint2';if(/Glass/.test(m))return'glass';if(/Headlight/.test(m))return'head';if(/Brakelight|Signallight/.test(m))return'tail';if(/Rim|Disc|Hardware|Mirror/.test(m))return'metal';if(/Interior 3/.test(m))return'leather';return'dark'};
const wheels=[];
function walk(i,M){const n=j.nodes[i];const L=new T.Matrix4();if(n.matrix)L.fromArray(n.matrix);else L.compose(new T.Vector3(...(n.translation||[0,0,0])),new T.Quaternion(...(n.rotation||[0,0,0,1])),new T.Vector3(...(n.scale||[1,1,1])));const W=M.clone().multiply(L);
 let wh=null;if(/^Wheel(Front|Rear)[LR]$/.test(n.name||''))wh=n.name;
 if(wh){wheels.push(wh);cur=wh}
 if(n.mesh!=null&&!skip.test(n.name||''))for(const p of j.meshes[n.mesh].primitives){const mn=j.materials[p.material]?.name;let g=group(mn,n.name);const onw=/Wheel/.test(n.name||'')||/Tire/.test(mn||'');if(onw)g='W_'+cur+'_'+(g=='metal'?'metal':'dark');
  const P=acc(p.attributes.POSITION),N=acc(p.attributes.NORMAL),I=acc(p.indices);const NM=new T.Matrix3().getNormalMatrix(W);const o=G[g]||(G[g]={p:[],n:[],i:[]});const b=o.p.length/3;const v=new T.Vector3();for(let k=0;k<P.length;k+=3){v.set(P[k],P[k+1],P[k+2]).applyMatrix4(W);o.p.push(v.x,v.y,v.z);v.set(N[k],N[k+1],N[k+2]).applyMatrix3(NM).normalize();o.n.push(v.x,v.y,v.z)}for(const q of I)o.i.push(q+b)}
 for(const c of n.children||[])walk(c,W)}
let cur='';for(const r of j.scenes[0].nodes)walk(r,new T.Matrix4());
const bb=(p)=>{const b=new T.Box3();for(let k=0;k<p.length;k+=3)b.expandByPoint(new T.Vector3(p[k],p[k+1],p[k+2]));return b};
const out={groups:{},wheels:{}};let tot=0;
for(const g in G){const o=G[g];if(g.startsWith('W_')){const w=g.split('_')[1];if(w!='WheelRearL')continue}
 const all=bb(o.p);let P=new Float32Array(o.p),I=new Uint32Array(o.i);const tgt={paint:15000,paint2:7000,glass:2500,dark:4500,leather:1500,metal:900}[g]||(g.startsWith('W_')?(g.endsWith('metal')?2600:500):700);
 // weld for simplify using position+normal attributes
 const[ri]=S.simplifyWithAttributes(I,P,3,new Float32Array(o.n),3,[.5,.5,.5],null,Math.min(I.length,tgt*3),0.02,['LockBorder'].slice(0,/paint/.test(g)?0:0));
 const map=new Map(),np=[],nn=[],ni=[];for(const q of ri){let m=map.get(q);if(m==null){m=np.length/3;map.set(q,m);np.push(P[q*3],P[q*3+1],P[q*3+2]);nn.push(o.n[q*3],o.n[q*3+1],o.n[q*3+2])}ni.push(m)}
 tot+=ni.length/3;console.log(g,I.length/3,'->',ni.length/3,all.min.toArray().map(x=>+x.toFixed(2)),all.max.toArray().map(x=>+x.toFixed(2)));
 out.groups[g.replace('W_WheelRearL_','wheel_')]={p:Buffer.from(new Int16Array(np.map(x=>Math.round(x*8000))).buffer).toString('base64'),n:Buffer.from(new Int8Array(nn.map(x=>Math.round(x*127))).buffer).toString('base64'),i:Buffer.from(new Uint16Array(ni).buffer).toString('base64')}}
for(const w of['WheelFrontL','WheelFrontR','WheelRearL','WheelRearR']){const b=bb([...G['W_'+w+'_dark'].p]);out.wheels[w]=b.getCenter(new T.Vector3()).toArray();console.log(w,out.wheels[w],b.getSize(new T.Vector3()).toArray())}
fs.writeFileSync('/home/claude/game/car.json',JSON.stringify(out));console.log(tot,fs.statSync('/home/claude/game/car.json').size)
