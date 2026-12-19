/* Neural afterstate Monte Carlo control with replay; no search in the learned policy. */
(function(root){
'use strict';
const R=typeof module==='object'&&module.exports?require('./rules.js'):root.BoardRules;
const NN=typeof module==='object'&&module.exports?require('../nn.js'):root.NN;
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const choose=(a,random)=>a[Math.floor(random()*a.length)];
const SIZE=146;
function features(s,side){
 const x=new Float32Array(SIZE), chess=s.game==='chess', vals=chess?[0,1,3,3.25,5,9,0]:[0,1,1.8];
 for(let i=0;i<64;i++){
  const p=s.b[i]*side;if(!p)continue;
  const j=side===1?i:63-i,k=Math.abs(p),sign=Math.sign(p);
  x[j]=sign*(chess?k/6:k/2);x[64+j]=sign;
  const offset=128+(sign>0?0:6)+k-1;
  x[offset]+=1/(chess?8:12);
  x[140]+=sign*vals[k]/(chess?39:12);
  x[141]+=sign*(3.5-Math.max(Math.abs(R.row(i)-3.5),Math.abs(R.col(i)-3.5)))/32;
  if(k===1)x[142]+=sign*(7-R.row(sign>0?j:63-j))/56;
 }
 x[143]=(s.turn===side?1:-1);x[144]=Math.min(s.quiet/100,1);
 if(chess)x[145]=((side===1?(s.rights&3):((s.rights>>2)&3))?1:0)-((side===1?((s.rights>>2)&3):(s.rights&3))?1:0);
 return x;
}
function heuristic(s,side){
 const v=s.game==='chess'?[0,1,3.2,3.3,5,9,0]:[0,1,1.8];
 let sum=0;
 for(let i=0;i<64;i++){const p=s.b[i];if(p){const sign=Math.sign(p),k=Math.abs(p);sum+=side*sign*(v[k]+.025*(3.5-Math.max(Math.abs(R.row(i)-3.5),Math.abs(R.col(i)-3.5)))+(k===1?.025*(sign===1?7-R.row(i):R.row(i)):0));}}
 return sum;
}
function search(s,depth,alpha,beta){
 const moves=R.legal(s),end=R.outcome(s,moves);
 if(end)return end.winner===0?0:end.winner===s.turn?1000+depth:-1000-depth;
 if(!depth)return heuristic(s,s.turn);
 let best=-Infinity;
 for(const m of moves){const score=-search(R.apply(s,m),depth-1,-beta,-alpha);best=Math.max(best,score);alpha=Math.max(alpha,score);if(alpha>=beta)break;}
 return best;
}
function minimax(game,random,depth=2){
 let best=-Infinity,ties=[];
 for(const m of game.moves){const value=-search(R.apply(game.s,m),depth-1,-Infinity,Infinity);if(value>best+1e-8){best=value;ties=[m];}else if(Math.abs(value-best)<1e-8)ties.push(m);}
 return choose(ties,random);
}
class Agent {
 constructor(random=Math.random){this.random=random;this.net=new NN.MLP([SIZE,32,16,1],random);this.replay=[];this.pos=0;this.games=0;this.updates=0;this.loss=0;}
 get epsilon(){return Math.max(.10,.55-.45*this.games/800);}
 value(x){return Math.tanh(this.net.forward(x)[0]);}
 score(s,m){return this.value(features(R.apply(s,m),s.turn));}
 ranked(g){return g.moves.map(m=>({m,value:this.score(g.s,m)})).sort((a,b)=>b.value-a.value);}
 choose(g,explore=false,random=this.random){if(explore&&random()<this.epsilon)return choose(g.moves,random);const ranked=this.ranked(g);const best=ranked[0].value;return choose(ranked.filter(o=>Math.abs(o.value-best)<1e-7),random).m;}
 learn(trace,winner){
  // Each stored afterstate is canonicalised to the side that just moved.
  // Discounted terminal return is +1 win, -1 loss, 0 draw; no heuristic reward.
  for(const {x,side,ply} of trace){const y=winner*side*Math.pow(.995,trace.totalPly-ply);this.replay[this.pos]={x,y};this.pos=(this.pos+1)%8192;}
  this.games++;
  if(!this.replay.length)return;
  for(let k=0;k<Math.min(10,Math.ceil(trace.length/16));k++){
   let loss=0;
   const batch=Array.from({length:32},()=>{const {x,y}=choose(this.replay,this.random),v=this.value(x),err=v-y;loss+=err*err;return {x,grad:Float32Array.of(err*(1-v*v))};});
   this.net.train(batch,.001);this.updates++;this.loss=.95*this.loss+.05*loss/batch.length;
  }
 }
 snapshot(){return {W:this.net.W.map(x=>Array.from(x)),b:this.net.b.map(x=>Array.from(x)),games:this.games,updates:this.updates,loss:this.loss};}
 restore(o){if(!o||!Array.isArray(o.W)||!Array.isArray(o.b)||o.W.length!==this.net.W.length||o.b.length!==this.net.b.length)throw Error('Invalid weights');for(let i=0;i<this.net.W.length;i++){if(o.W[i].length!==this.net.W[i].length||o.b[i].length!==this.net.b[i].length||!o.W[i].every(Number.isFinite)||!o.b[i].every(Number.isFinite))throw Error('Invalid weights');this.net.W[i].set(o.W[i]);this.net.b[i].set(o.b[i]);}this.games=o.games||0;this.updates=o.updates||0;this.loss=o.loss||0;}
}
function start(game,mode,random){
 const g=new R.Game(game);
 if(mode==='endgame'){
  for(let tries=0;tries<200;tries++){
   const b=new Int8Array(64),side=random()<.5?1:-1,turn=random()<.5?1:-1;
   if(game==='chess'){
    const put=(piece)=>{let i;do{i=Math.floor(random()*64);}while(b[i]);b[i]=piece;};
    put(6);put(-6);put(side*(random()<.5?5:4));
    let s=R.state(game,b,turn);
    if(R.inCheck(s,-turn)||R.outcome(s,R.legal(s)))continue;
    return (g.load(s),g);
   }else{
    const squares=Array.from({length:64},(_,i)=>i).filter(i=>(R.row(i)+R.col(i))%2);
    for(const t of [1,-1])for(let j=0,n=2+Math.floor(random()*3);j<n;j++){
     const i=squares.splice(Math.floor(random()*squares.length),1)[0];b[i]=t*(R.row(i)===(t===1?0:7)||random()<.45?2:1);
    }
    const s=R.state(game,b,turn);if(R.outcome(s,R.legal(s)))continue;return (g.load(s),g);
   }
  }
 }
 if(mode==='openings'){const count=Math.floor(random()*9);for(let i=0;i<count&&!g.result;i++)g.step(choose(g.moves,random));}
 return g;
}
function moveFor(g,kind,agent,random,explore=false){
 if(kind==='random')return choose(g.moves,random);
 if(kind==='minimax')return minimax(g,random);
 return agent.choose(g,explore,random);
}
function episode(game,agent,{random=Math.random,mode='openings',opponent='random',training=true,side=1,maxPly=game==='chess'?180:140}={}){
 const g=start(game,mode,random), trace=[];let count=0;
 while(!g.result&&count<maxPly){
  const t=g.s.turn,learner=t===side||opponent==='self';
  const m=moveFor(g,learner?'neural':opponent,agent,random,training&&learner);
  g.step(m);count++;
  if(training&&learner)trace.push({x:features(g.s,t),side:t,ply:count});
 }
 const result=g.result||{winner:0,reason:'Training move limit'};
 if(training){trace.totalPly=count;agent.learn(trace,result.winner);}
 return {winner:result.winner,reason:result.reason,score:result.winner*side,plies:count};
}
const api={Agent,features,rng,choose,heuristic,minimax,start,moveFor,episode,SIZE};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BoardAgent=api;
})(typeof globalThis!=='undefined'?globalThis:this);
