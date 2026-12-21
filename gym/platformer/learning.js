'use strict';
// Platformer-only learning improvements; other Gym agents keep their original DQN.
(function(root){
  const N=typeof module==='object'&&module.exports?require('../nn.js'):root.NN;
  const clone=net=>{const c=net.blank?net.blank():new N.MLP(net.sizes,()=>.5);c.copyFrom(net);return c;};
  const argmax=q=>{let a=0;for(let i=1;i<q.length;i++)if(q[i]>q[a])a=i;return a;};
  const DEFAULTS={lr:.0002,gamma:.99,epsStart:.25,epsEnd:.02,epsSteps:60000,successEps:.01,batch:24,trainEvery:4,syncEvery:1000,nStep:3,alpha:.6,beta:.4,eliteFraction:.25,imitationWeight:.5,burst:4,verifyEvery:5,masteredFraction:.8,jumpPenalty:.15};
  const BOUNDS={lr:[.000001,.005],gamma:[.8,.999],epsStart:[0,1],epsEnd:[0,1],epsSteps:[100,500000],successEps:[0,1],batch:[8,64],trainEvery:[1,32],syncEvery:[100,10000],nStep:[1,10],alpha:[0,1],beta:[0,1],eliteFraction:[0,.8],imitationWeight:[0,2],burst:[1,12],verifyEvery:[1,20],masteredFraction:[0,1],jumpPenalty:[0,1]};
  const integers=new Set(['epsSteps','batch','trainEvery','syncEvery','nStep','burst','verifyEvery']);
  const PRESETS={
    balanced:{...DEFAULTS},
    consolidate:{...DEFAULTS,lr:.0001,epsStart:.10,successEps:.002,eliteFraction:.45,imitationWeight:1,masteredFraction:.9},
    explore:{...DEFAULTS,lr:.0003,epsStart:.45,epsEnd:.05,successEps:.03,burst:6,eliteFraction:.15,masteredFraction:.5},
    baseline:{...DEFAULTS,nStep:1,alpha:0,beta:0,eliteFraction:0,imitationWeight:0,burst:1,masteredFraction:0,jumpPenalty:0}
  };
  function settings(raw={}){
    const out={};for(const [k,[lo,hi]] of Object.entries(BOUNDS)){
      const v=Number(raw[k]??DEFAULTS[k]);out[k]=Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):DEFAULTS[k];if(integers.has(k))out[k]=Math.round(out[k]);
    }out.epsEnd=Math.min(out.epsStart,out.epsEnd);return out;
  }
  // Fenwick tree for proportional prioritized replay: O(log N) update/sample.
  class Priorities{
    constructor(n){this.n=n;this.tree=new Float64Array(n+1);this.weights=new Float64Array(n);}
    set(i,v){const delta=v-this.weights[i];this.weights[i]=v;for(let j=i+1;j<=this.n;j+=j&-j)this.tree[j]+=delta;}
    total(){let sum=0;for(let j=this.n;j>0;j-=j&-j)sum+=this.tree[j];return sum;}
    pick(u){let i=0,sum=0,bit=1;while(bit*2<=this.n)bit*=2;for(;bit;bit>>=1){const j=i+bit;if(j<=this.n&&sum+this.tree[j]<=u){sum+=this.tree[j];i=j;}}return Math.min(this.n-1,i);}
  }
  // Lexicographic comparison: completion, then furthest progress (if not clear),
  // then shortest time to clear, then coins, then score. No trade across courses.
  function compareOutcome(a,b){
    if(a.cleared!==b.cleared)return a.cleared?1:-1;
    if(!a.cleared)return Math.abs(a.progress-b.progress)<1e-7?0:a.progress>b.progress?1:-1;
    for(const [x,y] of [[b.decisions,a.decisions],[a.coins,b.coins],[a.gameScore,b.gameScore]]){
      if(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)>1e-7)return x>y?1:-1;
    }
    return 0;
  }
  function compareCourses(candidate,incumbent){
    if(!incumbent)return 1;
    if(candidate.length!==incumbent.length)return -1;
    const comparisons=candidate.map((s,j)=>s.level===incumbent[j].level?compareOutcome(s,incumbent[j]):-1);
    return comparisons.some(x=>x<0)?-1:comparisons.some(x=>x>0)?1:0;
  }
  class Learner extends N.DQNAgent{
    constructor(inputs,actions,options={}){
      const cfg=settings(options);super(inputs,actions,{...options,...cfg});this.config=cfg;this.configHistory=[{step:0,config:{...cfg}}];this.importedTuningHistory=[];
      this.priority=new Float32Array(this.capacity);this.priorities=new Priorities(this.capacity);this.discounts=new Float32Array(this.capacity);this.pendingSteps=[];this.maxPriority=1;
      this.elites=new Map();this.trajectory=[];this.level=0;this.visits=new Set();
      this.completed=0;this.rejected=0;this.recoveryCount=0;
      this.successes=new Map();this.skills=new Map();this.levelAttempts=new Map();this.memoryRevision=0;
      this.consolidation=null;this.consolidationRuns=0;this.lastConsolidation=new Map();this.acting=null;this.episodeEpsilon=0;
      this.episodeMode='practice';this.explored=0;this.skillSeeds=[17,37,61];
      this.Env=options.Env||null;
    }
    beginEpisode(level){
      this.level=level;this.trajectory=[];this.explored=0;this.pendingSteps=[];this.burstLeft=0;
      const n=this.levelAttempts.get(level)||0,skill=this.skills.get(level);
      // A stable policy for an entire attempt. Verification is genuinely greedy.
      // Once a skill is certified, exploit it on four of every five episodes.
      const useSkill=!this.protectedMode&&skill&&this.config.masteredFraction>0&&((n*37)%100)<100*this.config.masteredFraction;
      this.episodeMode=useSkill?'mastered':n%this.config.verifyEvery===0?'verify':'practice';
      this.acting=clone(this.episodeMode==='mastered'?skill.net:this.net);
      this.episodeEpsilon=this.episodeMode==='practice'?(this.successes.has(level)?Math.min(this.config.successEps,this.exploration):this.exploration):0;
    }
    choose(features,explore=true){
      const greedy=argmax((this.acting||this.net).forward(features));
      if(explore&&this.burstLeft>0){this.burstLeft--;this.explored++;return this.burstAction;}
      if(explore&&this.random()<this.episodeEpsilon){this.explored++;this.burstAction=Math.floor(this.random()*this.actions.length);this.burstLeft=this.config.burst-1;return this.burstAction;}
      return greedy;
    }
    remember(s,a,r,s2,done,avoidableJump=false){
      // Keep every transition in normal replay; retain a separate compact copy
      // of the best completed trajectory per world, even after ring eviction.
      this.visits.add(this.level);
      const encode=x=>Int16Array.from(x,v=>Math.max(-32767,Math.min(32767,Math.round(v*4096))));
      if(this.trajectory.length<2048)this.trajectory.push({s:encode(s),a,r,s2:encode(s2),done,avoidableJump:!!avoidableJump});
      const k=this.pos;this.priority[k]=this.maxPriority;this.priorities.set(k,Math.pow(this.maxPriority,this.config.alpha));this.discounts[k]=this.gamma;
      // Insert ordinary transitions as usual, then extend recent targets to n steps.
      // The base implementation may train once here on the valid one-step target.
      super.remember(s,a,r,s2,done);
      this.pendingSteps.push({k,r});
      let sum=0,discount=1;
      for(let i=this.pendingSteps.length-1;i>=0;i--){
        const p=this.pendingSteps[i];sum=p.r+this.gamma*sum;discount*=this.gamma;
        this.mem.r[p.k]=sum;this.discounts[p.k]=discount;this.mem.d[p.k]=done?1:0;
        if(this.compact){const offset=p.k*this.inputs;for(let j=0;j<this.inputs;j++)this.mem.s2[offset+j]=Math.max(-32767,Math.min(32767,Math.round(s2[j]*4096)));}
        else this.mem.s2.set(s2,p.k*this.inputs);
      }
      if(this.pendingSteps.length>=Math.min(this.config.nStep,this.capacity))this.pendingSteps.shift();
      if(done)this.pendingSteps=[];
    }
    finishEpisode(progress,cleared,eligible=true){
      this.completed++;
      this.levelAttempts.set(this.level,(this.levelAttempts.get(this.level)||0)+1);
      const old=this.elites.get(this.level), score=cleared?1:Math.min(.999,progress);
      if(eligible&&cleared&&this.trajectory.length){
        // Never replace a success with a failure. Keep diverse successful traces
        // (bounded, prefer shorter successful runs). No route playback at inference.
        const records=this.successes.get(this.level)||[];
        const trace=this.trajectory.map(t=>({s:t.s,a:t.a,avoidableJump:t.avoidableJump}));
        if(this.trajectory[this.trajectory.length-1].done){
          const previous=records.find(x=>x.length===trace.length&&x.every((t,i)=>t.a===trace[i].a));
          if(!previous){records.push(trace);records.sort((a,b)=>a.length-b.length);if(records.length>4)records.pop();this.successes.set(this.level,records);this.memoryRevision++;}
          if(!this.skills.has(this.level)&&!this.consolidation&&this.Env)this.startConsolidation(this.level,this.acting,this.explored===0);
        }
      }
      if(eligible&&(!old||score>old.score+1e-7)){
        const path=this.trajectory, samples=[];
        // Five-step returns credit the earlier actions leading to a useful outcome.
        for(let i=0;i<path.length;i++){
          let r=0,discount=1,last=path[i];
          for(let j=i;j<Math.min(i+5,path.length);j++){
            last=path[j];r+=discount*last.r;discount*=this.gamma;if(last.done)break;
          }
          samples.push({s:path[i].s,a:path[i].a,r,s2:last.s2,done:last.done,discount});
        }
        this.elites.set(this.level,{score,samples});
      }
      this.trajectory=[];
      // A completed episode always triggers a learning update, including short failures.
      if(this.size>0)this.learn();
    }
    learn(){
      if(!this.size)return;
      const n=this.inputs,batch=[],weights=[],elite=[...this.elites.values()].filter(e=>e.samples.length);
      const decode=x=>Float32Array.from(x,v=>v/4096);
      for(let b=0;b<this.batch;b++){
        let s,s2,a,r,done,discount=this.gamma,k=-1,importance=1;
        const u=this.random();
        if(elite.length&&u<this.config.eliteFraction){
          const pool=elite[Math.floor(this.random()*elite.length)].samples;
          const e=pool[Math.floor(this.random()*pool.length)];
          s=decode(e.s);s2=decode(e.s2);({a,r,done,discount}=e);
        }else{
          const total=this.priorities.total();
          k=total>0?this.priorities.pick(this.random()*total):Math.floor(this.random()*this.size);
          if(k>=this.size)k=Math.floor(this.random()*this.size);
          const probability=total>0?this.priorities.weights[k]/total:1/this.size;
          importance=Math.pow(Math.max(1e-12,this.size*probability),-this.config.beta);
          discount=this.discounts[k]||this.gamma;
          s=this.mem.s.subarray(k*n,k*n+n);s2=this.mem.s2.subarray(k*n,k*n+n);
          if(this.compact){s=decode(s);s2=decode(s2);}
          a=this.mem.a[k];r=this.mem.r[k];done=this.mem.d[k];
        }
        const target=r+(done?0:discount*this.target.forward(s2)[argmax(this.net.forward(s2))]);
        const q=this.net.forward(s),err=q[a]-target,grad=new Float32Array(q.length);
        grad[a]=Math.max(-1,Math.min(1,err));
        if(k>=0){this.priority[k]=.01+Math.min(20,Math.abs(err));this.maxPriority=Math.max(this.maxPriority,this.priority[k]);this.priorities.set(k,Math.pow(this.priority[k],this.config.alpha));}
        batch.push({x:new Float32Array(s),grad});weights.push(importance);
      }
      const maxWeight=Math.max(1,...weights);batch.forEach((item,i)=>{for(let j=0;j<item.grad.length;j++)item.grad[j]*=weights[i]/maxWeight;});
      this.net.train(batch,this.lr);
      // Auxiliary supervised large-margin loss: DQN rewards alone need not make
      // successful actions greedy. Train from the observations, not tile positions.
      if(this.successes.size&&this.config.imitationWeight>0)this.imitation(this.net,Math.max(1,Math.round(this.batch*this.config.imitationWeight)),Math.min(this.lr,1e-4));
    }
    imitation(net,count=24,lr=3e-4,focus=null){
      const levels=[...this.successes.keys()];if(!levels.length)return;
      const batch=[];
      for(let i=0;i<count;i++){
        const level=focus!==null&&i%2===0?focus:levels[Math.floor(this.random()*levels.length)];
        const records=this.successes.get(level);if(!records?.length)continue;
        const trace=records[Math.floor(this.random()*records.length)],t=trace[Math.floor(this.random()*trace.length)];
        if(this.config.jumpPenalty>0&&t.avoidableJump)continue; // do not imitate a known wasteful takeoff
        const x=Float32Array.from(t.s,v=>v/4096),q=net.forward(x),grad=new Float32Array(q.length);
        let rival=-1;for(let a=0;a<q.length;a++)if(a!==t.a&&(rival<0||q[a]>q[rival]))rival=a;
        const margin=.5+q[rival]-q[t.a];
        if(margin>0){grad[rival]=Math.min(1,margin);grad[t.a]=-grad[rival];}
        batch.push({x,grad});
      }
      if(batch.length)net.train(batch,lr);
    }
    startConsolidation(level,candidate=null,verifyFirst=false){
      if(this.protectedMode||this.config.imitationWeight===0||this.consolidation||!this.Env||!this.successes.has(level)||this.skills.has(level))return false;
      const n=this.levelAttempts.get(level)||0,last=this.lastConsolidation.get(level);
      if(last!==undefined&&n-last<5)return false;
      this.lastConsolidation.set(level,n);
      this.consolidation={level,net:clone(candidate||this.net),phase:verifyFirst?'verify':'fit',updates:0,round:0,seedIndex:0,env:null,decisions:0};
      return true;
    }
    consolidationTick(budget=8){
      const c=this.consolidation;if(!c)return null;
      if(c.phase==='fit'){
        this.imitation(c.net,24,3e-4,c.level);c.updates++;
        if(c.updates%12===0){c.phase='verify';c.env=null;c.seedIndex=0;}
        return null;
      }
      for(let i=0;i<budget;i++){
        if(!c.env){let seed=this.skillSeeds[c.seedIndex];c.env=new this.Env({level:c.level,random:()=>((seed=seed*16807%2147483647)/2147483647)});c.decisions=0;}
        const e=c.env,o=e.step(this.actions[argmax(c.net.forward(e.features()))]);c.decisions++;
        if(!o.done&&c.decisions<4000)continue;
        if(o.result!=='cleared'){
          c.round++;c.env=null;c.seedIndex=0;
          if(c.imported||c.round>=20){this.consolidationRuns++;this.consolidation=null;return {level:c.level,mastered:false};}
          c.phase='fit';return null;
        }
        c.env=null;c.seedIndex++;
        if(c.seedIndex<this.skillSeeds.length)continue;
        // Immutable neural checkpoint certified by independent end-to-end runs.
        this.skills.set(c.level,{net:clone(c.net),runs:this.skillSeeds.length,updates:c.updates});this.memoryRevision++;
        this.consolidationRuns++;this.consolidation=null;
        return {level:c.level,mastered:true};
      }
      return null;
    }
    restore(net){this.net.copyFrom(net);this.target.copyFrom(net);this.net.adam=null;this.recoveryCount++;}
    seedSkill(level,net,runs){if(!this.skills.has(level)&&runs>=this.skillSeeds.length)this.skills.set(level,{net:clone(net),runs,updates:0});}
    configure(raw){
      const next=settings({...this.config,...raw}),old=this.config;
      if(next.gamma!==old.gamma||next.nStep!==old.nStep||next.jumpPenalty!==old.jumpPenalty){this.size=0;this.pos=0;this.pendingSteps=[];this.priority.fill(0);this.discounts.fill(0);this.priorities=new Priorities(this.capacity);this.maxPriority=1;this.elites.clear();}
      else if(next.alpha!==old.alpha){this.priorities=new Priorities(this.capacity);for(let i=0;i<this.size;i++)this.priorities.set(i,Math.pow(this.priority[i]||1,next.alpha));}
      this.config=next;if(this.guard)this.guard.jumpPenalty=next.jumpPenalty;for(const k of ['lr','gamma','epsStart','epsEnd','epsSteps','batch','trainEvery','syncEvery'])this[k]=next[k];
      this.configHistory.push({step:this.steps,config:{...next}});this.consolidation=null;this.net.adam=null;return next;
    }
    exportWeights(){const serialize=n=>({...(n.spec?{type:'conv',spec:n.spec}:{}),sizes:[...n.sizes],W:n.W.map(w=>Array.from(w)),b:n.b.map(b=>Array.from(b))});return {format:'coin-picker-weights-v1',algorithm:'Double DQN + proportional replay + n-step + optional demonstration loss',inputs:this.inputs,actions:[...this.actions],config:{...this.config},configHistory:this.configHistory.map(x=>({step:x.step,config:{...x.config},...(x.event?{event:x.event}:{})})),importedTuningHistory:this.importedTuningHistory,steps:this.steps,episodes:this.completed,visitedLevels:[...this.visits].map(l=>l+1),net:serialize(this.net),target:serialize(this.target),validated:this.guard?.best?{steps:this.guard.best.steps,scores:this.guard.best.scores,net:serialize(this.guard.best.net)}:null,skills:[...this.skills].map(([level,s])=>({level:level+1,verifiedRuns:s.runs,net:serialize(s.net)}))};}
    exportMemory(){return {version:1,inputs:this.inputs,sizes:[...this.net.sizes],successes:[...this.successes],skills:[...this.skills].map(([level,s])=>[level,{runs:s.runs,updates:s.updates,weights:s.net.W.map(w=>new Float32Array(w)),biases:s.net.b.map(b=>new Float32Array(b))}])};}
    importMemory(data){
      if(!data||data.version!==1||data.inputs!==this.inputs||JSON.stringify(data.sizes)!==JSON.stringify(this.net.sizes))return false;
      for(const [level,records] of data.successes||[]){if(!Number.isInteger(level)||level<0||level>4||!Array.isArray(records))continue;const current=this.successes.get(level)||[];for(const trace of records){if(!Array.isArray(trace)||!trace.length||trace.length>2048||!trace.every(t=>t.s instanceof Int16Array&&t.s.length===this.inputs&&Number.isInteger(t.a)&&t.a>=0&&t.a<this.actions.length))continue;if(!current.some(x=>x.length===trace.length&&x.every((t,i)=>t.a===trace[i].a)))current.push(trace);}if(current.length)this.successes.set(level,current.sort((a,b)=>a.length-b.length).slice(0,4));}
      for(const [level,s] of data.skills||[]){if(this.skills.has(level)||!this.successes.has(level)||!Number.isInteger(s.runs)||s.runs<this.skillSeeds.length)continue;const n=clone(this.net);if(!Array.isArray(s.weights)||!Array.isArray(s.biases)||!n.W.every((w,i)=>s.weights[i]?.length===w.length&&s.biases[i]?.length===n.b[i].length))continue;n.W.forEach((w,i)=>{w.set(s.weights[i]);n.b[i].set(s.biases[i]);});if(n.W.some(w=>!w.every(Number.isFinite))||n.b.some(w=>!w.every(Number.isFinite)))continue;this.skills.set(level,{net:n,runs:s.runs,updates:s.updates});}
      return true;
    }
  }
  // A separate deterministic greedy evaluation of a frozen candidate.
  // Only accept a checkpoint if no measured course regresses.
  class Guard{
    constructor(Env,actions,levels){
      this.Env=Env;this.actions=actions;this.levels=[...levels];this.best=null;this.pending=null;this.rejected=0;this.runs=0;this.promotions=0;this.totalRejected=0;this.strict=false;
    }
    start(net,steps,visits){
      if(this.pending)return false;
      this.pending={net:clone(net),steps,visits:[...visits],scores:[],index:0,env:null,decisions:0};return true;
    }
    tick(limit=8){
      const p=this.pending;if(!p)return null;
      for(let i=0;i<limit;i++){
        if(!p.env){p.env=new this.Env({level:this.levels[p.index],random:()=>.5});p.decisions=0;}
        const e=p.env,a=argmax(p.net.forward(e.features())),o=e.step(this.actions[this.strict?e.recoveryAction(a):a]);p.decisions++;
        if(!o.done&&p.decisions<4000)continue;
        const clear=o.result==='cleared',progress=clear?1:Math.min(.999,e.distance/Math.max(1,e.game.pole.x-e.startX));
        p.scores.push({level:this.levels[p.index],progress,cleared:clear,decisions:p.decisions,coins:e.game.coins||0,...(e.jumpStats?{jumps:e.jumpStats.total,avoidableJumps:e.jumpStats.avoidable,gameScore:e.game.score,seconds:e.steps/15,timeBonus:clear?50*e.game.time:0}:{})});p.env=null;p.index++;
        if(p.index<this.levels.length)continue;
        const utility=s=>s.gameScore+s.timeBonus-200*(this.jumpPenalty||0)*s.avoidableJumps;
        const accepted=this.strict?compareCourses(p.scores,this.best?.scores)>0:!this.best||p.scores.every((s,j)=>{const old=this.best.scores[j];return s.progress+1e-9>=old.progress&&(!s.cleared||!old.cleared||!(this.jumpPenalty>0)||s.gameScore===undefined||old.gameScore===undefined||utility(s)+1e-6>=utility(old));});
        if(accepted){if(this.best)this.promotions++;this.best={net:p.net,scores:p.scores,steps:p.steps,visits:p.visits};this.rejected=0;}
        else {this.rejected++;this.totalRejected++;}
        this.runs++;this.pending=null;return {accepted,scores:p.scores,best:this.best,rejected:this.rejected};
      }
      return null;
    }
  }
  // Browser-local persistence, isolated by view, training scope and start type.
  // Only successful observations and verified neural weights are persisted;
  // the large temporary replay buffer is intentionally not saved.
  function memoryStore(key,action,value){
    return new Promise((resolve,reject)=>{
      if(typeof indexedDB==='undefined'){reject(Error('IndexedDB unavailable'));return;}
      const request=indexedDB.open('coin-picker-skills-v1',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('memory');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        try{
          const tx=db.transaction('memory',action==='get'?'readonly':'readwrite'),store=tx.objectStore('memory');
          const op=action==='get'?store.get(key):action==='delete'?store.delete(key):store.put(value,key);
          tx.oncomplete=()=>{db.close();resolve(op.result);};
          tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('Skill storage failed'));};
        }catch(e){db.close();reject(e);}
      };
    });
  }
  // Portable model and tuning files. Never evaluate imported executable content.
  function readTuning(data){
    if(!data||!['coin-picker-weights-v1','coin-picker-tuning-v1'].includes(data.format))throw Error('Unsupported Coin Picker file format.');
    if(!data.config||typeof data.config!=='object'||Array.isArray(data.config))throw Error('This file does not contain hyperparameters.');
    for(const k of Object.keys(BOUNDS)){
      const v=k==='jumpPenalty'&&data.config[k]===undefined?0:data.config[k];if(typeof v!=='number'||!Number.isFinite(v)||v<BOUNDS[k][0]||v>BOUNDS[k][1])throw Error('Invalid hyperparameter: '+k);
      if(integers.has(k)&&!Number.isInteger(v))throw Error('Expected an integer: '+k);
    }
    return settings({jumpPenalty:0,...data.config});
  }
  function readHistory(data){const steps=Number.isSafeInteger(data.steps)&&data.steps>=0?data.steps:0;return (Array.isArray(data.configHistory)?data.configHistory.slice(-1000):[]).filter(x=>x&&Number.isSafeInteger(x.step)&&x.step>=0&&x.step<=steps).map(x=>({step:x.step,config:readTuning({format:'coin-picker-tuning-v1',config:x.config})}));}
  function readNetwork(data,sizes){
    if(!data||!Array.isArray(data.sizes)||data.sizes.join(',')!==sizes.join(',')||!Array.isArray(data.W)||!Array.isArray(data.b)||data.W.length!==sizes.length-1||data.b.length!==sizes.length-1)throw Error('Network architecture does not match this observation type.');
    for(let i=0;i<sizes.length-1;i++){
      if(!Array.isArray(data.W[i])||data.W[i].length!==sizes[i]*sizes[i+1]||!Array.isArray(data.b[i])||data.b[i].length!==sizes[i+1]||!data.W[i].every(v=>typeof v==='number'&&Number.isFinite(Math.fround(v)))||!data.b[i].every(v=>typeof v==='number'&&Number.isFinite(Math.fround(v))))throw Error('Invalid or non-finite weights.');
    }
    return N.MLP.fromJSON(data);
  }
  function readExperiment(data,sizes,actions){
    if(!data||data.format!=='coin-picker-weights-v1'||data.game!=='super-coin-picker'||!(data.environmentVersion==='course-v6'||(data.environmentVersion==='course-v5'&&data.scope==='clean'&&Array.isArray(data.visitedLevels)&&data.visitedLevels.every(v=>v===1||v===2)&&(!Array.isArray(data.skills)||data.skills.every(v=>v.level===1||v.level===2)))))throw Error('Incompatible model file or course version.');
    if(data.inputs!==sizes[0]||!Array.isArray(data.actions)||JSON.stringify(data.actions)!==JSON.stringify(actions))throw Error('Model observation or action space does not match.');
    const config=readTuning(data),net=readNetwork(data.net,sizes),target=data.target?readNetwork(data.target,sizes):clone(net);
    const integer=(x)=>Number.isSafeInteger(x)&&x>=0?x:0;
    const steps=integer(data.steps),episodes=integer(data.episodes);
    const visits=Array.isArray(data.visitedLevels)?[...new Set(data.visitedLevels.filter(v=>Number.isInteger(v)&&v>=1&&v<=5))].map(v=>v-1):[];
    const history=readHistory(data);
    if(!history.length)history.push({step:steps,config});
    const validated=data.validated?.net?readNetwork(data.validated.net,sizes):null;
    // Imported specialist weights are portable, but their external verification claims
    // are not accepted as local mastery certificates.
    const skills=[];
    if(Array.isArray(data.skills))for(const item of data.skills.slice(0,5)){
      if(!item||!Number.isInteger(item.level)||item.level<1||item.level>5)continue;
      skills.push({level:item.level-1,net:readNetwork(item.net,sizes)});
    }
    return {config,net,target,steps,episodes,visits,history,validated,skills,importedTuningHistory:readImportedHistories(data)};
  }
  function readImportedHistories(data){return (Array.isArray(data.importedTuningHistory)?data.importedTuningHistory.slice(-20):[]).filter(x=>x&&Array.isArray(x.configHistory)).map(x=>({steps:Number.isSafeInteger(x.steps)&&x.steps>=0?x.steps:0,configHistory:readHistory(x)}));}
  function restoreExperiment(agent,data){
    agent.configure(data.config);agent.net.copyFrom(data.net);agent.target.copyFrom(data.target);agent.net.adam=null;
    agent.steps=data.steps;agent.completed=data.episodes;agent.episodes=data.episodes;agent.visits=new Set(data.visits);
    agent.configHistory=data.history.map(x=>({step:x.step,config:{...x.config}}));agent.importedTuningHistory=data.importedTuningHistory||[];
    agent.configHistory.push({step:agent.steps,config:{...agent.config},event:'import'});
    return agent;
  }
  const api={Learner,Guard,clone,compareOutcome,compareCourses,memoryStore,settings,PRESETS,BOUNDS,Priorities,readTuning,readHistory,readImportedHistories,readNetwork,readExperiment,restoreExperiment};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.CoinLearning=api;
})(this);
