'use strict';
// A route-safety teacher and neural student for Lantern Maze. The teacher is a
// model-based controller, not a learned policy. Neural logits can be combined
// with the teacher's safety scores, or evaluated alone.
(function(root){
 const C=typeof module==='object'&&module.exports?require('./chase.js'):root.Chase;
 const {W,H}=C,N=W*H,opp=[1,0,3,2],idx=(x,y)=>y*W+x;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function random(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};}
 function teacher(e,visits=null){
   e.refreshMaps();const h=idx(e.hero.x,e.hero.y),links=e.links,dm=e.maps.danger,pm=e.maps.pale;
   const ranks=new Float32Array(4).fill(-1000),features=new Float32Array(4*12+6);
   const close=v=>v<0?25:v;
   // Possible first-step collisions with a dangerous wisp, including random turns.
   const dangerNext=new Set();
   for(const g of e.wisps){
     if(g.home||g.pale)continue;
     const i=idx(g.x,g.y);dangerNext.add(i);
     if((e.steps+1)%e.level.period!==0)for(let d=0;d<4;d++){
       const n=links[i][d];if(n>=0&&(d!==opp[g.dir]||links[i].filter(v=>v>=0).length===1))dangerNext.add(n);
     }
   }
   for(let a=0;a<4;a++){
     const n=links[h][a];if(n<0){features[a*12]=1;continue;}
     const lantern=e.food[n]===2,safe=e.pale>2||lantern;
     // Search a 16-step horizon for food reachable before the nearest chaser.
     // Costs grow near danger; expansion keeps a per-cell best cost and elapsed depth.
     const cost=new Float32Array(N).fill(Infinity),depth=new Int16Array(N).fill(99);
     cost[n]=1;depth[n]=1;
     const q=[n];let bestFood=Infinity,bestLantern=Infinity,bestEscape=-1,bestPale=Infinity,bestMargin=-99;
     let reachable=0;
     for(let j=0;j<q.length;j++){
       const u=q[j],t=depth[u],v=cost[u],distance=close(dm[u]);
       const margin=distance-t*.72;
       if(e.food[u]&&v<bestFood)bestFood=v;
       if(e.food[u]===2&&v<bestLantern)bestLantern=v;
       if(pm[u]===0&&v<bestPale)bestPale=v;
       bestMargin=Math.max(bestMargin,margin);
       bestEscape=Math.max(bestEscape,Math.min(13,distance)-t*.22);
       reachable++;
       if(t>=16||v>22)continue;
       for(const o of links[u]){
         if(o<0||o===h&&t===1)continue;
         const d=close(dm[o]);
         // Food beyond a nearby pursuer is not a viable target unless a lantern is available.
         const threat=safe||e.food[o]===2?0:Math.max(0,2.8-d)*3+Math.max(0,(t+1)*.65-d)*.38;
         const next=v+1+threat;
         if(next+.001<cost[o]){cost[o]=next;depth[o]=t+1;q.push(o);}
       }
     }
     const d=close(dm[n]),p=close(pm[n]),food=Number(e.food[n]>0),localDegree=links[n].filter(v=>v>=0).length;
     const immediate=!safe&&dangerNext.has(n);
     const revisit=visits?Math.min(8,visits[n]||0):0;
     const route=Number.isFinite(bestFood)?bestFood:Math.min(42,close(e.maps.seed[n])+9);
     const lanternCost=Number.isFinite(bestLantern)?bestLantern:30;
     const hunting=e.pale>4&&p<Math.min(8,e.pale-2);
     let val= -route*1.8 + food*3.6 + (lantern?6:0) + Math.min(12,d)*.45 + bestEscape*.28 - revisit*.075;
     if(!safe){val-=Math.max(0,5-d)**2*1.8;val-=immediate?120:0;val+=localDegree===1?-4:0;val+=Math.max(0,7-d)*Math.max(0,10-lanternCost)*.16;}
     if(hunting)val+=Math.max(0,7-p)*1.0;
     if(a===opp[e.hero.dir])val-=.10;
     ranks[a]=val;
     const o=a*12;features.set([0,food,lantern?1:0,Math.min(d,25)/25,Math.min(p,25)/25,Math.min(route,42)/42,Math.min(lanternCost,30)/30,immediate?1:0,localDegree/4,Math.min(reachable,100)/100,Math.min(13,bestEscape)/13,revisit/8],o);
   }
   features.set([e.pale/e.level.pale,e.left/e.total,e.level.id/5,e.hero.dir===0?1:0,e.hero.dir===1?1:0,e.hero.dir===2?1:0],48);
   return {ranks,features};
 }
 // Short-horizon model-based safety search. Predict enemy pursuit using the
 // actual game rules; randomness is disabled for the predictive rollout, not the game.
 function clone(e){
   const x=Object.assign(Object.create(Object.getPrototypeOf(e)),e);
   x.hero={...e.hero};x.wisps=e.wisps.map(g=>({...g}));x.food=e.food.slice();
   x.maps={seed:new Int16Array(N),lantern:new Int16Array(N),danger:new Int16Array(N),pale:new Int16Array(N)};
   x.mapsDirty=true;x.shaping=null;x.random=()=>.5;return x;
 }
 function safety(e,ranks){
   e.refreshMaps();const h=idx(e.hero.x,e.hero.y),danger=e.maps.danger[h];
   if(e.pale>6||danger<0||danger>9)return ranks;
   const scores=new Float32Array(ranks),base=e.eaten;
   const evalNode=(x,depth)=>{
     if(x.result==='caught'||x.livesLeft<e.livesLeft)return -1000;
     if(x.result==='cleared')return 1000;
     x.refreshMaps();const p=idx(x.hero.x,x.hero.y),d=x.maps.danger[p],safe=x.pale>1||d<0;
     const dist=d<0?14:d,food=x.maps.seed[p];
     return (x.eaten-base)*3.0+Math.min(12,dist)*1.7-Math.max(0,5-dist)**2*2.6-(food<0?0:food)*.35+(safe?8:0)+(x.pale>0?x.pale*.17:0);
   };
   for(let a=0;a<4;a++){
     if(e.links[h][a]<0)continue;
     const x=clone(e);x.step(a);
     let beam=[{x,score:evalNode(x,1),min:evalNode(x,1)}];
     for(let t=2;t<=5;t++){
       const next=[];
       for(const b of beam){
         if(b.x.result||b.x.livesLeft<e.livesLeft){next.push(b);continue;}
         const p=idx(b.x.hero.x,b.x.hero.y);
         for(let d=0;d<4;d++){if(b.x.links[p][d]<0)continue;const y=clone(b.x);y.step(d);
           const v=evalNode(y,t),min=Math.min(b.min,v);next.push({x:y,score:v+.20*min,min});}
       }
       next.sort((a,b)=>b.score-a.score);beam=next.slice(0,3);if(!beam.length)break;
     }
     const b=beam[0];scores[a]+=b?b.score*.95:-100;
   }
   return scores;
 }
 function argmax(values){let b=0;for(let i=1;i<values.length;i++)if(values[i]>values[b])b=i;return b;}
 function create(net=null,mode='guided'){
   let visits=new Uint16Array(N),last=-1;
   return {reset(){visits.fill(0);last=-1;},act(e){
     const pos=idx(e.hero.x,e.hero.y);if(pos!==last){visits[pos]++;last=pos;}
     const {ranks,features}=teacher(e,visits);
     let scores=mode==='neural'?ranks:safety(e,ranks);
     if(net){const logits=net.forward(features);scores=Float32Array.from(logits,(v,a)=>mode==='neural'?(features[a*12]?-1000:v):scores[a]+clamp(v,-4,4)*.7);}
     const action=argmax(scores);return {action,features,ranks,scores};
   }};
 }
 const api={teacher,create,argmax,random,F:54};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ChaseAdvanced=api;
})(this);
