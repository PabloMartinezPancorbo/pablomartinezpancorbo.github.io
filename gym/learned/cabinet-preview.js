'use strict';
// A spectator-only version of the original game page. No gameplay or policy logic is copied.
(() => {
  const script=document.currentScript, game=script.dataset.game;
  if(window.parent===window || new URLSearchParams(location.search).get('cabinet')!=='1') return;
  window.GymCabinetPreview=true;
  // Demo matches must never read or write the visitor's campaign or learned models.
  const values=new Map();
  const storage={get length(){return values.size},key:i=>Array.from(values.keys())[i]??null,getItem:k=>values.get(String(k))??null,setItem:(k,v)=>values.set(String(k),String(v)),removeItem:k=>values.delete(String(k)),clear:()=>values.clear()};
  for(const name of ['localStorage','sessionStorage']){
    try{Object.defineProperty(window,name,{value:storage,configurable:true});if(window[name]!==storage)throw Error('Storage not isolated')}
    catch{parent.postMessage({type:'gym-cabinet-error',game},location.origin);return}
  }
  // No audio or saved credentials should be used by a passive gallery.
  storage.setItem('coin-sound','false');storage.setItem('coin-agent-sound','false');storage.setItem('lead-sound','false');storage.setItem('lead-music','false');
  // Stop real game clocks when the cabinet is paused or outside the viewport.
  const raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window);
  const timeout=window.setTimeout.bind(window),clear=window.clearTimeout.bind(window);
  let active=true,seq=0;const jobs=new Map();
  function arm(j){
    if(!active||j.native!==null)return;
    const run=t=>{j.native=null;if(!active)return;jobs.delete(j.id);j.fn(t)};
    j.native=j.kind==='raf'?raf(run):timeout(run,j.delay);
  }
  function schedule(kind,fn,delay=0){const j={id:++seq,kind,fn,delay,native:null};jobs.set(j.id,j);arm(j);return j.id}
  function cancel(id){const j=jobs.get(id);if(!j)return;if(j.native!==null)(j.kind==='raf'?caf:clear)(j.native);jobs.delete(id)}
  window.requestAnimationFrame=fn=>schedule('raf',fn);
  window.cancelAnimationFrame=cancel;
  window.setTimeout=(fn,delay,...args)=>schedule('timeout',()=>fn(...args),delay);
  window.clearTimeout=cancel;
  addEventListener('message',e=>{
    if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='gym-cabinet-state')return;
    if(active===!!e.data.active)return;
    active=!!e.data.active;
    for(const j of jobs.values()){
      if(active)arm(j);
      else if(j.native!==null){(j.kind==='raf'?caf:clear)(j.native);j.native=null}
    }
  });
  const $=id=>document.getElementById(id);
  const click=id=>$(id)?.click();
  const change=(id,value)=>{const el=$(id);if(!el)return;el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))};
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function until(f,limit=120){
    for(let i=0;i<limit;i++){if(f())return true;await delay(250)}
    return false;
  }
  async function start(){
    const css=document.createElement('style');
    css.textContent=`html,body{overflow:hidden!important;background:#101c23!important;margin:0!important;padding:0!important;width:100%!important;height:100%!important}
    body>*:not(#cabinet-output){visibility:hidden!important}
    #cabinet-output{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;margin:0!important;z-index:2147483647!important;background:#101c23;display:block!important;object-fit:contain;image-rendering:pixelated;pointer-events:none}
    #board.cabinet-dom-board{visibility:visible!important;position:fixed!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important;width:100vmin!important;height:100vmin!important;z-index:2147483647!important;pointer-events:none;border:0;border-radius:0}
    #board.cabinet-dom-board *{visibility:visible!important}
    #board.cabinet-dom-board .piece{font-size:10vmin!important}
    #board.cabinet-dom-board .disc{border-width:1px!important;box-shadow:none!important}
    #board.cabinet-dom-board .disc.king:after{font-size:5vmin!important}
    #board.cabinet-dom-board .coord{display:none!important}
    #board.cabinet-dom-board .square.last{box-shadow:inset 0 0 0 2px #edc66b!important}`;
    document.head.append(css);
    let source=null,policy='',board=false;
    if(game==='platformer'){
      click('tab-agent');
      document.querySelector('[data-kind="screen"]')?.click();
      // Actual bundled model, not an untrained/random visual substitute.
      if(!await until(()=>/weights locked/.test((document.querySelector('.in-train-text')?.textContent||''))))throw Error('Coin Picker checkpoint unavailable');
      source=$('board');policy='Saved neural checkpoint';
    }else if(game==='lead'){
      // The first training stage gives a representative combat scene, not a held-out score.
      click('tab-agent');document.querySelector('[data-astage="0"]')?.click();
      if(!await until(()=>!document.querySelector('[data-kind="frozen-full"]')?.disabled&&/moves ·.*attempts offline/.test(document.querySelector('.in-train-text')?.textContent||'')))throw Error('Lead checkpoint unavailable');
      source=$('board');policy='Saved neural checkpoint';
    }else if(game==='vale'){
      if($('cast-dialog')?.open)$('cast-dialog').close();
      document.querySelector('[data-mode="agent"]')?.click();
      source=$('screen');policy='Scripted tactical agent';
    }else if(game==='arena'){
      click('tab-watch');document.querySelector('[data-mode="versus"]')?.click();
      change('ag-a','uct');change('ag-b','tactics');click('ag-watch');
      if(!await until(()=>!$('s-battle')?.hidden))throw Error('Arena match unavailable');
      source=$('battle');policy='UCT search vs tactics';
    }else if(game==='chess'||game==='checkers'){
      click('tab-watch');if($('learn-match'))$('learn-match').checked=false;
      change('white-agent','minimax');change('black-agent','minimax');change('speed','350');
      click('watch-toggle');
      source=$('board');source.classList.add('cabinet-dom-board');board=true;policy='Minimax search vs minimax';
    }else if(game==='go'){
      click('watchtab');source=$('board');policy='Heuristic agent match';
    }else if(game==='arcane'){
      if(!await until(()=>!document.body.classList.contains('loading'),240))throw Error('Battle artwork unavailable');
      click('watchTab');change('policy0','Utility AI');change('policy1','Behaviour tree');click('start');
      source=$('map');policy='Utility vs behaviour-tree agents';
    }
    if(!source)throw Error('Game screen unavailable');
    if(!board){
      const out=document.createElement('canvas');out.id='cabinet-output';out.width=480;out.height=270;document.body.append(out);
      const c=out.getContext('2d');c.imageSmoothingEnabled=false;
      let previous=0;
      function frame(t){
        if(t-previous>=50){previous=t;
          const scale=Math.min(out.width/source.width,out.height/source.height);
          c.fillStyle='#101c23';c.fillRect(0,0,out.width,out.height);
          if(source.width&&source.height)c.drawImage(source,(out.width-source.width*scale)/2,(out.height-source.height*scale)/2,source.width*scale,source.height*scale);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    await delay(700);
    parent.postMessage({type:'gym-cabinet-ready',game,policy},location.origin);
    // Keep an actual completed match moving instead of leaving a static end screen.
    if(board||game==='go'||game==='arena'||game==='arcane'){
      const restart=()=>{
        if(board&&$('watch-toggle')?.disabled){click('new-game');click('watch-toggle')}
        if(game==='go'&&/wins by/i.test($('status')?.textContent||''))click('reset');
        if(game==='arena'&&!$('result')?.hidden)click('ag-watch');
        if(game==='arcane'&&document.body.classList.contains('lobby')){click('watchTab');click('start')}
        setTimeout(restart,2500);
      };setTimeout(restart,2500);
    }
  }
  addEventListener('DOMContentLoaded',()=>start().catch(e=>{console.warn('Cabinet:',game,e);parent.postMessage({type:'gym-cabinet-error',game},location.origin)}),{once:true});
})();
