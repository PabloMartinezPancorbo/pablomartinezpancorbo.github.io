// Atmosphere, neighbourhood audio and low-cost pedestrian intelligence.
const cl = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
const smooth = (a,b,x) => {const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
export function atmosphereProfile(hour,rain=0,mist=0) {
  const el=Math.sin((hour-6.6)/11.8*Math.PI), day=smooth(-.12,.16,el), overcast=cl(Math.max(rain*1.7,mist*.75)), golden=day*(1-smooth(.06,.48,el))*(1-overcast), dusk=(1-smooth(.02,.24,Math.abs(el)))*(1-overcast);
  return {golden,dusk,overcast,exposure:cl(.82+.07*golden+.055*(1-day)+.025*overcast,.82,.95)}
}
const profiles = {
  residential:[.046,.012,.027,0,0,.32], avenue:[.145,.033,.012,0,0,.08],
  plaza:[.064,.105,.012,0,0,.12], park:[.022,.010,.082,0,0,.95],
  transport:[.092,.047,.012,.052,0,.05], airport:[.060,.027,.014,0,.11,.015],
  metro:[.012,.025,0,.105,0,0],
};
export const AUDIO_KEYS=['traffic','voices','leaves','transit','air','birds','sea','engine'];
// What each interior sounds like: [traffic, voices, leaves, transit, air, birds, sea, engine] and the events heard there (sound.js)
const BEDS={
  terminal:[0,.034,0,0,.012,0,0,0], plane:[0,.006,0,0,0,0,0,.16], metro:[.012,.025,0,.105,0,0,0,0], sea:[0,.012,.008,0,0,.6,.17,0],
  snow:[0,.008,0,0,.09,0,0,0], hush:[0,.004,0,0,0,0,0,0], stadium:[0,.13,0,0,0,0,0,0], busy:[.006,.032,0,0,0,0,0,0],
  garden:[.024,.008,.03,0,0,.6,0,0], city:[.07,.02,.01,0,0,.1,0,0], home:[.009,0,0,0,0,0,0,0], indoor:[.014,.008,0,0,0,0,0,0]};
export const roomPlace=room=>/^(barajas|termi|control|airhall|airway|busgate|sala|diquea|finger|gates)$/.test(room)?'terminal':room==='avion'?'plane':/(train|platform|metro|interchange|vesti|isla|help|^hall$)/i.test(room)?'metro'
  :/^(playa|olas)$/.test(room)?'sea':room==='nieve'?'snow':/^(cine|teatro|library|classroom|aseo|throne|depot)$/.test(room)?'hush':room==='partido'?'stadium':/^(centro|almacen|mall|heron|store|food|cafe|gallery|lobby|tlobby|gh|court|hideout)$/.test(room)?'busy'
  :/^(garden|nave|debod|mirador|lookout)$/.test(room)?'garden':room==='londres'?'city':/^(home|flat|attic|house|guard|storm)$/.test(room)?'home':'indoor';
const zone=(id,x,z,r)=>({id,x,z,r});
// Coordinates match the existing map's Sol, Mayor, Callao, Moncloa, Castilla,
// Retiro, Casa de Campo and the two airport terminal landmarks.
export function audioZones(ll) {return [
  zone('plaza',-884,268,180),zone('plaza',-1211,435,160),zone('plaza',-1080,-56,125),
  zone('avenue',-1000,-85,400),zone('avenue',-20,0,300),
  zone('park',...ll(40.4150,-3.6828),570),zone('park',...ll(40.4180,-3.7330),880),
  zone('park',...ll(40.4005,-3.7198),680),zone('park',...ll(40.4606,-3.6090),700),
  zone('transport',-2230,-1690,230),zone('transport',335,-5280,320),
  zone('airport',8600,-7990,1600),zone('airport',10637,-8347,1400)]}
export function audioMix({x=0,z=0,surface='pave',cars=0,peds=0,hour=12,rain=0,room='',enclosed=false},zones=[]) {
  const indoor=!!room;
  const base=(indoor?BEDS[roomPlace(room)]:profiles[surface==='grass'||surface==='dirt'?'park':'residential']).slice();while(base.length<AUDIO_KEYS.length)base.push(0);
  if(!indoor){let best=0,chosen=null; for(const q of zones){const w=1-smooth(q.r*.42,q.r,Math.hypot(x-q.x,z-q.z));if(w>best){best=w;chosen=q.id}}if(chosen)for(let i=0;i<profiles[chosen].length;i++)base[i]+=(profiles[chosen][i]-base[i])*best;
    const night=hour<6||hour>22, rush=hour>7&&hour<10||hour>17&&hour<20; base[0]=cl(base[0]*(night?.57:rush?1.12:1)+Math.min(.04,cars*.004),.015,.19);base[1]=cl(base[1]*(night?.44:1)+Math.min(.045,peds*.003),.003,.14);base[2]*=1+cl(rain)*.4;base[5]*=(night?0:1-cl(rain)*.93)}
  if(enclosed&&!indoor){for(let i=0;i<5;i++)base[i]*=.42;base[5]=0}
  return Object.fromEntries(AUDIO_KEYS.map((k,i)=>[k,base[i]]))
}
export class Soundscape {
  constructor(G,ll){this.G=G;this.zones=audioZones(ll);this.t=0}
  update(dt){const G=this.G,p=G.pl,room=G.room?.kind||'',c=p.car, enclosed=!!(c&&!c.s.two&&!c.s.fly),context=room+'|'+enclosed;this.t-=dt;
    if(this.t>0&&this.context===context&&this.current)return this.current;this.t=.45;this.context=context;if(!G.run)return this.current=audioMix({hour:G.hour,room:'title'},this.zones);
    let cars=0,peds=0;for(const a of G.life?.cars||[])if(a!==c&&Math.abs(a.x-p.x)<45&&Math.abs(a.z-p.z)<45&&Math.abs(a.y-p.y)<4)cars++;for(const a of G.life?.peds||[])if(!a.gone&&!a.down&&Math.abs(a.x-p.x)<25&&Math.abs(a.z-p.z)<25&&Math.abs(a.y-p.y)<3)peds++;
    return this.current=audioMix({x:p.x,z:p.z,surface:room?'pave':G.world.surface(p.x,p.z),cars,peds,hour:G.hour,rain:G.wx.rain,room,enclosed},this.zones)
  }
}
export const canChat=o=>!!o&&!o.gone&&!o.down&&!o.q&&!o.see&&!o.al&&!o.way&&!o.patrol&&!o.tale&&!o.npc&&!o.soul&&!o.cop&&!o.tour&&!o.crowd&&!o.bad&&!o.habit&&!o.stay&&!o.talking&&!o.held&&!o.fight&&!o.foe&&!o.fear&&!o.follow&&!o.runner&&!o.jog&&!o.glide&&!o.lead&&!o.zc&&!o.esc&&!o.hunt&&!o.puppet&&!o.drunk;
export function chatActive(o,now){const a=o.chatPeer;return !!(a&&a.chatPeer===o&&canChat(o)&&canChat(a)&&now<o.chatEnd)}
export function clearChat(o,now){const a=o.chatPeer;o.chatPeer=null;o.chatAfter=now+12000;if(a?.chatPeer===o){a.chatPeer=null;a.chatAfter=now+12000}}
export function pairChats(peers,now,canStand,random=Math.random) {
  let count=0;for(const o of peers){if(o.chatPeer&&!chatActive(o,now))clearChat(o,now);else if(o.chatPeer)count++}if(count>=4)return 0;
  let made=0;for(let i=0;i<peers.length&&count<4;i++){const a=peers[i];if(!canChat(a)||a.chatPeer||a.chatAfter>now||!(a.idle>0)||random()>.5)continue;for(let j=i+1;j<peers.length;j++){const b=peers[j],d=Math.hypot(a.x-b.x,a.z-b.z);if(!canChat(b)||b.chatPeer||b.chatAfter>now||d<1.0||d>2.55||Math.abs(a.y-b.y)>.6||b.v>1.5||!canStand(a,b))continue;const end=now+4000+random()*4000;Object.assign(a,{chatPeer:b,chatEnd:end,chatStart:now,chatSide:0,idle:0});Object.assign(b,{chatPeer:a,chatEnd:end,chatStart:now,chatSide:1,idle:0});made++;count+=2;break}}
  return made
}
export function chatPose(o,now){const phase=Math.floor((now-o.chatStart)/1600);return phase%2===o.chatSide?'talk':phase%4===2?'laugh':'listen'}
