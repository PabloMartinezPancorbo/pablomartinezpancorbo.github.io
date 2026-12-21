// Shared, serialisable adventure cast. Every choice is cosmetic: no changes to
// collision, weapon strength, health, movement or agent observations.
(function(root){
 'use strict';
 const SKINS={
  fair:{label:'Fair',colors:['#ffead8','#f4c4a4','#ce9278']},
  tan:{label:'Tan',colors:['#e8bd8e','#c58a5d','#955c40']},
  brown:{label:'Brown',colors:['#c58d65','#9b603d','#69412f']},
  deep:{label:'Deep',colors:['#9e7054','#714631','#482c25']},
  green:{label:'Forest green',colors:['#a1ec8f','#58bc64','#2b7743']},
  blue:{label:'Ocean blue',colors:['#a2e7ff','#579ddf','#385b9c']},
  red:{label:'Crimson',colors:['#ffac9b','#e26860','#993f52']},
  yellow:{label:'Golden',colors:['#fff3a1','#edc44e','#b38a30']}
 };
 const HAIR={
  auburn:{label:'Auburn',colors:['#f0a050','#b8602a','#7a3418']},
  black:{label:'Black',colors:['#62596b','#36303e','#1c1825']},
  chestnut:{label:'Chestnut',colors:['#c69a70','#8a5436','#593321']},
  blond:{label:'Blond',colors:['#fff0a0','#e6be57','#a37c30']},
  silver:{label:'Silver',colors:['#f8f6ff','#c9c6d8','#8c879f']},
  pink:{label:'Pink',colors:['#ffc0ed','#ed6dc2','#a63789']},
  teal:{label:'Teal',colors:['#a1ffe1','#39b9a9','#236e7a']},
  violet:{label:'Violet',colors:['#dab9ff','#9469da','#5c3994']},
  electric:{label:'Electric blue',colors:['#a6d6ff','#537de6','#34459a']},
  lime:{label:'Lime',colors:['#e0ff8e','#8bc846','#557829']},
  flame:{label:'Fire red',colors:['#ffcb82','#f7533d','#a52246']}
 };
 const STYLES={spiky:'Spiky',bob:'Bob',long:'Long',buzz:'Close crop',curls:'Curls',mohawk:'Mohawk',tendrils:'Crystal tendrils',bald:'Shaved'};
 const GENDERS={female:'Female',male:'Male',neutral:'Genderless'};
 const BODIES={curved:'Softer waist / hips',broad:'Broader shoulders',straight:'Straight silhouette'};
 const ROLES={heir:'Royal heir',sovereign:'Sovereign',treasurer:'Treasurer',child:'Child'};
 const WARDENS={
  ember:{label:'Ember Warden',tones:['#e2dccc','#b8b0a0','#8e8676','#655e52','#3e3932'],glow:['#ff8a3a','#ffb050','#ffe070']},
  frost:{label:'Frost Warden',tones:['#d5f2f7','#aacbdc','#7794b2','#505b80','#292e52'],glow:['#46b7f3','#88eeff','#efffff']},
  jade:{label:'Jade Warden',tones:['#d4ddbc','#a2b78b','#728f68','#4e6551','#2c4038'],glow:['#66c76c','#b2ec75','#eaffa9']},
  void:{label:'Void Warden',tones:['#d0c0ec','#a58fca','#756393','#4e3e6e','#292240'],glow:['#9c66ed','#e49cf1','#fff1ff']}
 };
 // Hand-crafted fantasy names: varied phonetic inspirations, no gender restrictions.
 // These are a reusable pool, not character names borrowed from other games.
 const DEFAULT_NAME='Rivenor';
 const HERO_NAMES=Object.freeze([
  'Rivenor','Vaelith','Eldran','Thessara','Caerith','Maelune','Aevrin','Bryndel','Nyveris','Orvella',
  'Solenvar','Ilyrra','Zariven','Almeya','Veyrion','Naylith','Orraven','Liorenne','Kaelora','Ardelin',
  'Sahirven','Azrayel','Nourvane','Leyzara','Ishvani','Mireyan','Ravethra','Daryune','Amariv','Zoraya',
  'Kiyoren','Aomira','Sorukai','Renmori','Tavien','Yunvara','Kazuren','Lianori','Ayumel','Hoshivar',
  'Nyalori','Zubaren','Esiara','Kavulo','Abeniir','Niamora','Tairuvan','Marazul','Intayen','Yaravé'
 ]);
 function normalName(value){
  const clean=typeof value==='string'?value.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim().replace(/\s+/gu,' '):'';
  return Array.from(clean).slice(0,32).join('')||DEFAULT_NAME;
 }
 function randomName(previous='',rng=Math.random){
  const pool=HERO_NAMES.filter(name=>name!==previous);
  return pool[Math.max(0,Math.min(pool.length-1,Math.floor(rng()*pool.length)))];
 }
 const RIFTMAW_NAMES={ember:'Ember Riftmaw',frost:'Frost Riftmaw',jade:'Jade Riftmaw',void:'Void Riftmaw'};
 const riftmawName=variant=>RIFTMAW_NAMES[variant]||RIFTMAW_NAMES.ember;
 const bodyFor=g=>g==='female'?'curved':g==='male'?'broad':'straight';
 const pick=(obj,key,fallback)=>Object.prototype.hasOwnProperty.call(obj,key)?key:fallback;
 const normalPerson=(p={},fallback={gender:'neutral',body:'straight',skin:'fair',style:'spiky',hair:'auburn'})=>{
  p=p||{};const gender=pick(GENDERS,p.gender,fallback.gender);
  return {gender,body:pick(BODIES,p.body,bodyFor(gender)),skin:pick(SKINS,p.skin,fallback.skin),style:pick(STYLES,p.style,fallback.style),hair:pick(HAIR,p.hair,fallback.hair)};
 };
 function normalise(c={}){
  c=c||{};
  const hero=normalPerson(c.hero);
  const rescue={...normalPerson(c.rescue,{gender:'female',body:'curved',skin:'fair',style:'long',hair:'blond'}),role:pick(ROLES,c.rescue?.role,'heir')};
  return {heroName:normalName(c.heroName),hero,rescue,warden:pick(WARDENS,c.warden,'ember')};
 }
 function title(p){
  const role=p.role,g=p.gender;
  if(role==='heir')return g==='female'?'Princess':g==='male'?'Prince':'Royal heir';
  if(role==='sovereign')return g==='female'?'Queen':g==='male'?'King':'Monarch';
  return role==='treasurer'?'Treasurer':'Child';
 }
 // A name is independent of the skin colour. Skin tone does not imply an ethnicity.
 const names={female:{heir:'Lyra',sovereign:'Amara',treasurer:'Sari',child:'Mina'},male:{heir:'Arin',sovereign:'Darius',treasurer:'Tariq',child:'Leo'},neutral:{heir:'Aster',sovereign:'River',treasurer:'Sage',child:'Sol'}};
 function target(c){
  const p=normalise(c).rescue;
  return p.role==='child'?names[p.gender].child: title(p)+' '+names[p.gender][p.role];
 }
 // Distinct starting looks for each person, all freely editable.
 const presets={
  heir:{female:['fair','long','blond'],male:['brown','spiky','black'],neutral:['deep','curls','silver']},
  sovereign:{female:['deep','curls','black'],male:['tan','buzz','silver'],neutral:['brown','long','chestnut']},
  treasurer:{female:['brown','bob','black'],male:['deep','buzz','auburn'],neutral:['tan','mohawk','teal']},
  child:{female:['tan','bob','chestnut'],male:['fair','curls','auburn'],neutral:['deep','spiky','violet']}
 };
 function rescuePreset(gender,role){
  gender=pick(GENDERS,gender,'neutral');role=pick(ROLES,role,'heir');
  const [skin,style,hair]=presets[role][gender];return {gender,role,skin,style,hair,body:bodyFor(gender)};
 }
 function randomise(rng=Math.random){
  const sample=obj=>{const keys=Object.keys(obj);return keys[Math.min(keys.length-1,Math.floor(rng()*keys.length))];};
  const person=()=>{const gender=sample(GENDERS);return {gender,body:bodyFor(gender),skin:sample(SKINS),style:sample(STYLES),hair:sample(HAIR)};};
  return {heroName:randomName('',rng),hero:person(),rescue:{...person(),role:sample(ROLES)},warden:sample(WARDENS)};
 }
 const api={SKINS,HAIR,STYLES,GENDERS,BODIES,ROLES,WARDENS,RIFTMAW_NAMES,riftmawName,DEFAULT_NAME,HERO_NAMES,normalName,randomName,bodyFor,normalise,title,target,rescuePreset,randomise};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ValeCast=api;
})(typeof self!=='undefined'?self:this);
