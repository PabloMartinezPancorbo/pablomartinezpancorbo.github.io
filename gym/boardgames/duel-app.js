(function(){
'use strict';
const R=BoardRules,A=BoardAgent,B=BoardArena,L=window.AlphaLab,game=document.documentElement.dataset.game,chess=game==='chess',$=id=>document.getElementById(id);
const key='rl-board-v2-'+game,seed=()=>crypto.getRandomValues(new Uint32Array(1))[0],random=A.rng(seed()),label=id=>({a:'Model A · Monte Carlo',b:'Model B · TD(0)','az-champion':'Model C · Alpha champion','az-challenger':'Model C · Alpha challenger',random:'Random policy',minimax:'Minimax · depth 2',minimax3:'Minimax · depth 3'})[id]||id;
const fresh=()=>({wins:0,draws:0,losses:0,plies:0,history:[],checkpoints:0});
let models={a:new B.Learner('a',A.rng(seed())),b:new B.Learner('b',A.rng(seed()))},frozen=null,stats={a:fresh(),b:fresh()},samples={},coRound=0,slot='a',active=null,worker=null,training=false,pausing=false,evaluating=false,ready=false;
let g=new R.Game(game),mode='play',human=1,view=1,auto=false,timer=null,selected=null,movesLog=[],version=0,traces={a:[],b:[]},azTrace=[],matchSent=false,lastEpisode=null,evaluations=[];
const glyph=['','♟','♞','♝','♜','♛','♚'],names=['','pawn','knight','bishop','rook','queen','king'],color=t=>t===1?'White':'Black';
const buttons=Array.from({length:64},(_,j)=>{const b=document.createElement('button');b.type='button';b.className='square';b.addEventListener('click',()=>clickSquare(view===1?j:63-j));$('board').appendChild(b);return b;});
// One persistent inspector per colour (not per model). A mirror match still has two independent decisions.
const panels=Object.fromEntries([1,-1].map(side=>{
 const host=$(side===1?'white-decision':'black-decision');
 host.appendChild($('decision-template').content.cloneNode(true));
 const fields=Object.fromEntries([...host.querySelectorAll('[data-field]')].map(el=>[el.dataset.field,el]));
 const field=id=>fields[id];
 for(let i=0;i<6;i++){const tr=document.createElement('tr');for(let j=0;j<2;j++){const td=document.createElement('td');td.textContent='—';tr.appendChild(td);}field('values').appendChild(tr);}
 const panel={side,host,field,record:null};field('candidate').onchange=()=>renderCandidate(panel);
 return [side,panel];
}));
const current=()=>models[slot],sideKind=t=>mode==='play'?(t===human?'human':$('black-agent').value):(t===1?$('white-agent').value:$('black-agent').value);
const fmt=(v,d=3)=>Number.isFinite(v)?(v>0?'+':'')+v.toFixed(d):'—';
function clearTimer(){clearTimeout(timer);timer=null;}
function clearSelection(){selected=null;$('choices').replaceChildren();}
function freeze(){if(!frozen)frozen={a:B.clone('a',models.a),b:B.clone('b',models.b),...L.freeze()};}
function resetGame(){
 clearTimer();version++;auto=false;g=new R.Game(game);movesLog=[];traces={a:[],b:[]};azTrace=[];frozen=null;for(const p of Object.values(panels))p.record=null;matchSent=false;clearSelection();
 $('match-learning').textContent='Neural agents learn from their own moves and the final result. New matches use latest weights; unfinished games do not train.';
 resetPanels();render();schedule();
}
function renderBoard(){
 const legalHuman=mode==='play'&&!g.result&&g.s.turn===human;
 const targets=new Set(legalHuman&&selected!==null?g.moves.filter(m=>m.from===selected).map(m=>m.to):[]);
 for(let j=0;j<64;j++){
  const i=view===1?j:63-j,p=g.s.b[i],b=buttons[j],dark=(R.row(i)+R.col(i))%2;
  b.className='square'+(dark?' dark':'')+(p?' occupied':'')+(g.last&&(i===g.last.from||i===g.last.to||g.last.path?.includes(i))?' last':'')+(i===selected?' selected':'')+(targets.has(i)?' legal':'');
  b.setAttribute('aria-label',R.sq(i)+(p?' '+color(Math.sign(p))+' '+(chess?names[Math.abs(p)]:Math.abs(p)===2?'king':'man'):' empty')+(targets.has(i)?', legal destination':''));
  b.setAttribute('aria-pressed',String(i===selected));
  // Leave unchanged pieces and coordinate labels in the DOM between turns.
  const visualKey=p+':'+i;if(b.dataset.visualKey===visualKey)continue;b.dataset.visualKey=visualKey;b.replaceChildren();
  if(p){const el=document.createElement('span');el.className=(chess?'piece':'disc')+' '+(p>0?'white':'black')+(!chess&&Math.abs(p)===2?' king':'');if(chess)el.textContent=glyph[Math.abs(p)];el.setAttribute('aria-hidden','true');b.appendChild(el);}
  if(j%8===0){const c=document.createElement('span');c.className='coord rank';c.textContent=8-R.row(i);b.appendChild(c);}
  if(j>=56){const c=document.createElement('span');c.className='coord file';c.textContent='abcdefgh'[R.col(i)];b.appendChild(c);}
 }
 const count=t=>Array.from(g.s.b).filter(p=>p*t>0).length;
 for(const [where,t] of [['top',-view],['bottom',view]]){
  const k=sideKind(t),name=k==='human'?'You':k==='a'?'Model A':k==='b'?'Model B':k==='az-champion'?'C champion':k==='az-challenger'?'C challenger':k==='random'?'Random':'Minimax';
  $(where+'-side').textContent=color(t)+' · '+name+(g.s.turn===t&&!g.result?' ●':'');
  $(where+'-count').textContent=count(t)+' pieces';
 }
}
function render(){
 renderBoard();updateTurns();$('az-play-label').hidden=![sideKind(1),sideKind(-1)].some(L.kind);
 $('status').textContent=g.result?(g.result.winner?color(g.result.winner)+' wins · ':'Draw · ')+g.result.reason:color(g.s.turn)+' to move'+(chess&&R.inCheck(g.s)?' · Check':'')+(!chess&&g.moves.some(m=>m.taken.length)?' · Capture required':'')+(mode==='play'?(g.s.turn===human?' · Your turn':' · Opponent'):' · '+(auto?'Running':'Paused'));
 $('move-log').textContent=movesLog.length?movesLog.map((m,i)=>(i%2===0?(1+(i>>1))+'. ':'')+m).join('  '):'No moves yet';
 $('move-log').scrollTop=$('move-log').scrollHeight;
 $('resign').hidden=mode!=='play';$('resign').disabled=!!g.result||!movesLog.length;
 $('watch-toggle').textContent=auto?'Pause match':'Start match';$('watch-toggle').disabled=!!g.result;$('step').disabled=!!g.result||auto;
}
function learnMatch(){
 if(matchSent)return;matchSent=true;
 const ids=B.SLOTS.filter(id=>traces[id].length),source=mode==='play'?'human':'arena';
 if(!$('learn-match').checked||(!ids.length&&!azTrace.length)){$('match-learning').textContent='Match completed · no learning (disabled or non-neural opponents).';return;}
 let sent=false;if(azTrace.length)sent=L.sendMatch(azTrace,g.result.winner,source);
 if(ids.length&&ready){$('match-learning').textContent='Sending completed match to '+ids.map(id=>'Model '+id.toUpperCase()).join(' and ')+(sent?' and Alpha challenger':'')+' for learning…';worker.postMessage({type:'match',traces,winner:g.result.winner,plies:movesLog.length,source});}
 else $('match-learning').textContent=sent?'Completed match sent to Alpha challenger for learning. The champion stays frozen.':'Match completed, but training worker unavailable. No weights updated.';
}
function commit(m,kind='human'){
 if(g.result||!g.moves.includes(m))return;freeze();
 const move=R.notation(g.s,m);if(B.isModel(kind))traces[kind].push(B.traceMove(g,m,movesLog.length+1));else g.step(m);
 movesLog.push(move);clearSelection();if(g.result){auto=false;learnMatch();}
 render();schedule();
}
function clickSquare(i){
 if(mode!=='play'||g.result||g.s.turn!==human)return;
 const candidates=selected===null?[]:g.moves.filter(m=>m.from===selected&&m.to===i);
 if(candidates.length===1){commit(candidates[0]);return;}
 if(candidates.length>1){$('choices').replaceChildren();for(const m of candidates){const b=document.createElement('button');b.className='chip';b.textContent=chess?'Promote to '+names[m.promo]:R.notation(g.s,m);b.addEventListener('click',()=>commit(m));$('choices').appendChild(b);}return;}
 clearSelection();if(g.moves.some(m=>m.from===i))selected=i;renderBoard();
}
function aiMove(){
 if(g.result)return;freeze();const k=sideKind(g.s.turn),model=frozen[k];if(k==='human')return;
 const state=g.s,d=L.kind(k)?L.inspect(g,k,model,random):B.inspect(g,k,model,random);
 if(!d)return;const panel=panels[d.side];panel.record={d,state,model};
 if(L.kind(k))azTrace.push(d.trace);
 renderDecision(panel,true);commit(d.chosen.m,k);
}
function schedule(){
 clearTimer();if(g.result||(mode==='play'&&g.s.turn===human)||(mode==='watch'&&!auto))return;
 const v=version;timer=setTimeout(()=>{if(v===version)aiMove();},mode==='watch'?Number($('speed').value):280);
}
function setMode(next){
 mode=next;$('tab-play').setAttribute('aria-selected',String(next==='play'));$('tab-watch').setAttribute('aria-selected',String(next==='watch'));
 for(const id of ['watch-toggle','step','white-label','speed-label'])$(id).hidden=next!=='watch';
 $('human-label').hidden=next!=='play';$('black-label').firstChild.textContent=next==='watch'?'Black agent':'Opponent';view=next==='play'?human:1;resetGame();
}
$('tab-play').onclick=()=>setMode('play');$('tab-watch').onclick=()=>setMode('watch');$('new-game').onclick=resetGame;$('flip').onclick=()=>{view=-view;renderBoard();};
$('resign').onclick=()=>{if(g.result||!movesLog.length||!confirm('Resign this game? The opponent wins.'))return;clearTimer();g.result={winner:-human,reason:'Resignation'};learnMatch();render();};
$('human').onchange=()=>{human=Number($('human').value);view=human;resetGame();};$('white-agent').onchange=resetGame;$('black-agent').onchange=resetGame;
$('watch-toggle').onclick=()=>{auto=!auto;render();schedule();};$('step').onclick=()=>{if(!auto)aiMove();};$('speed').onchange=schedule;
function scoreText(score,d){return (d.kind==='random'||L.kind(d.kind))?(score*100).toFixed($('decimals').checked?1:0)+'%':fmt(score,$('decimals').checked?3:1);}
function updateTurns(){
 for(const p of Object.values(panels)){
  const active=!g.result&&g.s.turn===p.side,mark=p.field('turn-state');
  const next=g.result?'Finished':active?'To move':p.record?'Last move':'Waiting';
  if(mark.textContent!==next)mark.textContent=next;
  p.host.dataset.active=String(active);
 }
}
function resetPanels(){
 $('match-layout').dataset.mode=mode;
 for(const p of Object.values(panels)){
  const k=sideKind(p.side),f=p.field;
  p.host.hidden=k==='human';
  p.host.querySelector('.decision-card').setAttribute('aria-label',color(p.side)+' decision panel');
  f('side-name').textContent=color(p.side);
  f('model-name').textContent=label(k);
  f('decision-context').textContent='No decision yet';
  f('decision-move').textContent='—';f('decision-move').title='';f('decision-score').textContent='—';
  f('decision-unit').textContent=L.kind(k)?'Visit share':B.isModel(k)?'Predicted return':k==='random'?'Probability':'Search score';
  f('value-heading').textContent='Score';f('decision-detail').textContent='Waiting for the first move.';
  f('candidate').replaceChildren();f('candidate').disabled=true;
  f('neural-detail').hidden=true;f('other-detail').hidden=true;f('az-detail').hidden=true;f('decision-empty').hidden=false;
  for(const row of f('values').rows){row.className='';for(const c of row.cells)c.textContent='—';}
  f('decision-empty').parentElement.scrollTop=0;
 }
 updateTurns();
}
function renderDecision(panel,rebuild=false){
 const {record,field:f}=panel;if(!record)return;const {d}=record;
 f('decision-context').textContent='Ply '+d.ply+' · '+d.options.length+' legal moves';
 f('decision-move').textContent=d.chosen.label;f('decision-move').title=d.chosen.label;f('decision-score').textContent=scoreText(d.chosen.score,d);f('decision-unit').textContent=d.units;
 f('decision-detail').textContent=L.kind(d.kind)?d.details.updates+' frozen updates · '+d.details.total+' simulations':B.isModel(d.kind)?d.details.updates+' frozen updates · highest return':d.kind==='random'?'Uniform legal-move sampling':d.details.depth+' plies · '+d.details.nodes.toLocaleString()+' nodes · '+d.details.cutoffs+' cutoffs';
 const ordered=d.options.slice(0,6);if(!ordered.includes(d.chosen))ordered[ordered.length-1]=d.chosen;
 for(let i=0;i<6;i++){const row=f('values').rows[i],o=ordered[i];row.className=o===d.chosen?'chosen':'';row.cells[0].textContent=o?(o===d.chosen?'✓ ':'')+o.label:'—';row.cells[1].textContent=o?scoreText(o.score,d):'—';}
 if(rebuild){const sel=f('candidate');sel.replaceChildren();d.options.forEach((o,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=o.label+(o===d.chosen?' · played':'');sel.appendChild(opt);});sel.value=d.options.indexOf(d.chosen);sel.disabled=false;}
 renderCandidate(panel);
}
function renderCandidate(panel){
 const {record,field:f}=panel;if(!record)return;const {d,state,model}=record;
 const opt=d.options[Number(f('candidate').value)]||d.chosen;
 f('decision-empty').hidden=true;
 f('neural-detail').hidden=!B.isModel(d.kind);f('other-detail').hidden=B.isModel(d.kind)||L.kind(d.kind);f('az-detail').hidden=!L.kind(d.kind);
 if(L.kind(d.kind)){L.renderDecision(d,opt,model,f);return;}
 if(B.isModel(d.kind)){
  const x=A.features(R.apply(state,opt.m),d.side),v=model.value(x);
  const net={activations:model.net.lastActs.map(a=>Array.from(a)),weights:model.net.W,sizes:model.net.sizes,value:v};
  f('net-policy').textContent=opt.label+' · '+scoreText(v,d);drawNetwork(net,f('network'));
  const n1=net.activations[1].filter(x=>x>0).length,n2=net.activations[2].filter(x=>x>0).length;
  f('net-summary').textContent='146 inputs → 32 ReLU ('+n1+' active) → 16 ReLU ('+n2+' active) → 1 tanh return.';
 }else{
  const box=f('search-visual');box.replaceChildren();
  const list=d.kind==='random'?[opt.label,scoreText(opt.score,d)+' chance']:opt.pv||[opt.label];for(const t of list){const n=document.createElement('span');n.textContent=t;box.appendChild(n);}
  f('search-explain').textContent=d.kind==='random'?'Every legal move has exactly the same selection probability. No neural network.':'Principal variation for the selected candidate: our move followed by the strongest replies found in the examined depth. Score uses material and positional heuristic, not a learned return.';
 }
}
$('decimals').onchange=()=>{for(const p of Object.values(panels))renderDecision(p);showProgress();};
function drawNetwork(net,c){
 const ctx=c.getContext('2d'),w=c.width,h=c.height,theme=document.documentElement.dataset.theme==='dark',ink=theme?'#dcebe2':'#244039',muted=theme?'#a2b5ad':'#637d72';
 ctx.clearRect(0,0,w,h);const layouts=[{x:12,y:72,c:10,dx:10,dy:11,r:3.7},{x:218,y:89,c:4,dx:16,dy:17,r:5},{x:373,y:123,c:2,dx:17,dy:17,r:5},{x:519,y:169,c:1,dx:0,dy:0,r:10}];
 const act=net.activations.map(a=>Array.from(a));act[3]=[net.value];
 const coords=act.map((arr,l)=>arr.map((v,i)=>{const f=layouts[l];return [f.x+(i%f.c)*f.dx,f.y+Math.floor(i/f.c)*f.dy];}));
 for(let l=0;l<3;l++){const nxt=act[l+1].length;for(let j=0;j<nxt;j++){let best=-1,mag=0,sign=0;for(let i=0;i<act[l].length;i++){const v=act[l][i]*net.weights[l][i*nxt+j];if(Math.abs(v)>mag){mag=Math.abs(v);best=i;sign=v;}}if(best<0)continue;const [x,y]=coords[l][best],[u,v]=coords[l+1][j];ctx.strokeStyle=sign>=0?'#4eaa8d55':'#e38a5f55';ctx.lineWidth=Math.min(2,.4+mag);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();}}
 const headings=[['INPUT','146 features'],['HIDDEN 1','32 ReLU'],['HIDDEN 2','16 ReLU'],['OUTPUT','1 tanh']];
 for(let l=0;l<4;l++){
  const x=layouts[l].x,arr=act[l],max=Math.max(.001,...arr.map(Math.abs));ctx.textAlign=l===3?'center':'left';ctx.font='bold 13px sans-serif';ctx.fillStyle=ink;ctx.fillText(headings[l][0],x,23);ctx.font='12px sans-serif';ctx.fillStyle=muted;ctx.fillText(headings[l][1],x,40);
  for(let i=0;i<arr.length;i++){const v=arr[i],[px,py]=coords[l][i],alpha=Math.min(1,.23+.77*Math.abs(v)/max);ctx.globalAlpha=v===0?.36:alpha;ctx.fillStyle=v>0?'#51b795':v<0?'#df8b63':'#8a9591';ctx.beginPath();ctx.arc(px,py,layouts[l].r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
 }
 ctx.fillStyle=ink;ctx.textAlign='center';ctx.font='bold 14px monospace';ctx.fillText(fmt(net.value,$('decimals').checked?3:1),519,198);
 ctx.textAlign='left';ctx.font='11px sans-serif';ctx.fillStyle=muted;ctx.fillText('2 × 64 square features + 18 summary features',12,h-15);
}
function drawMini(s){
 const c=$('sample-board'),ctx=c.getContext('2d'),q=c.width/8;ctx.clearRect(0,0,c.width,c.height);
 for(let i=0;i<64;i++){const r=i>>3,col=i&7;ctx.fillStyle=(r+col)%2?'#668b72':'#e0e4ca';ctx.fillRect(col*q,r*q,q,q);const p=s?.board?.[i];if(!p)continue;
  if(chess){ctx.font='20px DejaVu Sans, serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=p>0?'#fff8da':'#172824';ctx.strokeStyle=p>0?'#172824':'#95b29f';ctx.lineWidth=.55;ctx.strokeText(glyph[Math.abs(p)],(col+.5)*q,(r+.5)*q);ctx.fillText(glyph[Math.abs(p)],(col+.5)*q,(r+.5)*q);}
  else{ctx.beginPath();ctx.arc((col+.5)*q,(r+.5)*q,q*.34,0,Math.PI*2);ctx.fillStyle=p>0?'#f1d99e':'#30423c';ctx.fill();if(Math.abs(p)===2){ctx.font='15px sans-serif';ctx.fillStyle=p>0?'#684c28':'#d7d9ab';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('★',(col+.5)*q,(r+.5)*q);}}
 }
}
function drawHistory(){
 const history=stats[slot].history||[],c=$('history'),w=Math.max(1,c.clientWidth),h=88,dpr=Math.min(2,devicePixelRatio||1);c.width=w*dpr;c.height=h*dpr;const ctx=c.getContext('2d');ctx.scale(dpr,dpr);
 const ink=getComputedStyle(document.documentElement).getPropertyValue('--line')||'#999';ctx.strokeStyle=ink;ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();const bw=w/Math.max(40,history.length);
 history.forEach((v,i)=>{ctx.fillStyle=v>0?'#4e9278':v<0?'#c56757':'#a8a997';const bh=v===0?4:32;ctx.fillRect(i*bw+1,v>0?h/2-bh:v<0?h/2:h/2-2,Math.max(1,bw-2),bh);});
}
function themeLabel(){$('mode-toggle').textContent=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode';}
$('mode-toggle').onclick=()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('portfolio-theme',next);}catch{}themeLabel();drawHistory();for(const p of Object.values(panels))renderCandidate(p);};themeLabel();
function strategyText(){
 const p=$('train-opponent').value;
 const copy={co:'Both models play with exploration, alternate colours, and each updates only from its own moves and the shared outcome. Neither receives the opponent’s weights.',random:'Only the selected network learns; random moves are a weak baseline for early learning.',minimax:'Only the selected network learns against a fixed search-based opponent.',self:'Selected network plays both sides and learns from both sets of moves.',rival:'Selected network learns against the other network’s fixed current weights.',league:'Selected network trains against sampled historical rival checkpoints (last six, saved every 10 learned games this session); falls back to the current rival when no archive exists.'};
 $('strategy-explain').textContent=copy[p];
}
function controls(){
 $('train').disabled=!ready||evaluating||pausing;$('train').textContent=pausing?'Finishing game…':training?'Pause training':$('train-opponent').value==='co'?'Start co-training':'Start training';
 $('evaluate').disabled=!ready||training||evaluating||pausing;$('reset-model').disabled=!ready||training||evaluating||pausing;
 for(const id of ['train-mode','train-opponent'])$(id).disabled=training||evaluating||pausing;
 for(const id of ['eval-mode','eval-opponent'])$(id).disabled=evaluating;
 // Switching the displayed profile during training is purely an inspection action.
 $('training-badge').textContent=evaluating?'Evaluating':pausing?'Pausing':training?(active==='both'?'A + B training':'Training '+(active||slot).toUpperCase()):'Idle';
}
function showProgress(){
 for(const id of B.SLOTS){const m=models[id];$(id+'-games').textContent=m.games;$(id+'-updates').textContent=m.updates;$(id+'-human').textContent=m.humanGames;$('profile-'+id).setAttribute('aria-pressed',String(slot===id));}
 const m=current(),s=stats[slot],total=s.wins+s.draws+s.losses;
 $('explore').textContent=Math.round(m.epsilon*100)+'%';$('samples-count').textContent=m.samples.toLocaleString();$('co-round').textContent=coRound;
 for(const [k,l] of [['wins','win'],['draws','draw'],['losses','loss']]){$(k).textContent=s[k]+' '+k;$(l+'-bar').style.width=(total?100*s[k]/total:0)+'%';}
 $('training-status').textContent='Model '+slot.toUpperCase()+' · '+m.backgroundGames+' background · '+m.humanGames+' human · '+m.arenaGames+' watched games · '+(total?(s.plies/total).toFixed(0)+' plies/game · ':'')+'loss '+m.loss.toFixed(3)+' · '+(s.checkpoints||0)+' archived checkpoints'+(training&&lastEpisode?' · Last: '+lastEpisode.reason:'');
 const x=samples[slot],digits=$('decimals').checked?3:1;drawMini(x);
 $('sample-context').textContent=x?('Model '+slot.toUpperCase()+' · '+x.source+' game · '+color(x.side)+' '+x.move+' · ply '+x.ply+'/'+x.totalPly):'Complete a training game to see a real replay sample.';
 for(const [id,v] of [['target',x?.target],['before',x?.before],['after',x?.after],['reward',x?.reward]])$('sample-'+id).textContent=fmt(v,digits);
 $('sample-note').textContent=x?(x.bootstrap?'TD target = discounted next-afterstate estimate from the target network.':'Target = discounted terminal outcome.')+' Sample included in first minibatch. '+x.updates+' Adam updates; replay contains '+x.replay+' samples. Other batch samples may affect this value.':'Training updates are reported at completed-game boundaries.';
 drawHistory();controls();
}
function renderEval(){
 const body=$('eval-history');body.replaceChildren();
 for(const d of evaluations.slice(-8).reverse()){const tr=document.createElement('tr');for(const value of ['Model '+d.slot.toUpperCase()+' · '+d.updates, label(d.opponent)+' · '+d.mode,Math.round(100*(d.scores.wins+.5*d.scores.draws)/d.count)+'%']){const td=document.createElement('td');td.textContent=value;td.title=value;tr.appendChild(td);}body.appendChild(tr);}
 if(!evaluations.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent='No completed evaluations';tr.appendChild(td);body.appendChild(tr);}
}
function save(){try{localStorage.setItem(key,JSON.stringify({models:Object.fromEntries(B.SLOTS.map(id=>[id,models[id].snapshot()])),stats,coRound,evaluations}));}catch{}}
function launch(saved){
 if(worker)worker.terminate();ready=false;training=false;evaluating=false;controls();
 try{
  worker=new Worker('../boardgames/arena-worker.js?v=3');
  worker.onmessage=({data:d})=>{
   if(d.type==='progress'){for(const id of B.SLOTS)models[id].restore(d.models[id]);stats=d.stats;samples=d.samples;coRound=d.coRound;ready=true;if(d.active)active=d.active;if(d.last)lastEpisode=d.last;showProgress();save();}
   else if(d.type==='paused'){training=false;pausing=false;active=null;showProgress();}
   else if(d.type==='evaluation-progress')$('evaluation').textContent='Testing '+d.done+' / '+d.count+' games…';
   else if(d.type==='evaluation'){evaluating=false;controls();const s=d.scores;$('evaluation').textContent='Model '+d.slot.toUpperCase()+' ('+d.updates+' updates) vs '+label(d.opponent)+': '+s.wins+' W · '+s.draws+' D · '+s.losses+' L | score '+Math.round(100*(s.wins+.5*s.draws)/d.count)+'% · '+d.mode+' · seed '+d.seed;evaluations.push(d);evaluations=evaluations.slice(-40);renderEval();save();}
   else if(d.type==='match-learned')$('match-learning').textContent='Learned from completed '+d.source+' match: '+d.learned.map(id=>'Model '+id.toUpperCase()).join(' and ')+'. Updated weights apply to the next match.';
   else if(d.type==='match-queued')$('match-learning').textContent='Completed match queued until frozen evaluation finishes.';
   else if(d.type==='match-rejected')$('match-learning').textContent=d.message;
   else if(d.type==='error'){training=false;evaluating=false;pausing=false;controls();$('training-status').textContent='Error: '+d.message;}
  };
  worker.onerror=e=>{ready=false;training=false;evaluating=false;pausing=false;controls();$('training-status').textContent='Training worker unavailable: '+e.message;};
  worker.postMessage({type:'init',game,seed:seed(),saved});
 }catch(err){$('training-status').textContent='Training requires Web Workers: '+err.message;}
}
for(const id of B.SLOTS)$('profile-'+id).onclick=()=>{slot=id;showProgress();};
$('train-opponent').onchange=()=>{strategyText();controls();};
$('train').onclick=()=>{if(!ready||evaluating||pausing)return;if(training){pausing=true;controls();worker.postMessage({type:'pause'});return;}training=true;active=$('train-opponent').value==='co'?'both':slot;controls();worker.postMessage({type:'start',settings:{slot,mode:$('train-mode').value,opponent:$('train-opponent').value}});};
$('evaluate').onclick=()=>{if(!ready||training||evaluating||pausing)return;evaluating=true;controls();$('evaluation').textContent='Testing 0 / 10 games…';worker.postMessage({type:'evaluate',slot,count:10,seed:0x4e6f7465,settings:{mode:$('eval-mode').value,opponent:$('eval-opponent').value}});};
$('reset-model').onclick=()=>{if(!confirm('Reset Model '+slot.toUpperCase()+' and discard the current visible match?'))return;worker.postMessage({type:'reset',slot});resetGame();$('evaluation').textContent='No evaluation of the reset model yet.';};
window.addEventListener('resize',drawHistory);
let saved=null;try{saved=JSON.parse(localStorage.getItem(key));if(!saved){const old=JSON.parse(localStorage.getItem('rl-board-v1-'+game));if(old?.model)saved={models:{a:old.model},stats:{a:{...old.stats,history:old.history||[]}}};}if(saved){for(const id of B.SLOTS)if(saved.models?.[id])models[id].restore(saved.models[id]);for(const id of B.SLOTS)stats[id]={...fresh(),...saved.stats?.[id]};coRound=saved.coRound||0;evaluations=saved.evaluations||[];}}catch{saved=null;}
L.registerLegacy(()=>Object.fromEntries(B.SLOTS.map(id=>[id,models[id].snapshot()])));strategyText();resetPanels();render();showProgress();renderEval();launch(saved);
})();

