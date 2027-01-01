// Geometry from Madrid Libre and MuJoCo Menagerie. See models.txt for individual licences.
export const catalogue={
 arm:'Madrid · Six-axis arm',rover:'Madrid · Delivery rover',
 gorrion:'Gorrión',cierzo:'Cierzo',terral:'Terral',vendaval:'Vendaval',sport:'Car Concept',
 octo:'Eight-rotor',hexa:'Six-rotor',vtol:'Tiltrotor',ur5e:'UR5e',cf2:'Crazyflie 2'
}
export const options=[['arm'],['rover'],['vendaval','gorrion','cierzo','terral','sport'],['octo','hexa','vtol']]
const files=['workshop','workshop','electric','flight'],data=new Map()
export const models={}
const decode=(x,T)=>new T(Uint8Array.from(atob(x),c=>c.charCodeAt(0)).buffer)
export function loadModel(name){
 const group=files[options.findIndex(a=>a.includes(name))]||name
 if(!data.has(group))data.set(group,fetch(new URL('./'+group+'.json',import.meta.url)).then(r=>{
  if(!r.ok)throw Error('Model download failed')
  return r.json()
 }).then(raw=>{
  const assets=raw.meshes?{[group]:raw.meshes}:raw
  for(const [key,parts] of Object.entries(assets)){
   const meshes=parts.map(([part,color,scale,v,f])=>{
    const points=Float32Array.from(decode(v,Int16Array),x=>x*scale)
    return {part,rgb:color.match(/../g).map(n=>parseInt(n,16)),points,faces:decode(f,Uint16Array),screen:new Float32Array(points.length)}
   })
   models[key]={meshes,runs:raw.runs}
  }
 }).catch(e=>{data.delete(group);throw e}))
 return data.get(group).then(()=>models[name])
}
const {sin,cos,hypot}=Math
// Turn a parcel target into Madrid Libre's yaw, shoulder and elbow angles.
function armPose([x,y,z]){
 const yaw=Math.atan2(y,x),r=hypot(x,y)/2.12,h=z/2.12+.36-.62
 const d=Math.min(1.515,Math.max(.3,hypot(r,h)))
 const b=Math.atan2(r,h)-Math.acos((.78**2+d*d-.74**2)/(1.56*d))
 const c=b+Math.PI-Math.acos((.78**2+.74**2-d*d)/(2*.78*.74))
 return [[0,0,0],[0,.26,0],[0,.62,b],[.78*sin(b),.62+.78*cos(b),c],[.78*sin(b)+.74*sin(c),.62+.78*cos(b)+.74*cos(c),Math.PI]].map(([R,H,a],i)=>
 (X,Y,Z)=>{
  const t=R+sin(a)*Y+cos(a)*Z,w=i?yaw:0
  return [2.12*(t*cos(w)-X*sin(w)),2.12*(t*sin(w)+X*cos(w)),2.12*(H+Y*cos(a)-Z*sin(a))]
 })
}
const lengths={gorrion:3.65,cierzo:5,terral:5.04,vendaval:4.72,sport:4.36}
const surfaces=new WeakMap()
export function drawModel(ctx,name,x,y,unit,angle,tilt,pose,boxW,boxH){
 const m=models[name]
 if(!m)return false
 const W=Math.ceil(boxW),H=Math.ceil(boxH)
 if(!W||!H)return false
 if(!surfaces.has(ctx))surfaces.set(ctx,new Map())
 const cache=surfaces.get(ctx)
 let s=cache.get(name)
 if(!s||s.W!==W||s.H!==H){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const g=canvas.getContext('2d')
  s={canvas,g,W,H,img:g.createImageData(W,H),depth:new Float32Array(W*H)}
  cache.set(name,s)
 }
 const {canvas,g,img,depth}=s,P=img.data
 P.fill(0);depth.fill(-Infinity)
 const ca=cos(angle),sa=sin(angle),ct=cos(tilt),st=sin(tilt)
 const arm=name==='arm'?armPose(pose):null
 const scale=lengths[name]?1.96/lengths[name]:name==='rover'?1.48:1
 for(const {points,screen,part,faces,rgb} of m.meshes){
  const apply=(X,Y,Z)=>{
   if(arm)return arm[part](X,Y,Z)
   if(m.runs){
    const i=2+12*part,a=pose
    return [0,1,2].map(j=>a[i+j]+X*a[i+3+j*3]+Y*a[i+4+j*3]+Z*a[i+5+j*3])
   }
   return [Z*scale,X*scale,Y*scale]
  }
  const origin=apply(0,0,0),A=apply(1,0,0),B=apply(0,1,0),C=apply(0,0,1)
  for(let i=0;i<3;i++){A[i]-=origin[i];B[i]-=origin[i];C[i]-=origin[i]}
  for(let i=0;i<points.length;i+=3){
   const a=points[i],b=points[i+1],c=points[i+2]
   const X=origin[0]+A[0]*a+B[0]*b+C[0]*c,Y=origin[1]+A[1]*a+B[1]*b+C[1]*c,Z=origin[2]+A[2]*a+B[2]*b+C[2]*c
   const D=X*sa+Y*ca
   screen[i]=W/2+unit*(X*ca-Y*sa)
   screen[i+1]=H/2+unit*(D*st-Z*ct)
   screen[i+2]=unit*(D*ct+Z*st)
  }
  raster(screen,faces,rgb,W,H,P,depth)
 }
 g.putImageData(img,0,0)
 ctx.drawImage(canvas,x-W/2,y-H/2)
 return true
}
function raster(f,tri,rgb,W,H,pixels,depth){
      for(let j=0;j<tri.length;j+=3){
        const a=tri[j]*3,b=tri[j+1]*3,c=tri[j+2]*3
        const x=f[a],y=f[a+1],z=f[a+2],u=f[b]-x,l=f[b+1]-y,m=f[b+2]-z,i=f[c]-x,k=f[c+1]-y,q=f[c+2]-z
        const det=u*k-l*i
        if(Math.abs(det)<.001)continue
        const left=Math.max(0,Math.ceil(x+Math.min(0,u,i))),right=Math.min(W-1,Math.floor(x+Math.max(0,u,i)))
        const low=Math.max(0,Math.ceil(y+Math.min(0,l,k))),high=Math.min(H-1,Math.floor(y+Math.max(0,l,k)))
        if(left>right||low>high)continue
        const nx=l*q-m*k,ny=m*i-u*q
        const light=110+165*Math.max(0,Math.sign(det)*(-.44*nx-.78*ny+.44*det)/Math.sqrt(nx*nx+ny*ny+det*det))
        for(let Y=low;Y<=high;Y++)for(let X=left;X<=right;X++){
          const s=((X-x)*k-(Y-y)*i)/det,t=((Y-y)*u-(X-x)*l)/det
          if(s<0||t<0||s+t>1)continue
          const o=Y*W+X,d=z+s*m+t*q
          if(depth[o]>=d)continue
          depth[o]=d
          pixels[4*o]=rgb[0]*light/255+8;pixels[4*o+1]=rgb[1]*light/255+11;pixels[4*o+2]=rgb[2]*light/255+15;pixels[4*o+3]=255
        }
      }
}
