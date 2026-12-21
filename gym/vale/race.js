// Deterministic quest race. Two separate games, one simulation clock; the camera
// is purely a renderer concern. Nothing in one world can alter the other's state.
(function(root){
  const isNode=typeof module==='object'&&module.exports;
  const V=isNode?require('./engine.js'):root.Vale;
  const Quest=isNode?require('./questagent.js'):root.ValeQuestAgent;
  const Fight=isNode?require('./agent.js'):root.ValeAgent;
  const STAGES=['bow','eye','hall','lock','wall','crystal','warden','trial','lyra'];
  const LABELS=['Find the bow','Open shrine gate','Clear hall','Unlock powder store','Find boomerang','Activate crystal','Defeat Warden','Clear Ember Trial','Reach rescue target'];
  function progress(game){
    if(game.state.won)return 100;
    const i=Math.max(0,STAGES.indexOf(game.stage()));
    return i+(i===7?Math.min(game.totalWaves,game.state.wave||0)*.1:0);
  }
  function milestone(game){return game.state.won?'Quest complete':game.stage()==='lyra'?'Reach '+game.rescueName():LABELS[Math.max(0,STAGES.indexOf(game.stage()))]+(game.stage()==='trial'&&game.state.room==='arena:0,0'?' · wave '+game.state.wave+'/'+game.totalWaves+(game.state.wave===game.totalWaves?' · '+game.riftmawName():''):'');}
  function create({human=false,profiles=['balanced','survival'],seed=1,brawl=false,aggressive=false,cast=null}={}){
    const shared=brawl?{aggressive,rooms:new Map(),flags:{},opened:{},claimed:{},players:[]}:null;
    const lanes=profiles.slice(0,2).map((id,i)=>{
      const isHuman=human&&i===0,profile=Fight.PROFILES[id]?id:'balanced';
      return {game:V.create({mode:'quest',seed,manualItems:isHuman,shared,playerId:i,cast}),agent:isHuman?null:Quest.create(profile,{race:true}),profile,human:isHuman,
        label:isHuman?'You':Fight.PROFILES[profile].name,finish:null,failed:false};
    });
    const r={lanes,seed,brawl,shared,ticks:0,winner:null,tie:false,complete:false};
    r.step=function(humanInput={},observed=0){
      if(r.complete)return [];
      // Snapshot progress before generating either decision, independent of update order.
      const levels=lanes.map(l=>progress(l.game));
      const inputs=lanes.map((l,i)=>l.finish!==null||l.failed?null:l.human?humanInput:l.agent.act(l.game,{racing:true,aggressive:!!shared?.aggressive,ticks:r.ticks,ownProgress:levels[i],opponentProgress:levels[1-i],opponentFinished:lanes[1-i].finish!==null}));
      r.ticks++;
      if(shared)shared.time=r.ticks;
      let visibleEvents=[];
      if(brawl){
        // Alternate first movement priority each tick. Then simulate each occupied
        // room exactly once, choosing the nearest player for each enemy/hostile shot.
        const order=r.ticks%2?[0,1]:[1,0];
        for(const i of order){if(inputs[i]!==null){const game=lanes[i].game;game.input=inputs[i];game.stepPlayer();}}
        const rooms=new Set(lanes.filter(l=>!l.failed&&l.finish===null).map(l=>l.game.state.room));
        const centre=e=>[e.x+e.w/2,e.y+e.h/2];
        for(const room of rooms){
          const data=shared.rooms.get(room);if(!data)continue;
          const occupants=()=>lanes.filter(l=>!l.failed&&l.finish===null&&l.game.state.room===room);
          for(const e of data.ents.slice()){
            if(e.dead)continue;
            const active=occupants();if(!active.length)break;
            let target=null;
            if(e.owner!==undefined&&(e.mine||e.k==='bomb'||e.k==='boomerang'||e.k==='axeFlight'))target=active.find(l=>l.game.playerId===e.owner);
            if(!target){
              const [x,y]=centre(e),ex=x+(e.vx||0),ey=y+(e.vy||0);
              target=active.reduce((best,l)=>{const [px,py]=centre(l.game.state.player);const d=Math.hypot(px-ex,py-ey);return !best||d<best.d?{l,d}:best;},null).l;
            }
            target.game.stepEntity(e);
          }
          const active=occupants();if(active.length)active[0].game.finishRoom();
        }
      }
      lanes.forEach((l,i)=>{
        if(!brawl&&inputs[i]!==null){l.game.input=inputs[i];l.game.step();}
        if(i===observed||(brawl&&l.game.state.room===lanes[observed].game.state.room)){
          // World effects are shared, but only the followed competitor's room transition
          // or equipment selection should alter the camera UI.
          visibleEvents.push(...l.game.events.filter(e=>i===observed||!['room','select','msg'].includes(e.type)));
        }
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


