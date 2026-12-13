'use strict';
// Platformer-only learning improvements; other Gym agents keep their original DQN.
(function(root){
  const N=typeof module==='object'&&module.exports?require('../nn.js'):root.NN;
  const clone=net=>{const c=new N.MLP(net.sizes,()=>.5);c.copyFrom(net);return c;};
  const argmax=q=>{let a=0;for(let i=1;i<q.length;i++)if(q[i]>q[a])a=i;return a;};
  class Learner extends N.DQNAgent{
    constructor(inputs,actions,options={}){
      super(inputs,actions,options);
      this.priority=new Float32Array(this.capacity);
      this.elites=new Map();this.trajectory=[];this.level=0;this.visits=new Set();
      this.completed=0;this.rejected=0;this.recoveryCount=0;
    }
    beginEpisode(level){this.level=level;this.trajectory=[];}
    remember(s,a,r,s2,done){
      // Keep every transition in normal replay; retain a separate compact copy
      // of the best completed trajectory per world, even after ring eviction.
      this.visits.add(this.level);
      const encode=x=>Int16Array.from(x,v=>Math.max(-32767,Math.min(32767,Math.round(v*4096))));
      if(this.trajectory.length<2048)this.trajectory.push({s:encode(s),a,r,s2:encode(s2),done});
      this.priority[this.pos]=1+Math.min(10,Math.abs(r))+(done?2:0);
      super.remember(s,a,r,s2,done);
    }
    finishEpisode(progress,cleared,eligible=true){
      this.completed++;
      const old=this.elites.get(this.level), score=cleared?1:Math.min(.999,progress);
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
      const n=this.inputs,batch=[],elite=[...this.elites.values()].filter(e=>e.samples.length);
      const decode=x=>Float32Array.from(x,v=>v/4096);
      for(let b=0;b<this.batch;b++){
        let s,s2,a,r,done,discount=this.gamma,k=-1;
        const u=this.random();
        if(elite.length&&u<.30){
          const pool=elite[Math.floor(this.random()*elite.length)].samples;
          const e=pool[Math.floor(this.random()*pool.length)];
          s=decode(e.s);s2=decode(e.s2);({a,r,done,discount}=e);
        }else{
          k=Math.floor(this.random()*this.size);
          // Mixture of uniform, recent and TD-error-prioritised replay.
          if(u<.50){k=(this.pos-1-Math.floor(this.random()*Math.min(this.size,128))+this.capacity)%this.capacity;}
          else if(u<.80){for(let j=0;j<3;j++){const c=Math.floor(this.random()*this.size);if(this.priority[c]>this.priority[k])k=c;}}
          s=this.mem.s.subarray(k*n,k*n+n);s2=this.mem.s2.subarray(k*n,k*n+n);
          if(this.compact){s=decode(s);s2=decode(s2);}
          a=this.mem.a[k];r=this.mem.r[k];done=this.mem.d[k];
        }
        const target=r+(done?0:discount*this.target.forward(s2)[argmax(this.net.forward(s2))]);
        const q=this.net.forward(s),err=q[a]-target,grad=new Float32Array(q.length);
        grad[a]=Math.max(-1,Math.min(1,err));
        if(k>=0)this.priority[k]=.01+Math.min(20,Math.abs(err));
        batch.push({x:new Float32Array(s),grad});
      }
      this.net.train(batch,this.lr);
    }
    restore(net){this.net.copyFrom(net);this.target.copyFrom(net);this.net.adam=null;this.recoveryCount++;}
  }
  // A separate deterministic greedy evaluation of a frozen candidate.
  // Only accept a checkpoint if no measured course regresses.
  class Guard{
    constructor(Env,actions,levels){
      this.Env=Env;this.actions=actions;this.levels=[...levels];this.best=null;this.pending=null;this.rejected=0;this.runs=0;
    }
    start(net,steps,visits){
      if(this.pending)return false;
      this.pending={net:clone(net),steps,visits:[...visits],scores:[],index:0,env:null,decisions:0};return true;
    }
    tick(limit=8){
      const p=this.pending;if(!p)return null;
      for(let i=0;i<limit;i++){
        if(!p.env){p.env=new this.Env({level:this.levels[p.index],random:()=>.5});p.decisions=0;}
        const e=p.env,o=e.step(this.actions[argmax(p.net.forward(e.features()))]);p.decisions++;
        if(!o.done&&p.decisions<4000)continue;
        const clear=o.result==='cleared',progress=clear?1:Math.min(.999,e.distance/Math.max(1,e.game.pole.x-e.startX));
        p.scores.push({level:this.levels[p.index],progress,cleared:clear});p.env=null;p.index++;
        if(p.index<this.levels.length)continue;
        const accepted=!this.best||p.scores.every((s,j)=>s.progress+1e-9>=this.best.scores[j].progress);
        if(accepted){this.best={net:p.net,scores:p.scores,steps:p.steps,visits:p.visits};this.rejected=0;}
        else this.rejected++;
        this.runs++;this.pending=null;return {accepted,scores:p.scores,best:this.best,rejected:this.rejected};
      }
      return null;
    }
  }
  const api={Learner,Guard,clone};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.CoinLearning=api;
})(this);
