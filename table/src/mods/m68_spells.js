/* ================= m68: czary — opis po kliknięciu, upcasting z koścmi, darmowe rzuty z cech; poprawki karty postaci ================= */

/* ---------- 1. skalowanie z tekstu „Using a Higher-Level Spell Slot” (więcej sformułowań) ---------- */
const UP_NUM={one:1,two:2,three:3,four:4,five:5};
function upParse(s){if(!s||!s.higher)return null;const h=s.higher;let m;
  if((m=/(?:increases?|increase)\s+by\s+(\d+)d(\d+)\s+for\s+(?:each|every)\s+(?:spell\s+)?slot\s+level\s+above\s+(\d)/i.exec(h))){
    const both=/damage\s+and\s+the\s+\w+\s+damage\s+increase/i.test(h)&&(s.damage||[]).length>1;return{dice:((+m[1])*(both?2:1))+'d'+m[2],above:+m[3]}}
  if((m=/(?:increases?|increase)\s+by\s+(\d+)\s+for\s+(?:each|every)\s+(?:spell\s+)?slot\s+level\s+above\s+(\d)/i.exec(h)))return{flat:+m[1],above:+m[2]};
  if((m=/(\d+)\s+additional\s+[\w\s]*?(?:Hit Points|damage)\s+for\s+(?:each|every)\s+(?:spell\s+)?slot\s+level\s+above\s+(\d)/i.exec(h)))return{flat:+m[1],above:+m[2]};
  return null}
function upEnrich(s){if(!s||s.__up||!(s.level>0))return s;s.__up=1;if(s.scaling||s.flatScale||(s.rays&&s.rays.perSlot))return s;const u=upParse(s);if(!u)return s;
  if(u.dice)s.scaling={dice:u.dice,above:u.above};else if(u.flat)s.flatScale=u.flat;return s}
{const _lc68=loadCatalog;loadCatalog=async function(){const r=await _lc68.apply(this,arguments);try{(CAT.spells||[]).forEach(upEnrich)}catch(e){}return r}}
try{(CAT.spells||[]).forEach(upEnrich)}catch(e){}

/* ---------- 2. kości czaru dla danego poziomu slotu (dla dowolnej karty, nie tylko zaznaczonego żetonu) ---------- */
function upTier(info){const L=(info&&info.level)||1;return 1+(L>=5)+(L>=11)+(L>=17)}
function upMod(info,sp){if(!info||!sp.addMod)return 0;let ab=info.spellAb;try{if(typeof castClassAb==='function')ab=castClassAb(info,sp.id)||ab}catch(e){}return ab?abMod((info.abilities||{})[ab]||10):0}
function diceSum(parts){const by={},order=[];let flat=0;parts.forEach(p=>String(p).split(/(?=[+-])/).forEach(t=>{t=t.trim();if(!t)return;const m=/^([+-]?)(\d*)d(\d+)$/i.exec(t);
  if(m){const k='d'+m[3],n=(+m[2]||1)*(m[1]==='-'?-1:1);if(!(k in by)){by[k]=0;order.push(k)}by[k]+=n}else if(/^[+-]?\d+$/.test(t))flat+=+t}));
  let s=order.filter(k=>by[k]).map(k=>by[k]+k).join('+');if(flat)s+=(flat>0?(s?'+':''):'-')+Math.abs(flat);return s||'0'}
function upRays(sp,slot,info){const r=sp.rays;if(!r)return 1;if(r.byLevel)return upTier(info);return(r.base||1)+(r.perSlot||0)*Math.max(0,slot-sp.level)}
/* zwraca {dice:'9d6', rays:n, txt:'9d6 Ogień'} albo null */
function upDice(sp,slot,info){if(!sp||!(sp.dice||(sp.damage||[]).length))return null;upEnrich(sp);
  let first=sp.dice||(sp.damage[0]&&sp.damage[0].dice);if(!first)return null;slot=Math.max(sp.level||0,slot||sp.level||0);
  if((sp.level||0)===0&&!sp.rays){const t=upTier(info);if(t>1)first=first.replace(/^(\d*)d/i,(m,n)=>((+n||1)*t)+'d')}
  const mm=upMod(info,sp);const parts=[first+(mm?(mm>0?'+':'')+mm:'')];
  if(sp.dice2)parts.push(sp.dice2);else if(!sp.dice&&sp.damage&&sp.damage[1])parts.push(sp.damage[1].dice);
  if(sp.flatScale&&slot>sp.level)parts.push(String(sp.flatScale*(slot-sp.level)));
  if(sp.scaling&&slot>sp.level){const m=/^(\d+)d(\d+)$/i.exec(sp.scaling.dice);if(m)parts.push((+m[1]*(slot-sp.level))+'d'+m[2])}
  const rays=upRays(sp,slot,info),dice=diceSum(parts),typ=sp.type||(sp.damage&&sp.damage[0]&&sp.damage[0].type)||'';
  return{dice,rays,txt:(rays>1?rays+'× ':'')+dice+(typ?' '+dmgName(typ):'')}}
/* najwyższy poziom slotu dostępny postaci (sloty, pakt) */
function upMaxSlot(info){let m=0;if(info&&info.slots)info.slots.max.forEach((v,i)=>{if(v>0)m=i+1});if(info&&info.pact&&info.pact.level)m=Math.max(m,info.pact.level);return m}
const upScales=sp=>!!sp&&sp.level>0&&(upEnrich(sp),!!(sp.scaling||sp.flatScale||(sp.rays&&sp.rays.perSlot)));

/* ---------- 3. okno opisu czaru ---------- */
function spMk(d,tag,props,...kids){const e=d.createElement(tag);if(props)Object.entries(props).forEach(([k,v])=>{if(k==='style')e.style.cssText=v;else if(k in e)e[k]=v;else e.setAttribute(k,v)});kids.flat().forEach(k=>{if(k==null||k===false)return;e.append(k.nodeType?k:d.createTextNode(String(k)))});return e}
function spInfoOpen(sp,info,doc){if(typeof sp==='string')sp=getSpell(sp);if(!sp)return;upEnrich(sp);const d=doc||document;
  const old=d.getElementById('spInfo');if(old)old.remove();
  const ov=spMk(d,'div',{id:'spInfo',className:'spOv'});ov.onclick=e=>{if(e.target===ov)ov.remove()};
  const box=spMk(d,'div',{className:'spBox'});ov.append(box);
  const lvTxt=sp.level?tr('spLvlN',sp.level):tr('cantrip');
  const tags=[lvTxt,sp.school?cap1(sp.school):'',sp.ritual?tr('spRitual'):'',sp.concentration?tr('conc'):''].filter(Boolean);
  const x=spMk(d,'button',{className:'spX',textContent:'×',title:tr('close')});x.onclick=()=>ov.remove();
  box.append(spMk(d,'div',{className:'spHead'},spMk(d,'div',{},spMk(d,'h2',{textContent:sp.name}),spMk(d,'div',{className:'spTags'},...tags.map(t=>spMk(d,'span',{textContent:t})))),x));
  const stat=(k,v)=>v?spMk(d,'div',{className:'spStat'},spMk(d,'small',{textContent:k}),spMk(d,'b',{textContent:v})):null;
  const comp=(sp.components||[]).join(', ')+(sp.material?` (${sp.material})`:'');
  const save=sp.save?`${ABIL_PL[sp.save]||sp.save}${info&&info.spellDc?' · ST '+info.spellDc:''}${sp.half?' · ½':''}`:(sp.attack?tr('spAtkRoll')+(info&&info.spellAtk!=null?' '+sg(info.spellAtk):''):'');
  box.append(spMk(d,'div',{className:'spStats'},stat(tr('castTime'),sp.castingTime),stat(tr('range'),sp.rangeText||(sp.range?sp.range+' ft':'')),stat(tr('components'),comp),stat(tr('duration'),sp.duration),stat(sp.save?tr('saveLabel'):tr('atk'),save),
    sp.area?stat(tr('area'),`${sp.area.size} ft ${sp.area.type}`):null));
  /* kości: obecny poziom + tabela upcastu / poziomów postaci */
  const base=upDice(sp,sp.level,info);
  if(base){const tbl=spMk(d,'table',{className:'spUp'});const mx=Math.max(upMaxSlot(info),sp.level);
    if(sp.level===0){tbl.append(spMk(d,'tr',{},spMk(d,'th',{textContent:tr('spCharLvl')}),spMk(d,'th',{textContent:tr('damage')})));
      [[1,'1–4'],[5,'5–10'],[11,'11–16'],[17,'17–20']].forEach(([lv,lab])=>{const r=upDice(sp,0,{...(info||{}),level:lv}),cur=info&&upTier(info)===upTier({level:lv});tbl.append(spMk(d,'tr',{className:cur?'on':''},spMk(d,'td',{textContent:lab}),spMk(d,'td',{textContent:r.txt})))})}
    else{tbl.append(spMk(d,'tr',{},spMk(d,'th',{textContent:tr('slotLevel')}),spMk(d,'th',{textContent:sp.heal||/heal/i.test(sp.type||'')?tr('heal'):tr('damage')})));
      const top=upScales(sp)?9:sp.level;for(let l=sp.level;l<=top;l++){const r=upDice(sp,l,info),has=!info||!upMaxSlot(info)||l<=mx;
        tbl.append(spMk(d,'tr',{className:(l===sp.level?'on ':'')+(has?'':'dim')},spMk(d,'td',{textContent:l+(l===sp.level?' ('+tr('spBase')+')':'')}),spMk(d,'td',{textContent:r.txt})))}}
    var upEls=[spMk(d,'h4',{textContent:sp.level?tr('spUpH'):tr('spCantripH')}),tbl];
    if(sp.level&&!upScales(sp)&&sp.higher)upEls.push(spMk(d,'div',{className:'smd',textContent:tr('spUpManual')}))}
  if(sp.desc)box.append(spMk(d,'h4',{textContent:tr('spDescH')}),spMk(d,'div',{className:'spDesc',textContent:sp.desc}));
  if(sp.higher)box.append(spMk(d,'h4',{textContent:tr('pdfHigher')}),spMk(d,'div',{className:'spDesc',textContent:sp.higher}));
  if(typeof upEls!=='undefined'&&upEls)box.append(...upEls);
  if(sp.classes&&sp.classes.length)box.append(spMk(d,'div',{className:'smd',textContent:`${tr('classes')}: ${sp.classes.join(', ')}`}));
  d.body.append(ov);
  if(!d.getElementById('spInfoCss')){const st=d.createElement('style');st.id='spInfoCss';st.textContent=`
.spOv{position:fixed;inset:0;z-index:12000;background:#0008;display:flex;align-items:center;justify-content:center;padding:16px}
.spBox{background:var(--panel,#1b2030);color:var(--text,#e6e9f2);border:1px solid var(--line,#2c3450);border-radius:14px;max-width:640px;width:100%;max-height:86vh;overflow:auto;padding:16px 18px;box-shadow:0 20px 60px #000a}
.spHead{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.spHead h2{margin:0 0 4px;font:700 22px Georgia,serif}
.spTags{display:flex;gap:6px;flex-wrap:wrap}.spTags span{font-size:12px;padding:2px 8px;border-radius:99px;border:1px solid var(--line,#2c3450);color:var(--mute,#8d96b3)}
.spX{padding:2px 10px}
.spStats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:12px 0}
.spStat{border:1px solid var(--line,#2c3450);border-radius:9px;padding:6px 9px;display:flex;flex-direction:column;gap:2px}.spStat small{font-size:11px;text-transform:uppercase;letter-spacing:.5px;color:var(--mute,#8d96b3)}
.spBox h4{margin:12px 0 6px;color:var(--gold,#f2c14e)}
.spUp{border-collapse:collapse;width:100%;font-size:14px}.spUp th,.spUp td{padding:4px 8px;border-bottom:1px solid var(--line,#2c3450);text-align:left}.spUp th{font-size:12px;color:var(--mute,#8d96b3);font-weight:600}
.spUp tr.on td{font-weight:700;color:var(--gold,#f2c14e)}.spUp tr.dim td{opacity:.45}
.spDesc{white-space:pre-line;line-height:1.5;font-size:14.5px}
.spLink{cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px}.spLink:hover{color:var(--gold,#f2c14e)}
.spUpSel{margin-left:6px;padding:1px 4px;font-size:12px}
.spDice{color:var(--gold,#f2c14e);font-weight:600}
`;d.head.append(st)}}

/* ---------- 4. karta postaci: kliknięcie czaru = opis; kości z upcastem; poprawne źródła ---------- */
spellSrc=function(sp){const i=smInfo;if(!i||!sp)return'';
  const c=(i.classes||[]).find(c=>(i.book||{})[c.name]&&[...(i.book[c.name].c||[]),...(i.book[c.name].p||[])].includes(sp.id));if(c)return clsLabel(c.name);
  if(i.spSrc&&i.spSrc[sp.id])return i.spSrc[sp.id];
  try{if(typeof subSpellIds==='function'&&subSpellIds(i).includes(sp.id)){const cl=(i.classes||[])[0];const sb=cl&&typeof subFor==='function'?subFor(i,cl.name):null;return sb?sb.name:(i.subclass||tr('subclassW'))}}catch(e){}
  if(i.mi&&[...(i.mi.c||[]),i.mi.l1].includes(sp.id))return'Magic Initiate'+(i.mi.list?` (${cap1(i.mi.list)})`:'');
  try{for(const e of fxList(i,'spells')){const ch=(i.fe||{})[e.feat.id]||{sp:[]};if(e.known.concat(e.freeKnown,ch.sp||[]).includes(sp.id))return e.feat.name}}catch(e){}
  try{const fx=speciesFx(i);if(fx&&((fx.cantrips||[]).includes(sp.id)||(fx.spells||[]).some(x=>(x.id||x)===sp.id))){const s=i.species&&spById(i.species.id);return s?s.name:''}}catch(e){}
  if((i.xSpells||[]).includes(sp.id))return tr('spOther');
  const s=i.species&&spById(i.species.id);return''};
/* czary tylko z opisem też widać na karcie */
{const _ssi68=smSpellIds;smSpellIds=function(){const l=_ssi68();const i=smInfo;if(!i||!(i.xSpells||[]).length)return l;const have=new Set(l.map(s=>s.id));
  i.xSpells.filter(id=>!have.has(id)).map(getSpell).filter(Boolean).forEach(s=>l.push(s));return l.sort((a,b)=>(a.level||0)-(b.level||0)||a.name.localeCompare(b.name))}}
{const _sv68=smView;smView=function(){_sv68();try{spSheetDecorate()}catch(e){console.error(e)}}}
function spSheetDecorate(){const i=smInfo;if(!i)return;const d=(typeof sdoc!=='undefined'&&sdoc)||document,list=smSpellIds(),byName=new Map(list.map(s=>[s.name,s]));
  /* lista czarów: podsumowanie = link do okna opisu + kości */
  const sl=Q('#pgSpells');if(sl)sl.querySelectorAll('details.pgSpell').forEach(det=>{if(det.dataset.sp)return;const sm=det.querySelector('summary');const nm=sm&&sm.querySelector('b');const sp=nm&&byName.get(nm.textContent);if(!sp)return;
    det.dataset.sp=sp.id;nm.classList.add('spLink');sm.onclick=e=>{e.preventDefault();spInfoOpen(sp,i,d)};
    const r=upDice(sp,sp.level,i);const meta=sm.querySelector('span');
    if(r&&meta){const b=d.createElement('span');b.className='spDice';b.textContent=' · '+r.txt+(upScales(sp)?' ↑':'');meta.append(b)}
    if(!castable(sp)&&meta){const b=d.createElement('span');b.className='smd';b.textContent=' · '+tr('spDescOnly');meta.append(b)}});
  /* tabela akcji: nazwa czaru = link, wybór poziomu slotu z przeliczonymi koścmi */
  const ac=Q('#pgActions');if(!ac)return;const mx=upMaxSlot(i);
  ac.querySelectorAll('tr').forEach(tr_=>{const c1=tr_.cells&&tr_.cells[0];if(!c1||tr_.dataset.sp)return;const nmNode=[...c1.childNodes].find(n=>n.nodeType===3);const sp=nmNode&&byName.get(nmNode.data.trim());if(!sp)return;
    tr_.dataset.sp=sp.id;const a=d.createElement('span');a.className='spLink';a.textContent=nmNode.data;a.onclick=()=>spInfoOpen(sp,i,d);nmNode.replaceWith(a);
    const dc=tr_.cells[3];if(!dc)return;
    const paint=lv=>{const r=upDice(sp,lv,i);if(!r)return;const dice=r.dice,typ=sp.type||(sp.damage&&sp.damage[0]&&sp.damage[0].type);dc.querySelectorAll('button,span:not(.spKeep)').forEach(x=>{if(!x.closest('select'))x.remove()});
      const lab=`${sp.name}${lv>sp.level?' ('+tr('spLvlN',lv)+')':''} (${dmgName(typ)})`;const el=/^\d+d\d+([+-]\d+)?$/.test(dice)&&r.rays<=1?pgBtn(lab,`${dice} ${dmgName(typ)}`,dice):wzEl('span',{textContent:r.txt});dc.prepend(el)};
    if(upScales(sp)&&mx>sp.level){const s=d.createElement('select');s.className='spUpSel spKeep';s.title=tr('spUpT');for(let l=sp.level;l<=mx;l++)s.append(new Option(tr('spLvlN',l),l));s.onchange=()=>paint(+s.value);dc.append(s)}
    if(sp.level===0&&upTier(i)>1)paint(0)})}

/* ---------- 5. pasek rzucania: kości przy każdym poziomie slotu, info o czarze ---------- */
{const _sc68=slotChoices;slotChoices=function(){const o=_sc68();try{const sp=castSpell,i=casterInfo();if(!sp||!o.length)return o;
  o.forEach(c=>{if(c.__d)return;const r=upDice(sp,c.level,i);if(r&&upScales(sp))c.label+=` · ${r.txt}`;c.__d=1})}catch(e){}return o}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#cbTitle');if(t&&castSpell)spInfoOpen(castSpell,casterInfo())});
document.addEventListener('contextmenu',e=>{const b=e.target.closest&&e.target.closest('.hudSpells button,[data-spell]');if(!b)return;const id=b.dataset.spell||b.dataset.sid;const sp=id?getSpell(id):(CAT.spells||[]).find(s=>b.textContent.includes(s.name));if(!sp)return;e.preventDefault();spInfoOpen(sp,selected&&selected.sheet&&selected.sheet.info)});

/* ---------- 6. darmowe rzuty z cech klas i pochodzeń ---------- */
const ARC_LV={6:11,7:13,8:15,9:17};
function freeCasts(info){const out=[];if(!info)return out;
  /* Warlock: Mystic Arcanum — czar 6.–9. poziomu raz na długi odpoczynek */
  const wl=clsLv(info,'warlock');if(wl>=11){const bk=(info.book||{}).warlock||{c:[],p:[]};[...(bk.c||[]),...(bk.p||[]),...(info.arcanum||[])].map(getSpell).filter(s=>s&&ARC_LV[s.level]&&wl>=ARC_LV[s.level]).forEach(s=>out.push({key:'gfc_arc'+s.level,spell:s.id,level:s.level,max:1,rest:'long',name:`Mystic Arcanum (${s.level})`}))}
  /* Wizard: Spell Mastery (18) bez limitu na bazowym poziomie; Signature Spells (20) raz na krótki/długi odpoczynek */
  const wz=clsLv(info,'wizard');if(wz>=18)Object.values(info.spMast||{}).filter(Boolean).forEach(id=>{const s=getSpell(id);if(s)out.push({key:'gfc_sm'+s.level,spell:id,level:s.level,max:0,name:'Spell Mastery'})});
  if(wz>=20)(info.sigSp||[]).filter(Boolean).forEach((id,n)=>{const s=getSpell(id);if(s)out.push({key:'gfc_sig'+n,spell:id,level:3,max:1,rest:'short',name:'Signature Spells'})});
  /* pochodzenie: czary 1.+ poziomu raz na długi odpoczynek bez slotu */
  try{const fx=speciesFx(info);const nm=(info.species&&spById(info.species.id)||{}).name||tr('species');(fx&&fx.spells||[]).forEach(x=>{const id=x.id||x;const s=getSpell(id);if(s&&s.level>0&&(info.level||1)>=(x.lvl||x.level||1))out.push({key:'gfc_sp_'+id,spell:id,level:s.level,max:1,rest:'long',name:nm})})}catch(e){}
  return out}
{const _rd68=resDefs;resDefs=function(info){const o=_rd68(info);try{freeCasts(info).filter(f=>f.max>0).forEach(f=>{if(!o.some(x=>x.id===f.key))o.push({id:f.key,name:`${f.name}: ${(getSpell(f.spell)||{name:f.spell}).name}`,max:f.max,rest:f.rest,act:'log',d:tr('fcDesc')})})}catch(e){}return o}}
{const _sc68b=slotChoices;slotChoices=function(){const o=_sc68b();try{const i=casterInfo(),t=selected,sp=castSpell;if(!i||!t||!sp||!(sp.level>0))return o;
  freeCasts(i).filter(f=>f.spell===sp.id).forEach(f=>{if(o.some(c=>c.v===f.key))return;if(f.max>0&&resIdLeft(t,f.key)<=0)return;
    const r=upDice(sp,f.level,i);o.unshift({v:f.key,level:f.level,kind:'f',label:`✨ ${f.name}${f.max?` (${resIdLeft(t,f.key)}/${f.max})`:''}${r&&upScales(sp)?' · '+r.txt:''}`,__d:1})})}catch(e){}return o}}
{const _sn68=send;send=function(a){if(a&&a.k==='cast'&&castSlotVal&&String(castSlotVal).startsWith('gfc_')&&selected){const id=castSlotVal,t=selected||tokById(a.cid);const f=freeCasts(infoOf(t)).find(x=>x.key===id);if(f&&f.max>0)setTimeout(()=>resIdSpend(t,id),0)}return _sn68(a)}}
/* karta: wybór czarów do Spell Mastery / Signature Spells / Mystic Arcanum */
{const _sv68b=smView;smView=function(){_sv68b();try{fcCard()}catch(e){console.error(e)}}}
function fcCard(){const i=smInfo,fe=Q('#pgFeat');if(!i||!fe)return;const old=Q('#pgFc');if(old)old.remove();
  const wz=clsLv(i,'wizard'),wl=clsLv(i,'warlock');if(wz<18&&wl<11)return;const E=wzEl,sec=E('section',{id:'pgFc',className:'pgCard'},E('h3',{textContent:'✨ '+tr('fcH')}));
  const pool=(cls,lv)=>(CAT.spells||[]).filter(s=>s.level===lv&&(s.classes||[]).some(c=>new RegExp(cls,'i').test(c))).sort((a,b)=>a.name.localeCompare(b.name));
  const pick=(label,cls,lv,val,set)=>{const s=wzSel([['','—'],...pool(cls,lv).map(x=>[x.id,x.name])],val||'',v=>{set(v);smTouch();smView()});return E('label',{className:'smRow'},E('span',{textContent:label+' '}),s)};
  if(wz>=18){i.spMast=i.spMast||{};sec.append(E('div',{className:'smd',textContent:tr('fcSmHint')}),pick('Spell Mastery — 1:','wizard',1,i.spMast[1],v=>i.spMast[1]=v),pick('Spell Mastery — 2:','wizard',2,i.spMast[2],v=>i.spMast[2]=v))}
  if(wz>=20){i.sigSp=i.sigSp||['',''];sec.append(E('div',{className:'smd',textContent:tr('fcSigHint')}),pick('Signature Spell 1:','wizard',3,i.sigSp[0],v=>i.sigSp[0]=v),pick('Signature Spell 2:','wizard',3,i.sigSp[1],v=>i.sigSp[1]=v))}
  if(wl>=11){i.arcanum=i.arcanum||[];sec.append(E('div',{className:'smd',textContent:tr('fcArcHint')}));[6,7,8,9].filter(l=>wl>=ARC_LV[l]).forEach((l,n)=>sec.append(pick(`Mystic Arcanum ${l}:`,'warlock',l,i.arcanum[n],v=>i.arcanum[n]=v)))}
  fe.prepend(sec)}

/* ---------- 7. karta: języki i biegłości ---------- */
{const _sv68c=smView;smView=function(){_sv68c();try{langCard()}catch(e){console.error(e)}}}
function langCard(){const i=smInfo,fe=Q('#pgFeat');if(!i||!fe)return;const old=Q('#pgLang');if(old)old.remove();const E=wzEl;
  const sec=E('section',{id:'pgLang',className:'pgCard'},E('h3',{textContent:tr('langH')}));
  const row=(label,key,ph)=>{const v=E('input',{value:(i[key]||[]).join(', '),placeholder:ph});v.style.width='100%';v.onchange=()=>{i[key]=v.value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,30);smTouch()};
    return E('label',{className:'smRow'},E('span',{textContent:label}),v)};
  const cls=(i.classes||[]).map(c=>CLASS_ARM&&CLASS_ARM[c.name]?CLASS_ARM[c.name].map(cap1).join(', '):'').filter(Boolean)[0]||'';
  sec.append(row(tr('languages'),'langs','Common, …'),row(tr('langTools'),'toolsX',''),row(tr('langOther'),'profX',''));
  if(cls)sec.append(E('div',{className:'smd',textContent:`${tr('armorT')}: ${cls}`}));
  const anchor=Q('#pgFc');if(anchor)anchor.after(sec);else fe.prepend(sec)}



addI18n({spLvlN:'Level {0}',spDescH:'Description',spRitual:'ritual',spAtkRoll:'spell attack',spCharLvl:'Character level',spBase:'base',spUpH:'Damage by slot level',spCantripH:'Damage by character level',spUpManual:'This spell scales in a way the game cannot count automatically — see “At higher levels”.',
  spDescOnly:'description only',spOther:'other',spItem:'item',spUpT:'Slot level (upcast)',subclassW:'subclass',fcH:'Free casts',fcDesc:'Cast without a spell slot.',
  fcSmHint:'Spell Mastery: these spells can be cast at their lowest level without a slot, any number of times.',fcSigHint:'Signature Spells: each can be cast at 3rd level once without a slot; recharges on a short or long rest.',fcArcHint:'Mystic Arcanum: one spell of each level, cast once without a slot per long rest.',
  langH:'Languages and proficiencies',langTools:'Tools',langOther:'Other proficiencies'},
 {spLvlN:'Poz. {0}',spDescH:'Opis',spRitual:'rytuał',spAtkRoll:'atak czarem',spCharLvl:'Poziom postaci',spBase:'bazowy',spUpH:'Obrażenia wg poziomu slotu',spCantripH:'Obrażenia wg poziomu postaci',spUpManual:'Ten czar skaluje się w sposób, którego gra nie liczy sama — zobacz „Na wyższych poziomach”.',
  spDescOnly:'tylko opis',spOther:'inne',spItem:'przedmiot',spUpT:'Poziom slotu (upcast)',subclassW:'podklasa',fcH:'Darmowe rzuty',fcDesc:'Rzut bez zużycia slotu.',
  fcSmHint:'Spell Mastery: te czary rzucasz na najniższym poziomie bez slotu, bez limitu.',fcSigHint:'Signature Spells: każdy raz na krótki lub długi odpoczynek, na 3. poziomie bez slotu.',fcArcHint:'Mystic Arcanum: po jednym czarze każdego poziomu, raz na długi odpoczynek bez slotu.',
  langH:'Języki i biegłości',langTools:'Narzędzia',langOther:'Inne biegłości'});

/* ---------- 9. rzucanie z karty, bez wybierania celu (Suggestion, Detect Magic, Fly…) ---------- */
function sheetSlotOpts(t,info,sp){const o=[];if(!sp)return o;const L=sp.level||0;if(!L)return[{v:'c',level:0,label:tr('cantrip')}];
  freeCasts(info).filter(f=>f.spell===sp.id).forEach(f=>{const left=f.max?Math.max(0,f.max-((info.resUsed||{})[f.key]||0)):1;if(left>0)o.push({v:f.key,level:f.level,kind:'g',f,label:`✨ ${f.name}${f.max?` (${left}/${f.max})`:''}`})});
  try{fxList(info,'spells').forEach(e=>{if(!featFreeSpells(info,e).includes(sp.id))return;const id='fes_'+e.feat.id,d=resDefs(info).find(x=>x.id===id);if(d&&resLeft(info,d)>0)o.push({v:id,level:L,kind:'g',label:`✨ ${e.feat.name} (${tr('feFree')})`})})}catch(e){}
  if(info.mi&&info.mi.l1===sp.id){const d=resDefs(info).find(x=>x.id==='mi');if(d&&resLeft(info,d)>0)o.push({v:'mi',level:L,kind:'g',label:'✨ Magic Initiate'})}
  for(let l=L;l<=9;l++){const m=info.slots?info.slots.max[l-1]:0,left=m-((info.slots&&info.slots.used[l-1])||0);if(m>0&&left>0)o.push({v:'s'+l,level:l,kind:'s',label:`${tr('spLvlN',l)} (${left}/${m})`})}
  if(info.pact&&info.pact.level>=L&&info.pact.max-(info.pact.used||0)>0)o.push({v:'p',level:info.pact.level,kind:'p',label:`${tr('pactShort')}${info.pact.level} (${info.pact.max-(info.pact.used||0)}/${info.pact.max})`});
  if(sp.ritual)o.push({v:'r',level:L,kind:'r',label:'📜 '+tr('ritualOpt')});
  o.forEach(c=>{const r=upDice(sp,c.level,info);if(r&&upScales(sp)&&c.level)c.label+=' · '+r.txt});
  return o}
function sheetCast(t,sp,opt){const info=smInfo;if(!t||!sp||!info)return;const L=opt?opt.level:sp.level||0;
  if(opt){if(opt.kind==='s'){info.slots.used[opt.level-1]=Math.min(info.slots.max[opt.level-1],(info.slots.used[opt.level-1]||0)+1)}
    else if(opt.kind==='p'){info.pact.used=Math.min(info.pact.max,(info.pact.used||0)+1)}
    else if(opt.kind==='g'){const d=resDefs(info).find(x=>x.id===opt.v);if(d&&d.max)resSetUsed(info,opt.v,((info.resUsed||{})[opt.v]||0)+1,d.max)}}
  smCommit();
  const parts=[`✨ ${t.name} ${tr('castsW')} ${sp.name}`];if(L&&L>(sp.level||0))parts.push(`(${tr('spLvlN',L)})`);
  if(opt&&opt.kind==='g')parts.push('— '+tr('fcDesc').replace(/\.$/,''));if(opt&&opt.kind==='r')parts.push('— '+tr('ritualOpt'));
  if(sp.save)parts.push(`· ${tr('saveLabel')} ${ABIL_PL[sp.save]||sp.save} ${tr('spellDc')} ${info.spellDc||'?'}`);
  if(sp.concentration)parts.push('· '+tr('conc'));
  send({k:'sys',text:parts.join(' ')});
  if(sp.concentration)try{startConc(t.id,sp.name)}catch(e){}
  /* zasada: najpierw rzut na trafienie, obrażenia osobnym rzutem (przycisk w oknie czaru) */
  if(sp.attack&&info.spellAtk!=null)pgRoll(`${sp.name} (${tr('atk')})`,d20(info.spellAtk),pgMode);
  try{smView()}catch(e){}
  return upDice(sp,L,info)}
function dmgButtons(d,sp,r,t){const row=spMk(d,'div',{className:'spCast'});const typ=dmgName(sp.type||'');
  const n=Math.min(r.rays||1,10);for(let k=0;k<n;k++){const b=spMk(d,'button',{className:'primary',textContent:`🎲 ${tr('spRollDmg')}${n>1?' #'+(k+1):''}: ${r.dice} ${typ}`});b.onclick=()=>{pgRoll(`${sp.name}${n>1?' #'+(k+1):''} (${typ})`,r.dice,'n');b.disabled=true};row.append(b)}
  row.append(spMk(d,'span',{className:'smd',textContent:sp.attack?tr('spDmgAfterHit'):tr('spDmgSave')}));return row}
/* w oknie opisu: wybór slotu i przycisk „Rzuć” (tylko gdy okno otwarte z karty postaci) */
{const _sio68=spInfoOpen;spInfoOpen=function(sp,info,doc){_sio68(sp,info,doc);try{if(typeof sp==='string')sp=getSpell(sp);const d=doc||document;const t=smTok&&smTok();
  if(!t||!info||info!==smInfo)return;const box=d.querySelector('#spInfo .spBox');if(!box)return;const opts=sheetSlotOpts(t,info,sp);
  const row=spMk(d,'div',{className:'spCast'});const sel=spMk(d,'select');opts.forEach((o,n)=>sel.append(new Option(o.label,n)));
  const go=spMk(d,'button',{className:'primary',textContent:'✨ '+tr('spCastNow')});go.disabled=!opts.length&&(sp.level||0)>0;
  go.onclick=()=>{const r=sheetCast(t,sp,opts[+sel.value]);if(r&&/^[\dd+\-]+$/.test(r.dice)){row.replaceWith(dmgButtons(d,sp,r,t))}else d.getElementById('spInfo').remove()};
  if((sp.level||0)>0){row.append(spMk(d,'span',{className:'smd',textContent:opts.length?tr('spCastFrom'):tr('spNoSlots')}),opts.length?sel:null)}row.append(go,spMk(d,'span',{className:'smd',textContent:tr('spCastHint')}));
  box.querySelector('.spStats').after(row);
  if(!d.getElementById('spCastCss')){const st=d.createElement('style');st.id='spCastCss';st.textContent='.spCast{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 8px;padding:8px 10px;border:1px dashed var(--gold,#f2c14e);border-radius:10px}.spCast select{max-width:100%}';d.head.append(st)}}catch(e){console.error(e)}}}
addI18n({spRollDmg:'Roll damage',spDmgAfterHit:'Roll damage only if the attack hit.',spDmgSave:'Targets roll their saves; half damage on a success if the spell says so.',spCastNow:'Cast',spCastFrom:'Slot:',spNoSlots:'No slots left.',spCastHint:'No target needed — the cast goes to chat; damage and attack are rolled.'},
 {spRollDmg:'Rzuć obrażenia',spDmgAfterHit:'Obrażenia rzucasz tylko, jeśli atak trafił.',spDmgSave:'Cele rzucają obronę; przy sukcesie połowa obrażeń, jeśli czar tak mówi.',spCastNow:'Rzuć',spCastFrom:'Slot:',spNoSlots:'Brak wolnych slotów.',spCastHint:'Bez wybierania celu — rzut trafia do czatu; atak i obrażenia są rzucane.'});
