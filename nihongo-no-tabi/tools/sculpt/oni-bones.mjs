import fs from 'fs'; import * as T from '../../jlpt/vendor/three.module.min.js';

globalThis.fetch=()=>new Promise(()=>{});
// joints added after the skin was made: their pieces still belong to these bones of the file
const OLD={kilt:'hips',chest:'torso',neck:'head',cl:'torso',cr:'torso',tl:'ll3',tr:'lr3',fl:'al3'};
const C=await import('../../jlpt/creatures.js?x='+process.pid), {kit}=await import('../../jlpt/landmarks.js?v=9');
const d=C.MAKE.oni(), bind=C.ONIBIND, out=[], M={};
for(const [n,p,at,draw] of d.bones){const g=new T.Object3D(); g.position.set(...at); if(bind[n]) g.rotation.set(...bind[n]); (p?M[p]:new T.Object3D()).add(g); M[n]=g; }
M.hips.updateMatrixWorld(true);
for(const [n,p,at,draw] of d.bones){ const k=kit(5), W=M[['fl','tl','tr'].includes(n)?p:n].matrixWorld, rq=new T.Quaternion().setFromRotationMatrix(W), v=new T.Vector3(); k.hide=C.SKIN.aka; k.locks=[];
 k.rec=P=>out.push({t:'c',b:OLD[n]||n,P:P.map(q=>{v.set(q[0],q[1],q[2]).applyMatrix4(W);return [v.x,v.y,v.z,q[3],q[4]]}),q:rq.toArray()});
 const b0=k.blob,l0=k.ball; const el=(r,o)=>{const s=Array.isArray(o.k)?o.k:[o.k||1,o.k||1,o.k||1]; v.set(...(o.p||[0,0,0])).applyMatrix4(W); const q=new T.Quaternion().setFromEuler(new T.Euler(...(o.r||[0,0,0]))).premultiply(rq); const m=new T.Matrix4().makeRotationFromQuaternion(q).elements; out.push({t:'e',b:OLD[n]||n,c:v.toArray(),r:s.map(x=>x*r),m:[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]]})};
 k.blob=(r,col,o={})=>col===k.hide?(el(r,o),k):b0(r,col,o); k.ball=(r,col,o={})=>col===k.hide?(el(r,o),k):l0(r,col,o); draw(k) }
fs.writeFileSync('./oni.json',JSON.stringify({bones:d.bones.map(b=>b[0]).filter(n=>!OLD[n]),prims:out,at:Object.fromEntries(Object.entries(M).map(([n,g])=>[n,g.matrixWorld.elements]))})); console.log(out.length);
