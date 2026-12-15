/* ================= v17b: cofanie (DM), statystyki obrażeń + eksport logu, edytor homebrew ================= */
/* ---------- 61. Cofnij ---------- */
const UNDO=[];let undoLast=0;const UNDO_K=['move','sp','sheet','add','del','atk','cast','cb','zone','wall','wallup','light','terr','fog','vis','tkp','party','fx'];
function dcopy(o){if(o===null||typeof o!=='object')return o;if(Array.isArray(o))return o.map(dcopy);const r={};for(const k in o)r[k]=dcopy(o[k]);return r}
function undoLabel(a){const n=id=>{const t=tokById(id);return t?t.name:'?'};
  switch(a.k){case 'atk':return `⚔ ${a.an||n(a.aid)}: ${a.wn||''}`;case 'cast':return `✨ ${a.caster||n(a.cid)}: ${a.spell||''}`;case 'move':return `🥾 ${n(a.id)}`;case 'sp':case 'sheet':return `📝 ${n(a.id||(a.list&&a.list[0]&&a.list[0].id))}`;
    case 'add':return `＋ ${a.t&&a.t.name||''}`;case 'del':return `🗑 ${n(a.id)}`;case 'cb':return '⚔ '+tr('initiative2');case 'zone':return '🌀 '+tr('zoneW2');default:return a.k}}
const _ap23=apply;
apply=function(a){
  if(isHost&&!undoBusy&&a&&UNDO_K.includes(a.k)){const now=Date.now();if(now-undoLast>400){UNDO.push({s:dcopy(S),l:undoLabel(a),at:now});if(UNDO.length>30)UNDO.shift();undoUi()}undoLast=now}
  /* statystyki */
  let ctx=null;if(a.k==='atk'){const at=tokById(a.aid);ctx={src:at?at.name:(a.an||'?'),what:a.wn||'?',tok:a.aid};(a.res||[]).forEach(x=>{if(x.t==='a')stHit(ctx.src,x.out)})}
  else if(a.k==='cast'){const at=tokById(a.cid);ctx={src:at?at.name:(a.caster||'?'),what:a.spell||(getSpell(a.sid)||{}).name||'?',tok:a.cid};(a.atk||[]).forEach(x=>stHit(ctx.src,x[4]))}
  const prevCb=S.combat;STX=ctx;try{_ap23(a)}finally{STX=null}
  if(a.k==='cb'){const st=stats();if((!prevCb||!prevCb.started)&&S.combat&&S.combat.started){st.combat={};st.cStart=Date.now()}
    if(prevCb&&prevCb.started&&!S.combat){st.last=st.combat;st.combat={};stSummary(st.last)}}
};
let undoBusy=false;
function undoDo(){if(!isHost||!UNDO.length)return;const u=UNDO.pop();undoBusy=true;try{S=u.s;ensureSettings();selected=null;render();
  ['cbRender','actBarRender','zoneDraw','fogDraw','wallDraw','lightDraw','dmRefresh'].forEach(f=>{try{window[f]&&window[f]()}catch(e){}});
  bc({t:'state',s:redactState()});save()}finally{undoBusy=false}send({k:'sys',text:tr('undoLog',u.l)});UNDO.length&&UNDO[UNDO.length-1].at>Date.now()-700&&0;undoLast=0;undoUi()}
function undoUi(){const b=$('#bUndo');if(!b)return;b.disabled=!UNDO.length;b.title=UNDO.length?tr('undoT',UNDO[UNDO.length-1].l)+' (Ctrl+Z)':tr('undoNone')}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&isHost&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();undoDo()}});
/* ---------- 62. statystyki ---------- */
let STX=null;
const stats=()=>(S.stats=S.stats||{session:{},combat:{},last:null,sStart:Date.now()});
const stRow=(b,n)=>b[n]=b[n]||{dmg:0,by:{},hits:0,miss:0,crit:0,heal:0,taken:0,kills:0,max:null};
function stAdd(fn){const st=stats();[st.session,st.combat].forEach(b=>fn(b))}
function stHit(src,out){if(!out||out==='auto')return;stAdd(b=>{const r=stRow(b,src);if(out==='miss')r.miss++;else{r.hits++;if(out==='crit')r.crit++}})}
const _dd23=dealDmg;dealDmg=function(t,amt,type,o){const old=t&&t.sheet?t.sheet.hp:0,real=_dd23(t,amt,type,o);
  if(STX&&real>0&&t&&t.sheet){const c=STX,dead=old>0&&t.sheet.hp===0;stAdd(b=>{const r=stRow(b,c.src);r.dmg+=real;r.by[c.what]=(r.by[c.what]||0)+real;if(!r.max||real>r.max.v)r.max={v:real,what:c.what,tgt:t.name};if(dead&&c.tok!==t.id)r.kills++;stRow(b,t.name).taken+=real})}
  return real};
const _ha23=healApply;healApply=function(t,n,type){const old=t&&t.sheet?t.sheet.hp:0;_ha23(t,n,type);if(STX&&t&&t.sheet&&type!=='temphp'){const g=t.sheet.hp-old;if(g>0){const c=STX;stAdd(b=>{const r=stRow(b,c.src);r.heal+=g;r.by['💚 '+c.what]=(r.by['💚 '+c.what]||0)+g})}}};
function stTable(b,small){const rows=Object.entries(b||{}).filter(([n,r])=>r.dmg||r.heal||r.hits||r.miss).sort((x,y)=>y[1].dmg-x[1].dmg);if(!rows.length)return `<div class="smd">${esc(tr('stNone'))}</div>`;
  const top=rows[0][1].dmg||1;
  return `<table class="stTbl"><tr><th>${esc(tr('stWho'))}</th><th>${esc(tr('stDmg'))}</th><th>${esc(tr('stHits'))}</th><th>${esc(tr('stCrit'))}</th><th>${esc(tr('stMax'))}</th><th>💚</th><th>${esc(tr('stTaken'))}</th><th>☠</th></tr>`+
    rows.map(([n,r])=>{const by=Object.entries(r.by).sort((a,b)=>b[1]-a[1]).map(([w,v])=>`${esc(w)} <b>${v}</b>`).join(' · ');const acc=r.hits+r.miss?Math.round(100*r.hits/(r.hits+r.miss))+'%':'—';
      return `<tr><td><b>${esc(n)}</b>${small?'':`<div class="stBy">${by}</div>`}</td><td><div class="stBar" style="--w:${Math.round(100*r.dmg/top)}%"><b>${r.dmg}</b></div></td><td>${r.hits}/${r.hits+r.miss} <small>${acc}</small></td><td>${r.crit||''}</td><td>${r.max?`<b>${r.max.v}</b> <small>${esc(r.max.what)} → ${esc(r.max.tgt)}</small>`:''}</td><td>${r.heal||''}</td><td>${r.taken||''}</td><td>${r.kills||''}</td></tr>`}).join('')+'</table>'}
function stSummary(b){const rows=Object.entries(b||{}).filter(([n,r])=>r.dmg||r.heal);if(!rows.length)return;
  const best=rows.slice().sort((x,y)=>y[1].dmg-x[1].dmg)[0],big=rows.filter(r=>r[1].max).sort((x,y)=>y[1].max.v-x[1].max.v)[0],heal=rows.slice().sort((x,y)=>y[1].heal-x[1].heal)[0];
  const lines=[`🏆 ${esc(tr('stBest'))}: <b>${esc(best[0])}</b> — ${best[1].dmg}`];if(big)lines.push(`💥 ${esc(tr('stBig'))}: <b>${esc(big[0])}</b> — ${big[1].max.v} (${esc(big[1].max.what)} → ${esc(big[1].max.tgt)})`);if(heal&&heal[1].heal)lines.push(`💚 ${esc(tr('stHealer'))}: <b>${esc(heal[0])}</b> — ${heal[1].heal}`);
  const d=document.createElement('div');d.className='m card stSum';d.innerHTML=`<div class="lgHdr">📊 ${esc(tr('stSumT'))}</div>${lines.map(l=>`<div class="lgRow">${l}</div>`).join('')}<details><summary>${esc(tr('stDetails'))}</summary>${stTable(b)}</details>`;const l=$('#log');l.append(d);l.scrollTop=l.scrollHeight}
function statsOpen(){let box=$('#statsBox');if(box)box.remove();box=hE('div',{id:'statsBox',className:'hbModal'});document.body.append(box);const st=stats();let tab=S.combat&&S.combat.started?'combat':st.last?'last':'session';
  const draw=()=>{box.innerHTML='';const c=hE('div',{className:'hbCard wide'});box.append(c);
    c.append(hE('div',{className:'fpHead'},hE('b',{textContent:'📊 '+tr('stTitle')}),Object.assign(hE('button',{textContent:'×'}),{onclick:()=>box.remove()})));
    const tabs=hE('div',{className:'hbTabs'});[['combat','stTabC'],['last','stTabL'],['session','stTabS']].forEach(([k,l])=>{const b=hE('button',{textContent:tr(l)});b.classList.toggle('on',tab===k);b.onclick=()=>{tab=k;draw()};tabs.append(b)});c.append(tabs);
    c.append(hE('div',{innerHTML:stTable(st[tab])}));
    const ex=hE('button',{textContent:'💾 '+tr('stExport')});ex.onclick=logExport;const bt=hE('div',{className:'hbBtns'},ex);
    if(isHost){const clr=hE('button',{textContent:'🧹 '+tr('stClear')});clr.onclick=()=>{if(confirm(tr('stClearQ'))){S.stats=null;stats();save();bc({t:'state',s:redactState()});draw()}};bt.append(clr)}c.append(bt)};draw()}
function logExport(){const st=stats(),d=new Date(),css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n').slice(0,200000);
  const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>GoblinVTT — ${d.toLocaleString()}</title><style>${css}
  body{background:#14161f;color:#e8e4da;font-family:system-ui,sans-serif;max-width:900px;margin:20px auto;padding:0 16px;overflow:auto;height:auto}#log{max-height:none;overflow:visible;position:static}h1,h2{font-family:Georgia,serif}.tip{border:0}</style></head><body>
  <h1>GoblinVTT — ${esc(tr('stLogT'))}</h1><p>${esc(d.toLocaleString())}${S.settings&&S.settings.campName?' · '+esc(S.settings.campName):''}</p>
  <h2>📊 ${esc(tr('stTabS'))}</h2>${stTable(st.session)}${st.last?`<h2>📊 ${esc(tr('stTabL'))}</h2>${stTable(st.last)}`:''}
  <h2>💬 ${esc(tr('stChat'))}</h2><div id="log">${$('#log').innerHTML}</div></body></html>`;
  const a=hE('a',{href:URL.createObjectURL(new Blob([html],{type:'text/html'})),download:`dnd-mates-sesja-${d.toISOString().slice(0,10)}.html`});document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
/* ---------- 58. homebrew ---------- */
const HB_ID='homebrew';
async function hbGet(){try{const all=await packsOp('readonly',s=>s.getAll());return all.find(p=>p.hb)||null}catch(e){return null}}
async function hbPut(kind,obj,del){let p=await hbGet();if(!p)p={format:'dndmates-pack',version:1,name:'Homebrew',spells:[],monsters:[],items:[],feats:[],species:[]};
  const raw={format:'dndmates-pack',version:1,name:'Homebrew',spells:p.spells,monsters:p.monsters,items:p.items,feats:p.feats||[],species:p.species||[]};
  raw[kind]=(raw[kind]||[]).filter(x=>x.id!==(obj&&obj.id||del));if(obj)raw[kind].push(obj);
  const c=cleanPack(raw);c.id=p.id&&p.hb?p.id:HB_ID;c.hb=1;c.added=8.64e15;await packsOp('readwrite',s=>s.put(c));await loadCatalog();_allItems=null;try{catRender()}catch(e){}return c}
const hbSlug=s=>'hb-'+String(s).toLowerCase().normalize('NFD').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
function hbOpen(){let box=$('#hbBox');if(box)box.remove();box=hE('div',{id:'hbBox',className:'hbModal'});document.body.append(box);let tab='monsters',edit=null;
  const F=(lbl,inp)=>hE('label',{className:'hbF'},hE('span',{textContent:lbl}),inp);
  const I=(v,t,ph)=>hE('input',{type:t||'text',value:v??'',placeholder:ph||''});const T=(v,ph,r)=>hE('textarea',{value:v||'',placeholder:ph||'',rows:r||3});
  const Sel=(opts,v)=>{const s=hE('select');opts.forEach(o=>{const[val,l]=Array.isArray(o)?o:[o,o];s.append(hE('option',{value:val,textContent:l}))});s.value=v??opts[0][0]??opts[0];return s};
  const DT=[['','—'],...DMG_TYPES.map(d=>[d[0],dmgName(d[0])])],AB=[['','—'],...ABIL.map(a=>[a,ABIL_PL[a]])];
  const draw=async()=>{const p=await hbGet()||{spells:[],monsters:[],items:[]};box.innerHTML='';const c=hE('div',{className:'hbCard wide'});box.append(c);
    c.append(hE('div',{className:'fpHead'},hE('b',{textContent:'🛠 Homebrew'}),Object.assign(hE('button',{textContent:'×'}),{onclick:()=>box.remove()})));
    const tabs=hE('div',{className:'hbTabs'});[['monsters','tabMonsters'],['spells','tabSpells'],['items','tItems']].forEach(([k,l])=>{const b=hE('button',{textContent:`${tr(l)} (${(p[k]||[]).length})`});b.classList.toggle('on',tab===k);b.onclick=()=>{tab=k;edit=null;draw()};tabs.append(b)});c.append(tabs);
    const wrap=hE('div',{className:'hbWrap'}),list=hE('div',{className:'hbList'}),form=hE('div',{className:'hbForm'});wrap.append(list,form);c.append(wrap);
    const nb=hE('button',{className:'primary',textContent:'＋ '+tr('hbNew')});nb.onclick=()=>{edit={};draw()};list.append(nb);
    (p[tab]||[]).slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(x=>{const r=hE('div',{className:'hbItem'+(edit&&edit.id===x.id?' on':'')});r.append(hE('span',{textContent:x.name}));
      const e=hE('button',{textContent:'✎'});e.onclick=()=>{edit=JSON.parse(JSON.stringify(x));draw()};const d=hE('button',{textContent:'🗑'});d.onclick=async()=>{if(confirm(tr('hbDelQ',x.name))){await hbPut(tab,null,x.id);if(edit&&edit.id===x.id)edit=null;draw()}};
      if(tab==='monsters'){const a=hE('button',{textContent:'＋🗺',title:tr('addTok')});a.onclick=()=>{const m=CAT.monsters.find(m=>m.id===x.id);if(m)addMonster(m)};r.append(a)}r.append(e,d);list.append(r)});
    if(!edit){form.append(hE('div',{className:'smd',textContent:tr('hbHint')}));return}
    const save=hE('button',{className:'primary',textContent:'💾 '+tr('hbSave')}),get={};let mk;
    if(tab==='monsters'){const m=edit,st=m.stats||{};
      get.name=I(m.name);get.cr=I(m.cr,'text','1/2');get.hp=I(m.hp||10,'number');get.ac=I(m.ac||12,'number');get.size=Sel(['Tiny','Small','Medium','Large','Huge','Gargantuan'],m.size||'Medium');get.type=I(m.type,'text','Humanoid');get.speed=I(m.speed||'30 ft.','text');
      ABIL.forEach(k=>get['st_'+k]=I(st[k]||10,'number'));get.senses=I(m.senses,'text','Darkvision 60 ft.; Passive Perception 10');get.languages=I(m.languages);
      get.resist=I((m.resist||[]).join(', '),'text','fire, cold');get.immune=I((m.immune||[]).join(', '));get.vulnerable=I((m.vulnerable||[]).join(', '));
      get.traits=T((m.traits||[]).join('\n'),tr('hbTraitsPh'),3);get.actions=T((m.actions||[]).join('\n'),'Multiattack. The ogre makes two Club attacks.\nClub. Melee Attack Roll: +6, reach 5 ft. Hit: 13 (2d8 + 4) Bludgeoning damage.',5);
      get.bonusActions=T((m.bonusActions||[]).join('\n'),'',2);get.reactions=T((m.reactions||[]).join('\n'),'',2);get.legendary=T((m.legendary||[]).join('\n'),'',2);get.desc=T(m.desc,'',2);
      const prev=hE('div',{className:'hbPrev smd'});const pv=()=>{try{prev.innerHTML=get.actions.value.split('\n').filter(Boolean).map(l=>{const o=parseMonAct(l);return `• <b>${esc(o.name)}</b>: ${o.hit!=null?'🎯 '+sg(o.hit):o.dc?'DC '+o.dc+(o.save?' '+o.save.toUpperCase():''):'📜 '+esc(tr('hbTextOnly'))}${o.parts&&o.parts.length?' · '+o.parts.map(p=>(p.n?p.n+'d'+p.s:'')+(p.f?sg(p.f):'')+' '+dmgName(p.type)).join(' + '):''}`}).join('<br>')}catch(e){prev.textContent=''}};get.actions.oninput=pv;pv();
      form.append(hE('div',{className:'hbGrid'},F(tr('wzName'),get.name),F('CR',get.cr),F('HP',get.hp),F('AC',get.ac),F(tr('size'),get.size),F(tr('hbType'),get.type),F(tr('speed'),get.speed)),
        hE('div',{className:'hbGrid six'},...ABIL.map(k=>F(ABIL_PL[k],get['st_'+k]))),hE('div',{className:'hbGrid'},F(tr('senses'),get.senses),F(tr('languages'),get.languages),F(tr('resistances'),get.resist),F(tr('immunities'),get.immune),F(tr('vulnerabilities'),get.vulnerable)),
        F(tr('traitsH')+' '+tr('hbOnePerLine'),get.traits),F(tr('actionsH')+' '+tr('hbOnePerLine'),get.actions),prev,F(tr('bonusH'),get.bonusActions),F(tr('reactionsH'),get.reactions),F(tr('legendaryH'),get.legendary),F(tr('notesL'),get.desc));
      const dl=s=>s.split(/[,;]/).map(x=>x.trim().toLowerCase()).filter(Boolean),ln=t=>t.value.split('\n').map(x=>x.trim()).filter(Boolean);
      mk=()=>({id:m.id||hbSlug(get.name.value),name:get.name.value.trim(),cr:get.cr.value.trim(),hp:+get.hp.value,ac:+get.ac.value,size:get.size.value,type:get.type.value,speed:get.speed.value,stats:Object.fromEntries(ABIL.map(k=>[k,+get['st_'+k].value||10])),
        senses:get.senses.value,languages:get.languages.value,resist:dl(get.resist.value),immune:dl(get.immune.value),vulnerable:dl(get.vulnerable.value),traits:ln(get.traits),actions:ln(get.actions),bonusActions:ln(get.bonusActions),reactions:ln(get.reactions),legendary:ln(get.legendary),desc:get.desc.value})}
    else if(tab==='spells'){const s=edit;
      get.name=I(s.name);get.level=Sel([0,1,2,3,4,5,6,7,8,9].map(l=>[String(l),l?String(l):tr('cantrips')]),String(s.level||0));get.school=Sel(['abjuration','conjuration','divination','enchantment','evocation','illusion','necromancy','transmutation'],s.school||'evocation');
      get.castingTime=I(s.castingTime||'Action');get.range=I(s.range||60,'number');get.duration=I(s.duration||'Instantaneous');get.concentration=hE('input',{type:'checkbox',checked:!!s.concentration});get.ritual=hE('input',{type:'checkbox',checked:!!s.ritual});
      get.shape=Sel([['single',tr('shape_single')],['circle',tr('shape_circle')],['cube',tr('shape_cube')],['cone',tr('shape_cone')],['line',tr('shape_line')],['','—']],s.shape||'single');get.size=I(s.size||0,'number');
      get.attack=Sel([['','—'],['ranged','ranged'],['melee','melee']],s.attack||'');get.save=Sel(AB,s.save||'');get.half=hE('input',{type:'checkbox',checked:!!s.half});get.dice=I(s.dice,'text','8d6');get.type=Sel([...DT,['healing','💚 healing'],['temphp','temp HP']],s.type||'');
      get.scale=I(s.scaling&&s.scaling.dice,'text','1d6');get.classes=hE('div',{className:'hbChecks'});['bard','cleric','druid','paladin','ranger','sorcerer','warlock','wizard'].forEach(k=>get.classes.append(hE('label',{},Object.assign(hE('input',{type:'checkbox',value:k,checked:(s.classes||[]).includes(k)})),' '+clsLabel(k))));
      get.desc=T(s.desc,'',4);get.higher=T(s.higher,'',2);
      form.append(hE('div',{className:'hbGrid'},F(tr('wzName'),get.name),F(tr('level'),get.level),F(tr('hbSchool'),get.school),F(tr('castTime'),get.castingTime),F(tr('range')+' (ft)',get.range),F(tr('duration'),get.duration)),
        hE('div',{className:'hbGrid'},F(tr('conc'),get.concentration),F(tr('hbRitual'),get.ritual),F(tr('area'),get.shape),F(tr('hbSize'),get.size),F(tr('atk'),get.attack),F(tr('saveLabel'),get.save),F(tr('half'),get.half),F(tr('damage'),get.dice),F(tr('hbDmgType'),get.type),F(tr('hbScale'),get.scale)),
        F(tr('classes'),get.classes),F(tr('hbDesc'),get.desc),F(tr('hbHigher'),get.higher));
      mk=()=>{const ty=get.type.value,dice=get.dice.value.trim();return{id:s.id||hbSlug(get.name.value),name:get.name.value.trim(),level:+get.level.value,school:get.school.value,castingTime:get.castingTime.value,range:+get.range.value||0,rangeText:(+get.range.value?get.range.value+' feet':'Self'),
        duration:get.duration.value,concentration:get.concentration.checked,ritual:get.ritual.checked,shape:get.shape.value||null,size:+get.size.value||0,attack:get.attack.value||null,save:get.save.value||null,half:get.half.checked,
        dice:dice||null,type:ty||null,damage:dice&&ty&&ty!=='healing'&&ty!=='temphp'?[{dice,type:ty}]:[],scaling:get.scale.value.trim()?{dice:get.scale.value.trim(),above:+get.level.value}:null,
        classes:[...get.classes.querySelectorAll('input:checked')].map(i=>i.value),components:['V','S'],desc:get.desc.value,higher:get.higher.value,area:get.shape.value&&get.shape.value!=='single'?{type:get.shape.value,size:+get.size.value||0}:null}}}
    else{const it=edit;
      get.name=I(it.name);get.kind=Sel([['weapon',tr('k_weapon')],['armor',tr('k_armor')],['shield',tr('k_shield')],['gear',tr('k_gear')],['consumable',tr('k_consumable')],['magic',tr('k_magic')]],it.kind||'magic');
      get.rarity=Sel(['','common','uncommon','rare','very rare','legendary','artifact'],it.rarity||'');get.weight=I(it.weight||0,'number');get.attune=hE('input',{type:'checkbox',checked:!!it.attune});
      get.cat=Sel([['simple',tr('simple')],['martial',tr('martial')]],it.cat||'martial');get.dice=I(it.dice,'text','1d8');get.dtype=Sel(DT,it.dtype||'slashing');get.props=I((it.props||[]).join(', '),'text','finesse, light, versatile');get.vers=I(it.vers,'text','1d10');get.range=I(it.range,'text','80/320');get.ranged=hE('input',{type:'checkbox',checked:!!it.ranged});get.mastery=I(it.mastery,'text','Vex');
      get.base=I(it.base||0,'number');get.dexMax=I(it.dexMax==null||it.dexMax===99?'':it.dexMax,'number');get.bonus=I(it.bonus||0,'number');get.acBonus=I(it.acBonus||0,'number');get.saveBonus=I(it.saveBonus||0,'number');get.spellAtk=I(it.spellAtk||0,'number');get.spellDc=I(it.spellDc||0,'number');get.heal=I(it.heal,'text','2d4+2');get.desc=T(it.desc,'',4);
      form.append(hE('div',{className:'hbGrid'},F(tr('wzName'),get.name),F(tr('itemKind'),get.kind),F(tr('hbRarity'),get.rarity),F(tr('weightL')+' (lb)',get.weight),F(tr('reqAttune'),get.attune)),
        hE('h4',{textContent:'⚔ '+tr('k_weapon')}),hE('div',{className:'hbGrid'},F(tr('hbCat'),get.cat),F(tr('damage'),get.dice),F(tr('hbDmgType'),get.dtype),F(tr('versatile'),get.vers),F(tr('hbProps'),get.props),F(tr('range'),get.range),F(tr('hbRanged'),get.ranged),F(tr('mastery'),get.mastery)),
        hE('h4',{textContent:'🛡 '+tr('k_armor')+' / ✨ '+tr('k_magic')}),hE('div',{className:'hbGrid'},F(tr('hbBaseAc'),get.base),F(tr('hbDexMax'),get.dexMax),F(tr('bonusL'),get.bonus),F(tr('acB'),get.acBonus),F(tr('saveB'),get.saveBonus),F(tr('spAtkB'),get.spellAtk),F(tr('spDcB'),get.spellDc),F(tr('hbHeal'),get.heal)),F(tr('notesL'),get.desc));
      mk=()=>({id:it.id||hbSlug(get.name.value),name:get.name.value.trim(),kind:get.kind.value,rarity:get.rarity.value,weight:+get.weight.value||0,attune:get.attune.checked,cat:get.cat.value,dice:get.dice.value.trim()||null,dtype:get.dtype.value||null,
        props:get.props.value.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean),vers:get.vers.value.trim()||null,range:get.range.value.trim(),ranged:get.ranged.checked,mastery:get.mastery.value.trim(),base:+get.base.value||0,dexMax:get.dexMax.value===''?99:+get.dexMax.value,
        bonus:+get.bonus.value||0,acBonus:+get.acBonus.value||0,saveBonus:+get.saveBonus.value||0,spellAtk:+get.spellAtk.value||0,spellDc:+get.spellDc.value||0,heal:get.heal.value.trim()||null,desc:get.desc.value})}
    save.onclick=async()=>{const o=mk();if(!o.name){say(tr('hbNeedName'),'sys');return}const pk=await hbPut(tab,o);edit=JSON.parse(JSON.stringify((pk[tab]||[]).find(x=>x.id===o.id)||o));say(tr('hbSaved',o.name),'sys');draw()};
    form.append(hE('div',{className:'hbBtns'},save))};
  draw()}
/* przyciski w nagłówku */
setTimeout(()=>{const ht=$('#hdrTools .host-only');if(ht){const u=hE('button',{id:'bUndo',textContent:'↩ '+tr('undoB'),disabled:true});u.onclick=undoDo;const h=hE('button',{id:'bHb',textContent:'🛠 Homebrew'});h.onclick=hbOpen;ht.append(u,h);undoUi()}
  const tl=$('#hdrTools');if(tl&&!$('#bStats')){const s=hE('button',{id:'bStats',textContent:'📊 '+tr('stBtn')});s.onclick=statsOpen;tl.insertBefore(s,tl.children[1]||null)}},0);
addI18n({undoB:'Undo',undoT:'Undo: {0}',undoNone:'Nothing to undo',undoLog:'↩ DM undid: {0}',initiative2:'initiative',zoneW2:'zone',
  stBtn:'Stats',stTitle:'Damage statistics',stTabC:'This fight',stTabL:'Last fight',stTabS:'Whole session',stWho:'Who',stDmg:'Damage dealt',stHits:'Hits',stCrit:'Crits',stMax:'Biggest hit',stTaken:'Taken',stNone:'No data yet.',
  stBest:'Most damage',stBig:'Biggest hit',stHealer:'Best healer',stSumT:'Fight summary',stDetails:'Details: who dealt how much and with what',stExport:'Export session log',stClear:'Clear stats',stClearQ:'Clear all session statistics?',stLogT:'session log',stChat:'Chat & rolls',
  hbNew:'New',hbSave:'Save',hbDelQ:'Delete "{0}"?',hbHint:'Pick an entry on the left or create a new one. Homebrew is saved in this browser as a pack and appears in the catalog, item search and spell lists.',hbTraitsPh:'Pack Tactics. The wolf has Advantage on attack rolls…',hbOnePerLine:'(one per line, "Name. Text")',hbTextOnly:'text only',hbType:'Type',
  hbSchool:'School',hbRitual:'Ritual',hbSize:'Area size (ft)',hbDmgType:'Damage type',hbScale:'+ dice per slot level',hbDesc:'Description',hbHigher:'At higher levels',hbRarity:'Rarity',hbCat:'Category',hbProps:'Properties',hbRanged:'Ranged',hbBaseAc:'Base AC (armor) / +AC (shield)',hbDexMax:'Max Dex bonus (empty = none)',hbHeal:'Healing (potion)',hbNeedName:'Enter a name.',hbSaved:'🛠 Saved homebrew: {0}'},
 {undoB:'Cofnij',undoT:'Cofnij: {0}',undoNone:'Nie ma czego cofnąć',undoLog:'↩ DM cofnął: {0}',initiative2:'inicjatywa',zoneW2:'strefa',
  stBtn:'Statystyki',stTitle:'Statystyki obrażeń',stTabC:'Ta walka',stTabL:'Ostatnia walka',stTabS:'Cała sesja',stWho:'Kto',stDmg:'Zadane obrażenia',stHits:'Trafienia',stCrit:'Krytyki',stMax:'Największe trafienie',stTaken:'Otrzymane',stNone:'Na razie brak danych.',
  stBest:'Najwięcej obrażeń',stBig:'Największe trafienie',stHealer:'Najlepszy medyk',stSumT:'Podsumowanie walki',stDetails:'Szczegóły: kto ile zadał i czym',stExport:'Eksportuj log sesji',stClear:'Wyczyść statystyki',stClearQ:'Wyczyścić wszystkie statystyki sesji?',stLogT:'log sesji',stChat:'Czat i rzuty',
  hbNew:'Nowy',hbSave:'Zapisz',hbDelQ:'Usunąć „{0}”?',hbHint:'Wybierz wpis po lewej albo utwórz nowy. Homebrew zapisuje się w tej przeglądarce jako paczka i pojawia się w katalogu, wyszukiwarce przedmiotów i listach czarów.',hbTraitsPh:'Pack Tactics. Wilk ma przewagę na ataki…',hbOnePerLine:'(jedna na linię, „Nazwa. Tekst”)',hbTextOnly:'tylko opis',hbType:'Typ',
  hbSchool:'Szkoła',hbRitual:'Rytuał',hbSize:'Rozmiar obszaru (ft)',hbDmgType:'Typ obrażeń',hbScale:'+ kości za poziom slotu',hbDesc:'Opis',hbHigher:'Na wyższych poziomach',hbRarity:'Rzadkość',hbCat:'Kategoria',hbProps:'Cechy broni',hbRanged:'Dystansowa',hbBaseAc:'Bazowe KP (pancerz) / +KP (tarcza)',hbDexMax:'Maks. premia ZRE (puste = brak)',hbHeal:'Leczenie (mikstura)',hbNeedName:'Podaj nazwę.',hbSaved:'🛠 Zapisano homebrew: {0}'});
