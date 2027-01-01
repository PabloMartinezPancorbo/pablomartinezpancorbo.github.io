import {loadModel,options,catalogue} from './models.mjs'
const params=new URLSearchParams(location.search)
const selections=options.map(list=>list.includes(params.get('model'))?params.get('model'):list[0])
import {armScale,start,step,trial,train,state,best,distance,dt,names,blocked,crossing} from './dispatch.mjs?v=3'
import {paint} from './scene.mjs?v=4'
const $=id=>document.getElementById(id),tabs=[...document.querySelectorAll('nav button')],canvas=document.querySelector('canvas')
const titles=['Pick and place','Six-wheel delivery rover','Self-driving car','Rooftop flight']
const hints=['Guide the gripper to the parcel, lift it and lower it onto the rover. Grasp and release are automatic.','Stay on the pavement. Wait behind the line until it turns green, then dock at the car.','Follow the curved lane. Give the pedestrian time to cross and stop inside the pickup zone.','Climb over the barrier, fly to the second pad and descend slowly. Watch the altitude.']
const phases=[['Approach','Grip','Lift','Transfer','Release','Retract'],['Dock at the car'],['Reach the drone pad'],['Climb','Clear the barrier','Approach pad','Land']]
$('load').value=new URLSearchParams(location.search).get('kg')||'.25'
const mass=()=>+$('load').value
const tables=[],results=[],held=new Set()
let s,seed=431,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,slow=false,view=0,relay=false,history=[],wait=0,acc=0,last=0,action=1
function pause(on){paused=on;$('pause').textContent=on?'Play':'Pause'}
function reset(k,keep=false){
 held.clear()
 if(!keep)relay=false
 s=start(k,seed,+$('stress').value/100,mass())
 s.model=selections[k]
 $('bodyModel').replaceChildren(...options[k].map(x=>new Option(catalogue[x],x)))
 $('bodyModel').value=s.model
 $('bodyModel').disabled=options[k].length===1
 $('bodyModel').onchange=()=>{selections[k]=$('bodyModel').value;reset(k,relay)}
 $('modelStatus').textContent='Loading model…'
 const current=s
 Promise.all([loadModel(s.model),...(k===0?[loadModel('rover')]:[])]).then(()=>{
  if(current!==s)return
  s.ready=true
  $('modelStatus').textContent='Geometry only. The controller and physical assumptions below stay fixed.'
  update()
 }).catch(()=>{if(current===s)$('modelStatus').textContent='Model unavailable. Reset to retry.'})
 $('loadPanel').hidden=false
 $('mass').textContent=mass().toFixed(2)+' kg'
 $('hardware').textContent=['3 × XM430 · 1.85 N·m assumed cap','6 × Pololu 37D · 18 kg chassis','2 × REV NEO · 145 kg chassis','4 × DJI E800 · 2.4 kg empty'+(mass()>.8?' · Above recommended takeoff mass':'')][k]
 action=1;wait=acc=0
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===k))
 $('name').textContent=titles[k];$('hint').textContent=hints[k]
 $('trial').textContent='Seed '+seed+' · '+(s.lag.length*40)+' ms delay'
 $('effect').textContent=['Slower servos and noisy target estimates.','Reduced drive response and sideways drift.','Weaker acceleration, braking and sideways drift.','Position noise, weaker thrust response and wind.'][k]+' Changing this restarts the stage.'
 $('level').textContent=$('stress').value+'%'
 $('scores').textContent=results[k]||''
 $('keys').hidden=$('mode').value!=='manual'
 $('keys').replaceChildren()
 const labels=crossing(s)?['Left','Right','Forward','Reverse']:['− X','+ X','− Y','+ Y','Down','Up']
 labels.forEach((label,i)=>{
  const b=document.createElement('button')
  b.textContent=label+' · '+['A','D','W','S','Q','E'][i]
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(i);pause(false)}
  b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>held.delete(i)
  b.oncontextmenu=e=>e.preventDefault()
  $('keys').append(b)
 })
 $('relay').textContent=relay?'Exit relay':'Run all four stages →'
 $('pause').disabled=false
 $('kick').disabled=false
 update()
}
function update(){
 const {k,p,done,t}=s
 $('status').textContent=done||(blocked(s)?'Yield at crossing':phases[k][s.stage])
 $('count').textContent=(relay?(k+1)+'/4 · ':'')+($('mode').value==='rl'?['Slow','Normal','Fast'][action]:names[k])
 $('time').textContent=t.toFixed(1)+' s'
 const scale=k===0?armScale:1
 $('gap').textContent=(distance(s)*scale).toFixed(k===0?3:2)+' m'
 $('velocity').textContent=(s.speed*scale).toFixed(2)+' m/s'
 $('key').textContent=['Grip','Turn','Steer','Altitude'][k]
 $('value').textContent=k===0?(s.held?'Closed':'Open'):k===3?p[2].toFixed(2)+' m':Math.round(k===1?s.turn*180/Math.PI:s.steer*37)+(k===1?'°/s':'°')
 const unit=k===0?' N·m':' N',dec=k===0?2:1
 $('rated').textContent=(s.label||'Starting')+' '+s.actual.toFixed(dec)+' / '+s.limit.toFixed(dec)+unit
 $('work').textContent=s.work.toFixed(dec)+' J'
 $('power').textContent='Peak '+s.peak.toFixed(dec)+unit+' · '+['Positive joint work','Positive drive work','Positive drive work','Ideal induced energy'][k]
 paint(canvas,s,view)
}
function trainHere(k){
 if(tables[k])return
 const table=tables[k]=train(k,160,mass())
 const describe=q=>{
  let wins=0,total=0
  for(let i=0;i<12;i++){
   const r=trial(k,9000+i,i/11,q,null,mass())
   if(r.done==='Delivered'){wins++;total+=r.t}
  }
  return wins+'/12 · '+(wins?(total/wins).toFixed(2)+' s':'no finish')
 }
 results[k]=names[k]+' / 160 episodes\nFeedback   '+describe(null)+'\nQ-learning '+describe(table)
}
function begin(k,keep=false){
 if($('mode').value==='rl')trainHere(k)
 pause(false);reset(k,keep)
}
function advance(){
 if(s.done){
  if(relay&&s.done==='Delivered'&&s.k<3&&(wait+=dt)>=1.3)begin(s.k+1,true)
  return
 }
 const axis=i=>Number(held.has(i+1))-Number(held.has(i))
 if($('mode').value==='rl'&&Math.round(s.t/dt)%5===0)action=best(tables[s.k][state(s)])
 step(s,action,$('mode').value==='manual'?(crossing(s)?[-axis(2),axis(0),0]:[axis(0),axis(2),axis(4)]):null)
 if(!s.done)return
 $('kick').disabled=true
 const passed=s.done==='Delivered'
 if(relay){
  history[s.k]=names[s.k]+' · '+s.done+' · '+s.t.toFixed(2)+' s'
  $('log').textContent=history.join('  /  ')+(passed&&s.k===3?' — Parcel received.':'')
 }
 if(!relay||!passed||s.k===3){pause(true);$('pause').disabled=true}
}
tabs.forEach((b,k)=>b.onclick=()=>begin(k))
$('mode').onchange=()=>begin(s.k,relay)
$('stress').oninput=()=>begin(s.k,relay)
for(const [id,change] of [['less',-.05],['more',.05],['default',0]])$(id).onclick=()=>{
 $('load').value=change?mass()+change:.25
 $('load').oninput()
}
$('load').oninput=()=>{
 tables.length=results.length=0
 $('mode').value='auto'
 if(relay){history=[];$('log').textContent='Payload changed. Restarting at the workbench.'}
 begin(relay?0:s.k,relay)
}
$('restart').onclick=()=>begin(s.k,relay)
$('pause').onclick=()=>pause(!paused)
$('seed').onclick=()=>{seed++;begin(s.k,relay)}
$('slow').onclick=()=>$('slow').setAttribute('aria-pressed',slow=!slow)
$('camera').onclick=()=>{view=(view+1)%3;$('camera').textContent=['Wide','Follow','Top'][view];update()}
$('kick').onclick=()=>{if(crossing(s))s.yaw+=.38;else s.v[1]+=s.k===0?2:1.8;pause(false)}
$('train').onclick=()=>{tables[s.k]=null;$('mode').value='rl';begin(s.k,relay)}
$('relay').onclick=()=>{
 if(relay){begin(s.k);return}
 relay=true;history=[];$('log').textContent='Parcel ready at the workbench.'
 $('mode').value='auto';begin(0,true)
}
$('log').style.whiteSpace='pre-line'
function key(e){
 if($('mode').value!=='manual'||e.target.matches('select,input')||e.ctrlKey||e.metaKey||e.altKey)return
 const i=['a','d','w','s','q','e'].indexOf(e.key.toLowerCase())
 if(i<0)return
 if(e.type==='keydown'){held.add(i);if(!s.done)pause(false)}
 else held.delete(i)
}
addEventListener('keydown',key);addEventListener('keyup',key)
addEventListener('blur',()=>held.clear())
addEventListener('resize',update)
function loop(now){
 if(!paused&&s.ready){
  acc+=Math.min(.12,(now-last)/1000)*(slow?.5:1)
  if(acc>=dt){
   while(acc>=dt){acc-=dt;advance()}
   update()
  }
 }
 last=now;requestAnimationFrame(loop)
}
if(params.has('embed')){
 document.querySelector('header').hidden=true
 document.querySelector('.title').hidden=true
 document.querySelector('.title + .row').hidden=true
}
const first=['arm','rover','car','drone'].indexOf(location.hash.slice(1))
pause(paused);reset(Math.max(0,first));requestAnimationFrame(loop)
