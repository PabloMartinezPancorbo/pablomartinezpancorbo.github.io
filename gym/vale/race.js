// Deterministic quest race. Two separate games, one simulation clock; the camera
// is purely a renderer concern. Nothing in one world can alter the other's state.
(function(root){
  const isNode=typeof module==='object'&&module.exports;
  const V=isNode?require('./engine.js'):root.Vale;
  const Quest=isNode?require('./questagent.js'):root.ValeQuestAgent;
  const Fight=isNode?require('./agent.js'):root.ValeAgent;
  const STAGES=['bow','eye','hall','lock','wall','crystal','warden','trial','lyra'];
  const LABELS=['Find the bow','Open shrine gate','Clear hall','Unlock powder store','Find boomerang','Activate crystal','Defeat Warden','Clear Ember Trial','Reach Lyra'];
  function progress(game){
    if(game.state.won)return 100;
    const i=Math.max(0,STAGES.indexOf(game.stage()));
    return i+(i===7?Math.min(4,game.state.wave||0)*.1:0);
  }
  function milestone(game){return game.state.won?'Quest complete':LABELS[Math.max(0,STAGES.indexOf(game.stage()))]+(game.stage()==='trial'&&game.state.room==='arena:0,0'?' · wave '+game.state.wave+'/4':'');}
  function create({human=false,profiles=['balanced','survival'],seed=1}={}){
    const lanes=profiles.slice(0,2).map((id,i)=>{
      const isHuman=human&&i===0,profile=Fight.PROFILES[id]?id:'balanced';
      return {game:V.create({mode:'quest',seed,manualItems:isHuman}),agent:isHuman?null:Quest.create(profile,{race:true}),profile,human:isHuman,
        label:isHuman?'You':Fight.PROFILES[profile].name,finish:null,failed:false};
    });
    const r={lanes,seed,ticks:0,winner:null,tie:false,complete:false};
    r.step=function(humanInput={},observed=0){
      if(r.complete)return [];
      // Snapshot progress before generating either decision, independent of update order.
      const levels=lanes.map(l=>progress(l.game));
      const inputs=lanes.map((l,i)=>l.finish!==null||l.failed?null:l.human?humanInput:l.agent.act(l.game,{racing:true,ticks:r.ticks,ownProgress:levels[i],opponentProgress:levels[1-i],opponentFinished:lanes[1-i].finish!==null}));
      r.ticks++;
      let visibleEvents=[];
      lanes.forEach((l,i)=>{
        if(inputs[i]!==null){l.game.input=inputs[i];l.game.step();}
        if(i===observed)visibleEvents=l.game.events.slice();
        l.game.events.length=0;
        if(l.finish===null&&l.game.state.won)l.finish=r.ticks;
        if(l.game.state.over&&!l.game.state.won)l.failed=true;
      });
      if(r.winner===null&&!r.tie){
        if(lanes.every(l=>l.finish!==null)&&lanes[0].finish===lanes[1].finish)r.tie=true;
        else if(lanes[0].finish!==null||lanes[1].finish!==null)r.winner=lanes[0].finish!==null?0:1;
      }
      r.complete=lanes.every(l=>l.finish!==null||l.failed);
      return visibleEvents;
    };
    return r;
  }
  const api={create,progress,milestone};
  if(isNode)module.exports=api;else root.ValeRace=api;
})(typeof self!=='undefined'?self:this);
