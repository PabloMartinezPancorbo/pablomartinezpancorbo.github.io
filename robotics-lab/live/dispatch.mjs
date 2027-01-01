// Teaching models, SI units. Fixed 40 ms step. No dependency on the MuJoCo bench.
export const dt=.04, names=['Arm','Rover','Car','Drone']
export const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
const {sin,cos,atan2,hypot,acos,abs}=Math
const speeds=[.55,1,1.45]
export function random(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function joints([a,b,c]){
 const point=(r,z)=>[r*cos(a),r*sin(a),z+.66]
 return [[0,0,.66],point(1.65*cos(b),1.65*sin(b)),point(1.65*cos(b)+1.55*cos(b+c),1.65*sin(b)+1.55*sin(b+c))]
}
function solve([x,y,z]){
 let r=hypot(x,y),h=z-.66,c=-acos(clamp((r*r+h*h-1.65**2-1.55**2)/(2*1.65*1.55),-1,1))
 return [atan2(y,x),atan2(h,r)-atan2(1.55*sin(c),1.65+1.55*cos(c)),c]
}
export const route=(x,k)=> (k===1?1.05:-.85)*sin(Math.PI*clamp((x+4)/8,0,1))**2
// Assumed chassis parameters. Stall torque and free speed are endpoints, never continuous ratings.
export const G=9.80665
export const drive=[
 null,
 {kg:18,r:.20,ratio:1,eta:.85,count:6,rpm:100,stall:34*.01*G,cap:.78,rr:.028,mu:.62},
 {kg:145,r:.20,ratio:22,eta:.86,count:2,rpm:5676,stall:2.6,cap:1.25,rr:.016,mu:.76}
]
export function wheelStep(s,u){
 const d=drive[s.k],rover=s.k===1,{v,p}=s,mass=d.kg+s.load
 const speed=v[0],omega=Math.abs(speed)/d.r*d.ratio
 const maxTorque=Math.min(d.cap,d.stall*Math.max(0,1-omega/(d.rpm*Math.PI/30)))*s.gain
 const traction=mass*G*d.mu*(1-.55*s.stress)
 const force=maxTorque*d.count*d.ratio*d.eta/d.r
 const request=(u[0]-speed)*mass*5
 const braking=request*speed<0
 const limit=braking?Math.min(traction,mass*4.6*s.gain):Math.min(traction,force)
 const F=clamp(request,-limit,limit)
 // Rolling resistance opposes motion and cannot reverse it.
 const next=speed+F*dt/mass
 v[0]=Math.sign(next)*Math.max(0,abs(next)-dt*(G*d.rr+.32*speed**2/mass))
 s.steer+=clamp(u[1]-s.steer,-dt*2.6,dt*2.6)
 s.steer=clamp(s.steer,-1,1)
 const yaw=rover?s.steer*2.4:v[0]*Math.tan(.64*s.steer)/1.05
 const frictionYaw=Math.sqrt(Math.max(0,traction**2-F**2))/mass/Math.max(.05,abs(v[0]))
 const wheelYaw=rover?Math.max(0,(d.r*d.rpm*Math.PI/30-abs(v[0]))/.41):Infinity
 const cap=Math.min(frictionYaw,wheelYaw)
 s.turn=clamp(yaw,-cap,cap)
 s.yaw+=dt*s.turn
 p[0]+=dt*v[0]*cos(s.yaw);p[1]+=dt*(v[0]*sin(s.yaw)+s.wind*.12)
 s.speed=abs(v[0])
 s.actual=abs(F);s.limit=limit;s.label=braking?'Brake':'Drive'
 s.work+=Math.max(0,F*(speed+v[0])*.5)*dt
 s.peak=Math.max(s.peak,s.actual)
}
export function start(k,seed=1,stress=.25,load=.25){
 const rng=random(seed),side=(rng()-.5)*stress
 const path=[
 [[-1.8,1.4,1.6],[-1.8,1.4,.84],[-1.8,1.4,1.95],[1.8,1.4,1.95],[1.8,1.4,1.04],[1.8,1.4,1.65]],
 [[4,0,0]],[[4,0,0]],
 [[-3,0,2.45],[0,-.75,2.65],[3,0,2.45],[3,0,.46]]
 ][k]
 return {k,seed,stress,load,peak:0,work:0,actual:0,limit:0,turn:0,rng,path,p:[ [0,2.2,1.75],[-4,0,0],[-4,0,0],[-3,0,.46]][k],
 q:solve([0,2.2,1.75]),v:[0,0,0],yaw:0,speed:0,steer:0,stage:0,t:0,effort:0,done:'',held:k!==0,
 gain:1-stress*rng()*.35,wind:side,wait:2.8+stress*rng()*2.1,noise:stress*.04,lag:Array.from({length:Math.round(stress*4)},()=>[0,0,0])}
}
export function goal(s){return s.path[Math.min(s.stage,s.path.length-1)]}
export const distance=s=>hypot(...goal(s).map((x,i)=>x-s.p[i]))
export const crossing=s=>s.k===1||s.k===2
export const blocked=s=>crossing(s)&&s.t<s.wait&&s.p[0]<0
export function state(s){
 const d=distance(s)
 return (blocked(s)?3:d<.5?0:d<1.7?1:2)+(s.speed>.85?4:0)
}
export const best=row=>row.indexOf(Math.max(...row))
export function step(s,action=1,manual=null){
 if(s.done)return
 const {k,p,q,v}=s,m=speeds[action],dest=goal(s),gain=s.gain
 const e=dest.map((a,i)=>a-p[i]+s.noise*(s.rng()-.5))
 let u
 if(crossing(s)){
  let x=p[0],look=Math.min(4,x+(k===1?.72:1.15)),offset=route(look,k)-p[1]
  const turn=atan2(offset,Math.max(.35,look-x))-s.yaw
  const stop=blocked(s)?-1.55:4
  u=[Math.min((k===1?1.45:2.8)*m,Math.max(0,(stop-x)*1.55)),clamp(turn*2.1,-1,1),0]
 }else{
  const limit=(k===0?1.25:1.85)*m
  u=e.map(x=>x*Math.min(2.9,limit/Math.max(.01,hypot(...e))))
 }
 if(manual)u=manual.map(x=>x*(k===0?1.2:k===3?1.65:k===1?1.4:2.7))
 s.lag.push(u)
 u=s.lag.shift()
 if(k===0){
  const target=solve(p.map((x,i)=>x+dt*u[i]))
  const before=p.slice()
  for(let i=0;i<3;i++){
   let d=target[i]-q[i]
   const w=clamp(atan2(sin(d),cos(d))/dt,-2,2)
   v[i]+=(w-v[i])*.45*gain
   q[i]+=dt*v[i]
  }
  s.p=joints(q)[2]
  s.speed=hypot(...s.p.map((x,i)=>x-before[i]))/dt
  if(s.p[2]<.45)s.done='Tool struck the work surface'
 }else if(k===3){
  for(let i=0;i<3;i++){
   const a=clamp(5*(u[i]-v[i])*gain,-4,4)+(i===1?s.wind:0)
   v[i]+=dt*a;p[i]+=dt*v[i]
  }
  s.speed=hypot(...v)
  if(p[2]<.29||abs(p[0])<.78&&abs(p[1])<1.5&&p[2]<1.84)s.done='Impact'
 }else{
  const rover=k===1
  wheelStep(s,u)
  if(s.t<s.wait&&abs(p[0])<(rover?.92:1.22))s.done='Crossing violation'
  if(abs(p[1]-route(p[0],k))>1.06)s.done='Left the lane'
 }
 s.t+=dt
 s.effort+=dt*u.reduce((a,b)=>a+b*b,0)
 if(s.done)return
 if(abs(s.p[0])>5.6||abs(s.p[1])>3.6||s.p[2]>4.2)s.done='Outside test area'
 else if(distance(s)<(crossing(s)?.22:.105)&&s.speed<(crossing(s)?.38:.32)){
  s.stage++
  if(k===0){if(s.stage===2)s.held=true;if(s.stage===5)s.held=false}
  if(s.stage===s.path.length)s.done='Delivered'
 }
 if(!s.done&&s.t>=25)s.done='Timed out'
}
export function trial(k,seed,stress,table=null,learn=null,load=.25){
 let s=start(k,seed,stress,load)
 while(!s.done){
  const i=state(s),a=learn&&learn()<.25?Math.floor(learn()*3):table?best(table[i]):1
  let d=distance(s),phase=s.stage,t=s.t
  for(let j=0;j<5&&!s.done;j++)step(s,a)
  if(learn){
   const r=(s.stage>phase?d:d-distance(s))*3-(s.t-t)+(s.done?(s.done==='Delivered'?12:-15):0)
   table[i][a]+=.18*(r+(s.done?0:.96*Math.max(...table[state(s)]))-table[i][a])
  }
 }
 return s
}
export function train(k,count=160,load=.25){
 const rng=random(830+k),table=Array.from({length:8},()=>[0,0,0])
 for(let i=0;i<count;i++)trial(k,i+1,rng(),table,rng,load)
 return table
}
