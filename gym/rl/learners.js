'use strict';
// Shared discrete-action learner registry; experimental REINFORCE baseline.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('../nn.js'));else root.GymLearners=factory(root.NN);})(this,function factory(NN) {
  function softmax(logits) {
    const max=Math.max(...logits), p=Array.from(logits,x=>Math.exp(x-max)), sum=p.reduce((a,b)=>a+b,0);
    return p.map(x=>x/sum);
  }
  function returns(rewards,gamma) {
    const out=new Array(rewards.length); let g=0;
    for(let i=rewards.length-1;i>=0;i--) out[i]=g=rewards[i]+gamma*g;
    return out;
  }
  class ReinforceAgent {
    constructor(inputs,actions,options={}) {
      this.actions=actions; this.inputs=inputs; this.random=options.random||Math.random;
      this.gamma=options.gamma??0.99; this.lr=options.lr??0.001;
      this.net=new NN.MLP([inputs,...(options.hidden||[32,32]),actions.length],this.random);
      this.trajectory=[]; this.steps=0; this.episodes=0;
      this.normalizeAdvantages=options.normalizeAdvantages??false; this.entropy=options.entropy??0; this.baseline=options.baseline?new NN.MLP([inputs,...(options.hidden||[32,32]),1],this.random):null;
    }
    probabilities(s){return softmax(this.net.forward(s));}
    choose(s,explore=true){
      const p=this.probabilities(s);
      if(!explore)return p.indexOf(Math.max(...p));
      let u=this.random(); for(let i=0;i<p.length-1;i++){u-=p[i];if(u<0)return i;}return p.length-1;
    }
    remember(s,a,r,s2,done){
      this.trajectory.push({x:Float32Array.from(s),a,r});this.steps++;
      if(done)this.learn();
    }
    learn(){
      if(!this.trajectory.length)return;
      const g=returns(this.trajectory.map(t=>t.r),this.gamma);
      const critic=[];
      const advantages=this.trajectory.map((t,i)=>g[i]-(this.baseline?this.baseline.forward(t.x)[0]:0));
      const mean=advantages.reduce((s,v)=>s+v,0)/advantages.length;
      const std=Math.sqrt(advantages.reduce((s,v)=>s+(v-mean)**2,0)/advantages.length);
      const normalize=this.normalizeAdvantages&&advantages.length>1&&std>1e-8;
      const batch=this.trajectory.map((t,i)=>{
        const p=this.probabilities(t.x);
        // Discounted start-state objective: gamma^t times reward-to-go.
        const value=this.baseline?this.baseline.forward(t.x)[0]:0;
        if(this.baseline)critic.push({x:t.x,grad:Float32Array.of(value-g[i])});
        const logMean=p.reduce((sum,v)=>sum+v*Math.log(Math.max(v,1e-30)),0);
        const grad=Float32Array.from(p,(v,j)=>Math.pow(this.gamma,i)*((normalize?(advantages[i]-mean)/std:advantages[i])*(v-(j===t.a?1:0))+this.entropy*v*(Math.log(Math.max(v,1e-30))-logMean)));
        return {x:t.x,grad};
      });
      this.net.train(batch,this.lr);if(this.baseline)this.baseline.train(critic,this.lr);this.trajectory=[];this.episodes++;
    }
    exportWeights(){return {algorithm:"reinforce",version:1,inputs:this.inputs,actions:this.actions.slice(),network:{sizes:this.net.sizes.slice(),W:this.net.W.map(a=>Array.from(a)),b:this.net.b.map(a=>Array.from(a))}};}
    importWeights(data){
      if(data.algorithm!=="reinforce"||data.version!==1||data.inputs!==this.inputs||JSON.stringify(data.actions)!==JSON.stringify(this.actions)||JSON.stringify(data.network.sizes)!==JSON.stringify(this.net.sizes))throw Error("Incompatible REINFORCE weights");
      for(const key of ["W","b"]){if(data.network[key].length!==this.net[key].length||data.network[key].some((a,i)=>a.length!==this.net[key][i].length||a.some(v=>!Number.isFinite(v)||Math.abs(v)>3.402823466e38)))throw Error("Invalid weights");}
      this.net=NN.MLP.fromJSON(data.network);if(this.baseline)this.baseline=new NN.MLP(this.baseline.sizes,this.random);this.trajectory=[];this.steps=0;this.episodes=0;
    }
  }
  // On-policy clipped PPO, separate actor and critic, bootstrapped GAE.
  function gae(rewards,values,nextValues,terminated,boundary,gamma,lambda){
    const out=new Array(rewards.length);let a=0;
    for(let i=rewards.length-1;i>=0;i--){
      const delta=rewards[i]+gamma*(terminated[i]?0:nextValues[i])-values[i];
      out[i]=a=delta+gamma*lambda*(boundary[i]?0:a);
    }return out;
  }
  class PPOAgent extends ReinforceAgent {
    constructor(inputs,actions,o={}){
      super(inputs,actions,{...o,baseline:true});
      this.lambda=o.lambda??.95;this.clip=o.clip??.2;this.rollout=o.rollout??128;
      this.epochs=o.epochs??4;this.entropy=o.entropy??.01;this.minibatch=o.minibatch??32;
      this.updates=0;
    }
    remember(s,a,r,s2,done,terminated=done){
      this.trajectory.push({x:Float32Array.from(s),a,r,p:this.probabilities(s)[a],v:this.baseline.forward(s)[0],nv:terminated?0:this.baseline.forward(s2)[0],done,terminated});
      this.steps++;if(done)this.episodes++;if(this.trajectory.length>=this.rollout)this.learn();
    }
    learn(){
      const t=this.trajectory;if(!t.length)return;
      const adv=gae(t.map(x=>x.r),t.map(x=>x.v),t.map(x=>x.nv),t.map(x=>x.terminated),t.map(x=>x.done),this.gamma,this.lambda);
      const mean=adv.reduce((a,b)=>a+b,0)/adv.length,sd=Math.sqrt(adv.reduce((a,b)=>a+(b-mean)**2,0)/adv.length+1e-8);
      for(let epoch=0;epoch<this.epochs;epoch++){
        const ids=t.map((_,i)=>i);for(let i=ids.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
        for(let k=0;k<ids.length;k+=this.minibatch){
          const actor=[],critic=[];
          for(const i of ids.slice(k,k+this.minibatch)){
            const x=t[i],p=this.probabilities(x.x),ratio=p[x.a]/Math.max(x.p,1e-30),A=(adv[i]-mean)/sd;
            const active=!(A>0&&ratio>1+this.clip||A<0&&ratio<1-this.clip);
            const h=p.reduce((a,v)=>a+v*Math.log(Math.max(v,1e-30)),0);
            actor.push({x:x.x,grad:Float32Array.from(p,(v,j)=>(active?A*ratio*(v-(j===x.a?1:0)):0)+this.entropy*v*(Math.log(Math.max(v,1e-30))-h))});
            critic.push({x:x.x,grad:Float32Array.of(this.baseline.forward(x.x)[0]-x.v-adv[i])});
          }
          this.net.train(actor,this.lr);this.baseline.train(critic,this.lr);
        }
      }this.trajectory=[];this.updates++;
    }
    exportWeights(){return {...super.exportWeights(),algorithm:"ppo"};}
    importWeights(data){if(data.algorithm!=="ppo")throw Error("Incompatible PPO weights");super.importWeights({...data,algorithm:"reinforce"});this.updates=0;}
  }
  class A2CAgent extends PPOAgent {
    constructor(inputs,actions,o={}){super(inputs,actions,{...o,epochs:1,lambda:o.lambda??1});}
    learn(){
      const t=this.trajectory;if(!t.length)return;
      const adv=gae(t.map(x=>x.r),t.map(x=>x.v),t.map(x=>x.nv),t.map(x=>x.terminated),t.map(x=>x.done),this.gamma,this.lambda);
      const actor=[],critic=[];
      for(let i=0;i<t.length;i++){
        const x=t[i],p=this.probabilities(x.x),h=p.reduce((a,v)=>a+v*Math.log(Math.max(v,1e-30)),0);
        actor.push({x:x.x,grad:Float32Array.from(p,(v,j)=>adv[i]*(v-(j===x.a?1:0))+this.entropy*v*(Math.log(Math.max(v,1e-30))-h))});
        critic.push({x:x.x,grad:Float32Array.of(this.baseline.forward(x.x)[0]-x.v-adv[i])});
      }
      this.net.train(actor,this.lr);this.baseline.train(critic,this.lr);this.trajectory=[];this.updates++;
    }
    exportWeights(){return {...super.exportWeights(),algorithm:"a2c"};}
    importWeights(d){if(d.algorithm!=="a2c")throw Error("Incompatible A2C weights");super.importWeights({...d,algorithm:"ppo"});}
  }
  class LiveDQN extends NN.DQNAgent {
    constructor(i,a,o={}){super(i,a,{capacity:10000,warmup:128,...o});}
    remember(s,a,r,s2,done,terminated=done){super.remember(s,a,r,s2,terminated);if(done)this.episodes++;}
  }
  class StandardDQN extends LiveDQN {constructor(i,a,o={}){super(i,a,{...o,double:false});}}
  class DuelingDQN extends LiveDQN {constructor(i,a,o={}){super(i,a,{...o,double:true});const d=typeof module==='object'&&module.exports?require('./dueling.js'):globalThis.GymDueling;d.wrap(this);}}
  const registry=Object.freeze({dqn:StandardDQN,ddqn:LiveDQN,dueling:DuelingDQN,reinforce:ReinforceAgent,a2c:A2CAgent,ppo:PPOAgent});
  function create(id,inputs,actions,options){if(!Object.prototype.hasOwnProperty.call(registry,id))throw Error("Unknown learner: "+id);return new registry[id](inputs,actions,options);}
  return {softmax,returns,gae,ReinforceAgent,PPOAgent,registry,create};
});
