'use strict';
// Case-study controls; metric values and dated milestones come from the committed research log and experiment artifacts.
(() => {
  const $=id=>document.getElementById(id);
  const arch={
    env:['Environment — the rules of the world','Start a game, expose the legal actions and advance the actual game state. Snake moves one cell; a platformer simulates movement and gravity; board games alternate turns.'],
    obs:['Observation — what the agent can see','A state vector might give ball position and velocity, while a pixel network sees current and previous images. Local windows, global layouts, route features and action history make different information available.'],
    policy:['Agent — choose the next action','A Q-network estimates values for actions; a policy-gradient model learns a distribution over moves; a search agent simulates candidate futures. A placement agent scores the resulting afterstates instead.'],
    step:['Action — feedback, not instructions','Execute the chosen action in the real environment. The next observation, reward and terminal flag feed training. The reward defines the objective; it does not prescribe a route or tell the agent which move is correct.']
  };
  const setText=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e};
  const archButtons=[...document.querySelectorAll('[data-arch]')];
  archButtons.forEach(b=>b.onclick=()=>{archButtons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));const [title,body]=arch[b.dataset.arch];$('arch-detail').replaceChildren(setText('h3',title),setText('p',body));});

  const benchmarks=[{"id":"snake","name":"Snake — learning over time","metric":"Average apples per game","max":60,"unit":"","note":"One training run (seed 7); 300 new games at each checkpoint. The full twelve-age comparison and second run remain above.","src":"gym/learned/data/snake-7.json","rows":[["Untrained",0,""],["150,000 moves",1.4,""],["280,000 moves",22,""],["450,000 moves",41.5,""],["600,000 moves",56.3,""]]},{"id":"maze","name":"Maze runner — unseen mazes","metric":"Escape rate (7×7-room mazes, bump walls)","max":100,"unit":"%","note":"Saved-network summary for one condition; not a universal ranking across maze sizes or wall modes.","src":"gym/maze/network.json","rows":[["Lookup table",3,""],["Neural network",98,""]]},{"id":"pong","name":"Pixel Ping Pong — learning algorithms","metric":"Test points won (mean of two seeds)","max":100,"unit":"%","note":"300,000 training moves per seed, seeds 7 and 11; 1,000 test episodes per reported run. Early learning speed differs from final performance.","src":"gym/pong/algorithms.json","rows":[["DQN",94.8,"94.7% / 94.9%"],["REINFORCE",87.8,"87.8% / 87.8%"],["A2C",87.75,"87.7% / 87.8%"],["PPO",88.15,"88.6% / 87.7%"]]},{"id":"invaders","name":"Invaders — agent baselines","metric":"Reported mean score","max":50,"unit":"","note":"From the saved Invaders experiment. Different score scales from the other games.","src":"gym/invaders/experiment.json","rows":[["Random",12.58,""],["Hand-written",33.13,""],["Lookup table",23.41,""],["DQN",45.1,""]]},{"id":"chase","name":"Lantern Maze — actually finishing","metric":"Mazes cleared","max":100,"unit":"%","note":"Two training runs per observation design, 200 test games per run. Local window ate 87% and routes 81%, but completion tells a different story.","src":"gym/RESEARCH.md","rows":[["Local window",0,"87% eaten"],["Route features",23,"81% eaten"]]},{"id":"blocks","name":"Brick Fall — saved afterstate network","metric":"Rows cleared per test game","max":250,"unit":"","note":"20 independent test brick sequences, each capped at 500 placed bricks. The rows are a range for one trained model, not competing algorithms.","src":"gym/blocks/network.json","rows":[["Lowest",225,""],["Mean",245.7,""],["Highest",249,""]]},{"id":"platformer","name":"Super Coin Picker — observation design","metric":"Mean distance (tiles; target 172)","max":172,"unit":"","note":"The reported original fixed course, not held-out-level generalisation. Clear rate is shown separately.","src":"gym/platformer/experiment.json","rows":[["Random presses",30.4,"0% cleared"],["Hand-written runner",46.6,"0% cleared"],["Network · partial view",139.1,"0% cleared"],["Network · full screen",171.4,"100% cleared"]]},{"id":"lead","name":"Lead for All — held-out level","metric":"Interquartile mean (IQM) progress on unseen stage","max":100,"unit":"%","note":"From the saved full/partial comparison; 10 test trials for each policy. Intervals describe these trials, not uncertainty over independent training runs.","src":"gym/lead/experiment.json","rows":[["Random presses",5.6,"95% interval 2–8.9%"],["Hand-written runner",10.2,"95% interval 6.7–18.7%"],["Network, partial view",6.9,"95% interval 6.2–11.6%"],["Network, full screen",20.7,"95% interval 13.8–23.5%"]]},{"id":"arena","name":"Rune Arena — tournament","metric":"Estimated Elo (tactics fixed at 1000)","max":1200,"unit":"","note":"45 pairings, 120 battles each on held-out team draws. Near-even pairings have roughly ±60 Elo uncertainty; LLMs were not included.","src":"gym/arena/results.json","rows":[["Tactics",1000,""],["Random",391,""],["UCT tree search",1063,""],["Regret matching",868,""],["Double DQN",819,""],["PPO",915,""],["Behaviour cloning",1001,""],["Cloned + PPO",992,""],["JEPA",882,""],["Return-conditioned policy",982,""]]}];
  function renderBenchmark(){
    const b=benchmarks.find(x=>x.id===$('bench-select').value)||benchmarks[2];
    $('bench-metric').textContent=b.metric;
    const high=Math.max(...b.rows.map(r=>r[1]));
    $('bench-chart').replaceChildren(...b.rows.map(([name,value,note])=>{
      const row=document.createElement('div');row.className='bench-row'+(value===high?' top':'');
      const label=setText('span',name);label.className='bench-name';
      const track=document.createElement('span');track.className='bench-track';track.setAttribute('aria-hidden','true');
      const bar=document.createElement('i');bar.style.width=Math.max(0,Math.min(100,value/b.max*100))+'%';track.append(bar);
      const val=setText('strong',value.toLocaleString('en-GB',{maximumFractionDigits:2})+b.unit);val.className='bench-val';if(note)val.append(setText('small',note));
      row.append(label,track,val);return row;
    }));
    $('bench-note').textContent=b.note;
    $('bench-source').href='https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/blob/main/'+b.src;
  }
  $('bench-select').onchange=renderBenchmark;renderBenchmark();

  const days=[{"day":13,"count":121,"items":[{"sha":"a9cb401d1260ab0ad16a030ffd33e7cc3bb917fc","date":"2026-12-13T02:16:25Z","title":"Add a playable Snake page with a live-learning Q-learning agent (#24)"},{"sha":"2a969415fa31041a44de98a229d09bc473c62b82","date":"2026-12-13T02:37:13Z","title":"Start the Retro RL Gym with a maze runner (#26)"},{"sha":"0989804552811feafeb60db0f16b455ab5ec02d9","date":"2026-12-13T02:45:27Z","title":"Retro RL Gym: add Pong (#27)"},{"sha":"c2323a9e3194169de00eecd5b94c4c9e2e4cfdb8","date":"2026-12-13T11:47:06Z","title":"Retro RL Gym: neural-network agents for Snake, Maze and Pong (#30)"},{"sha":"1e133262260c911244999bc1c8e7c8281b38f80e","date":"2026-12-13T13:55:09Z","title":"Lead for All: five-stage run-and-gun against a robot invasion (#34)"},{"sha":"7995457df874626da1bdb9f31f283ca4be219c5d","date":"2026-12-13T16:24:55Z","title":"Add Retro RL Gym research roadmap and notes for future agents (#51)"}]},{"day":14,"count":2,"items":[{"sha":"e615a04da6ee44788e4209aec6842f2d71e1ac46","date":"2026-12-14T10:13:06Z","title":"Search toolkit: game snapshots, Go-Explore, look-ahead planner, imitation/DAgger; Lead for All solver and hybrid look-ahead agent (#67)"}]},{"day":15,"count":0,"items":[]},{"day":16,"count":0,"items":[]},{"day":17,"count":0,"items":[]},{"day":18,"count":0,"items":[]},{"day":19,"count":88,"items":[{"sha":"0aa78bc422a5d8d497a22f1ae5ed385965911cdb","date":"2026-12-19T03:10:08Z","title":"Retro RL Gym: add Lantern Maze (maze chase) and Brick Fall (falling blocks) (#87)"},{"sha":"17dd0137cbde4e830c498fe8ab7e10b0e5affae4","date":"2026-12-19T17:52:15Z","title":"Implement experimental PPO with clipped objective and bootstrapped GAE"},{"sha":"f01dc61fef2250e7538edae2bcee61b7af6b04fe","date":"2026-12-19T22:15:16Z","title":"Add Chess and Checkers to Retro RL Gym hub"},{"sha":"9ec7f040365cd651e738bb492d62fde6edd95bff","date":"2026-12-19T23:22:58Z","title":"AlphaZero-inspired board arena: alpha.js"},{"sha":"e570b74d0a8b4a34d8ebfd5cd782a49786015bb8","date":"2026-12-19T23:29:23Z","title":"Retro RL Gym: Rainbow parts and 'Which DQN upgrades help?' on Pong and Lantern Maze (#96)"}]},{"day":20,"count":23,"items":[{"sha":"06ee2ce182586a4ca9533f7d8d93a81be7c6a9d3","date":"2026-12-20T00:43:54Z","title":"Retro RL Gym: Pong from pixels, and hunting inputs for Lantern Maze (#98)"},{"sha":"b63e1e7679ca470cb9ba23d40bebc76315dfb5cc","date":"2026-12-20T14:49:45Z","title":"Add Rune Arena: turn-based team battle journey (#101)"},{"sha":"a7c395ddb19e69cbec23e6f01cc00ac2dc577179","date":"2026-12-20T15:31:19Z","title":"Rune Arena agents: MCTS (UCT, regret matching), DDQN, PPO, behaviour cloning, JEPA world model, return-conditioned policy, LLM agents; Game Boy style command box (#103)"},{"sha":"ff855d1c7728a4fae5c1fad44db54d9d09fc9acf","date":"2026-12-20T22:38:18Z","title":"Add Ember Vale action adventure; shared Game Boy box and pixel-art renderer (#106)"}]},{"day":21,"count":151,"items":[{"sha":"3fead1dcb17b76ce679acd4a5966a21a920cfd4b","date":"2026-12-21T04:55:17Z","title":"Add playable Go prototype with captures, superko and area scoring"},{"sha":"4ae0181fe83db8928d645a91df8a6c8e5e8269f1","date":"2026-12-21T04:55:52Z","title":"Add first playable Arcane Frontiers three-lane arena"},{"sha":"19d36555e435060c61612a4dc2cc1f25a0f77c51","date":"2026-12-21T23:48:35Z","title":"Integrate final five portrait-matched champion animation atlases"}]},{"day":22,"count":30,"items":[{"sha":"b31f8ed84ce1d3646fad99555b6696e010295cb3","date":"2026-12-22T00:45:28Z","title":"Introduce selectable strategic AI commanders, approximate Monte Carlo planning, persistent online linear Q learning and live strategy telemetry"},{"sha":"7b6929983cb113f8cdc61076728345b45c3b94a1","date":"2026-12-22T00:47:39Z","title":"Implement neural Double DQN strategic commander with replay, target network and persistent weights"},{"sha":"cff5eeff77f6db34c54955460cd9a139e80e2a01","date":"2026-12-22T00:48:17Z","title":"Add PPO strategic actor critic with clipped policy objective, GAE and persistent training"},{"sha":"b53f2f7a17a0792bb47a646f757b8a6eb9dabfbb","date":"2026-12-22T01:12:00Z","title":"Add shared champion-level MAPPO-style, independent PPO and value decomposition learners with persistent training"},{"sha":"ad978b8f56cb4899c3941071882f97c5d007fde7","date":"2026-12-22T01:13:48Z","title":"Add simultaneous live AI brain panels with real activations and champion selection"}]},{"day":23,"count":1,"items":[{"sha":"050637ae52d7bd29326ba581b2252c34112ff7b3","date":"2026-12-23T15:40:16Z","title":"Bring the README files up to date (#121)"}]},{"day":24,"count":0,"items":[]},{"day":25,"count":0,"items":[]},{"day":26,"count":1,"items":[{"sha":"6caf4992d9eed624c09a587808ac342d6ba28263","date":"2026-12-26T05:27:25Z","title":"Retro RL Gym: what the agents learned (#194)"}]}];
  const dayButtons=[...document.querySelectorAll('[data-day]')];
  function renderDay(day){
    const d=days.find(x=>x.day===day);if(!d)return;
    dayButtons.forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.day===day)));
    $('commit-heading').textContent=d.day+' December — '+d.count+' commit'+(d.count===1?'':'s');
    $('commit-list').replaceChildren(...d.items.map(i=>{const li=document.createElement('li'),a=setText('a',i.title);a.href='https://github.com/PabloMartinezPancorbo/pablomartinezpancorbo.github.io/commit/'+i.sha;li.append(a);return li}));
    $('commit-empty').hidden=!!d.count;
  }
  dayButtons.forEach(b=>b.onclick=()=>renderDay(+b.dataset.day));renderDay(13);

  const probes={
    baseline:['Still frozen.','The recorded network waited in the original configuration.'],
    ceiling:['The agent unfreezes.','Removing the ceiling alone was enough to let it move again. This suggests the vertical constraint interacts with movement planning.'],
    walkway:['The agent unfreezes.','Removing the stone walkway alone also released the freeze, implicating the obstacle geometry rather than a single enemy.'],
    enemy:['Still frozen.','Removing only the beetle did not resolve the stall. The enemy alone was not a sufficient explanation.']
  };
  const probeButtons=[...document.querySelectorAll('[data-probe]')];
  probeButtons.forEach(b=>b.onclick=()=>{
    const k=b.dataset.probe;probeButtons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    $('probe-scene').dataset.probe=k;
    const [title,body]=probes[k];$('probe-result').replaceChildren(setText('strong',title),setText('p',body));
  });

  // Real neuron activations from the network already making the displayed Snake decision.
  // Show fixed representative neurons and the strongest edges between those neurons.
  // No random/fabricated values and no extra training. Brightness is an activation display scale.
  // A cartridge can jump straight to its matching, independently scaled benchmark.
  [...document.querySelectorAll('[data-benchmark]')].forEach(a=>a.addEventListener('click',()=>{
    if(benchmarks.some(b=>b.id===a.dataset.benchmark)){
      $('bench-select').value=a.dataset.benchmark;renderBenchmark();
    }
  }));
  const canvas=$('brain-canvas'), c=canvas.getContext('2d'), qcells=[...document.querySelectorAll('[data-q]')];
  const viewButtons=[...document.querySelectorAll('[data-brain-view]')], angle=$('brain-angle'), angleValue=$('brain-angle-value');
  let view='3d', lastPlayer=null;
  const sample=n=>Array.from({length:Math.min(n,14)},(_,i)=>Math.round(i*(n-1)/Math.max(1,Math.min(n,14)-1)));
  function project(x,y,z,w,h){
    const yaw=Number(angle.value)*Math.PI/180, pitch=7*Math.PI/180;
    const rx=x*Math.cos(yaw)-z*Math.sin(yaw), rz=x*Math.sin(yaw)+z*Math.cos(yaw);
    const ry=y*Math.cos(pitch)-rz*Math.sin(pitch), depth=y*Math.sin(pitch)+rz*Math.cos(pitch);
    const scale=950/(950-depth);
    return {x:w/2+rx*scale,y:h/2+ry*scale,z:depth,scale};
  }
  function drawBrain(p){
    lastPlayer=p;
    const acts=p.net.lastActs, sizes=p.net.sizes, W=p.net.W;
    const w=canvas.width,h=canvas.height;
    c.clearRect(0,0,w,h);c.fillStyle='#102622';c.fillRect(0,0,w,h);
    if(!acts||!W||!p.q){$('brain-state').textContent='Waiting for first decision';qcells.forEach(cell=>{cell.textContent='—';cell.parentNode.classList.remove('on')});return;}
    const indexes=sizes.map(sample), mags=acts.map(a=>Math.max(1e-8,...Array.from(a,x=>Math.abs(x))));
    const layerX=l=>w*.76*(l/Math.max(1,sizes.length-1)-.5);
    const coords=indexes.map((is,l)=>is.map((i,j)=>{
      if(view==='flat')return {i,x:w/2+layerX(l),y:24+(h-48)*j/Math.max(1,is.length-1),a:acts[l][i],z:0,scale:1};
      const cols=is.length>4?2:1, rows=Math.ceil(is.length/cols);
      const y=rows>1?h*.46*(Math.floor(j/cols)/(rows-1)-.5):0;
      const z=cols===1?0:(j%cols===0?-49:49);
      return {i,a:acts[l][i],...project(layerX(l),y,z,w,h)};
    }));
    if(view==='3d'){
      // Layer planes are visual guides, not part of the mathematical network.
      for(let l=0;l<coords.length;l++){
        const corners=[[-h*.28,-60],[-h*.28,60],[h*.28,60],[h*.28,-60]].map(([y,z])=>project(layerX(l),y,z,w,h));
        c.beginPath();c.moveTo(corners[0].x,corners[0].y);
        corners.slice(1).forEach(n=>c.lineTo(n.x,n.y));c.closePath();
        c.fillStyle=l===coords.length-1?'#35403555':'#233e3655';c.fill();
        c.strokeStyle=l===coords.length-1?'#a6bd6577':'#6aa68b66';c.lineWidth=1;c.stroke();
      }
    }
    const edges=[];
    for(let l=0;l<coords.length-1;l++){
      let weightMax=1e-8;
      for(const src of coords[l])for(const dst of coords[l+1])weightMax=Math.max(weightMax,Math.abs(W[l][src.i*sizes[l+1]+dst.i]));
      for(const dst of coords[l+1]){
        const sources=coords[l].map(src=>({src,weight:W[l][src.i*sizes[l+1]+dst.i]})).sort((a,b)=>Math.abs(b.weight)-Math.abs(a.weight)).slice(0,4);
        for(const {src,weight} of sources){
          const signal=Math.min(1,Math.abs(src.a)/mags[l]), strength=Math.abs(weight)/weightMax;
          edges.push({src,dst,weight,signal,strength,z:(src.z+dst.z)/2});
        }
      }
    }
    edges.sort((a,b)=>a.z-b.z).forEach(({src,dst,weight,signal,strength})=>{
      c.globalAlpha=.10+.65*signal*strength;c.strokeStyle=weight>=0?'#84e4a6':'#f4a27c';c.lineWidth=.6+1.6*strength;
      c.beginPath();c.moveTo(src.x,src.y);c.lineTo(dst.x,dst.y);c.stroke();
    });
    c.globalAlpha=1;
    coords.flatMap((nodes,l)=>nodes.map(n=>({...n,l}))).sort((a,b)=>a.z-b.z).forEach(n=>{
      const strength=Math.min(1,Math.abs(n.a)/mags[n.l]), r=n.scale;
      c.fillStyle='#203e35';c.beginPath();c.arc(n.x,n.y,6*r,0,Math.PI*2);c.fill();
      c.globalAlpha=.16+.84*strength;c.fillStyle=n.a<0?'#ffb187':'#91e8aa';c.beginPath();c.arc(n.x,n.y,(2+4*strength)*r,0,Math.PI*2);c.fill();c.globalAlpha=1;
      if(n.l===coords.length-1&&n.i===p.a){c.strokeStyle='#ffe45c';c.lineWidth=2;c.beginPath();c.arc(n.x,n.y,9*r,0,Math.PI*2);c.stroke();}
    });
    const names=['UP','DOWN','LEFT','RIGHT'];
    $('brain-state').textContent='Last decision: '+names[p.a];
    qcells.forEach((cell,i)=>{cell.textContent=Number(p.q[i]).toFixed(3);cell.parentNode.classList.toggle('on',i===p.a)});
  }
  viewButtons.forEach(b=>b.addEventListener('click',()=>{
    view=b.dataset.brainView;
    viewButtons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    angle.disabled=view==='flat';
    if(lastPlayer)drawBrain(lastPlayer);
  }));
  angle.addEventListener('input',()=>{
    angleValue.textContent=angle.value+'°';
    if(lastPlayer&&view==='3d')drawBrain(lastPlayer);
  });
  let controller=null;
  $('brain-pause').onclick=()=>{if(controller){controller.on=!controller.on;controller.say?.();window.StoryBrain.sync();}};
  window.StoryBrain={draw:drawBrain,bind:clock=>{controller=clock;window.StoryBrain.sync()},sync:()=>{if(controller)$('brain-pause').textContent=controller.on?'Pause checkpoint':'Play checkpoint'}};
})();
