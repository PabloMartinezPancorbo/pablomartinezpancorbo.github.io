const get=async url=>{
  const res=await fetch(url)
  if(!res.ok)throw Error(url)
  return res
}
const json=async url=>(await get(url)).json()
const decode=(s,type=Int16Array)=>new type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
const fleet=document.querySelector('#fleet'),hands=document.querySelector('#hands')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const three=import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js').then(T=>{
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.001,60)
  cam.up.set(0,0,1)
  const lamp=new T.DirectionalLight(0xfff8ee,3),rim=new T.DirectionalLight(0x9adcff,4)
  lamp.position.set(4,-4,7)
  rim.position.set(-2,3,3)
  const grid=new T.GridHelper(18,90,0x405660,0x364750)
  grid.rotation.x=Math.PI/2
  scene.add(lamp,rim,grid,new T.HemisphereLight(0xffffff,0x809abb,1.9))
  const meshes=new WeakMap()
  function mesh(p){
    if(!meshes.has(p)){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(p.p),x=>x*p.scale),3))
      g.setAttribute('normal',new T.BufferAttribute(decode(p.m,Int8Array),3,true))
      g.setIndex(new T.BufferAttribute(decode(p.i,p.wide?Uint32Array:Uint16Array),1))
      const color=new T.Color().setRGB(...p.rgba.slice(0,3),T.SRGBColorSpace)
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
      const dist=span*(item.rolling?2.38:1.98)*Math.max(1,(hand||dog?1.12:.68)*h/w)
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
      root.querySelector('a').href='../live/'+(item?'#'+btoa(JSON.stringify({r:item.id})).replace(/=+$/,''):'')
    }
    draw()
  }
  function draw(){
    const sec=t/100,rolling=items[0]?.rolling
    clock.textContent=(hand?'':rolling?(sec<1?'Stand · ':sec<1.1?'Push · ':'Recovery trial · '):(sec<1.5?'Forward':sec<2.65?'Turn':sec<2.75?'Push':sec<3?'Turn':sec<4?'Sidestep':'Reverse')+' · ')+sec.toFixed(2)+' s'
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
      if(paint)paint(ctx,v,w,h,angle)
      else{
        const size=Math.min(w,h)*.66/item.extent
        ctx.fillStyle='#caff77'
        for(let i=0;i<n;i++){
          const x=w/2+size*(v[7*i]-v[0]),y=h*.56-size*(v[7*i+2]-v[2])
          ctx.beginPath();ctx.arc(x,y,Math.max(2,w*.017),0,7);ctx.fill()
        }
      }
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
    const build=await three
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
    if(!build)info.textContent+=' Joint positions shown because 3D rendering is unavailable.'
  }
}
async function walkers(){
  const show=panel(fleet)
  const [index,runs,rolls]=await Promise.all([json('../live/index.json'),json('motion.json'),json('rolls.json')])
  const list=await Promise.all(index.robots.filter(r=>runs[r.name]).map(async r=>{
    const model=await json('../live/robots/'+r.name+'.json'),run=runs[r.name]
    return {name:r.name==='anymal-c'?'ANYmal C':r.name==='berkeley'?'Berkeley':r.title.split(' ').at(-1),title:r.title,id:r.name,policy:index.minds[r.minds[0]],n:model.bodies.length-1,look:model.look,dog:r.kind==='quadruped',scale:.001,poses:decode(run.poses),dt:run.dt}
  }))
  await show(list)
  const modes=[...document.querySelectorAll('#modes button')]

  const dogs=list.filter(r=>rolls[r.id]).map(r=>({...r,rolling:true,policy:r.policy+' + '+r.name+' recovery',poses:decode(rolls[r.id].poses),dt:rolls[r.id].dt}))
  modes.forEach((button,i)=>button.onclick=async()=>{
    modes.forEach(b=>b.setAttribute('aria-pressed',b===button))
    document.querySelector('#walknote').hidden=!!i
    document.querySelector('#rollnote').hidden=!i
    const jumps=fleet.querySelectorAll('[data-t]')
    const marks=i?[[60,'Stand'],[106,'High push'],[160,'Roll'],[265,'Recovery'],[510,'Settle']]:[[75,'Forward'],[212,'Turn'],[270,'Side push'],[355,'Sidestep'],[460,'Reverse']]
    jumps.forEach((b,j)=>{b.dataset.t=marks[j][0];b.textContent=marks[j][1]})
    await show(i?dogs:list)
  })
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
walkers().catch(()=>fleet.querySelector('.info').textContent='Unable to load the fleet. Open the live lab to choose a robot.')
const observer=new IntersectionObserver(([e])=>{
  if(e.isIntersecting){observer.disconnect();grips().catch(()=>hands.querySelector('.info').textContent='Open the hand experiments below for the full recordings.')}
},{rootMargin:'500px'})
observer.observe(hands)
