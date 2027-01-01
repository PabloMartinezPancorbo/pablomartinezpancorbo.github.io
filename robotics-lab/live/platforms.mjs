import {drawModel,loadModel,models,catalogue,options} from './models.mjs'
const base=new URL('./',import.meta.url)
const list=['arm','rover','vendaval','octo','ur5e','cf2']
const labels=['Robot arm','Delivery rover','Self-driving car','Drone','UR5e','Crazyflie 2']
const codes=['arm','rover','car','drone']
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const css=`
 :host{display:block;margin:12px 0 24px;color:#edf7ff;line-height:1.4;font-family:system-ui,sans-serif}
 *{box-sizing:border-box;min-width:0}
 section{background:#09141d;border:1px solid #284351;padding:clamp(12px,2vw,24px);border-radius:14px}
 h2,h3,p{margin:0}h2{font-size:clamp(22px,2.6vw,36px);font-weight:560;letter-spacing:-.04em}
 .tag,output{color:#9fdafa;font:12px/1.5 ui-monospace,monospace;letter-spacing:.04em;text-transform:uppercase}
 .bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
 button,a,select{color:inherit;font:600 14px system-ui}
 button,select{background:#142938;border:1px solid #425568;border-radius:7px;padding:9px;min-height:42px;cursor:pointer}
 button:hover,button:focus-visible,select:focus-visible{border-color:#a5e8ff}
 button[aria-pressed=true]{border-color:#c2f763;color:#c2f763}
 .launch{color:#102016;background:#c2f763;text-decoration:none;padding:11px 15px;border-radius:6px}
 .cards{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;margin:15px 0}
 .cards button{padding:0 0 10px;background:radial-gradient(ellipse at 45% 36%,#375366,#14232e 75%);overflow:hidden}
 canvas{width:100%;height:clamp(100px,11vw,160px);display:block}
 p{font-size:14px;color:#b5c9d6;max-width:76ch}
 .detail{margin-top:18px;border-top:1px solid #2d424e;padding-top:14px}
 .test{display:grid;grid-template-columns:1.3fr 1fr;gap:22px;align-items:center;margin:15px 0}
 .test canvas{height:clamp(240px,30vw,390px);background:radial-gradient(ellipse,#304958,#101b23);border-radius:9px}
 .test output{text-transform:none}.test div{display:grid;gap:14px}h3{font-size:23px;letter-spacing:-.03em}
 iframe{border:0;width:100%;height:820px;display:block;margin-top:12px}
 input{width:100%;accent-color:#c2f763}
 [hidden]{display:none}
 @media(max-width:920px){.cards{grid-template-columns:repeat(3,minmax(0,1fr))}.test{grid-template-columns:1fr;gap:12px}.cards button{font-size:12px}iframe{height:1300px}.bar a{font-size:13px}}
 @media(max-width:430px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.cards canvas{height:104px}}
`
function render(canvas,key,angle,frame,large){
 if(!models[key])return
 const w=Math.round(canvas.clientWidth*1.5),h=Math.round(canvas.clientHeight*1.5)
 if(!w||!h)return
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,w,h)
 const size=Math.min(w,h)
 const cf=key==='cf2',ur=key==='ur5e',arm=key==='arm'
 let u=size*(cf?(large?4.3:6.9):ur?.84:arm?.21:key==='rover'?.6:options[2].includes(key)?.453:.62)
 let pose=frame||models[key].runs?.[0][31]||[-1.9,1.24,1.5]
 const a=ur?.65:arm?.25:.65
 const tilt=cf?.48:.36
 let y=h*(arm?.84:ur?.82:cf?.5:key==='rover'?.76:.62)
 if(cf){
  // Follow the ascending body. The scale on the left shows absolute altitude.
  y+=pose[4]*u*Math.cos(tilt)
  if(large){
   const H=h*.75,X=w*.07,Y=h*.88
   ctx.fillStyle='#557383';ctx.fillRect(X,Y-H,4,H)
   ctx.fillStyle='#c2f763';ctx.fillRect(X-4,Y-H*pose[0]/.7,12,5)
  }
 }
 // Centre each mesh in its own offscreen surface before compositing.
 if(cf){pose=pose.slice();pose[4]=0;y=h*(large?.68-.57*pose[0]:.5)}
 drawModel(ctx,key,w*(ur?.69:arm?.60:.50),y,u,a+angle,tilt,pose,w*1.32,h*1.88)
}
class Platforms extends HTMLElement{
 connectedCallback(){
  if(this.shadowRoot)return
  const root=this.attachShadow({mode:'open'}),notes=this.hasAttribute('notes')
  root.innerHTML='<style>'+css+'</style><section><div class="bar"><div><div class="tag">Robotics lab / Machines</div><h2>Arms, vehicles and flight</h2></div><a class="launch" href="'+base+'dispatch.html">Parcel relay →</a></div><div class="cards"></div><div class="bar"><p>Choose a machine. The first four use Madrid Libre models. The UR5e and Crazyflie 2 use recorded MuJoCo tests.</p><a href="'+base+'models.txt">Model credits</a></div><div class="detail" hidden></div></section>'
  const find=q=>root.querySelector(q),detail=find('.detail')
  let large=null,visible=true,paused=reduced,position=0,run=0,last=0,id=-1
  const cards=list.map((key,i)=>{
   const b=document.createElement('button')
   b.innerHTML='<canvas aria-hidden="true"></canvas>'+labels[i]
   b.setAttribute('aria-pressed','false')
   find('.cards').append(b)
   b.onclick=()=>open(i,true)
   loadModel(key).then(()=>render(b.firstChild,key,0)).catch(()=>b.append(' · offline'))
   return b
  })
  const draw=()=>{
   if(!large||!models[list[id]])return
   const key=list[id],f=models[key].runs[run][Math.round(position)],arm=id===4
   render(large,key,0,f,true)
   find('input').value=Math.round(position)
   find('output').textContent=(position/20).toFixed(2)+' s · '+(arm?'Max |τ| '+f[0].toFixed(2)+' N·m':'Height '+f[0].toFixed(3)+' m')
  }
  function open(i,focus){
   large=null;id=i;run=0;position=reduced?31:0;paused=reduced
   cards.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   detail.hidden=false
   detail.innerHTML='<div class="bar"><h3>'+labels[i]+'</h3><button>Close ×</button></div>'
   find('.detail button').onclick=()=>{id=-1;large=null;detail.hidden=true;detail.replaceChildren();cards.forEach(b=>b.setAttribute('aria-pressed','false'));cards[i].focus()}
   if(i<4){
    const f=document.createElement('iframe')
    f.addEventListener("load",()=>{const body=f.contentDocument?.body;if(body)new ResizeObserver(()=>{if(f.isConnected)f.style.height=(body.offsetHeight+8)+"px"}).observe(body)})
    f.title=labels[i]+' interactive experiment'
    f.src=base+'dispatch.html?embed=1#'+codes[i]
    detail.append(f)
   }else{
    const arm=i===4
    const h=document.createElement('div')
    h.className='test'
    h.innerHTML='<canvas aria-label="'+labels[i]+' joint geometry"></canvas><div><span class="tag">MuJoCo / 2 ms step · 20 Hz replay</span><h3>'+(arm?'How hard do the joints work?':'What does a thrust limit change?')+'</h3><p>'+(arm?'I commanded six joints through the same sweep once and then twice in six seconds. The largest sampled absolute actuator torque rose from 31.79 to 32.19 N·m. The tool carries no load.':'A 27 g quadcopter tracks a vertical command from 10 to 60 cm and back. Limiting collective thrust reduced the measured peak from 59.8 to 55.9 cm. The gauge spans 0 to 70 cm.')+'</p><select aria-label="Test condition">'+(arm?'<option>One sweep</option><option>Two sweeps</option>':'<option>0.350 N limit</option><option>0.267 N limit</option>')+'</select><output></output><input aria-label="Recorded frame" type="range" min="0" max="120"><button>'+(paused?'Play':'Pause')+'</button></div>'
    detail.append(h);large=h.firstChild
    const toggle=v=>{paused=v;find('.test button').textContent=paused?'Play':'Pause'}
    find('.test button').onclick=()=>toggle(!paused)
    find('select').onchange=e=>{run=e.target.selectedIndex;draw()}
    find('input').oninput=e=>{toggle(true);position=+e.target.value;draw()}
    loadModel(list[i]).then(draw).catch(()=>find('output').textContent='Recording unavailable')
   }
   if(focus)detail.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'})
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=0}).observe(this)
  new ResizeObserver(()=>{cards.forEach((b,i)=>render(b.firstChild,list[i],0));draw()}).observe(this)
  const tick=now=>{
   if(!this.isConnected)return
   if(visible&&!paused&&large&&now-last>=50){
    if(last)position=(position+Math.min(150,now-last)/50)%120
    last=now;draw()
   }
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if(notes)open(4,false)
 }
}
customElements.define('robot-platforms',Platforms)
