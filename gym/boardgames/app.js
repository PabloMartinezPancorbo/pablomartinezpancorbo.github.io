(function(){
'use strict';
const R=BoardRules,A=BoardAgent,game=document.documentElement.dataset.game,chess=game==='chess',$=id=>document.getElementById(id);
const key='rl-board-v1-'+game,seed=()=>crypto.getRandomValues(new Uint32Array(1))[0],random=A.rng(seed());
let model=new A.Agent(A.rng(seed())),g=new R.Game(game),worker=null,training=false,evaluating=false,ready=false,stats={wins:0,draws:0,losses:0,plies:0},history=[],mode='play',human=1,view=1,auto=false,timer=null,selected=null,movesLog=[],pending=[],version=0;
const glyph=['','♟','♞','♝','♜','♛','♚'];
const names=['','pawn','knight','bishop','rook','queen','king'];
const color=t=>t===1?'White':'Black';
const buttons=Array.from({length:64},(_,j)=>{const b=document.createElement('button');b.type='button';b.className='square';b.addEventListener('click',()=>clickSquare(view===1?j:63-j));$('board').appendChild(b);return b;});
for(let i=0;i<5;i++){const tr=document.createElement('tr');for(let j=0;j<2;j++){const td=document.createElement('td');td.textContent='—';tr.appendChild(td);} $('values').appendChild(tr);}
function clearTimer(){clearTimeout(timer);timer=null;}
function clearSelection(){selected=null;pending=[];$('choices').replaceChildren();}
function resetGame(){clearTimer();version++;auto=false;g=new R.Game(game);movesLog=[];clearSelection();render();schedule();}
function renderBoard(){
 const legalHuman=mode==='play'&&!g.result&&g.s.turn===human;
 const targets=new Set(legalHuman&&selected!==null?g.moves.filter(m=>m.from===selected).map(m=>m.to):[]);
 for(let j=0;j<64;j++){
  const i=view===1?j:63-j,p=g.s.b[i],b=buttons[j],dark=(R.row(i)+R.col(i))%2;
  b.className='square'+(dark?' dark':'')+(p?' occupied':'')+(g.last&&(i===g.last.from||i===g.last.to||g.last.path?.includes(i))?' last':'')+(i===selected?' selected':'')+(targets.has(i)?' legal':'');
  b.setAttribute('aria-label',R.sq(i)+(p?' '+color(Math.sign(p))+' '+(chess?names[Math.abs(p)]:Math.abs(p)===2?'king':'man'):' empty')+(targets.has(i)?', legal destination':''));
  b.setAttribute('aria-pressed',String(i===selected));b.replaceChildren();
  if(p){const el=document.createElement('span');el.className=(chess?'piece':'disc')+' '+(p>0?'white':'black')+(!chess&&Math.abs(p)===2?' king':'');if(chess)el.textContent=glyph[Math.abs(p)];el.setAttribute('aria-hidden','true');b.appendChild(el);}
  if(j%8===0){const c=document.createElement('span');c.className='coord rank';c.textContent=8-R.row(i);b.appendChild(c);}
  if(j>=56){const c=document.createElement('span');c.className='coord file';c.textContent='abcdefgh'[R.col(i)];b.appendChild(c);}
 }
 const top=-view,bottom=view,count=t=>Array.from(g.s.b).filter(p=>p*t>0).length;
 $('top-side').textContent=color(top)+(g.s.turn===top&&!g.result?' · to move':'');$('bottom-side').textContent=color(bottom)+(g.s.turn===bottom&&!g.result?' · to move':'');
 $('top-count').textContent=count(top)+' pieces';$('bottom-count').textContent=count(bottom)+' pieces';
}
function renderValues(){
 let ranked=g.result?[]:model.ranked(g).slice(0,5),digits=$('decimals').checked?3:1;
 for(let i=0;i<5;i++){
  const cells=$('values').rows[i].cells, item=ranked[i];
  cells[0].textContent=item?R.notation(g.s,item.m):'—';cells[0].title=cells[0].textContent;cells[1].textContent=item?((item.value>=0?'+':'')+item.value.toFixed(digits)):'—';
 }
}
function render(){
 renderBoard();renderValues();
 $('status').textContent=g.result?(g.result.winner?color(g.result.winner)+' wins · ':'Draw · ')+g.result.reason:color(g.s.turn)+' to move'+(chess&&R.inCheck(g.s)?' · Check':'')+(!chess&&g.moves.some(m=>m.taken.length)?' · Capture required':'')+(mode==='play'?(g.s.turn===human?' · Your turn':' · Opponent'):' · '+(auto?'Running':'Paused'));
 $('move-log').textContent=movesLog.length?movesLog.map((m,i)=>(i%2===0?(1+(i>>1))+'. ':'')+m).join('  '):'No moves yet';
 $('move-log').scrollTop=$('move-log').scrollHeight;
 $('watch-toggle').textContent=auto?'Pause match':'Start match';$('watch-toggle').disabled=!!g.result;$('step').disabled=!!g.result||auto;
}
function commit(m){
 if(g.result||!g.moves.includes(m))return;
 movesLog.push(g.step(m).label);clearSelection();if(g.result)auto=false;
 render();schedule();
}
function clickSquare(i){
 if(mode!=='play'||g.result||g.s.turn!==human)return;
 const candidates=selected===null?[]:g.moves.filter(m=>m.from===selected&&m.to===i);
 if(candidates.length===1){commit(candidates[0]);return;}
 if(candidates.length>1){pending=candidates;$('choices').replaceChildren();for(const m of candidates){const b=document.createElement('button');b.className='chip';b.textContent=chess?'Promote to '+names[m.promo]:R.notation(g.s,m);b.addEventListener('click',()=>commit(m));$('choices').appendChild(b);}return;}
 clearSelection();if(g.moves.some(m=>m.from===i))selected=i;renderBoard();
}
function kind(){return mode==='watch'&&g.s.turn===1?$('white-agent').value:$('black-agent').value;}
function aiMove(){if(!g.result)commit(A.moveFor(g,kind(),model,random,false));}
function schedule(){
 clearTimer();if(g.result||(mode==='play'&&g.s.turn===human)||(mode==='watch'&&!auto))return;
 const v=version;timer=setTimeout(()=>{if(v===version)aiMove();},mode==='watch'?Number($('speed').value):220);
}
function setMode(next){
 mode=next;$('tab-play').setAttribute('aria-selected',String(next==='play'));$('tab-watch').setAttribute('aria-selected',String(next==='watch'));
 for(const id of ['watch-toggle','step','white-label','speed-label'])$(id).hidden=next!=='watch';
 $('human-label').hidden=next!=='play';$('black-label').firstChild.textContent=next==='watch'?'Black agent':'Opponent';
 view=next==='play'?human:1;resetGame();
}
$('tab-play').onclick=()=>setMode('play');$('tab-watch').onclick=()=>setMode('watch');
$('new-game').onclick=resetGame;$('flip').onclick=()=>{view=-view;renderBoard();};
$('human').onchange=()=>{human=Number($('human').value);view=human;resetGame();};
$('watch-toggle').onclick=()=>{auto=!auto;render();schedule();};
$('step').onclick=()=>{if(!auto)aiMove();};
$('speed').onchange=schedule;$('decimals').onchange=renderValues;
function themeLabel(){$('mode-toggle').textContent=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode';}
$('mode-toggle').onclick=()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;try{localStorage.setItem('portfolio-theme',next);}catch{}themeLabel();drawHistory();};themeLabel();
function drawHistory(){
 const c=$('history'),w=Math.max(1,c.clientWidth),h=88,dpr=Math.min(2,devicePixelRatio||1);c.width=w*dpr;c.height=h*dpr;
 const ctx=c.getContext('2d');ctx.scale(dpr,dpr);const ink=getComputedStyle(document.documentElement).getPropertyValue('--line')||'#999';
 ctx.strokeStyle=ink;ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();
 if(!history.length)return;
 const bw=w/Math.max(40,history.length);
 history.forEach((v,i)=>{ctx.fillStyle=v>0?'#4e9278':v<0?'#c56757':'#a8a997';const bh=v===0?4:32;ctx.fillRect(i*bw+1,v>0?h/2-bh:v<0?h/2:h/2-2,Math.max(1,bw-2),bh);});
}
function updateControls(){
 $('train').disabled=!ready||evaluating;$('train').textContent=training?'Pause training':'Start training';
 $('evaluate').disabled=!ready||training||evaluating;$('reset-model').disabled=!ready||training||evaluating;
 $('train-mode').disabled=training||evaluating;$('train-opponent').disabled=training||evaluating;
 $('eval-mode').disabled=evaluating;$('eval-opponent').disabled=evaluating;
}
function showProgress(eps=model.epsilon){
 $('games').textContent=model.games;$('updates').textContent=model.updates;$('explore').textContent=Math.round(eps*100)+'%';
 const total=stats.wins+stats.draws+stats.losses;
 for(const [k,l] of [['wins','win'],['draws','draw'],['losses','loss']]){$(k).textContent=stats[k]+' '+k;$(l+'-bar').style.width=(total?100*stats[k]/total:0)+'%';}
 if(total)$('training-status').textContent=(training?'Training… ':'Paused · ')+(stats.plies/total).toFixed(1)+' moves/game · loss '+model.loss.toFixed(3);
 drawHistory();renderValues();
}
function save(){try{localStorage.setItem(key,JSON.stringify({model:model.snapshot(),stats,history}));}catch{}}
function launch(saved){
 if(worker)worker.terminate();ready=false;training=false;evaluating=false;updateControls();
 try{
  worker=new Worker('../boardgames/worker.js?v=1');
  worker.onmessage=({data:d})=>{
   if(d.type==='progress'){
    model.restore(d.model);stats=d.stats;history=d.history;ready=true;showProgress(d.epsilon);updateControls();save();
   }else if(d.type==='paused'){training=false;showProgress();updateControls();}
   else if(d.type==='evaluation-progress'){$('evaluation').textContent='Testing '+d.done+' / '+d.count+' games…';}
   else if(d.type==='evaluation'){
    evaluating=false;updateControls();const s=d.scores;
    $('evaluation').textContent=s.wins+' W · '+s.draws+' D · '+s.losses+' L | score '+Math.round(100*(s.wins+.5*s.draws)/d.count)+'% · '+d.mode+' vs '+d.opponent+' · seed '+d.seed;
   }else if(d.type==='error'){training=false;evaluating=false;updateControls();$('training-status').textContent='Error: '+d.message;$('evaluation').textContent='Operation interrupted.';}
  };
  worker.onerror=e=>{ready=false;training=false;evaluating=false;updateControls();$('training-status').textContent='Training worker unavailable: '+e.message;};
  worker.postMessage({type:'init',game,seed:seed(),model:saved?.model,stats:saved?.stats,history:saved?.history});
 }catch(err){$('training-status').textContent='Training requires Web Workers: '+err.message;}
}
$('train').onclick=()=>{
 if(!ready||evaluating)return;
 if(training){worker.postMessage({type:'pause'});$('train').disabled=true;$('training-status').textContent='Finishing current game…';return;}
 training=true;updateControls();$('training-status').textContent='Training…';
 worker.postMessage({type:'start',settings:{mode:$('train-mode').value,opponent:$('train-opponent').value}});
};
$('evaluate').onclick=()=>{
 if(!ready||training||evaluating)return;evaluating=true;updateControls();$('evaluation').textContent='Testing 0 / 10 games…';
 worker.postMessage({type:'evaluate',count:10,seed:0x4e6f7465,settings:{mode:$('eval-mode').value,opponent:$('eval-opponent').value}});
};
$('reset-model').onclick=()=>{if(!confirm('Reset neural weights and training history for '+game+'?'))return;try{localStorage.removeItem(key);}catch{}model=new A.Agent(A.rng(seed()));stats={wins:0,draws:0,losses:0,plies:0};history=[];$('training-status').textContent='Not trained yet.';$('evaluation').textContent='No evaluation yet.';showProgress();launch(null);};
window.addEventListener('resize',drawHistory);
let saved=null;try{saved=JSON.parse(localStorage.getItem(key));if(saved?.model){model.restore(saved.model);stats=saved.stats;history=saved.history;}}catch{saved=null;}
render();showProgress();launch(saved);
})();
