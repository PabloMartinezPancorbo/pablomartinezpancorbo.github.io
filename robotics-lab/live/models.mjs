// Geometry from Madrid Libre. See models.txt for individual licences.
export const catalogue={
 arm:'Madrid · Six-axis arm',rover:'Madrid · Delivery rover',
 gorrion:'Gorrión',cierzo:'Cierzo',terral:'Terral',vendaval:'Vendaval',sport:'Car Concept',
 octo:'Eight-rotor',hexa:'Six-rotor',vtol:'Tiltrotor'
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
    return {part,rgb:color.match(/../g).map(n=>parseInt(n,16)),points,faces:decode(f,Uint16Array)}
   })
   models[key]={meshes}
  }
 }).catch(e=>{data.delete(group);throw e}))
 return data.get(group).then(()=>models[name])
}
const {sin,cos,hypot}=Math
const lengths={gorrion:3.65,cierzo:5,terral:5.04,vendaval:4.72,sport:4.36}
// Metres in the relay for one metre of the model
export const scaleOf=name=>lengths[name]?1.96/lengths[name]:name==='rover'?1.48:name==='arm'?2.12:1
// Turn a parcel target into Madrid Libre's yaw, shoulder and elbow angles.
export function armPose([x,y,z]){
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
