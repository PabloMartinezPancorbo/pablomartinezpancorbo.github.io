// Character creator: real in-game sprites, editable palettes and a random cast.
(function(root){
 'use strict';
 function create(dialog,onApply){
  const C=root.ValeCast, get=id=>dialog.querySelector('#'+id), controls=[...dialog.querySelectorAll('[data-cast-field]')];
  let draft=C.normalise(),newQuest=false;
  const choices={gender:C.GENDERS,body:C.BODIES,skin:C.SKINS,style:C.STYLES,hair:C.HAIR,role:C.ROLES,warden:C.WARDENS};
  for(const field of controls){
   const [part,key]=field.dataset.castField.split('.');
   for(const [value,item] of Object.entries(choices[key])){
    const opt=document.createElement('option');opt.value=value;opt.textContent=typeof item==='string'?item:item.label;field.append(opt);
   }
   field.addEventListener('change',()=>{
    if(part==='cast')draft.warden=field.value;
    else {draft[part][key]=field.value;if(part==='rescue'&&(key==='role'||key==='gender'))draft.rescue=C.rescuePreset(draft.rescue.gender,draft.rescue.role);else if(key==='gender')draft[part].body=C.bodyFor(field.value);}
    refresh();
   });
  }
  function preview(id,img){
   const canvas=get(id),g=canvas.getContext('2d');g.clearRect(0,0,canvas.width,canvas.height);g.imageSmoothingEnabled=false;
   const scale=Math.min(canvas.width/img.width,canvas.height/img.height);
   const w=Math.floor(img.width*scale),h=Math.floor(img.height*scale);g.drawImage(img,Math.floor((canvas.width-w)/2),canvas.height-h,w,h);
  }
  function refresh(){
   draft=C.normalise(draft);
   for(const field of controls){const [part,key]=field.dataset.castField.split('.');field.value=part==='cast'?draft.warden:draft[part][key];field.disabled=part==='rescue'&&key==='body'&&draft.rescue.role==='child';}
   preview('hero-preview',root.ValeChars.sprite('hero','down',0,0,{person:draft.hero}));
   preview('rescue-preview',root.ValeChars.sprite('heir','down',0,0,{person:draft.rescue}));
   preview('warden-preview',root.ValeArt.warden('idle',0,draft.warden));
   preview('riftmaw-preview',root.ValeArt.riftmaw('breath',0,draft.warden));
   get('hero-name').value=draft.heroName;get('hero-title').textContent=draft.heroName;
   get('rescue-title').textContent=(draft.rescue.role==='child'?'Child · ':'')+C.target(draft);
   get('warden-title').textContent=C.WARDENS[draft.warden].label;get('riftmaw-title').textContent=C.riftmawName(draft.warden);
   for(const part of ['hero','rescue'])for(const key of ['skin','hair']){
    get(part+'-'+key+'-swatch').style.background=choices[key][draft[part][key]].colors[1];
   }
  }
  get('hero-name').addEventListener('input',()=>{const input=get('hero-name'),limited=Array.from(input.value).slice(0,32).join('');if(input.value!==limited)input.value=limited;draft.heroName=limited;get('hero-title').textContent=C.normalName(draft.heroName);});
  get('hero-random-name').addEventListener('click',()=>{draft.heroName=C.randomName(C.normalName(draft.heroName));get('hero-name').value=draft.heroName;get('hero-title').textContent=draft.heroName;});
  get('cast-random').addEventListener('click',()=>{const previous=C.normalName(draft.heroName);draft=C.randomise();if(draft.heroName===previous)draft.heroName=C.randomName(previous);refresh();});
  get('cast-close').addEventListener('click',()=>dialog.close());
  get('cast-apply').addEventListener('click',()=>{const next=C.normalise({...draft,heroName:get('hero-name').value}),fresh=newQuest;dialog.close();onApply(next,fresh);});
  return {get open(){return dialog.open;},show(cast,fresh=false,initial=false){
   if(dialog.open)return;newQuest=fresh;draft=C.normalise(cast);get('cast-apply').textContent=fresh?'Start new quest':initial?'Start adventure':'Apply cast';refresh();dialog.showModal();get('cast-apply').focus({preventScroll:true});
  }};
 }
 root.ValeCreator={create};
})(typeof self!=='undefined'?self:this);
