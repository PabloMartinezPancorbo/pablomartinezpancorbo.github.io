'use strict';
// Portfolio gallery. Reuses existing environments, game art and frozen checkpoints;
// never trains a model or uses an evaluation level to choose weights.
(() => {
  const phases = {"All games":"Explore all environments. These are overlapping game challenges, not mutually exclusive agent architectures. Select any cabinet to inspect the rules, agents and takeaway.","Spatial navigation":"Can an agent navigate unfamiliar spaces, avoid obstacles and survive with only a handful of actions?","Real-time control":"Moving targets and enemies make perception, timing and rapid decisions matter.","Combinatorial optimisation":"Can an agent evaluate the consequences of candidate placements before choosing one?","Physics & exploration":"Physics, movement, equipment and changing objectives test whether a policy can transfer between environments.","Adversarial strategy":"Legal moves and outcomes depend on an opponent. Search, anticipation and self-play become valuable.","Multi-agent coordination":"Several agents act in the same world. Individual decisions need to serve collective objectives."};
  const cards = [...document.querySelectorAll('.cabinet')];
  const details = [...document.querySelectorAll('.cartridge')];
  const phaseButtons = [...document.querySelectorAll('[data-phase]')];
  const pause = document.getElementById('arcade-pause');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let running = !reduced.matches, selected = 'snake';
  let phase = 'All games';
  const updatePause = () => { pause.textContent = running ? 'Pause demos' : 'Play demos'; pause.setAttribute('aria-pressed', String(!running)); };
  updatePause();
  pause.addEventListener('click', () => { running = !running; updatePause(); });
  function select(id, scroll = false) {
    selected = id;
    cards.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.game === id)));
    details.forEach(d => { d.hidden = d.id !== 'cartridge-' + id; });
    if (scroll && innerWidth <= 640) document.getElementById('cartridge-reader').scrollIntoView({behavior: reduced.matches ? 'auto' : 'smooth', block:'start'});
  }
  cards.forEach(c => c.addEventListener('click', () => select(c.dataset.game, true)));
  // A hub link selects the relevant experiment before the fragment scrolls.
  function openJourney() {
    const requested = new URLSearchParams(location.search).get('game');
    if (!cards.some(c => c.dataset.game === requested)) return;
    if (phase !== 'All games') phaseButtons.find(b => b.dataset.phase === 'All games')?.click();
    select(requested);
  }
  openJourney();
  window.addEventListener('popstate', openJourney);
  phaseButtons.forEach(b => b.addEventListener('click', () => {
    phase = b.dataset.phase;
    phaseButtons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    document.getElementById('phase-description').textContent = phases[phase];
    cards.forEach(c => { c.hidden = phase !== 'All games' && c.dataset.group !== phase; });
    if (cards.find(c => c.dataset.game === selected)?.hidden) select(cards.find(c => !c.hidden).dataset.game);
  }));
  const json = async path => { const r = await fetch(path); if (!r.ok) throw Error(path); return r.json(); };
  const bin = async path => { const r = await fetch(path); if (!r.ok) throw Error(path); return r.arrayBuffer(); };
  const loadNet = async path => NN.MLP.fromJSON((await json(path)).net);
  const demos = [];
  let ready = 0, seen = false;
  const extended = new Map();
  const updateStatus = () => {status.textContent=(ready+[...extended.values()].filter(x=>x.ready).length)+' live / 14 games';};
  const status = document.getElementById('demo-status');
  new IntersectionObserver(entries => { seen = entries[0].isIntersecting; }, {rootMargin:'100px'}).observe(document.getElementById('cabinet-grid'));
  function mount(id, w, h, make, interval) {
    const canvas = document.getElementById('demo-' + id);
    Promise.resolve().then(make).then(player => {
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      player.draw(ctx);
      canvas.hidden = false;
      canvas.parentNode.querySelector('svg').setAttribute('hidden', '');
      const label = document.querySelector('[data-demo="' + id + '"]');
      label.textContent = 'Live'; label.classList.add('is-live');
      demos.push({player, ctx, card: canvas.closest('.cabinet'), interval, last:0});
      ready++; updateStatus();
    }).catch(err => console.warn('Arcade demo unavailable: ' + id, err));
  }
  function loop(t) {
    if (running && seen && !document.hidden) for (const d of demos) {
      if (d.card.hidden || t - d.last < d.interval) continue;
      d.last = t;
      try { d.player.tick(); d.player.draw(d.ctx); }
      catch (err) { console.warn('Arcade demo stopped', err); d.interval = Infinity; d.ctx.canvas.hidden=true; d.card.querySelector('svg').removeAttribute('hidden'); const label=d.card.querySelector('.demo-label'); label.textContent='Preview';label.classList.remove('is-live'); ready--; updateStatus(); }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // The other eight cabinets run the actual game pages in spectator-only mode.
  // Mount only visible tiles; pause on scroll, filtering, background tabs or the master toggle.
  const extendedIds=['platformer','lead','vale','arena','checkers','chess','go','arcane'];
  const sendState=e=>{
    if(e.frame?.contentWindow)e.frame.contentWindow.postMessage({type:'gym-cabinet-state',active:running&&e.visible&&!e.card.hidden&&!document.hidden},location.origin);
  };
  function updateExtended(e){
    const active=running&&e.visible&&!e.card.hidden&&!document.hidden;
    if(active&&!e.frame&&!e.failed){
      const frame=document.createElement('iframe');
      frame.className='cabinet-live-frame';frame.title=e.card.querySelector('.cabinet-name').textContent+' actual gameplay';
      frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.inert=true;
      frame.setAttribute('allow',"autoplay 'none'");
      const resize=()=>{const screen=e.card.querySelector('.cabinet-screen');frame.style.transform='scale('+screen.clientWidth/480+','+screen.clientHeight/270+')';};
      e.resize=new ResizeObserver(resize);e.resize.observe(e.card.querySelector('.cabinet-screen'));
      frame.addEventListener('load',()=>{resize();sendState(e);});
      frame.src='../'+e.id+'/?cabinet=1';
      e.frame=frame;e.card.querySelector('.cabinet-screen').append(frame);e.label.textContent='Loading…';
    }
    sendState(e);
  }
  const visibleObserver=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const e=extended.get(entry.target.dataset.game);if(!e)continue;
      e.visible=entry.isIntersecting;updateExtended(e);
    }
  },{rootMargin:'70px',threshold:.08});
  for(const id of extendedIds){
    const card=cards.find(c=>c.dataset.game===id),label=card.querySelector('.demo-label');
    const e={id,card,label,visible:false,ready:false,frame:null,failed:false};
    extended.set(id,e);visibleObserver.observe(card);
  }
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin)return;
    const e=extended.get(event.data?.game);
    if(!e||event.source!==e.frame?.contentWindow)return;
    if(event.data.type==='gym-cabinet-ready'){
      e.ready=true;e.frame.classList.add('is-ready');
      e.card.querySelector('svg').setAttribute('hidden','');
      e.label.textContent='Live';e.label.title=event.data.policy;e.label.classList.add('is-live');
      updateStatus();sendState(e);
    }else if(event.data.type==='gym-cabinet-error'){
      e.failed=true;e.ready=false;e.resize?.disconnect();e.frame.remove();e.frame=null;
      e.label.textContent='Unavailable';e.label.title='Actual game preview could not load; open game to play';
      updateStatus();
    }
  });
  const syncExtended=()=>extended.forEach(updateExtended);
  pause.addEventListener('click',syncExtended);
  phaseButtons.forEach(b=>b.addEventListener('click',syncExtended));
  document.addEventListener('visibilitychange',syncExtended);

  mount('snake', 240, 240, async () => {
    const [meta, buf] = await Promise.all([json('data/snake-7.json'), bin('data/snake.bin')]);
    const nets = GymPack.unpack(buf, () => new NN.MLP(meta.sizes));
    return new AgentWall.Player(nets[nets.length - 1], {
      make: () => new Snake.SnakeEnv(Math.random, true),
      actions: ['UP','DOWN','LEFT','RIGHT'], features: (e,f) => e.features(f),
      draw: (c,e) => GymArt.snake(c,e.game,Snake.SIZE)
    });
  },85);
  mount('maze', 180, 180, async () => new AgentWall.Player(await loadNet('../maze/network.json'), {
    make: () => new Maze.NetMazeEnv(Maze.generate(7,7,Math.random),'bump'),
    actions: Maze.ACTIONS, features: (e,f) => e.features(f),
    draw: (c,e) => { GymArt.mazeFloor(c,e.maze); GymArt.mazeWalls(c,e.maze); GymArt.mazeActors(c,e.maze,e.pos); }
  }),105);
  mount('pong', 240, 160, async () => new AgentWall.Player(await loadNet('../pong/network.json'), {
    make: () => new Pong.PongEnv(), actions: Pong.ACTIONS, features:(e,f)=>e.features(f),
    draw:(c,e)=>GymArt.pong(c,Pong.W,Pong.H,Pong.PADDLE,e.left,e.right,e.ball.x,e.ball.y)
  }),65);
  mount('invaders', 204, 180, async () => new AgentWall.Player(await loadNet('../invaders/trained.json'), {
    make: () => new Invaders.InvadersEnv(), actions: Invaders.ACTIONS, features: (e,f)=>e.features(f),
    draw:(c,e)=>GymArt.invaders(c,e,Invaders.W,Invaders.H)
  }),85);
  mount('chase', 228, 204, async () => new AgentWall.Player(await loadNet('../chase/network.json'), {
    make: () => new Chase.ChaseEnv({sense:'routesMove'}), actions: Chase.ACTIONS, features:(e,f)=>e.features(f),
    draw:(c,e)=>{
      const s=12;
      c.fillStyle='#101e34';c.fillRect(0,0,c.canvas.width,c.canvas.height);
      for(let y=0;y<Chase.H;y++) for(let x=0;x<Chase.W;x++) {
        const i=y*Chase.W+x;
        if(e.wall(x,y)){c.fillStyle='#435b86';c.fillRect(x*s,y*s,s,s);c.fillStyle='#243952';c.fillRect(x*s+2,y*s+2,s-4,s-4);}
        else if(e.food[i]){c.fillStyle=e.food[i]===2?'#addfef':'#edd994';const r=e.food[i]===2?6:2;c.fillRect(x*s+(s-r)/2,y*s+(s-r)/2,r,r);}
      }
      e.wisps.forEach((g,i)=>{c.fillStyle=g.pale?'#85bde9':['#e981a8','#80c4e2','#d7a46b'][i];c.fillRect(g.x*s+2,g.y*s+2,8,8);c.fillStyle='#fff6dc';c.fillRect(g.x*s+3,g.y*s+4,2,2);c.fillRect(g.x*s+7,g.y*s+4,2,2);});
      c.fillStyle='#ffe45c';c.fillRect(e.hero.x*s+2,e.hero.y*s+2,8,8);c.fillStyle='#f6f4d5';c.fillRect(e.hero.x*s+4,e.hero.y*s+3,3,3);
    }
  }),100);
  mount('blocks', 240, 192, async () => {
    const saved=await json('../blocks/network.json'), net=NN.MLP.fromJSON(saved.net), discount=saved.options.discount;
    let e=new Blocks.BlocksEnv(), reset=false;
    const colors=['#182a39','#74cce2','#f5dc76','#b885d3','#94d47a','#d9747d','#709ede','#e89d59'];
    return {
      tick(){
        if(reset){e=new Blocks.BlocksEnv();reset=false;return;}
        const options=e.afterstates();
        if(!options.length){reset=true;return;}
        let best=options[0], value=-Infinity;
        for(const o of options){const v=o.reward+(o.done?0:discount*net.forward(o.features)[0]);if(v>value){value=v;best=o;}}
        reset=e.step(best.action).done;
      },
      draw(c){
        c.fillStyle='#101d2a';c.fillRect(0,0,240,192);
        c.fillStyle='#263b50';c.fillRect(16,0,98,192);
        for(let y=0;y<Blocks.H;y++) for(let x=0;x<Blocks.W;x++){
          const v=e.board[y*Blocks.W+x];c.fillStyle=colors[v];c.fillRect(17+x*12,y*12,11,11);
          if(v){c.fillStyle='#ffffff55';c.fillRect(18+x*12,y*12+1,9,2);}
        }
        c.fillStyle='#b9de83';c.font='12px monospace';c.fillText('LINES',132,22);
        c.fillStyle='#f4f5d8';c.font='24px monospace';c.fillText(String(e.lines),132,49);
        c.fillStyle='#b9de83';c.font='12px monospace';c.fillText('NEXT',132,84);
        c.fillStyle=colors[Blocks.NAMES.indexOf(e.next)+1];
        for(const [x,y] of Blocks.TURNS[e.next][0].cells)c.fillRect(132+x*12,95+y*12,11,11);
      }
    };
  },240);
})();
