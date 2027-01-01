// Teaching models, SI units. Fixed 40 ms step. No dependency on the MuJoCo bench.
export const dt=.04, names=['Arm','Rover','Car','Drone']
export const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
const {sin,cos,atan2,hypot,acos,abs}=Math
const speeds=[.55,1,1.45]
// Mulberry32. Neighbouring seeds give unrelated numbers, so trials 9000 and 9001 really differ.
export function random(seed){
 let a=Math.imul(seed,2654435761)+7>>>0
 return ()=>{
  a=a+0x6D2B79F5|0
  let t=Math.imul(a^a>>>15,1|a)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)/4294967296
 }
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
 {kg:18,r:.20,ratio:1,eta:.85,count:6,rpm:100,stall:34*.01*G,cap:1.9,rr:.028,mu:.62},
 {kg:145,r:.20,ratio:22,eta:.86,count:2,rpm:5676,stall:2.6,cap:1.25,rr:.016,mu:.76}
]
// How hard a tyre grips at a given slip: most at about a tenth, less when it spins or locks. Steep and straight near zero.
const bite=x=>x<.1?Math.sin(Math.PI*x/.2):.78+.22*Math.exp(-(((x-.1)/.22)**2))
const SUB=10, h=dt/SUB, TRACK=.82, WHEELS=[null,{J:.012+7e-7*150**2*3,n:3},{J:.11+1.1e-4*22**2,n:1}]
// The motors turn the wheels; the wheels push the road only when rubber and road move at different speeds. Two sides, each with its own wheel speed.
export function wheelStep(s,u){
 const d=drive[s.k],rover=s.k===1,{v,p}=s,mass=d.kg+s.load,W=s.wheel,J=WHEELS[s.k].J,n=d.count/2
 const grip=mass*G*d.mu*(1-.55*s.stress)/2, top=d.rpm*Math.PI/30/d.ratio
 s.steer+=clamp(u[1]-s.steer,-dt*2.6,dt*2.6);s.steer=clamp(s.steer,-1,1)
 const turn=rover?s.steer*2.4:0, total=[0,0];let need=0,limit=0
 for(let i=0;i<SUB;i++){
  const ask=clamp((u[0]-v[0])*5,-4.6,8)*mass*d.r/2, gyro=rover?turn-s.turn:0
  let push=0,twist=0
  for(const e of [0,1]){
   const side=e?1:-1, road=v[0]+side*s.turn*TRACK/2, want=u[0]+side*(turn+1.5*gyro)*TRACK/2
   // The motor: limited by heat (cap), by how fast it already turns, and by the trouble setting
   const most=Math.min(d.cap,d.stall*Math.max(0,1-abs(W[e])/top))*s.gain*n*d.ratio*d.eta
   const hold=4.6*mass*d.r/2*s.gain
   let T=rover?(want/d.r-W[e])*J*60+ask:ask+(u[0]/d.r-W[e])*J*8
   const brake=T*W[e]<0
   T=clamp(T,-(brake?Math.max(most,hold):most),brake?Math.max(most,hold):most)
   if(brake&&abs(T)*h/J>abs(W[e])&&abs(u[0])<.02&&!turn){W[e]=0;T=0}
   const slip=W[e]*d.r-road,k=abs(slip)<1e-9?grip*Math.PI/.2/.3:grip*bite(abs(slip)/Math.max(.3,abs(W[e]*d.r),abs(road)))/abs(slip)
   // Solved for the end of the small step, so that stiff rubber stays calm
   const m=mass/2, a=T*d.r/J, next=(slip+h*a)/(1+h*k*(d.r*d.r/J+1/m)), F=k*next
   W[e]+=h*(T-F*d.r)/J
   push+=F;twist+=F*side*TRACK/2
   s.slip[e]=next/Math.max(.3,abs(W[e]*d.r),abs(road))
   s.work+=Math.max(0,T*W[e])*h
   total[e]+=F/SUB
   if(abs(T)/d.r>=need){need=abs(T)/d.r;limit=(brake?Math.max(most,hold):most)/d.r}
   s.label=brake?'Brake':'Drive'
   s.angle[e]+=h*W[e]
  }
  const back=mass*G*d.rr+.32*v[0]**2, free=v[0]+push*h/mass
  v[0]=Math.sign(free)*Math.max(0,abs(free)-h*back/mass)
  // Turning. The rover drags its tyres sideways and the road resists; the car's front wheels point the way, as far as grip allows
  const most=Math.sqrt(Math.max(0,(2*grip)**2-push**2))/mass/Math.max(.05,abs(v[0]))
  if(rover){const I=mass*.11,drag=2*grip*.16/(1+2*abs(v[0]));s.turn+=h*twist/I;s.turn=Math.sign(s.turn)*Math.max(0,abs(s.turn)-h*drag/I)}
  else s.turn=clamp(v[0]*Math.tan(.64*s.steer)/1.05,-most,most)
  s.yaw+=h*s.turn
  p[0]+=h*v[0]*cos(s.yaw)
  // Side wind: rolling tyres give way a little sideways, standing tyres do not
  p[1]+=h*(v[0]*sin(s.yaw)+s.wind*.12*Math.min(1,abs(v[0])))
 }
 s.speed=abs(v[0]);s.force=[total[0]+total[1],0,0]
 s.actual=need;s.limit=Math.max(limit,need)
 s.peak=Math.max(s.peak,s.actual)
}
// Arm geometry is displayed at 8x scale. Compute loads in SI at the real lever arms.
export const armScale=.125, thrustMax=4*2.1*G
const jointStops=[[-2.9,2.9],[-.6,2.6],[-2.7,-.05]]
export function armStep(s,u){
 const {p,q,v}=s,target=solve(p.map((x,i)=>x+dt*u[i]))
 const L=1.65*armScale,M=1.55*armScale,m1=.14,m2=.115,tip=.08+(s.held?s.load:0)
 const r=L*cos(q[1]),b=M*cos(q[1]+q[2])
 const g2=G*b*(m2/2+tip),grav=[0,G*r*(m1/2+m2+tip)+g2,g2]
 // Diagonal effective inertia about each joint. Cross-axis coupling is omitted.
 const I=[.004+m1*r*r/3+m2*(r+b/2)**2+tip*(r+b)**2,
 .003+m1*L*L/3+m2*(L*L+M*M/3+L*M*cos(q[2]))+tip*(L*L+M*M+2*L*M*cos(q[2])),
 .002+M*M*(m2/3+tip)]
 let worst=0
 const maxSpeed=46*Math.PI/30
 for(let i=0;i<3;i++){
  const d=target[i]-q[i],desired=clamp(atan2(sin(d),cos(d))/dt,-maxSpeed,maxSpeed)
  const demand=grav[i]+I[i]*(desired-v[i])*14+.025*v[i]
  const cap=Math.min(1.85,4.1*Math.max(0,1-Math.max(0,Math.sign(demand)*v[i])/maxSpeed))*s.gain
  const torque=clamp(demand,-cap,cap)
  if(abs(torque)>=worst){worst=abs(torque);s.actual=worst;s.limit=cap;s.label=['Base','Shoulder','Elbow'][i]}
  if(abs(grav[i])>1.85*s.gain){s.done='Static torque exceeded';break}
  const old=v[i]
  v[i]=clamp(v[i]+dt*(torque-grav[i]-.025*v[i])/I[i],-maxSpeed,maxSpeed)
  q[i]+=dt*v[i]
  if(q[i]<jointStops[i][0]||q[i]>jointStops[i][1]){
   q[i]=clamp(q[i],...jointStops[i]);v[i]=0;s.done='Joint stop'
  }
  s.work+=Math.max(0,torque*(old+v[i])*.5)*dt
 }
 s.peak=Math.max(s.peak,worst)
 s.p=joints(q)[2]
 s.speed=hypot(...s.p.map((x,i)=>x-p[i]))/dt
 if(s.p[2]<.45)s.done='Tool struck the work surface'
}
// Four 13 inch propellers. Lift grows with the square of their speed: 2.1 kg each at 6,300 turns a minute. Nothing else holds the drone up or moves it.
export const ROTOR={arm:.23,top:6300*Math.PI/30,lift:2.1*G/(6300*Math.PI/30)**2,lag:.045,I:[.034,.034],at:[[1,1],[1,-1],[-1,-1],[-1,1]]}
export const hover=kg=>Math.sqrt(kg*G/4/ROTOR.lift)
export function droneStep(s,u){
 const {p,v,rotor:w,lean,rate}=s,mass=2.4+s.load,R=ROTOR,max=R.top*Math.sqrt(s.gain),one=R.lift*max*max
 const cap=4*one
 s.limit=cap;s.label='Lift'
 if(mass*G>=cap){s.done='Insufficient lift';return}
 // Outside loop: which way to lean and how much to lift
 const a=v.map((speed,i)=>clamp((i<2?2.6:5)*(u[i]-speed),-4,4)),hold=s.hold||=[0,0];a[0]+=hold[0];a[1]+=hold[1]
 for(const i of [0,1])hold[i]=clamp(hold[i]+dt*.8*(u[i]-v[i]),-2,2)
 const most=Math.tan(26*Math.PI/180),want=[clamp(-a[1]/G,-most,most),clamp(a[0]/G,-most,most)].map(Math.atan),lift=mass*(G+a[2])/Math.max(.6,cos(lean[0])*cos(lean[1]))
 for(let n=0;n<SUB;n++){
  // Inside loop: the four propellers share the lift and the leaning between them
  const t=[0,1].map(i=>R.I[i]*(120*(want[i]-lean[i])-19*rate[i]))
  let T=0,roll=0,pitch=0
  R.at.forEach(([x,y],i)=>{
   const f=clamp(lift/4+y*t[0]/(4*R.arm*.7071)-x*t[1]/(4*R.arm*.7071),.02*one,one)
   w[i]+=(Math.min(max,Math.sqrt(f/R.lift))-w[i])*h/R.lag
   s.angle[i]+=h*w[i]*(i%2?1:-1)
   const F=R.lift*w[i]*w[i];T+=F;roll+=F*y*R.arm*.7071;pitch-=F*x*R.arm*.7071
   s.work+=h*F**1.5/Math.sqrt(2*1.225*Math.PI*(.3302/2)**2)
  })
  rate[0]+=h*roll/R.I[0];rate[1]+=h*pitch/R.I[1];lean[0]+=h*rate[0];lean[1]+=h*rate[1]
  const f=[T*sin(lean[1])*cos(lean[0]),-T*sin(lean[0]),T*cos(lean[0])*cos(lean[1])]
  for(let i=0;i<3;i++){v[i]+=h*((f[i]-.17*v[i]*abs(v[i])+(i===1?2.4*s.wind:0))/mass-(i===2?G:0));p[i]+=h*v[i];s.force[i]=f[i]}
  s.actual=T
 }
 s.peak=Math.max(s.peak,s.actual)
 s.speed=hypot(...v)
 if(p[2]<.29||abs(p[0])<.78&&abs(p[1])<1.5&&p[2]<1.84)s.done='Impact'
}
export function start(k,seed=1,stress=.25,load=.25){
 const rng=random(seed),side=(rng()-.5)*stress
 const path=[
 [[-1.8,1.4,1.6],[-1.8,1.4,.84],[-1.8,1.4,1.95],[1.8,1.4,1.95],[1.8,1.4,1.17],[1.8,1.4,1.65]],
 [[4,0,0]],[[4,0,0]],
 [[-3,0,2.45],[0,-.75,2.65],[3,0,2.45],[3,0,.46]]
 ][k]
 return {k,seed,stress,load,peak:0,wheel:[0,0],slip:[0,0],angle:[0,0,0,0],rotor:Array(4).fill(hover(2.4+load)),lean:[0,0],rate:[0,0],force:[0,0,(2.4+load)*G],work:0,actual:0,limit:0,turn:0,rng,path,p:[ [0,2.2,1.75],[-4,0,0],[-4,0,0],[-3,0,.46]][k],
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
  u=e.map(x=>x*Math.min(k===3?1.5:2.9,limit/Math.max(.01,hypot(...e))))
 }
 if(manual)u=manual.map(x=>x*(k===0?1.2:k===3?1.65:k===1?1.4:2.7))
 s.lag.push(u)
 u=s.lag.shift()
 if(k===0){
  armStep(s,u)
 }else if(k===3){
  droneStep(s,u)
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
