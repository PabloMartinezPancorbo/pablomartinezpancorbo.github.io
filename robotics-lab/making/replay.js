// Recorded at 25 Hz. Each frame contains 7 metrics, 30 rigid poses and 5 activation samples.
const $ = id => document.getElementById(id)
const bytes = (s, Type) => new Type(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer)
const choices = [...$('walkers3').children]
choices.forEach((el,i)=> el.onclick=()=>{
  choices.forEach(b=>b.setAttribute('aria-pressed',b===el))
  const passed=[31,36,34][i]
  $('score').textContent=passed+' / 40'
  $('bar').style.width=passed*2.5+'%'
})
let runs=(await (await fetch('./frames.json')).json()).map(s=>bytes(s,Int16Array))
const forward=runs
fetch('./directions.json').then(r=>r.json()).then(groups=>{
  const select=$('direction')
  select.disabled=false
  select.onchange=()=>{
    runs=select.selectedIndex?groups[select.selectedIndex-1].map(s=>bytes(s,Int16Array)):forward
    frame=30
    angle=select.selectedIndex%2?-.35:-1.05
    draw()
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play(true)
  }
}).catch(()=>{$('direction').title='Additional recordings unavailable'})
const probe=c=>{const e=document.createElement('i');e.style.color=c;document.body.append(e);const v=getComputedStyle(e).color;e.remove();return v}
let tone
const tones=()=>tone={soft:probe('var(--soft)'),plus:probe('var(--cell)'),minus:probe('light-dark(#a8590a,#ffb15c)')}
tones();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{tones();draw()})
let run=1, frame=42, angle=-1.05, slow=false, playing=false, last=0
const view=$('view')
const edges=[[0,1,2,3,4,5,6],[0,7,8,9,10,11,12],[0,13,14,15],[15,16,17,18,19,20,21,22],[15,23,24,25,26,27,28,29]]
function context(c){
  c.width=c.clientWidth*2
  c.height=c.clientHeight*2
  const g=c.getContext('2d')
  g.scale(2,2)
  return g
}
// A joint plot also works when WebGL or the external renderer is unavailable.
const flat=document.createElement('canvas')
flat.id='view'
let render=v=>{
  const g=context(flat),w=flat.clientWidth,h=flat.clientHeight,k=Math.min(w/1.9,h/1.85)
  g.lineWidth=7
  g.lineCap='round'
  for(const chain of edges){
    g.beginPath()
    for(const i of chain){
      const o=7+i*7
      g.lineTo(w/2+k*((v[o]-v[7])*-Math.sin(angle)+(v[o+1]-v[8])*Math.cos(angle))/1000,h*.86-k*v[o+2]/1000)
    }
    g.strokeStyle=tone.plus
    g.stroke()
  }
}
flat.setAttribute('aria-label','G1 joint trajectory replay')
view.replaceWith(flat)
function plot(v){
  const c=$('signals'),g=context(c),w=(c.clientWidth-104)/16
  g.font='500 13px Archivo,system-ui'
  ;[v[0]?375:99,512,256,128,v[0]?23:29].forEach((n,i)=>{
    g.fillStyle=tone.soft
    g.fillText(['Input','Hidden','Hidden','Hidden','Output'][i]+' '+n,0,i*40+21)
    for(let j=0;j<16;j++){
      const a=v[217+i*16+j]
      g.fillStyle=a<0?tone.minus:tone.plus
      g.globalAlpha=.09+.91*Math.abs(a)/1000
      g.fillRect(104+w*j,i*40+3,w-2,28)
    }
    g.globalAlpha=1
  })
}
function draw(){
  const v=runs[run].subarray(frame*297,(frame+1)*297)
  const t=((frame+1)/25).toFixed(2)+' s'
  $('clock').textContent=$('stamp').textContent=t
  $('time').value=frame
  $('phase').textContent=frame>=39&&frame<=41?'Push':v[0]?'Recovery policy':'Walking policy'
  $('active').textContent=v[0]?'G1 Rise':'G1 Walker'
  $('height').textContent=(v[1]/1000).toFixed(2)+' m'
  $('work').textContent=v[2]+' J'
  $('peak').textContent=v[5]+' N'
  $('joint').textContent='Left knee · '+v[3]/10+' N·m torque · '+v[4]/100+' rad/s angular velocity'
  plot(v)
  render(v)
}
function tick(now){
  if(!playing)return
  const step=slow?80:40
  if(now-last>=step){
    frame=(frame+Math.floor((now-last)/step))%149
    last=now-(now-last)%step
    draw()
  }
  playbackId=requestAnimationFrame(tick)
}
let playbackId
function play(on){
  if(on===playing)return
  cancelAnimationFrame(playbackId)
  playing=on
  $('play').textContent=on?'Pause':'Play'
  if(on){last=performance.now();playbackId=requestAnimationFrame(tick)}
}
$('play').onclick=()=>play(!playing)
$('speed').onclick=()=> $('speed').setAttribute('aria-pressed',slow=!slow)
$('time').oninput=e=>{play(false);frame=+e.target.value;draw()}
for(const b of document.querySelectorAll('[data-frame]'))b.onclick=()=>{
  play(false); frame=+b.dataset.frame;draw()
}
;['walk','rise'].forEach((id,i)=>$(id).onclick=()=>{
  run=i
  $('walk').setAttribute('aria-pressed',!run)
  $('rise').setAttribute('aria-pressed',!!run)
  draw()
})
let drag
for(const c of [flat,view]){
  c.onpointerdown=e=>{drag=e.clientX;c.setPointerCapture(e.pointerId)}
  c.onpointermove=e=>{if(drag!=null){angle+=(drag-e.clientX)*.012;drag=e.clientX;draw()}}
  c.onlostpointercapture=()=>drag=null
}
window.addEventListener('resize',draw)
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)})
new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)play(false)}).observe($('replay'))
draw()
async function scene(){
  const [T,R]=await Promise.all([import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'),fetch('../live/robots/g1.json').then(r=>r.json())])
  const renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const world=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.02,50)
  cam.up.set(0,0,1)
  const parts=R.bodies.slice(1).map(()=>new T.Group())
  world.add(...parts)
  for(const p of R.look){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(bytes(p.p,Int16Array),x=>x*p.scale),3))
    geo.setAttribute('normal',new T.BufferAttribute(bytes(p.m,Int8Array),3,true))
    geo.setIndex(new T.BufferAttribute(bytes(p.i,p.wide?Uint32Array:Uint16Array),1))
    const color=new T.Color().setRGB(...p.rgba.slice(0,3),T.SRGBColorSpace)
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:.2,roughness:.45}))
    mesh.castShadow=true
    parts[p.body].add(mesh)
  }
  const key=new T.DirectionalLight(0xfff4e6,3),rim=new T.DirectionalLight(0x89dfff,4)
  key.position.set(3,-4,6);rim.position.set(-3,3,2)
  key.castShadow=true
  key.shadow.mapSize.set(1024,1024)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.4}))
  floor.receiveShadow=true
  const grid=new T.GridHelper(9,36,0x6f9aa9,0x6f9aa9);grid.material.transparent=true;grid.material.opacity=.3
  grid.rotation.x=Math.PI/2
    world.add(key,rim,new T.HemisphereLight(0xffffff,0xadbcc8,1.5),floor,grid)
  render=v=>{
    const w=view.clientWidth,h=view.clientHeight
    renderer.setSize(w,h,false)
    cam.aspect=w/h
    cam.updateProjectionMatrix()
    parts.forEach((part,i)=>{
      const o=7+7*i
      part.position.set(v[o]/1000,v[o+1]/1000,v[o+2]/1000)
      part.quaternion.set(v[o+4],v[o+5],v[o+6],v[o+3]).normalize()
    })
    const focus=parts[0].position,r=2.85/Math.min(1,cam.aspect)
    cam.position.set(focus.x+r*Math.cos(angle),focus.y+r*Math.sin(angle),1.32)
    cam.lookAt(focus.x,focus.y,.64)
    renderer.render(world,cam)
  }
  flat.replaceWith(view)
  draw()
}
try{await scene()}catch{
  if(view.isConnected)view.replaceWith(flat)
  try{
    const {software}=await import('./software.js')
    const R=await (await fetch('../live/robots/g1.json')).json()
    const paint=software({look:R.look,n:30,scale:.001})
    flat.setAttribute('aria-label','G1 simulation. Drag to rotate.')
    render=v=>paint(context(flat),v.subarray(7),flat.clientWidth,flat.clientHeight,angle)
    draw()
  }catch{draw()}
}
if(frame===42&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden&&$('replay').getBoundingClientRect().bottom>0){frame=0;play(true)}
