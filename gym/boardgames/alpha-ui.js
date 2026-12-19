(function(){
'use strict';
const Z=BoardAlpha,A=BoardAgent,game=document.documentElement.dataset.game,$=id=>document.getElementById(id),seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const key='rl-board-alpha-v1-'+game,league=new Z.League(A.rng(seed()));let stats={games:0,wins:0,draws:0,losses:0},sample=null,lastGate=0,benchmarks=[],worker=null,ready=false,busy=false,phase='idle',legacy=()=>null,saved=null;
const fmt=(x,d=3)=>Number.isFinite(x)?(x>0?'+':'')+x.toFixed(d):'—',pct=x=>Number.isFinite(x)?(100*x).toFixed(1)+'%':'—',kind=k=>k==='az-champion'||k==='az-challenger';
const text=(id,v)=>{$(id).textContent=v;};
function save(){try{localStorage.setItem(key,JSON.stringify({league:league.snapshot(),stats,lastGate,benchmarks}));text('az-storage-status','Champion league saved in this browser.');}catch(e){text('az-storage-status','Local storage unavailable or full: progress is in memory only.');}}
function renderResults(){
 const tbody=$('az-gate-history');tbody.replaceChildren();
 for(const r of league.results.slice(-8).reverse()){const row=document.createElement('tr');for(const val of ['G'+r.generation+' · '+r.mode,r.wins+'/'+r.draws+'/'+r.losses,pct(r.score),r.promoted?'Promoted':'Retained']){const c=document.createElement('td');c.textContent=val;row.appendChild(c);}tbody.appendChild(row);}
 if(!league.results.length){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=4;td.textContent='No completed tournament';tr.appendChild(td);tbody.appendChild(tr);}
 const list=$('az-league');list.replaceChildren();for(const e of [{generation:league.generation,model:league.champion.snapshot()},...league.archive.slice().reverse()]){const el=document.createElement('span');el.textContent='G'+e.generation+' · '+e.model.updates+' updates';list.appendChild(el);}
 const r=league.results.at(-1);if(r&&!busy)text('az-gate-result','G'+r.generation+' vs challenger: '+r.wins+' W · '+r.draws+' D · '+r.losses+' L · '+pct(r.score)+' · '+(r.promoted?'Promoted to G'+(r.generation+1):'Champion retained')+' · '+r.simulations+' simulations/move · '+r.mode);
 const b=benchmarks.at(-1);if(b&&!busy)text('az-bench-result',b.model+' ('+b.modelUpdates+' updates) vs '+b.opponent+': '+b.wins+' W · '+b.draws+' D · '+b.losses+' L · '+pct(b.score)+' · '+b.mode+' · '+b.simulations+' simulations/move');
}
function controls(){
 $('az-train').disabled=!ready;$('az-train').textContent=busy?'Pause / cancel after search slice':'Start Alpha training';
 $('az-gate').disabled=!ready||busy;$('az-bench').disabled=!ready||busy;$('az-reset').disabled=!ready||busy;
 for(const id of ['az-mode','az-opponent','az-sims','az-interval','az-auto-gate','az-gate-mode','az-gate-count','az-bench-model','az-bench-opponent','az-bench-mode'])$(id).disabled=busy;
 text('az-phase',!ready?'Loading':phase==='training'?'Training':phase==='promotion'?'Promotion gate':phase==='benchmark'?'Benchmark':'Idle');
}
function render(){
 const c=league.challenger,ch=league.champion;text('az-generation','Generation '+league.generation);text('az-champ-sub',league.generation?'Promoted frozen checkpoint.':'Initial random-weight checkpoint — not pretrained.');
 text('az-champ-updates',ch.updates);text('az-archives',league.archive.length);text('az-games',c.games);text('az-updates',c.updates);text('az-positions',c.positions.toLocaleString());text('az-human',c.humanGames);text('az-policy-loss',c.updates?c.policyLoss.toFixed(3):'—');text('az-value-loss',c.updates?c.valueLoss.toFixed(3):'—');
 if(sample){text('az-sample-context',sample.source+' · '+(sample.side===1?'White':'Black')+' · '+sample.move+' · '+sample.positions+' positions collected');text('az-target',fmt(sample.z));text('az-value-change',fmt(sample.valueBefore)+' → '+fmt(sample.valueAfter));text('az-policy-target',pct(sample.targetPolicy));text('az-policy-change',pct(sample.policyBefore)+' → '+pct(sample.policyAfter));text('az-sample-note',sample.steps+' Adam updates · '+sample.replay+' replay positions. The displayed policy is the most-visited candidate of the sampled search. The sample was included in the first training minibatch.');}
 else{for(const id of ['az-target','az-value-change','az-policy-target','az-policy-change'])text(id,'—');text('az-sample-context','Finish a game to see the training targets.');}
 renderResults();controls();
}
function init(){
 try{saved=JSON.parse(localStorage.getItem(key));if(saved){league.restore(saved.league);stats={...stats,...saved.stats};lastGate=saved.lastGate||0;benchmarks=saved.benchmarks||[];}}catch{saved=null;}
 try{
  worker=new Worker('../boardgames/alpha-worker.js?v=1');
  worker.onmessage=({data:d})=>{
   if(d.type==='state'){league.restore(d.league);stats=d.stats;lastGate=d.lastGate;sample=d.sample;ready=true;render();save();}
   else if(d.type==='phase'){busy=true;phase=d.phase;controls();if(phase==='promotion')text('az-gate-result','Testing frozen challenger against champion…');}
   else if(d.type==='live'){const who=d.last?(d.last.side===1?'White':'Black')+' '+d.last.move+' · '+d.last.visits+' visits · Q '+fmt(d.last.q,2):'Search running';text('az-live',d.phase+' · game '+d.index+(d.total?' / '+d.total:'')+' · ply '+d.plies+' · '+who+' · '+stats.games+' background games finished');}
   else if(d.type==='tournament-progress')text(d.phase==='promotion'?'az-gate-result':'az-bench-result','Game '+d.done+'/'+d.count+' · '+d.scores.wins+' W · '+d.scores.draws+' D · '+d.scores.losses+' L');
   else if(d.type==='gate-result'){const r=d.result;text('az-gate-result',r.wins+' W · '+r.draws+' D · '+r.losses+' L · '+pct(r.score)+' · '+(r.promoted?'Promoted to generation '+d.generation:'Champion retained'));}
   else if(d.type==='benchmark-result'){benchmarks.push(d.result);benchmarks=benchmarks.slice(-20);const b=d.result;text('az-bench-result',b.model+' vs '+b.opponent+': '+b.wins+' W · '+b.draws+' D · '+b.losses+' L · '+pct(b.score));save();}
   else if(d.type==='idle'){busy=false;phase='idle';text('az-live',d.cancelled?'Paused. An unfinished game or tournament was discarded.':'Idle · '+stats.games+' background games finished.');render();}
   else if(d.type==='error'){busy=false;phase='idle';controls();text('az-live','Alpha training error: '+d.message);}
   else if(d.type==='match-queued')text('az-match-status','Completed visible match queued for the next training boundary.');
   else if(d.type==='match-learned')text('az-match-status','Challenger learned '+d.positions+' search targets from the '+d.source+' match. Champion remains frozen.');
  };
  worker.onerror=e=>{busy=false;ready=false;controls();text('az-live','Training worker unavailable: '+e.message);};
  worker.postMessage({type:'init',game,seed:seed(),saved});
 }catch(e){text('az-live','Training worker unavailable: '+e.message);}
 render();
}
function launch(type,settings){if(!ready||busy)return;busy=true;phase=type==='start'?'training':type==='gate'?'promotion':'benchmark';controls();worker.postMessage({type,settings});}
const sims=()=>Number($('az-sims').value);
const gateSettings=()=>({simulations:sims(),mode:$('az-gate-mode').value,count:Number($('az-gate-count').value),seed:0x7b2d29,model:'challenger'});
$('az-train').onclick=()=>{if(!ready)return;if(busy){worker.postMessage({type:'pause'});text('az-live','Pausing…');return;}const opp=$('az-opponent').value,l=legacy();if(['a','b'].includes(opp)&&!l?.[opp]){text('az-live','Models A/B are not ready yet.');return;}launch('start',{simulations:sims(),mode:$('az-mode').value,opponent:opp,legacy:l,autoGate:$('az-auto-gate').checked,interval:Number($('az-interval').value),gateCount:Number($('az-gate-count').value),gateMode:$('az-gate-mode').value});};
$('az-gate').onclick=()=>launch('gate',gateSettings());
$('az-bench').onclick=()=>{const opponent=$('az-bench-opponent').value,l=legacy();if(['a','b'].includes(opponent)&&!l?.[opponent]){text('az-live','Models A/B are not ready yet.');return;}launch('benchmark',{simulations:sims(),model:$('az-bench-model').value,opponent,mode:$('az-bench-mode').value,count:6,seed:0xa15e8b,legacy:l});};
$('az-reset').onclick=()=>{if(!confirm('Reset Alpha champion, challenger and historical champions?'))return;benchmarks=[];worker.postMessage({type:'reset'});text('az-gate-result','No completed promotion tournament.');text('az-bench-result','No benchmark yet.');};
function freeze(){return {'az-champion':Z.clone(league.champion),'az-challenger':Z.clone(league.challenger)};}
function inspect(g,k,m,random){const d=Z.search(g,m,{simulations:Number($('az-play-sims').value),random});if(d)d.kind=k;return d;}
function sendMatch(trace,winner,source){if(!ready||!trace.length)return false;worker.postMessage({type:'match',trace,winner,source});text('az-match-status','Sending actual search targets and game outcome to the challenger…');return true;}
function drawTree(d,opt,field=$){
 const c=field('az-tree'),ctx=c.getContext('2d'),dark=document.documentElement.dataset.theme==='dark',ink=dark?'#dcebe2':'#244039',muted=dark?'#a2b5ad':'#64796c';
 ctx.clearRect(0,0,c.width,c.height);const list=d.options.slice(0,5);if(!list.includes(opt))list[list.length-1]=opt;const rootX=280,rootY=38,branchY=119;
 ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillStyle=ink;ctx.fillText('Root · '+d.details.total+' visits',rootX,19);
 for(let i=0;i<list.length;i++){const o=list[i],x=(i+.5)*c.width/list.length,selected=o===opt;ctx.strokeStyle=selected?'#45a688':'#9baea29c';ctx.lineWidth=1+5*o.score;ctx.beginPath();ctx.moveTo(rootX,rootY+8);ctx.lineTo(x,branchY-10);ctx.stroke();ctx.fillStyle=selected?'#45a688':'#9baea2';ctx.beginPath();ctx.arc(x,branchY,5+13*Math.sqrt(o.score),0,Math.PI*2);ctx.fill();
  ctx.fillStyle=ink;ctx.font='bold 11px monospace';const l=o.label.length>16?o.label.slice(0,13)+'…':o.label;ctx.fillText(l,x,branchY+28);ctx.fillStyle=muted;ctx.font='11px sans-serif';ctx.fillText(o.visits+' visits',x,branchY+45);ctx.fillText('P '+pct(o.prior),x,branchY+60);ctx.fillText('Q '+fmt(o.q,2),x,branchY+75);
 }
 ctx.beginPath();ctx.arc(rootX,rootY,8,0,Math.PI*2);ctx.fillStyle='#45a688';ctx.fill();ctx.font='11px sans-serif';ctx.fillStyle=muted;ctx.fillText('Top root branches · selected candidate highlighted',rootX,c.height-8);
}
function forward(model,x){const out=Array.from(model.net.forward(x));return {acts:model.net.lastActs.map(a=>Array.from(a)),out};}
function drawNetwork(d,opt,model,field=$){
 const c=field('az-network'),ctx=c.getContext('2d'),dark=document.documentElement.dataset.theme==='dark',ink=dark?'#dcebe2':'#244039',muted=dark?'#a2b5ad':'#64796c';ctx.clearRect(0,0,c.width,c.height);
 const all=[{title:'POSITION VALUE PASS',x:d.net.x,head:1},{title:'CANDIDATE POLICY PASS',x:d.net.actions[opt.index],head:0}];
 for(let k=0;k<2;k++){const a=all[k],f=forward(model,a.x),offset=k*163,act=f.acts;act[3]=[f.out[0],Math.tanh(f.out[1])];
  const layouts=[{x:10,y:49,c:14,dx:8,dy:8,r:2.8},{x:211,y:48,c:4,dx:15,dy:11,r:4.5},{x:373,y:61,c:2,dx:16,dy:12,r:4.5},{x:510,y:65,c:1,dx:0,dy:46,r:8}];
  const coords=act.map((arr,l)=>arr.map((_,i)=>{const q=layouts[l];return [q.x+i%q.c*q.dx,offset+q.y+Math.floor(i/q.c)*q.dy];}));
  ctx.fillStyle=ink;ctx.textAlign='left';ctx.font='bold 12px sans-serif';ctx.fillText(a.title,10,offset+16);ctx.font='11px sans-serif';ctx.fillStyle=muted;['158 inputs','32 ReLU','16 ReLU','2 heads'].forEach((v,i)=>ctx.fillText(v,layouts[i].x,offset+33));
  for(let l=0;l<3;l++){const n=act[l+1].length;for(let j=0;j<n;j++){let best=-1,mag=0,sign=0;for(let i=0;i<act[l].length;i++){const v=act[l][i]*model.net.W[l][i*n+j];if(Math.abs(v)>mag){mag=Math.abs(v);best=i;sign=v;}}if(best<0)continue;const [x,y]=coords[l][best],[u,v]=coords[l+1][j];ctx.strokeStyle=sign>=0?'#4eaa8d45':'#e38a5f45';ctx.lineWidth=.5+Math.min(1,mag);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();}}
  for(let l=0;l<4;l++){const max=Math.max(.001,...act[l].map(Math.abs));act[l].forEach((v,i)=>{const [x,y]=coords[l][i];ctx.globalAlpha=v===0?.3:.25+.75*Math.abs(v)/max;ctx.fillStyle=v>0?'#51b795':v<0?'#df8b63':'#8a9591';ctx.beginPath();ctx.arc(x,y,layouts[l].r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;if(l===3&&i===a.head){ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);ctx.stroke();}});}
  ctx.fillStyle=muted;ctx.textAlign='center';ctx.font='10px monospace';ctx.fillText('P '+fmt(f.out[0],2),510,offset+84);ctx.fillText('V '+fmt(Math.tanh(f.out[1]),2),510,offset+130);
  if(k===0){ctx.strokeStyle='#8a95914d';ctx.beginPath();ctx.moveTo(0,162);ctx.lineTo(c.width,162);ctx.stroke();}
 }
}
function renderDecision(d,opt,model,field=$){
 const set=(id,v)=>{field(id).textContent=v;};
 set('az-search-summary',d.details.simulations+' simulations · '+d.details.nodes+' expanded nodes · depth '+d.details.depth);
 const digits=$('decimals').checked?3:1;set('az-root-value',fmt(d.details.rootValue,digits));set('az-search-value',fmt(d.details.searchValue,digits));set('az-selected-q',fmt(opt.q,digits));set('az-candidate-prior','Neural prior '+pct(opt.prior));set('az-candidate-visits',opt.visits+' / '+d.details.total+' visits');
 set('az-candidate-logit','Policy logit '+fmt(model.net.forward(d.net.actions[opt.index])[0]));
 const list=field('az-variation');list.replaceChildren();for(const v of opt.pv){const el=document.createElement('span');el.textContent=v;list.appendChild(el);}drawTree(d,opt,field);drawNetwork(d,opt,model,field);
}
window.AlphaLab={kind,freeze,inspect,renderDecision,sendMatch,registerLegacy:fn=>{legacy=fn;}};
init();
})();
