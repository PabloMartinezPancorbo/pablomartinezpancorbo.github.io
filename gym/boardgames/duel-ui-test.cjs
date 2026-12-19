// Start a static server at the repository root: python3 -m http.server 8765
// Run: node gym/boardgames/duel-ui-test.cjs (requires Playwright and Chromium).
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 for(const game of ['chess','checkers'])for(const width of [390,900,1440]){
  const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/gym/'+game+'/');
  await page.locator('#az-train:enabled').waitFor();
  await page.locator('#tab-watch').click();
  await page.locator('#white-agent').selectOption('a');
  await page.locator('#black-agent').selectOption('az-challenger');
  const white=page.locator('#white-decision'),black=page.locator('#black-decision');
  const field=(p,id)=>p.locator('[data-field="'+id+'"]');
  const rect=()=>page.evaluate(()=>Object.fromEntries(['#white-decision','#black-decision','#alpha-lab','#board','#move-log'].map(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return [sel,[r.x+scrollX,r.y+scrollY,r.width,r.height].map(v=>Math.round(v*10)/10)];})));
  const initial=await rect();
  assert.equal(initial['#white-decision'][3],initial['#black-decision'][3]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(width===1440){assert(initial['#white-decision'][0]<initial['#board'][0]);assert(initial['#black-decision'][0]>initial['#board'][0]);}
  else{assert(initial['#white-decision'][1]>=initial['#board'][1]+initial['#board'][3]);assert.equal(initial['#white-decision'][1],initial['#black-decision'][1]);}
  for(let i=0;i<8;i++){
   const moved=i%2===0?white:black,waiting=i%2===0?black:white;
   const prev=await waiting.evaluate(el=>({text:el.querySelector('[data-field="decision-context"]').textContent,score:el.querySelector('[data-field="decision-score"]').textContent,options:el.querySelector('[data-field="candidate"]').innerHTML,images:[...el.querySelectorAll('canvas')].map(c=>c.toDataURL())}));
   await page.locator('#step').click();
   assert.match(await field(moved,'decision-context').textContent(),new RegExp('Ply '+(i+1)+' ·'));
   assert.deepEqual(await waiting.evaluate(el=>({text:el.querySelector('[data-field="decision-context"]').textContent,score:el.querySelector('[data-field="decision-score"]').textContent,options:el.querySelector('[data-field="candidate"]').innerHTML,images:[...el.querySelectorAll('canvas')].map(c=>c.toDataURL())})),prev);
   assert.deepEqual(await rect(),initial,'layout moved after ply '+(i+1));
  }
  assert(await field(white,'network').isVisible());assert(await field(black,'az-network').isVisible());
  assert(await field(black,'az-tree').isVisible());
  const whiteContext=await field(white,'decision-context').textContent();
  await field(black,'candidate').selectOption({index:1});assert.equal(await field(white,'decision-context').textContent(),whiteContext);
  await page.locator('#decimals').uncheck();assert.deepEqual(await rect(),initial);
  await page.locator('#mode-toggle').click();assert.deepEqual(await rect(),initial);
  if(process.env.DUEL_SCREENSHOTS)await page.screenshot({path:'/tmp/duel-'+game+'-'+width+'.png',fullPage:false});
  // A mirror match must keep white and black independent even when using the same model.
  await page.locator('#black-agent').selectOption('a');await page.locator('#step').click();await page.locator('#step').click();
  assert(await field(white,'network').isVisible());assert(await field(black,'network').isVisible());
  assert.match(await field(white,'decision-context').textContent(),/Ply 1 ·/);assert.match(await field(black,'decision-context').textContent(),/Ply 2 ·/);
  // Non-neural representation is retained against a neural opponent.
  await page.locator('#white-agent').selectOption('random');await page.locator('#step').click();await page.locator('#step').click();
  assert(await field(white,'other-detail').isVisible());assert(await field(black,'network').isVisible());
  await page.locator('#tab-play').click();assert(!(await white.isVisible()));assert(await black.isVisible());
  await page.locator('#human').selectOption('-1');assert(await white.isVisible());assert(!(await black.isVisible()));
  assert.deepEqual(errors,[]);
  console.log(game,width+'px: fixed geometry, retained opponent, independent candidate inspection, mirror & baseline passed');
  await page.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
