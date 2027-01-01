import {joints,goal,route,crossing} from './dispatch.mjs'
const {sin,cos,PI}=Math
const white='#e5eff4',steel='#7492a6',dark='#192b39',black='#091821',cyan='#54dbff',lime='#c2f763',orange='#ffae4d'
const tint=(s,n)=>'#'+s.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*n).toString(16).padStart(2,'0')).join('')
export function paint(canvas,s,view){
 const W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2)
 if(!W||!H)return
 if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){canvas.width=W*dpr;canvas.height=H*dpr}
 const g=canvas.getContext('2d'),{k,p,t}=s
 g.setTransform(dpr,0,0,dpr,0,0)
 const bg=g.createLinearGradient(0,0,0,H)
 bg.addColorStop(0,'#142836');bg.addColorStop(1,'#08151f');g.fillStyle=bg;g.fillRect(0,0,W,H)
 const follow=view===1,top=view===2
 const u=Math.min(W/(follow?5.3:k===0?7.5:k===3?9:12),H/(follow?5.2:top?7:6.4))
 const tilt=top?1.53:k===3?.39:.62,angle=top?0:k===0?-.58:.22
 const cx=follow?p[0]:0,cy=follow?p[1]:k===0?.65:0,cz=top?0:follow?p[2]:k===0?1.15:k===3?1.35:.32
 const proj=([x,y,z=0])=>[W/2+u*((x-cx)*cos(angle)-(y-cy)*sin(angle)),H/2+u*((x-cx)*sin(angle)*sin(tilt)+(y-cy)*cos(angle)*sin(tilt)-(z-cz)*cos(tilt))]
 function line(points,c,w=.02,fill=false){
  g.beginPath();points.forEach((v,i)=>g[i?'lineTo':'moveTo'](...proj(v)));g.strokeStyle=g.fillStyle=c;g.lineWidth=Math.max(.65,w*u);g.lineJoin=g.lineCap='round'
  if(fill)g.fill();else g.stroke()
 }
 function ring([x,y,z],r,c,w=.025,fill=false){
  g.beginPath();g.ellipse(...proj([x,y,z]),r*u,r*u*sin(tilt),0,0,2*PI);g.fillStyle=g.strokeStyle=c;g.lineWidth=u*w;fill?g.fill():g.stroke()
 }
 function box([x,y,z],l,b,h,c,a=0){
  const f=(i,j,d)=>[x+(i*l*cos(a)-j*b*sin(a))/2,y+(i*l*sin(a)+j*b*cos(a))/2,z+d]
  const face=(d)=>[f(-1,-1,d),f(1,-1,d),f(1,1,d),f(-1,1,d)]
  const low=face(0),high=face(h)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   if(proj(low[i])[0]>proj(low[j])[0])line([low[i],low[j],high[j],high[i]],tint(c,i%2?.57:.79),0,true)
  }
  line(high,c,0,true)
 }
 function ball(a,r,color){
  const [x,y]=proj(a),d=u*r,m=g.createRadialGradient(x-d*.3,y-d*.4,0,x,y,d)
  m.addColorStop(0,color);m.addColorStop(1,tint(color,.44))
  g.fillStyle=m;g.beginPath();g.arc(x,y,d,0,PI*2);g.fill()
 }
 function link(a,b,w,c){
  line([a,b],dark,w+.045);line([a,b],c,w)
  line([a,b],white+'66',w*.25)
 }
 function parcel(x,y,z){
  box([x,y,z],.46,.42,.32,orange);box([x,y,z+.32],.1,.43,.012,'#ffe2a9')
 }
 function vehicle(x,y,a,car,cargo){
  const at=(i,j,h)=>[x+i*cos(a)-j*sin(a),y+i*sin(a)+j*cos(a),h]
  ring([x,y,0],car?.92:.68,'#00000066',0,true)
  const wheels=j=>{
   for(let i of (car?[-.55,.55]:[-.41,0,.41])){
    const P=at(i,j,.2);ball(P,.21,black);ball(at(i,j*1.14,.2),.11,steel);ball(at(i,j*1.19,.2),.055,black)
   }
  }
  const side=cos(a+angle)>0?1:-1
  wheels(-side*.4)
  box(at(0,0,.17),car?1.8:1.17,.82,.33,car?cyan:dark,a)
  box(at(car?-.1:0,0,.5),car?1.12:1,.76,car?.29:.28,car?dark:white,a)
  box(at(car?-.16:0,0,.79),car?.79:1.03,.74,.055,car?cyan:steel,a)
  wheels(side*.41)
  for(let j of [-.27,.27])box(at(car?.88:.58,j,.37),.06,.15,.07,lime,a)
  if(car){ring(at(0,0,.89),.14,black,0,true);ring(at(0,0,.93),.105,white,0,true)}
  else if(cargo)parcel(x,y,.85)
 }
 for(let i=-16;i<=16;i++){
  line([[i,-16],[i,16]],'#264051',.011);line([[-16,i],[16,i]],'#264051',.011)
 }
 const mark=goal(s)
 if(k===0){
  box([-1.8,1.4,0],1.42,1.25,.46,steel)
  box([-1.8,1.4,.46],1.49,1.32,.05,white)
  vehicle(1.8,1.4,0,false,s.stage>=5)
  if(s.stage<2)parcel(-1.8,1.4,.51)
  ring([0,0,0],.73,black,0,true);box([0,0,0],.87,.87,.55,steel)
  const [a,b,c]=joints(s.q)
  link(a,b,.42,white);ball(a,.36,steel);ball(b,.32,black)
  link(b,c,.3,white);ball(b,.215,cyan);ball(c,.2,dark)
  const [x,y,z]=c
  if(s.held)parcel(x,y,z-.32)
  for(const d of [-1,1]){const w=d*(s.held?.26:.36);line([c,[x+w,y,z],[x+w,y,z-.2]],steel,.085)}
  ring([x,y,0],.31,'#00000088',0,true)
 }else if(crossing(s)){
  const path=Array.from({length:65},(_,i)=>[i/8-4,route(i/8-4,k)])
  line(path,steel,2.32);line(path,'#273949',2.25)
  for(let i=0;i<63;i+=5)line([path[i],path[i+2]],'#b1c4cf',.04)
  for(let i=-4;i<=4;i++)box([0,route(0,k)+i*.25,0],.83,.12,.01,white)
  const red=t<s.wait
  line([[-1.35,route(-1.35,k)-1],[-1.35,route(-1.35,k)+1]],red?'#ff6277':lime,.07)
  const y=route(0,k)-1.6
  line([[0,y,0],[0,y,1.25]],dark,.12);ball([0,y,1.3],.15,red?'#ff435f':lime)
  if(red){
   const Y=y+3.2*t/s.wait
   for(let d of [-1,1])line([[0,Y,.53],[d*.14,Y+d*.16*sin(t*8),0]],steel,.12)
   link([0,Y,.5],[0,Y,.93],.27,orange);ball([0,Y,1.13],.16,white)
  }
  ring([4,0,0],.72,lime)
  vehicle(...p.slice(0,2),s.yaw,k===2,true)
 }else{
  for(let x of [-3,3]){
   ring([x,0,0],.91,steel,0,true);ring([x,0,.01],.79,x<0?white:lime,.05)
   for(let i of [-.27,.27])line([[x+i,-.39],[x+i,.39]],white,.08)
   line([[x-.27,0],[x+.27,0]],white,.08)
  }
  box([0,0,0],1.56,3,1.84,steel)
  for(let y of [-1.2,-.6,0,.6,1.2])box([0,y,1.84],1.54,.09,.015,orange)
  line(s.path,cyan+'99',.016)
  const [x,y,z]=p
  ring([x,y,0],.52,'#00000077',0,true);line([[x,y,0],p],cyan+'88',.015)
  parcel(x,y,z-.44)
  for(let i of [-1,1])for(let j of [-1,1]){
   const X=x+i*.53,Y=y+j*.53,Z=z+.09*i*s.v[0]-.09*j*s.v[1],r=t*39*i*j
   link(p,[X,Y,Z],.09,steel);ring([X,Y,Z],.38,cyan+'52',0,true)
   line([[X-.36*cos(r),Y-.36*sin(r),Z],[X+.36*cos(r),Y+.36*sin(r),Z]],white,.045);ball([X,Y,Z],.09,black)
  }
  box([x,y,z-.1],.58,.49,.24,white);ball([x,y+.24,z],.1,black)
 }
 ring(mark,.18,lime);ring(mark,.07,lime,0,true)
}
