// Ember Vale hero agent: reads the game state and presses buttons like a player would, choosing its weapon
// for each threat. Explicit behaviour states, so you can watch what it decides and why.
//   const a = ValeAgent.create();  g.input = a.act(g);  a.thought → {state, weapon, target, why}
// States: block (shield toward an incoming shot) · helicopter (charge and release a spin) · shoot (bow)
//         flank (get behind a shielded knight) · bomb (place and back off) · strike (sword) · collect · wait
(function (root) {
  const isNode = typeof module === 'object' && module.exports;
  const FACE = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
  const cx = e => e.x + e.w / 2, cy = e => e.y + e.h / 2;
  const faceOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));

  // Distinct deterministic policies, sharing the same combat controls.
  const PROFILES = {
    balanced:{name:'Balanced tactics',description:'Balances combat, healing, supplies and treasure.',heart:76,gem:38,ammo:46,radius:100,healAt:.55},
    survival:{name:'Survival-first tactics',description:'Prioritises recovery, safer routes and spare ammunition.',heart:115,gem:24,ammo:65,radius:88,healAt:.8},
    treasure:{name:'Treasure-seeker tactics',description:'Makes longer detours for diamonds and equipment while protecting critical health.',heart:85,gem:75,ammo:48,radius:144,healAt:.5}
  };
  function pickup(g, profile=PROFILES.balanced) {
    const st=g.state,P=st.player,px=cx(P),py=cy(P),T=g.T;
    const items=st.ents.filter(e=>e.k==='pickup'&&!e.dead && (e.item!=='heart'||P.hp<P.maxHp));
    if(!items.length)return null;
    const foes=st.ents.filter(e=>e.enemy&&!e.dead);
    const danger=(x,y)=>foes.reduce((d,e)=>Math.min(d,Math.hypot(cx(e)-x,cy(e)-y)),Infinity);
    const dangerHere=danger(px,py), sx=Math.floor(px/T),sy=Math.floor(py/T), key=(x,y)=>x+','+y;
    const q=[[sx,sy]],visited=new Map([[key(sx,sy),{len:0,first:null}]]);
    for(let i=0;i<q.length;i++){
      const [x,y]=q[i],v=visited.get(key(x,y));
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=x+dx,ny=y+dy,k=key(nx,ny);
        if(nx<0||nx>=15||ny<0||ny>=10||visited.has(k))continue;
        const ch=g.tile(nx,ny);
        if(g.WALK_SOLID.includes(ch)||'pugK'.includes(ch)||st.ents.some(e=>e.block&&Math.floor(cx(e)/T)===nx&&Math.floor(cy(e)/T)===ny))continue;
        visited.set(k,{len:v.len+1,first:v.first||[nx,ny]});q.push([nx,ny]);
      }
    }
    let best=null;
    for(const e of items){
      const ex=cx(e),ey=cy(e),v=visited.get(key(Math.floor(ex/T),Math.floor(ey/T)));
      if(!v)continue;
      const d=v.len*T+Math.hypot(ex-px,ey-py)*.2,critical=e.item==='heart'&&P.hp<=P.maxHp/2;
      if(foes.length&&d>profile.radius)continue;
      if(e.life!==undefined&&e.life!==Infinity&&e.life<d*.7)continue;
      let value=0,why='';
      if(e.item==='heart'&&P.hp<P.maxHp){value=profile.heart+(critical?75:0);why='recover missing health';}
      if(e.item==='rupee'||e.item==='rupee5'){value=profile.gem+(e.item==='rupee5'?24:0);why='collect diamonds for supplies and upgrades';}
      if(e.item==='axe'&&!P.items.axe){value=100;why='recover reusable throwing axe';}
      if(e.item==='arrows'&&P.items.bow&&P.arrows<35){value=profile.ammo+(P.arrows<6?24:0);why='replenish arrows';}
      if(e.item==='bombsP'&&P.items.bombs&&P.bombs<12){value=profile.ammo+(P.bombs<3?30:0);why='replenish bombs';}
      if(!value)continue;
      const [tx,ty]=v.first?[v.first[0]*T+T/2,v.first[1]*T+T/2]:[ex,ey];
      const nextDanger=danger(tx,ty),goalDanger=danger(ex,ey);
      if(dangerHere<22&&(!critical||nextDanger<dangerHere-3))continue;
      if(goalDanger<18&&(!critical||d>38))continue;
      const score=value-d*.48-(Math.max(0,35-goalDanger)*1.5);
      if((!best||score>best.score)&&(score>0||!foes.length)){best={entity:e,score,why,dx:Math.abs(tx-px)>1?Math.sign(tx-px):0,dy:Math.abs(ty-py)>1?Math.sign(ty-py):0};}
    }
    return best;
  }
  function create(profileId='balanced') {
    const profile=PROFILES[profileId]||PROFILES.balanced;
    const a = {thought: {state: 'wait', weapon: 'sword', target: null, why: ''}, held: {}, bombT: 0, stuck: 0, last: null};
    // a button press is a change from released to pressed, so presses alternate
    function press(k, inp) { if (!a.held[k]) { inp[k] = true; } a.held[k] = !!inp[k]; }
    function release(k) { a.held[k] = false; }
    // turn to face a direction: one small step that way (facing follows movement unless locked)
    const turn = (inp, face) => { const [fx, fy] = FACE[face]; inp.dx = fx * 0.3; inp.dy = fy * 0.3; };

    // wrap the decision with a detour: if I push but don't move, sidestep round whatever is in the way
    a.act = function (g) {
      const P = g.state.player, inp = decide(g);
      const moved = a.lastPos ? Math.hypot(P.x - a.lastPos.x, P.y - a.lastPos.y) : 1;
      a.lastPos = {x: P.x, y: P.y};
      if(a.thought.state==='collect'||g.state.ents.some(e=>e.k==='riftmaw'&&!e.dead))a.detour=null;
      if (a.detour && a.detour.t > 0) { a.detour.t--; inp.dx = a.detour.dx; inp.dy = a.detour.dy; inp.shield = false; a.thought.why += ' (going round an obstacle)'; return inp; }
      const wants = Math.hypot(inp.dx, inp.dy) > 0.5 && P.sword.st === 'idle' && !inp.shield;
      a.stuck = wants && moved < 0.1 ? a.stuck + 1 : 0;
      if (a.stuck > 6) { a.side = -(a.side || 1); a.detour = {dx: -Math.sign(inp.dy) * a.side || a.side, dy: Math.sign(inp.dx) * a.side || 0, t: 22}; a.stuck = 0; }
      return inp;
    };
    function decide(g) {
      const st = g.state, P = st.player, s = P.sword, inp = {dx: 0, dy: 0, attack: false, shield: false, use: false, next: false};
      const think = (state, weapon, target, why) => { a.thought = {state, weapon, target: target ? (target.item || (target.k==='riftmaw'?'Riftmaw':target.k)) : null, why}; };
      if (st.msg) { press('attack', inp); return inp; }
      const px = cx(P), py = cy(P);
      // A also interacts with signs/NPCs/chests. Move away before attempting combat.
      const threat=st.ents.find(e=>e.enemy&&!e.dead&&Math.hypot(cx(e)-px,cy(e)-py)<48);
      if(threat&&s.st==='idle'){
        const [fx,fy]=FACE[P.face];
        const blocker=st.ents.find(e=>['sign','npc','heir','chest'].includes(e.k)&&!(e.k==='chest'&&e.open)&&Math.abs(cx(e)-(px+fx*11))<16&&Math.abs(cy(e)-(py+fy*11))<16);
        if(blocker){
          const options=[[fy,-fx],[-fy,fx],[-fx,-fy]].filter(([dx,dy])=>!(g.WALK_SOLID+'p').includes(g.tile(Math.floor((px+dx*14)/g.T),Math.floor((py+dy*14)/g.T)))&&!st.ents.some(e=>['sign','npc','heir','chest'].includes(e.k)&&Math.hypot(cx(e)-px-dx*16,cy(e)-py-dy*16)<14));
          const [dx,dy]=options.sort((a,b)=>Math.hypot(px+b[0]*16-cx(threat),py+b[1]*16-cy(threat))-Math.hypot(px+a[0]*16-cx(threat),py+a[1]*16-cy(threat)))[0]||[-fx,-fy];
          inp.dx=dx;inp.dy=dy;inp.shield=true;release('attack');think('reposition','shield',threat,'avoid interaction trap near sign or NPC before attacking');return inp;
        }
      }

      const foes = st.ents.filter(e => e.enemy && !e.dead), dist = e => Math.hypot(cx(e) - px, cy(e) - py);
      foes.sort((x, y) => dist(x) - dist(y));
      // incoming shots: close, heading my way, and on course to hit
      const shots = st.ents.filter(e => (e.k === 'arrow' && !e.mine) || e.k === 'rock'||e.k==='fireball').map(e => {
        const rx = px - cx(e), ry = py - cy(e), sp = Math.hypot(e.vx, e.vy) || 1, along = (rx * e.vx + ry * e.vy) / sp, side = Math.abs(rx * e.vy - ry * e.vx) / sp;
        return {e, along, side};
      }).filter(o => o.along > -4 && o.along < 70 && o.side < 11).sort((x, y) => x.along - y.along);

      // keep a spin going once started; release a full charge when foes or shots are close
      if (s.st === 'spin' || s.st === 'windup' || s.st === 'swing' || s.st === 'recover') {
        if (s.st === 'swing' && a.charging) inp.attack = true, a.held.attack = true;
        const t = foes[0]; if (t && s.st === 'spin') { inp.dx = Math.sign(cx(t) - px) * 0.6; inp.dy = Math.sign(cy(t) - py) * 0.6; }
        return inp;
      }
      if (s.st === 'charge') {
        const near = foes.filter(e => dist(e) < 30).length, shotNear = shots.length && shots[0].along < 30;
        if (s.charge >= 36 && (near || shotNear)) { release('attack'); a.charging = false; think('helicopter', 'spin', foes[0], shotNear ? 'release the spin: it breaks the incoming shot' : `release the spin on ${near} foe${near > 1 ? 's' : ''}`); return inp; }
        if (s.charge > 160) { release('attack'); a.charging = false; return inp; }
        inp.attack = true; a.held.attack = true;
        const t = foes[0]; if (t) { const d=dist(t); const k=t.k==='knight'; if(k){inp.shield=true;const dir=d<25&&s.charge<36?-1:d>29?1:0;inp.dx=Math.sign(cx(t)-px)*dir;inp.dy=Math.sign(cy(t)-py)*dir;}else{inp.dx=Math.sign(cx(t)-px);inp.dy=Math.sign(cy(t)-py);} }
        think('helicopter', 'spin', t, s.charge >= 36 ? 'charged: closing in to spin' : 'charging the spin');
        return inp;
      }
      // 1. a shot is coming: if a spin would be quicker than turning the shield, still block (spin needs a charge)
      if (shots.length && shots[0].along < 46) {
        const o=shots[0],want=faceOf(cx(o.e)-o.e.vx*6-px,cy(o.e)-o.e.vy*6-py);
        if (P.face !== want) { turn(inp, want); think('block', 'shield', o.e, 'turning the shield toward the shot'); return inp; }
        inp.shield = true; think('block', 'shield', o.e, 'shield up: the shot is coming at my face'); return inp;
      }
      // my own lit bomb nearby: get out of the blast first
      const lit = st.ents.find(e => e.k === 'bomb' && e.fuse < 70 && Math.hypot(cx(e) - px, cy(e) - py) < 40);
      if (lit) { inp.dx = -Math.sign(cx(lit) - px) || 1; inp.dy = -Math.sign(cy(lit) - py); think('bomb', 'bombs', null, 'clear of my own bomb'); return inp; }
      // the Warden is about to wake from its stun and slam: back off before the rocks fly
      const wd = foes.find(e => e.k === 'warden');
      if (wd && wd.st === 'stunned' && wd.t > (wd.hp <= 8 ? 100 : 130) - 22 && dist(wd) < 50) { inp.dx = -Math.sign(cx(wd) - px); inp.dy = -Math.sign(cy(wd) - py); think('dodge', 'none', wd, 'it is waking up: backing off before the slam'); return inp; }
      const rift=foes.find(e=>e.k==='riftmaw');
      // Prioritise the final boss's visible attack tell over incidental diamonds.
      const loot=rift&&!['wake','recover'].includes(rift.st)?null:pickup(g,profile);
      if(loot){inp.dx=loot.dx;inp.dy=loot.dy;think('collect','none',loot.entity,loot.why);return inp;}
      const t = foes[0];
      if (!t) { think('wait', 'none', null, 'no foes: waiting for the next wave'); a.charging = false; return inp; }
      const d = dist(t), dx = cx(t) - px, dy = cy(t) - py, aligned = Math.min(Math.abs(dx), Math.abs(dy)) < 7, toward = faceOf(dx, dy);
      if(t.k==='riftmaw'){
        // Prefer the side of the fire fan and keep away from the exit stairs.
        const free=(mx,my)=>{
          // Do not sidestep *through* its contact hitbox while the beast is awake.
          const bx=px+mx*9,by=py+my*9;
          if((t.st==='stalk'||t.st==='rush')&&Math.abs(bx-cx(t))<t.w/2+7&&Math.abs(by-cy(t))<t.h/2+7&&Math.hypot(bx-cx(t),by-cy(t))<=d+1)return false;
          return [[-5,-5],[-5,5],[5,-5],[5,5]].every(([ox,oy])=>{
          const x=Math.floor((px+mx*9+ox)/g.T),y=Math.floor((py+my*9+oy)/g.T);
          if(x<0||y<0||x>=15||y>=10)return false;
          return !g.WALK_SOLID.includes(g.tile(x,y))&&!['u','p'].includes(g.tile(x,y));
        });};
        const steerSafe=(mx,my)=>{const n=Math.hypot(mx,my)||1;mx/=n;my/=n;for(const [x,y] of [[mx,my],[mx,0],[0,my],[-my,mx],[my,-mx],[-mx,-my]]){const len=Math.hypot(x,y);if(len>.25&&free(x/len,y/len)){inp.dx=x/len;inp.dy=y/len;return true;}}return false;};
        if(t.st==='shield'){
          if(P.face!==toward)turn(inp,toward);else{inp.shield=true;if(d<34)steerSafe(-dx,-dy);else if(d>65)steerSafe(dx,dy);}
          think('guard','shield',t,'Riftmaw’s barrier blocks every weapon; wait for it to fall');return inp;
        }
        if(t.st==='rushTell'||t.st==='rush'){
          const ax=t.aimX||0,ay=t.aimY||0,side=ax*(py-cy(t))-ay*(px-cx(t)),front=ax*(px-cx(t))+ay*(py-cy(t));
          if(front> -10&&Math.abs(side)<35){const sign=side<0?-1:1;if(steerSafe(-ay*sign,ax*sign)){think('dodge','none',t,'sidestep the marked wing rush');return inp;}}
          if(P.face!==toward)turn(inp,toward);else inp.shield=true;
          think('guard','shield',t,'stay outside the rush path');return inp;
        }
        if(t.st==='eruptionTell'||t.st==='eruption'){
          if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face the radial fire eruption');return inp;}
          inp.shield=true;if(d<46&&t.st==='eruptionTell')steerSafe(-dx,-dy);
          think('guard','shield',t,'guard against the expanding ring of fire');return inp;
        }
        if(t.st==='inhale'||t.st==='breath'){
          if(t.st==='inhale'&&d<36&&steerSafe(-dx,-dy)){think('dodge','none',t,'make room to evade the fire before it launches');return inp;}
          const ax=t.aimX||0,ay=t.aimY||0,side=ax*(py-cy(t))-ay*(px-cx(t)),front=ax*(px-cx(t))+ay*(py-cy(t));
          if(front>0&&Math.abs(side)<front*(t.wide?.65:.40)+12){
            const sign=side<0?-1:1;
            if(steerSafe(-ay*sign,ax*sign)){think('dodge','none',t,'Riftmaw has locked its fire direction: sidestep the fan');return inp;}
          }
          if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face the fire-breathing boss');return inp;}
          inp.shield=true;think('guard','shield',t,'wait safely outside the fire fan for the exposed core');return inp;
        }
        if(t.st==='recover'||t.st==='wake'){
          // The last fire volley is still in flight as the core opens.
          // Guard for the first moment before stepping in through the fan.
          if(t.st==='recover'&&t.t<18){if(P.face!==toward)turn(inp,toward);else inp.shield=true;think('guard','shield',t,'let the last volley pass before exploiting the exposed core');return inp;}
          if(t.st==='recover'&&t.t>=(t.wide?100:130)-34*(t.attackRate||1)){
            if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face the boss before retreating');return inp;}
            inp.shield=true;if(d<45)steerSafe(-dx,-dy);
            think('guard','shield',t,'the exposed core is closing: retreat behind the shield');return inp;
          }
          const horizontal=toward==='left'||toward==='right',onAxis=horizontal?Math.abs(dy)<t.h/2+8:Math.abs(dx)<t.w/2+8;
          const reach=(horizontal?t.w:t.h)/2+15;
          if(onAxis&&Math.max(Math.abs(dx),Math.abs(dy))<reach){
            if(P.face!==toward){turn(inp,toward);think('strike','sword',t,'face the exposed stone drake');return inp;}
            press('attack',inp);think('strike','sword',t,'strike Riftmaw’s exposed chest while it recovers');return inp;
          }
          if(steerSafe(dx,dy)){think('strike','sword',t,'close on the resting boss before the next breath');return inp;}
        }
        if(t.st==='stalk'&&d<32){if(P.face!==toward)turn(inp,toward);else{inp.shield=true;steerSafe(-dx,-dy);}think('guard','shield',t,'disengage from the boss before contact damage');return inp;}
        if(d>38){
          if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face Riftmaw before advancing');return inp;}
          if(steerSafe(dx,dy)){inp.shield=true;think('guard','shield',t,'approach the stone drake behind the shield');return inp;}
        }
        if(P.face!==toward)turn(inp,toward);else inp.shield=true;
        think('guard','shield',t,'keep a safe distance and wait for the fire tell');return inp;
      }
      // Standoff: circling a guarded knight with nobody losing health. A charged spin goes through the
      // stalemate from any side, so stop looking for its back and charge where I stand.
      const tally=foes.reduce((n,e)=>n+e.hp,0)*100+foes.length+P.hp/100;
      if(a.tally!==tally||a.tallyRoom!==st.room){a.tally=tally;a.tallyRoom=st.room;a.still=0;}else a.still++;
      if(a.still>240&&t.k==='knight'&&!t.stun&&d<40){
        if(a.held.attack){release('attack');return inp;}
        a.still=120;a.charging=true;inp.attack=true;a.held.attack=true;think('helicopter','spin',t,'standoff: break it with a charged spin');return inp;
      }
      // 3. surrounded: start a spin (press, then keep holding)
      if (foes.filter(e => dist(e) < 44).length >= 2 && !foes.some(e => (e.k === 'knight' && !e.stun || e.k === 'warden') && dist(e) < 44)) {
        if (a.held.attack) { release('attack'); return inp; }
        a.charging = true; inp.attack = true; a.held.attack = true; think('helicopter', 'spin', t, 'two or more foes close: charging a spin'); return inp;
      }
      // choose the weapon for this foe
      let weapon = 'sword', why = '';
      if(t.frozen>0){
        if(d>19){inp.dx=Math.sign(dx)*(Math.abs(dx)>3?1:0);inp.dy=Math.sign(dy)*(Math.abs(dy)>3?1:0);think('strike','sword',t,'frozen enemy cannot attack; approach and deal half damage');return inp;}
        if(P.face!==toward){turn(inp,toward);think('strike','sword',t,'face the frozen enemy');return inp;}
        press('attack',inp);think('strike','sword',t,'strike the frozen enemy before it thaws');return inp;
      }
      if(P.items.frostWand&&!P.frostCool&&t.k!=='warden'&&t.k!=='riftmaw'&&d>=22&&d<78&&g.lineClear(P,t)&&(t.k==='knight'||foes.length>=2||P.hp<=P.maxHp/2)){weapon='frostWand';why='freeze a threatening foe for four seconds';}
      else if(P.items.axe&&d>=24&&d<=Math.min(65,g.axeRange(toward))&&aligned&&g.lineClear(P,t)&&t.k!=='warden'&&(t.k!=='knight'||t.stun)&&t.hp>=2){weapon='axe';why='clear medium-range shot: double arrow damage without consuming ammunition';}
      else if ((t.k === 'bat' || t.k === 'archer') && P.items.bow && P.arrows > 0 && d > 34 && g.lineClear(P, t)) { weapon = 'bow'; why = t.k === 'bat' ? 'bats are hard to reach: arrows' : 'archer at range: shoot back'; }
      else if (t.k === 'knight' && !t.stun && P.items.boomerang && !st.ents.some(e => e.k === 'boomerang')) { weapon = 'boomerang'; why = 'stun the knight: its guard drops'; }
      else if (t.k === 'warden') { weapon = t.st === 'stunned' ? 'sword' : (P.bombs > 0 ? 'bombs' : 'sword'); why = t.st === 'stunned' ? 'its core is open: sword!' : 'stone hide: only bombs hurt it'; }
      else if (t.k === 'slime' && foes.filter(e => e.k === 'slime').length >= 3 && P.items.boomerang && d > 30 && aligned) { weapon = 'boomerang'; why = 'a crowd of slimes: stun them'; }
      if (a.bombT > 0) a.bombT--;
      // both control tools work on a knight: use the one already in hand rather than cycling between them
      if(t.k==='knight'&&!t.stun&&weapon==='frostWand'&&P.sel==='boomerang'&&P.items.boomerang&&!st.ents.some(e=>e.k==='boomerang')){weapon='boomerang';why='stun the knight: its guard drops';}
      // switch items with the item-select button when needed
      if (weapon !== 'sword' && P.sel !== weapon) { if(d<40){inp.dx=-Math.sign(dx);inp.dy=-Math.sign(dy);} press('next', inp); think('switch', weapon, t, `switching to the ${weapon}`); return inp; }
      release('next');

      if (weapon === 'boomerang' && t.k === 'knight' && d < 30) { inp.dx = -Math.sign(dx); inp.dy = -Math.sign(dy); think('shoot', weapon, t, 'too close to its shield: backing off to throw'); return inp; }
      if (weapon === 'boomerang') {
        // it flies the way I steer: aim straight at the foe, no lining up needed
        const n = Math.hypot(dx, dy) || 1; inp.dx = dx / n; inp.dy = dy / n;
        press('use', inp); think('shoot', weapon, t, why); return inp;
      }
      if (weapon === 'bow'||weapon==='axe'||weapon==='frostWand') {
        if (!aligned) { if (Math.abs(dx) < Math.abs(dy)) inp.dx = Math.sign(dx); else inp.dy = Math.sign(dy); think('shoot', weapon, t, `${why}; lining up`); return inp; }
        if (P.face !== toward) { turn(inp, toward); think('shoot', weapon, t, `${why}; turning`); return inp; }
        press('use', inp); think('shoot', weapon, t, why); return inp;
      }
      if (weapon === 'bombs') {
        if (t.k === 'warden' && d > 34) { if (t.st === 'walk' && d < 60) { press('use', inp); a.bombT = 60; } inp.dx = -Math.sign(dx) * 0.5; think('bomb', 'bombs', t, `${why}; bombs in its path`); return inp; }
        if (P.face !== toward) { turn(inp, toward); return inp; }
        press('use', inp); a.bombT = 90; think('bomb', 'bombs', t, why); a.retreat = 50; return inp;
      }
      if (a.retreat > 0) { a.retreat--; inp.dx = -Math.sign(dx); inp.dy = -Math.sign(dy); think('bomb', 'bombs', t, 'backing away from the fuse'); return inp; }
      // the Warden while armoured: keep distance until it charges into a wall
      if (t.k === 'warden' && t.st !== 'stunned') { inp.dx = -Math.sign(dx); inp.dy = -Math.sign(dy) * 0.5; if (t.st === 'windup') inp.dy = Math.abs(dx) > Math.abs(dy) ? 1 : 0, inp.dx = Math.abs(dx) > Math.abs(dy) ? 0 : 1; think('dodge', 'none', t, t.st === 'windup' ? 'it is about to charge: sidestep' : 'armoured: keep away'); return inp; }
      if(t.k==='knight'&&weapon==='sword'&&d<=65&&d>=25){
        if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face knight before charging spin');return inp;}
        if(a.held.attack){release('attack');return inp;}
        a.charging=true;inp.attack=true;a.held.attack=true;think('helicopter','spin',t,'charge circular sword attack at safe distance');return inp;
      }
      // knights: orbit at a safe distance round to their back, then step in and strike
      if (t.k === 'knight' && !t.stun && st.ents.some(e => e.k === 'boomerang')) { inp.dx = -Math.sign(dx) * (d < 40 ? 1 : 0); inp.dy = -Math.sign(dy) * (d < 40 ? 1 : 0); think('wait', 'boomerang', t, 'boomerang in flight: keeping clear'); return inp; }
      if (t.k === 'knight' && !t.stun) {
        const guard=FACE[t.face];
        if(d<=22&&(guard[0]*(px-cx(t))+guard[1]*(py-cy(t)))/Math.max(1,d)<=0.35){
          if(P.face!==toward){turn(inp,toward);think('strike','sword',t,'exposed knight flank: aim sword');return inp;}
          press('attack',inp);think('strike','sword',t,'exposed knight flank: swing sword now');return inp;
        }
        const [fx, fy] = FACE[t.face], ang = Math.atan2(py - cy(t), px - cx(t)), behind = Math.atan2(-fy, -fx);
        let diff = behind - ang; while (diff > Math.PI) diff -= 2 * Math.PI; while (diff < -Math.PI) diff += 2 * Math.PI;
        if ((fx*(px-cx(t))+fy*(py-cy(t)))/Math.max(1,d)>0.15) {
          const R = 23, na = ang + Math.sign(diff) * 0.7, tx = cx(t) + Math.cos(na) * R, ty = cy(t) + Math.sin(na) * R;
          inp.dx = (tx - px) / 4; inp.dy = (ty - py) / 4;
          if (d < 15) { inp.dx += Math.cos(ang) * 1.2; inp.dy += Math.sin(ang) * 1.2; }
          if(d<40&&P.items.shield){if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face knight before guarded flank');return inp;}inp.shield=true;}think('flank', 'shield', t, 'guarded sidestep around knight shield'); return inp;
        }
        if (d > 19) { if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face knight before guarded approach');return inp;} inp.dx = Math.sign(dx); inp.dy = Math.sign(dy); inp.shield=true; think('flank', 'shield', t, 'approach exposed flank with shield raised'); return inp; }
      }
      // strike: get in reach, face the foe, swing
      if (d > 19) { inp.dx = Math.sign(dx) * (Math.abs(dx) > 3 ? 1 : 0); inp.dy = Math.sign(dy) * (Math.abs(dy) > 3 ? 1 : 0); if(d<70&&P.items.shield){if(P.face!==toward){turn(inp,toward);think('guard','shield',t,'face enemy before closing');return inp;}inp.shield=true;} think('strike', 'sword', t, t.k === 'archer' ? 'rushing the archer behind my shield' : `closing on the ${t.k}`); return inp; }
      if (P.face !== toward) { turn(inp, toward); think('strike', 'sword', t, 'facing it'); return inp; }
      press('attack', inp); think('strike', 'sword', t, `slash the ${t.k}`);
      return inp;
    }
    return a;
  }

  // a compact observation and a discrete action set, for training learning agents on the same game later
  const ACTIONS = [];
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) ACTIONS.push({dx, dy});
  ACTIONS.push({attack: true}, {shield: true}, {use: true}, {next: true});
  function observe(g) {
    const st = g.state, P = st.player, px = cx(P), py = cy(P), out = [P.hp / P.maxHp, P.sword.st === 'charge' ? Math.min(1, P.sword.charge / 36) : 0, P.shieldUp ? 1 : 0];
    const near = st.ents.filter(e => e.enemy).sort((a, b) => Math.hypot(cx(a) - px, cy(a) - py) - Math.hypot(cx(b) - px, cy(b) - py)).slice(0, 4);
    for (let i = 0; i < 4; i++) { const e = near[i]; out.push(e ? 1 : 0, e ? (cx(e) - px) / 240 : 0, e ? (cy(e) - py) / 160 : 0, e ? e.hp / e.maxHp : 0); }
    const shot = st.ents.find(e => (e.k === 'arrow' && !e.mine) || e.k === 'rock'||e.k==='fireball');
    out.push(shot ? 1 : 0, shot ? (cx(shot) - px) / 240 : 0, shot ? (cy(shot) - py) / 160 : 0);
    return out;
  }
  const api = {create, ACTIONS, observe, PROFILES, pickup};
  if (isNode) module.exports = api; else root.ValeAgent = api;
})(typeof self !== 'undefined' ? self : this);

