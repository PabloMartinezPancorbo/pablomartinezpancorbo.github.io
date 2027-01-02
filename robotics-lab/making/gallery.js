const get=async url=>{
  const res=await fetch(url)
  if(!res.ok)throw Error(url)
  return res
}
const json=async url=>(await get(url)).json()
const decode=(s,type=Int16Array)=>new type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
const hands=document.querySelector('#hands')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const three=import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js').then(T=>{
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.001,60)
  cam.up.set(0,0,1)
  const lamp=new T.DirectionalLight(0xfff8ee,3),rim=new T.DirectionalLight(0x9adcff,4)
  lamp.position.set(4,-4,7)
  rim.position.set(-2,3,3)
  const grid=new T.GridHelper(18,90,0x6f9aa9,0x6f9aa9)
  grid.rotation.x=Math.PI/2
  grid.material.transparent=true;grid.material.opacity=.28
  scene.add(lamp,rim,grid,new T.HemisphereLight(0xffffff,0x809abb,1.9))
  const meshes=new WeakMap()
  function mesh(p){
    if(!meshes.has(p)){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(p.p),x=>x*p.scale),3))
      g.setAttribute('normal',new T.BufferAttribute(decode(p.m,Int8Array),3,true))
      g.setIndex(new T.BufferAttribute(decode(p.i,p.wide?Uint32Array:Uint16Array),1))
      const color=new T.Color().setRGB(...p.rgba.slice(0,3),T.SRGBColorSpace)
      if(Math.max(...p.rgba.slice(0,3))<.2)color.lerp(new T.Color('#54646c'),.3)
      meshes.set(p,new T.Mesh(g,new T.MeshStandardMaterial({color,metalness:.18,roughness:.5})))
    }
    return meshes.get(p).clone()
  }
  return item=>{
    const {n,look,object,hand,dog}=item,group=new T.Group()
    const parts=Array.from({length:n},()=>new T.Group())
    group.add(...parts)
    for(const p of look)parts[p.body].add(mesh(p))
    for(const p of object||[])parts.at(-1).add(mesh(p))
    let span,centre
    return (ctx,v,w,h,angle)=>{
      parts.forEach((p,i)=>{
        const j=i*7
        p.position.set(v[j],v[j+1],v[j+2]).multiplyScalar(item.scale)
        p.quaternion.set(v[j+4],v[j+5],v[j+6],v[j+3]).normalize()
      })
      if(!span){
        const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3())
        centre=box.getCenter(new T.Vector3())
        span=Math.max(size.x,size.y,size.z,.05)
      }
      const focus=centre.clone()
      if(!hand){focus.x=parts[0].position.x;focus.y=parts[0].position.y;if(item.rolling)focus.z=parts[0].position.z}
      const dist=span*(item.study?2.24:item.rolling?2.38:1.98)*Math.max(1,(hand||dog?1.12:.68)*h/w)
      cam.position.set(focus.x+Math.cos(angle)*dist,focus.y+Math.sin(angle)*dist,focus.z+dist*(hand?.48:.19))
      cam.lookAt(focus)
      cam.aspect=w/h
      cam.updateProjectionMatrix()
      grid.visible=!hand
      scene.add(group)
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
      renderer.render(scene,cam)
      scene.remove(group)
      ctx.drawImage(renderer.domElement,0,0)
    }
  }
}).catch(()=>null)
function panel(root){
  const wall=root.querySelector('.wall'),info=root.querySelector('.info'),clock=root.querySelector('output')
  const [play,slow,back]=root.querySelectorAll('.controls button'),time=root.querySelector('input')
  let playing=!reduced,visible=false,items=[],focus=null,t=+time.value,last=0,angle=-1.04
  const hand=root===hands
  function select(item){
    focus=item
    back.hidden=!item
    wall.classList.toggle('focus',!!focus)
    wall.dataset.count=focus?1:items.length
    for(const r of items)r.button.hidden=!!focus&&r!==item
    if(!hand){
      info.textContent=item?item.title+' · '+item.policy:'Select a model to inspect its policy and open it in the lab.'
      root.querySelector('.caption a').href='../live/'+(item?'#'+btoa(JSON.stringify({r:item.id})).replace(/=+$/,''):'')
    }
    draw()
  }
  function draw(){
    const sec=t/100,rolling=items[0]?.rolling
    clock.textContent=(hand?'':items[0]?.faster?(sec<.5?'Stand':sec<2.5?'Walk':sec<5.5?'Faster':'Top speed')+' · ':rolling?(sec<1?'Stand · ':sec<1.1?'Push · ':'Recovery trial · '):(sec<1.5?'Forward':sec<2.65?'Turn':sec<2.75?'Push':sec<3?'Turn':sec<4?'Sidestep':'Reverse')+' · ')+sec.toFixed(2)+' s'
    time.value=Math.round(t)
    for(const item of focus?[focus]:items){
      const {canvas,ctx,poses,n,dt,paint}=item
      const ratio=Math.min(2,devicePixelRatio)
      const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
      if(!w||!h)continue
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      ctx.clearRect(0,0,w,h)
      const j=Math.min(poses.length/(7*n)-1,Math.max(0,Math.floor(sec/dt+1e-6)-(hand?0:1)))
      const v=poses.subarray(j*n*7,(j+1)*n*7)
      paint(ctx,v,w,h,angle)
    }
  }
  function toggle(on){playing=on;play.textContent=on?'Pause':'Play';last=0}
  toggle(playing)
  play.onclick=()=>toggle(!playing)
  slow.onclick=()=>slow.setAttribute('aria-pressed',slow.getAttribute('aria-pressed')!=='true')
  back.onclick=()=>select(null)
  time.oninput=()=>{toggle(false);t=+time.value;draw()}
  for(const b of root.querySelectorAll('[data-t]'))b.onclick=()=>{toggle(false);t=+b.dataset.t;draw()}
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0}).observe(root)
  function loop(now){
    if(visible&&playing&&items.length&&now-last>=48){
      if(last)t=(t+Math.min(120,now-last)*(slow.getAttribute('aria-pressed')==='true'?.05:.1))%(+time.max+1)
      last=now;draw()
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  window.addEventListener('resize',draw)
  return async list=>{
    const build=await three || (await import("./software.js")).software
    items=list
    wall.replaceChildren()
    time.max=Math.round(Math.max(...list.map(r=>r.dt*r.poses.length/(r.n*7)))*100)-1
    t=list[0].rolling?60:Math.min(80,+time.max)
    for(const item of list){
      const button=item.button=document.createElement('button'),canvas=item.canvas=document.createElement('canvas')
      item.ctx=canvas.getContext('2d')
      item.paint=build?.(item)
      item.extent=item.hand?.29/item.scale:Math.max(100,item.poses[2]*1.9)
      button.append(canvas,item.name)
      button.onclick=()=>select(item===focus?null:item)
      wall.append(button)
    }
    select(null)

  }
}
// The same recordings for two chapters: the two-legged robots and the dogs
const fleetData=async()=>{
  const [index,runs,rolls]=await Promise.all([json('../live/index.json'),json('motion.json'),json('rolls.json')])
  return {index,runs,rolls}
}
let fleetOnce,fastOnce
const marks={
  walk:[[75,'Forward'],[212,'Turn'],[270,'Side push'],[355,'Sidestep'],[460,'Reverse']],
  faster:[[20,'Stand'],[180,'Walk'],[330,'Faster'],[450,'Faster still'],[620,'Top speed']],
  roll:[[60,'Stand'],[106,'High push'],[160,'Roll'],[265,'Recovery'],[510,'Settle']]
}
async function walkers(root,dogs){
  const show=panel(root),{index,runs,rolls}=await(fleetOnce??=fleetData())
  const list=await Promise.all(index.robots.filter(r=>runs[r.name]&&(r.kind==='quadruped')===dogs).map(async r=>{
    const model=await json('../live/robots/'+r.name+'.json'),run=runs[r.name]
    return {name:r.name==='anymal-c'?'ANYmal C':r.name==='berkeley'?'Berkeley':r.title.split(' ').at(-1),title:r.title,id:r.name,policy:index.minds[r.minds[0]],n:model.bodies.length-1,look:model.look,dog:dogs,scale:.001,poses:decode(run.poses),dt:run.dt}
  }))
  const views={
    walk:()=>list,
    roll:()=>list.filter(r=>rolls[r.id]).map(r=>({...r,rolling:true,policy:r.policy+' + '+r.name+' recovery',poses:decode(rolls[r.id].poses),dt:rolls[r.id].dt})),
    // The speed recordings load when somebody asks for them.
    faster:async()=>{
      const D=await(fastOnce??=json('faster.json'))
      return list.filter(r=>D[r.id]).sort((a,b)=>D[b.id].top-D[a.id].top).map(r=>{
        const d=D[r.id],air=r.id==='n1'?'falls near the end':d.air>=.02?'no foot down '+Math.round(d.air*100)+'% of the time':'always a foot down'
        return {...r,faster:true,name:r.name+' '+d.top.toFixed(1)+' m/s',policy:(index.minds[d.mind]||r.policy)+' · '+air,poses:decode(d.poses),dt:d.dt}
      })
    }
  }
  await show(list)
  const modes=[...root.querySelectorAll('[data-mode]')]
  for(const button of modes)button.onclick=async()=>{
    const mode=button.dataset.mode
    modes.forEach(b=>b.setAttribute('aria-pressed',b===button))
    root.querySelectorAll('[data-t]').forEach((b,j)=>{[b.dataset.t,b.textContent]=marks[mode][j]})
    const items=await Promise.resolve(views[mode]()).catch(()=>null)
    if(!items)root.querySelector('.info').textContent='Unable to load these recordings.'
    else if(button.getAttribute('aria-pressed')==='true')await show(items)
  }
}
async function grips(){
  const show=panel(hands)
  // Read only the published JSON payload. No report scripts are executed.
  const html=await (await get('../hands.html')).text()
  const D=JSON.parse(html.split('const D=')[1].split(',$=i=>')[0])
  const buttons=[...hands.querySelectorAll('.switch button')]
  const descriptions=['Unitree Dex5-S · The planner keeps the pen for six seconds in this trial. The uncorrected replay drops it at 2.72 s.','Each hand grips a can, takes a knock and rolls through 150°. The camera follows the palm.','The ball receives a 1.2 m/s tug at two seconds. Watch which fingers lose contact.','Three hands follow 21 landmarks from a recorded human demonstration.']
  function change(i){
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
    hands.querySelector('.info').textContent=descriptions[i]+' Select a view to enlarge it. Shorter recordings hold their final pose.'
    return show(D.cases[[2,0,1,3][i]].runs.filter(r=>r.m!==6).map(r=>{
      const model=D.models[r.m]
      return {name:r.name,hand:true,n:model.parent.length,look:model.look,object:D.things[r.t],scale:D.step,poses:decode(r.move),dt:r.dt}
    }))
  }
  buttons.forEach((b,i)=>b.onclick=()=>change(i))
  await change(0)
}
// Each chapter loads its recordings when it is opened.
function whenSeen(root,load,sorry){
  const watch=new IntersectionObserver(([e])=>{
    if(e.isIntersecting){watch.disconnect();load().catch(()=>root.querySelector('.info').textContent=sorry)}
  },{rootMargin:'400px'})
  watch.observe(root)
}
for(const [id,dogs] of [['people',false],['dogs',true]]){
  const root=document.getElementById(id)
  whenSeen(root,()=>walkers(root,dogs),'Unable to load these robots. Open the live lab to choose one.')
}
whenSeen(hands,grips,'Open the tests of the six hands below for the full recordings.')

// 20 Hz samples from the live lab. Positions are millimetres, quaternions are Q15.
const clips=[
 ['leaps','backflip','Backflip',2.35,'Backflip',document.querySelector('#insight').textContent],
 ['leaps','front-flip','Front flip',2.4,'Front flip','Arms up, arms down, knees in. It opens when it feels that it has turned far enough, and sinks into the landing until it has stopped turning.'],
 ['leaps','cartwheel','Cartwheel',2.85,'Cartwheel','Left hand, right hand, legs wide, right foot, left foot. Look at the palms: the hands bend back to their stop and lie flat.'],
 ['kicks','spin-kick','Spin kick',2.85,'Double spin kick','At 2.85 s the right ankle reaches 1.315 m. Slow the replay and watch the supporting foot as the torso turns.'],
 ['leaps','side-flip','Side flip',2.4,'Side flip','One leg swings up, the other pushes, and it goes over its left side without hands. Right after the landing it starts to walk, to catch its balance.'],
 ['leaps','floor-spin','Floor spin',2.6,'Spin on the floor','It squats, puts a hand down and swings one leg round. Then it tucks in and turns faster. At 4.7 s it stops and gets up.'],
 ['leaps','parkour-roll','Parkour roll',2.7,'Parkour roll','Long legs reach for the floor and fold. Then the right shoulder goes down ahead of the hips, and it rolls straight on.'],
 ['leaps','jump-forward','Jump forward',2.1,'Jump forward','It swings its arms, pushes off and pulls its knees up at the top. Use the grid to compare take-off and landing.'],
 ['leaps','jump','Jump',2.35,'Jump on the spot','The pelvis dips to 51 cm, then rises to 1.15 m at 2.35 s. Watch the feet: 0.58 s in the air, and both knees bend again on landing.'],
 ['kicks','air-kick','Air kick',3.65,'Air kick','Follow the right ankle at 3.65 s. The foot comes up while the pelvis stays close to its standing height.'],
 ['kicks','walking-kick','Walk + kick',3.55,'Walking kick','Watch the last step before the kick and the first step after it. The support leg has to carry the body through both transitions.'],
 ['jumps','squat','Squat',3.8,'Squat','The pelvis drops to 50 cm. Watch the arms move forward as the hips move back.'],
 ['jumps','crouch-walk','Low walk',5.3,'Crouched walk','Watch the knees between steps. The controller has to maintain a low posture as support shifts from one foot to the other.'],
 ['dance','waltz','Waltz',4.5,'Waltz','Follow the feet through a change of direction, then check how the controller settles after the last step.'],
 ['dance','dance','Dance',6,'Dance','Follow the shoulders and hips. This longer sequence tests how the controller handles repeated weight transfers.'],
 ['dance','dance-102','Dance 102',14.4,'Dance 102','A different tracking network follows a longer sequence from Unitree’s deployment example. Compare the opening stance and the final return to balance.'],
 ['crawl','crawl','Crawl',6,'Down on all fours','The G1 lowers onto flat hands, crawls forward at 4 s and reverses at 9 s. At 15 s it starts getting up, then walks at 18 s.']
]
const byId=id=>document.getElementById(id)
const labLink=(id,{s,g})=>byId(id).href='../live/#'+btoa(JSON.stringify({r:'g1',c:'g1-walk-mjlab',g,s})).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const bundles={}
const bundle=name=>bundles[name]??=json('./'+name+'.json').catch(e=>{delete bundles[name];throw e})
const model=json('../live/robots/g1.json')
function film(id){
 const root=byId(id),canvases=[...root.querySelectorAll('canvas')]
 root.insertAdjacentHTML('beforeend','<div class="legend"><span>Loading simulation…</span><span></span></div><div class="controls"><button>Play</button><input aria-label="Replay time in frames" type="range" min="0" value="0"><button aria-pressed="false">½ speed</button></div>')
 const [play,slow]=root.querySelectorAll('button'),range=root.querySelector('input'),[left,right]=root.querySelectorAll('.legend span')
 let visible=false,playing=!reduced,tracks=[],t=0,last=0
 function draw(){
  if(!tracks.length)return
  const i=Math.floor(t)
  range.value=i
  range.setAttribute('aria-valuetext',(i/20).toFixed(2)+' seconds')
  const labels=tracks.map(({canvas,frames,paint},k)=>{
   const ratio=Math.min(devicePixelRatio,1.6),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
   const v=frames.subarray(i*210,i*210+210)
   if(w&&h){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const ctx=canvas.getContext('2d')
    ctx.clearRect(0,0,w,h)
    paint(ctx,v,w,h,-1.04)
   }
   return (tracks.length===1?'Pelvis':k?'Front':'Standard')+' '+(v[2]/1000).toFixed(2)+' m'
  })
  left.textContent=labels.join('  /  ')
  right.textContent=(i/20).toFixed(2)+' s'
 }
 function toggle(on){playing=on;last=0;play.textContent=on?'Pause':'Play'}
 play.onclick=()=>toggle(!playing)
 slow.onclick=()=>slow.setAttribute('aria-pressed',slow.getAttribute('aria-pressed')!=='true')
 range.oninput=()=>{toggle(false);t=+range.value;draw()}
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=0}).observe(root)
 new ResizeObserver(draw).observe(root)
 function tick(now){
  if(visible&&playing&&tracks.length&&now-last>=49){
   if(last)t=(t+Math.min(150,now-last)*(slow.getAttribute('aria-pressed')==='true'?.01:.02))%(+range.max+1)
   last=now;draw()
  }
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
 return async (runs,poster)=>{
  const build=await three||(await import('./software.js')).software
  const look=(await model).look
  tracks=runs.map(({frames},i)=>({canvas:canvases[i],paint:build({n:30,scale:.001,look,study:true}),frames:decode(frames)}))
  range.max=tracks[0].frames.length/210-1
  t=0;draw()
  t=Math.round(20*(reduced?poster:Math.max(0,Math.min(1.3,poster-1))))
  toggle(!reduced);draw()
 }
}
const showSkill=film('skills'),showPair=film('paired')
let selected
const buttons=clips.map(([group,name,label,poster,title,note],index)=>{
 const button=document.createElement('button')
 button.textContent=label
 byId('choices').append(button)
 button.onclick=async()=>{
  selected=index
  buttons.forEach(b=>b.setAttribute('aria-pressed',b===button))
  try{
   const run=(await bundle(group))[name]
   if(index!==selected)return
   byId('skilltitle').textContent=title
   byId('insight').textContent=note
   labLink('rerun',run)
   await showSkill([run],poster)
  }catch{if(index===selected)byId('insight').textContent='Replay unavailable. Select the move again to retry or open the lab.'}
 }
 return button
})
buttons[0].click()
bundle('loaded').then(async data=>{
 const runs=[data['normal2.5'],data['front2.5']]
 labLink('standard',runs[0]);labLink('prone',runs[1])
 const realism=runs[0].s.realism
 labLink('ladder',{g:0,s:{task:'ladder',seconds:31.5,leg_speeds:true,stages:Array.from({length:8},(_,i)=>({at:1+3.8*i,command:[+(.15*(i+1)).toFixed(2),0,0],ramp:1.3})),realism}})
 labLink('shove',{g:0,s:{task:'walk',seconds:12,stages:[{at:1,command:[2.79,0,0],ramp:2.5}],pushes:[{at:6,dv:.35,direction:90}],realism}})
 labLink('nearby',{g:'g1-rise',s:{task:'recover',seconds:16,pushes:[{at:2,dv:1.8,direction:0}],others:[{kind:'person',x:1.1,y:.25,facing:180}],realism}})
 await showPair(runs,9)
}).catch(()=>byId('paired').querySelector('.legend').textContent='Replays unavailable. Open either test below.')
