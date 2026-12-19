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
  const registry=Object.freeze({ddqn:NN.DQNAgent,reinforce:ReinforceAgent});
  function create(id,inputs,actions,options){if(!Object.prototype.hasOwnProperty.call(registry,id))throw Error("Unknown learner: "+id);return new registry[id](inputs,actions,options);}
  return {softmax,returns,ReinforceAgent,registry,create};
});
