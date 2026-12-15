/* ================= v4: leczenie, uzupełnione obrażenia czarów, osłona, krytyki na karcie, obrazki ================= */
/* --- czary leczące i brakujące kości obrażeń (paczka SRD ma je tylko w opisie) --- */
const SPELL_DICE={
  'cure-wounds':{sh:'single',dice:'2d8',type:'healing',addMod:1,heal:1},
  'healing-word':{sh:'single',dice:'2d4',type:'healing',addMod:1,heal:1},
  'mass-healing-word':{sh:'single',rays:{base:6,perSlot:0},dice:'2d4',type:'healing',addMod:1,heal:1},
  'mass-cure-wounds':{sh:'circle',sz:30,dice:'5d8',type:'healing',addMod:1,heal:1},
  'prayer-of-healing':{sh:'single',rays:{base:5,perSlot:0},dice:'2d8',type:'healing',addMod:1,heal:1},
  'heal':{sh:'single',dice:'70',type:'healing',heal:1,scaling:{flat:10}},
  'regenerate':{sh:'single',dice:'4d8+15',type:'healing',heal:1},
  'false-life':{sh:'single',self:1,dice:'2d4+4',type:'temphp',heal:1,scaling:{flat:5}},
  'spirit-guardians':{dice:'3d8',type:'radiant'},
  'spiritual-weapon':{sh:'single',dice:'1d8',type:'force',addMod:1,attack:'melee'},
  'flame-strike':{sh:'circle',sz:10,dice:'5d6',dice2:'5d6',type:'fire'},
  'ice-storm':{dice:'2d10',dice2:'4d6',type:'cold'},
  'meteor-swarm':{dice:'20d6',dice2:'20d6',type:'fire'},
  'fire-storm':{sh:'cube',sz:10,dice:'7d10',type:'fire'},
  'ice-knife':{sh:'single',dice:'1d10',type:'piercing',attack:'ranged',save:null},
  'phantasmal-force':{sh:'single',dice:'2d8',type:'psychic'}
};
function scalingFromText(h){const m=/increases by (\d+d\d+) for (?:each|every) (?:spell )?slot level above (\d)/i.exec(h||'');return m?{dice:m[1],above:+m[2]}:null}
function augDice(s){
  const r=SPELL_DICE[s.id];if(!r||s.__augd)return s;s.__augd=1;
  if(!SHAPES.includes(s.shape)||r.sh&&r.sh!=='single'&&s.shape==='single'){s.shape=r.sh||s.shape||'single';if(r.sz)s.size=r.sz}
  if(r.sh==='single'&&!SHAPES.includes(s.shape))s.shape='single';
  ['dice','dice2','type','addMod','heal','rays','attack'].forEach(k=>{if(r[k]!=null)s[k]=r[k]});
  if('save' in r)s.save=r.save;if(r.heal){s.ally=1;s.selfOk=1;s.save=null}if(r.self){s.selfOk=1}
  if(!s.scaling)s.scaling=r.scaling&&r.scaling.dice?r.scaling:scalingFromText(s.higher);
  if(r.scaling&&r.scaling.flat)s.flatScale=r.scaling.flat;
  s.noDmg=false;delete s.fxOnly;if(SPELL_RIDERS[s.id]&&(SPELL_RIDERS[s.id].fx||[]).length)s.fxOnly=0;
  return s;
}
function augAll2(){(CAT.spells||[]).forEach(augDice)}
augAll2();
const _lc2=loadCatalog;loadCatalog=async function(){const r=await _lc2();augAll2();setTimeout(refreshSpellLists,0);return r};
function healApply(t,n,type){
  const s=ensureSheet(t);if(!(n>0))return;
  if(fxOf(t).some(f=>/Chill Touch/.test(f.n))&&type==='healing'){if(isHost)send({k:'sys',text:tr('noHealLog',t.name)});return}
  if(type==='temphp'){s.info=s.info||{};s.info.tempHp=Math.max(s.info.tempHp||0,n);floatNum(t.id,'+'+n+' THP','heal');return}
  const old=s.hp;s.hp=Math.min(s.maxHp,s.hp+n);floatNum(t.id,'+'+(s.hp-old),'heal');
  if(isHost&&old===0&&s.hp>0)reviveHook(t);
}
/* --- osłona: efekt na celu (+2/+5 AC i rzuty ZRĘ) --- */
const COVER={half:{n:'Half Cover',ac:2,dx:2},tq:{n:'Three-Quarters Cover',ac:5,dx:5}};
function coverOf(t){const f=fxOf(t).find(f=>f.cov);return f?f.cov:''}
function setCover(t,k){const fx=fxOf(t).filter(f=>!f.cov);if(k){const c=COVER[k];fx.push({id:uid(),c:'custom',n:c.n,cov:k,ac:c.ac,svFix:{dex:c.dx}})}send({k:'sp',id:t.id,p:{fx}})}
function coverBtn(t,cb){const b=document.createElement('button');b.className='mdb covB';const k=coverOf(t);b.textContent='🧱 '+(k==='half'?'½':k==='tq'?'¾':'—');b.title=tr('coverHint');
  b.onclick=e=>{e.stopPropagation();setCover(t,k===''?'half':k==='half'?'tq':'');setTimeout(cb||(()=>{}),60)};return b}
/* panel ataku: przycisk osłony przy każdym celu */
const _stRender2=stRender;
stRender=function(){_stRender2();if(!K)return;document.querySelectorAll('#stPanel .stRow').forEach((row,i)=>{const g=tokById(K.tg[i]);if(g&&K.opt.kind!=='grapple'&&K.opt.kind!=='shove')row.insertBefore(coverBtn(g,stRender),row.querySelector('.mdb'))})};
/* pasek czaru: osłona przy celach */
const _renderCast2=renderCast;
renderCast=function(){_renderCast2();try{if(!cast||!castSpell)return;const ids=cast.targets&&cast.stage==='pick'?[]:(aim.hitIds||[]);
  let box=$('#cbCover');if(!box){box=document.createElement('div');box.id='cbCover';$('#castBar').append(box)}
  box.innerHTML='';const need=(castSpell.attack||castSpell.save==='dex')&&!castSpell.heal;box.hidden=!need||!ids.length;if(box.hidden)return;
  box.append(Object.assign(document.createElement('small'),{textContent:tr('coverL')+': '}));
  ids.forEach(id=>{const g=tokById(id);if(!g)return;const s=document.createElement('span');s.className='covItem';s.textContent=g.name+' ';s.append(coverBtn(g,renderCast));box.append(s)})}catch(e){console.error(e)}};
/* --- krytyki: Champion (19–20 / 18–20) --- */
function critMin(t,o){const i=t.sheet&&t.sheet.info;if(!i||!o||!(o.w||o.unarmed||o.wpn))return 20;const f=clsLv(i,'fighter');if(f>=3&&/champion/i.test(i.subclass||''))return f>=15?18:19;return 20}
/* --- karta: naturalna 20 przy ataku → następny rzut obrażeń z karty jest krytyczny --- */
let pgCritNext=0;
const _pgRoll0=pgRoll;
pgRoll=function(label,expr,mode,opt){
  const m=/^(\d+)d(\d+)([+-]\d+)?$/.exec(String(expr).replace(/\s/g,''));
  if(m&&+m[2]!==20&&pgCritNext>Date.now()&&!(opt&&opt.kind)){pgCritNext=0;critBanner(false);
    return _pgRoll0(label+' ('+tr('critDmg')+')',(+m[1]*2)+'d'+m[2]+(m[3]||''),mode,opt)}
  return _pgRoll0(label,expr,mode,opt);
};
function pgNat(opt,nat){if(opt&&opt.kind==='atk'&&nat>=(opt.cm||20)){pgCritNext=Date.now()+60000;critBanner(true)}}
const _pgBtn0=pgBtn;
pgBtn=function(label,valTxt,expr,opt){const b=_pgBtn0(label,valTxt,expr,opt);if(opt&&opt.kind==='atk'){const f=b.onclick;b.onclick=e=>{const t=smTok();opt.cm=t?critMin(t,opt):20;f(e)}}return b};
function critBanner(on){
  const d=sdoc||document;let b=d.querySelector('#pgCrit');
  if(!b){b=d.createElement('div');b.id='pgCrit';b.className='pgCrit';(d.querySelector('#sheetModal')||d.body).append(b)}
  b.hidden=!on;if(on){b.innerHTML='';b.append(Object.assign(d.createElement('b'),{textContent:'⚡ '+tr('critBanner')}));const x=d.createElement('button');x.textContent='×';x.onclick=()=>{pgCritNext=0;critBanner(false)};b.append(x)}
}
/* --- obrazki żetonów i portrety --- */
function cropImg(file,size){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const s=Math.min(img.width,img.height),c=document.createElement('canvas');c.width=c.height=size;
  c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2*0.6,s,s,0,0,size,size);URL.revokeObjectURL(img.src);ok(c.toDataURL('image/webp',.82))};img.onerror=no;img.src=URL.createObjectURL(file)})}
function pickTokImg(t){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;try{const d=await cropImg(f,200);send({k:'tkp',id:t.id,p:{img:d}})}catch(e){say(tr('imgErr'),'sys')}};i.click()}
const avStyle=t=>`style="background:${esc(t.color||'#555')}${t.img?`;background-image:url(${t.img});background-size:cover;background-position:center`:''}"`;
const avTxt=t=>t.img?'':esc(t.name.slice(0,2).toUpperCase());
const _render3=render;
render=function(){_render3();try{S.tokens.forEach(t=>{if(!t.img)return;const e=$('#t'+t.id);if(!e)return;e.classList.add('img');e.style.backgroundImage=`url(${t.img})`;
  if(e.firstChild&&e.firstChild.nodeType===3)e.firstChild.textContent=''})}catch(e){console.error(e)}};
const _hudExtra=hudExtra;
hudExtra=function(){_hudExtra();const h=$('#hud');let b=$('#hudImg');if(!b){b=document.createElement('div');b.id='hudImg';b.className='hudImgRow';h.insertBefore(b,$('#hudEdit'))}
  b.innerHTML='';const t=selected;b.hidden=!t||!canCtl(t);if(b.hidden)return;
  const up=document.createElement('button');up.textContent='🖼 '+tr(t.img?'imgChange':'imgAdd');up.onclick=()=>pickTokImg(t);b.append(up);
  if(t.img){const rm=document.createElement('button');rm.textContent='×';rm.title=tr('imgRemove');rm.onclick=()=>send({k:'tkp',id:t.id,p:{img:null}});b.append(rm)}};
const _smView2=smView;
smView=function(){_smView2();try{const t=smTok(),av=Q('#pgAv');if(!t||!av)return;
  if(t.img){av.style.backgroundImage=`url(${t.img})`;av.style.backgroundSize='cover';av.classList.add('img');av.textContent=''}else{av.style.backgroundImage='';av.classList.remove('img')}
  av.title=tr('imgAvHint');av.style.cursor='pointer';av.onclick=()=>pickTokImg(t)}catch(e){console.error(e)}};
addI18n({dmg_healing:'Healing',dmg_temphp:'Temp HP',healCastLog:'<b>{0}</b> casts <b>{1}</b>: heals {2} HP ({3} target(s))',noHealLog:'{0} can’t regain Hit Points (Chill Touch).',
  coverHint:'Cover: none → half (+2 AC, DEX saves) → three-quarters (+5) → none',coverL:'Cover',critDmg:'critical',critBanner:'CRITICAL HIT! Your next damage roll is doubled.',
  imgAdd:'Image',imgChange:'Change image',imgRemove:'Remove image',imgErr:'Could not read the image.',imgAvHint:'Click to set the portrait'},
 {dmg_healing:'Leczenie',dmg_temphp:'Tymczasowe HP',healCastLog:'<b>{0}</b> rzuca <b>{1}</b>: leczy {2} HP ({3} cel(e))',noHealLog:'{0} nie może odzyskiwać HP (Chill Touch).',
  coverHint:'Osłona: brak → połowiczna (+2 KP, rzuty ZRĘ) → trzy czwarte (+5) → brak',coverL:'Osłona',critDmg:'krytyczne',critBanner:'TRAFIENIE KRYTYCZNE! Następny rzut obrażeń jest podwojony.',
  imgAdd:'Obrazek',imgChange:'Zmień obrazek',imgRemove:'Usuń obrazek',imgErr:'Nie udało się wczytać obrazka.',imgAvHint:'Kliknij, aby ustawić portret'});
