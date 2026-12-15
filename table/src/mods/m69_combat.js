/* ================= m69: czary bojowe bez automatu, smite po trafieniu, tryb narracyjny, bezpieczne usuwanie żetonów ================= */

/* ---------- 1. czary bojowe (zasady 2024 / SRD 5.2) ---------- */
const DMG_ALL=['acid','cold','fire','lightning','poison','thunder','psychic','necrotic','radiant','force'];
Object.assign(SPELL_DICE,{
  'chromatic-orb':{sh:'single',dice:'3d8',type:'acid',attack:'ranged',save:null,typeOpts:['acid','cold','fire','lightning','poison','thunder']},
  'sorcerous-burst':{sh:'single',dice:'1d8',type:'fire',attack:'ranged',save:null,typeOpts:['acid','cold','fire','lightning','poison','psychic','thunder']},
  'chain-lightning':{sh:'single',dice:'10d8',type:'lightning',save:'dex',rays:{base:4,perSlot:1}},
  'delayed-blast-fireball':{sh:'circle',sz:20,dice:'12d6',type:'fire',save:'dex'},
  'dragons-breath':{sh:'cone',sz:15,dice:'3d6',type:'fire',save:'dex',typeOpts:['acid','cold','fire','lightning','poison']},
  'power-word-kill':{sh:'single',dice:'12d12',type:'psychic',save:null}
});
const SPELL_EXTRA={'chain-lightning':{half:1},'delayed-blast-fireball':{half:1},'dragons-breath':{half:1}};
/* czary pomocnicze bez obrażeń: ratowanie, wskrzeszenie, przywracanie */
Object.assign(SPELL_RIDERS,{
  'spare-the-dying':{sh:'single',ally:1,save:null,fx:[{c:'custom',n:'Spare the Dying',on:'all',u:'end'}]},
  'revivify':{sh:'single',ally:1,save:null,fx:[{c:'custom',n:'Revivify',on:'all',u:'end'}]},
  'raise-dead':{sh:'single',ally:1,save:null,fx:[{c:'custom',n:'Raise Dead',on:'all',u:'end'}]},
  'lesser-restoration':{sh:'single',ally:1,self:1,save:null,fx:[{c:'custom',n:'Lesser Restoration',on:'all',u:'end'}]},
  'greater-restoration':{sh:'single',ally:1,self:1,save:null,fx:[{c:'custom',n:'Greater Restoration',on:'all',u:'end'}]}
});
function aug69(s){if(!s||s.__a69)return;s.__a69=1;try{
  if(SPELL_DICE[s.id]&&!s.__augd)augDice(s);else if(SPELL_DICE[s.id]&&!castable(s)){delete s.__augd;augDice(s)}
  if(SPELL_RIDERS[s.id]&&!s.__aug)augSpell(s);
  const r=SPELL_DICE[s.id];if(r&&r.typeOpts)s.typeOpts=r.typeOpts;if(SPELL_EXTRA[s.id])Object.assign(s,SPELL_EXTRA[s.id]);
  if(!castable(s))gen69(s);
  if(typeof upEnrich==='function'){delete s.__up;upEnrich(s)}}catch(e){console.error('aug69',e)}}
/* ogólny parser: czary z obrażeniami w opisie (także z paczek homebrew) dostają automat */
const AB69={strength:'str',dexterity:'dex',constitution:'con',intelligence:'int',wisdom:'wis',charisma:'cha'};
function gen69(s){if(s.dice&&s.type&&SHAPES.includes(s.shape))return;if(typeof SKIP50!=='undefined'&&SKIP50.has(s.id))return;
  const d=String(s.desc||'');if(/summon|conjure/i.test(s.name))return;
  let m=/(?:takes?|deals?|taking|suffers?)\s+(\d+d\d+(?:\s*\+\s*\d+)?)\s+(\w+)\s+damage/i.exec(d),type=null,dice=null,opts=null;
  if(m&&DMG_TYPES.some(t=>t[0]===m[2].toLowerCase())){dice=m[1].replace(/\s/g,'');type=m[2].toLowerCase()}
  else{const m2=/(\d+d\d+(?:\s*\+\s*\d+)?)\s+damage of (?:the|a) (?:chosen )?type/i.exec(d);if(m2){dice=m2[1].replace(/\s/g,'');const ch=/(?:Choose|choose|of a type you choose:?)\s*((?:Acid|Cold|Fire|Lightning|Necrotic|Poison|Psychic|Radiant|Thunder|Force)(?:,?\s*(?:or\s+)?(?:Acid|Cold|Fire|Lightning|Necrotic|Poison|Psychic|Radiant|Thunder|Force))*)/.exec(d);
    opts=ch?ch[1].split(/,\s*(?:or\s+)?|\s+or\s+/).map(x=>x.trim().toLowerCase()).filter(Boolean):null;type=opts?opts[0]:'force'}}
  if(!dice)return;
  const sv=/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i.exec(d),atk=/(ranged|melee) spell attack/i.exec(d);
  if(!sv&&!atk)return;
  s.dice=dice;s.type=type;if(opts&&opts.length>1)s.typeOpts=opts;
  if(atk){s.attack=atk[1].toLowerCase();s.save=null}else{s.save=AB69[sv[1].toLowerCase()];s.half=/half as much damage/i.test(d)?1:0}
  if(!SHAPES.includes(s.shape)){const ar=s.area||{};const map={sphere:'circle',emanation:'circle',cylinder:'circle',cube:'cube',cone:'cone',line:'line'};
    const a=map[String(ar.type||'').toLowerCase()];if(a){s.shape=a;s.size=ar.size||s.size||10}
    else{const t=/(\d+)-foot(?:-radius)?\s+(Sphere|Cube|Cone|Line|Emanation|Cylinder)/i.exec(d);if(t){s.shape=map[t[2].toLowerCase()];s.size=+t[1]}else s.shape='single'}}
  s.noDmg=false;delete s.fxOnly;s.__g69=1}
function augAll69(){(CAT.spells||[]).forEach(aug69)}
augAll69();
{const _lc69=loadCatalog;loadCatalog=async function(){const r=await _lc69.apply(this,arguments);augAll69();setTimeout(()=>{try{refreshSpellLists()}catch(e){}},0);return r}}
/* wybór typu obrażeń przed rzuceniem (Chromatic Orb, Sorcerous Burst, Dragon's Breath…) */
{const _as69=activateSpell;activateSpell=function(def){if(def&&def.typeOpts&&def.typeOpts.length>1&&castSpell!==def&&!def.__tp){return typePick(def,v=>{def.type=v;def.__tp=1;try{_as69(def)}finally{def.__tp=0}})}return _as69.apply(this,arguments)}}
function typePick(def,cb){const old=$('#typePick');if(old)old.remove();const box=hE('div',{id:'typePick',className:'rxBox'},hE('b',{textContent:`${def.name}: ${tr('tpPick')}`}));
  const row=hE('div',{className:'cbDice'});def.typeOpts.forEach(t=>{const b=hE('button',{textContent:dmgName(t)});if(t===def.type)b.className='on';b.onclick=()=>{box.remove();cb(t)};row.append(b)});
  const x=hE('button',{textContent:tr('cancel')||'×'});x.onclick=()=>box.remove();box.append(row,x);document.body.append(box)}
/* efekty specjalne po rzuceniu */
{const _sn69=send;send=function(a){try{if(a&&a.k==='cast'&&isHost!==undefined){const ids=(a.per||[]).map(x=>x.id).concat(a.ids||[]);
  if(a.sid==='power-word-kill'&&a.per)a.per.forEach(x=>{const t=tokById(x.id);if(t&&t.sheet&&t.sheet.hp<=100){x.dmg=Math.max(x.dmg||0,t.sheet.hp+(t.sheet.info&&t.sheet.info.tempHp||0));setTimeout(()=>send({k:'sys',text:tr('pwkLog',t.name)}),0)}});
  const after=fn=>setTimeout(()=>[...new Set(ids)].map(tokById).filter(Boolean).forEach(fn),80);
  if(a.sid==='spare-the-dying')after(t=>{if(t.sheet&&t.sheet.hp===0&&!(t.sheet.death&&t.sheet.death.dead)){send({k:'sp',id:t.id,p:{death:{s:0,f:0,st:1}}});send({k:'sys',text:tr('stdLog',t.name)})}});
  if(a.sid==='revivify'||a.sid==='raise-dead')after(t=>{const s=t.sheet;if(s&&s.hp===0){send({k:'sp',id:t.id,p:{hp:1,dead:false,death:null}});send({k:'sys',text:tr('revLog',t.name)})}});
  const strip=(t,list)=>{const fx=fxOf(t),keep=fx.filter(f=>!list.includes(f.c));if(keep.length!==fx.length){send({k:'sp',id:t.id,p:{fx:keep}});send({k:'sys',text:tr('restLog',t.name,fx.filter(f=>list.includes(f.c)).map(f=>f.n||f.c).join(', '))})}};
  if(a.sid==='lesser-restoration')after(t=>strip(t,['blinded','deafened','paralyzed','poisoned']));
  if(a.sid==='greater-restoration')after(t=>{strip(t,['charmed','petrified','cursed']);const i=t.sheet&&t.sheet.info;if(i&&i.exhaustion>0){i.exhaustion--;send({k:'sp',id:t.id,p:{info:i}})}});
}}catch(e){console.error(e)}return _sn69(a)}}

/* ---------- 2. smite po trafieniu (zasady 2024: akcja dodatkowa zaraz po trafieniu) ---------- */
RULE_OPTS.smiteAsk={modes:['ask','off'],def:'ask'};
function psmLeft(t){const i=t&&t.sheet&&t.sheet.info;if(!i||clsLv(i,'paladin')<2)return 0;return 1-((i.resUsed||{}).gfc_psm||0)}
{const _rd69=resDefs;resDefs=function(info){const o=_rd69(info);try{if(clsLv(info,'paladin')>=2&&!o.some(x=>x.id==='gfc_psm'))o.push({id:'gfc_psm',name:"Paladin's Smite",max:1,rest:'long',act:'log',d:tr('psmD')})}catch(e){}return o}}
{const _ss69=spendSmite;spendSmite=function(t,v){if(String(v||'')[0]==='f'){const i=t.sheet.info;resSetUsed(i,'gfc_psm',1,1);send({k:'sp',id:t.id,p:{info:i}});return}return _ss69.apply(this,arguments)}}
{const _sst69=smiteSlots;smiteSlots=function(t){const o=_sst69(t);try{if(psmLeft(t)>0&&o.length!==undefined&&K&&K.opt&&K.opt.melee&&K.opt.kind==='atk')o.unshift({v:'f1',l:1,label:"✨ Paladin's Smite (1)"})}catch(e){}return o}}
/* przed rzutem nie wybieramy smite'a — pytanie pojawia się dopiero po trafieniu */
{const _sr69=stRender;stRender=function(){_sr69.apply(this,arguments);try{if(rm('smiteAsk')==='off'||!K||K.__smAsk)return;const p=$('#stPanel');if(!p)return;
  p.querySelectorAll('.stOpts label').forEach(l=>{const s=l.querySelector('select');if(s&&(/Divine Smite|✨/.test(l.textContent)||/🔥/.test(l.textContent))&&[...s.options].some(o=>o.value===''&&/no smite|bez/i.test(o.text)))l.style.display='none'})}catch(e){}}}
{const _rp69=rollParts;rollParts=function(parts,crit,label,cb){try{if(rm('smiteAsk')!=='off'&&K&&K.opt&&K.opt.kind==='atk'&&!K.smite&&!K.smsp&&!K.__smAsk&&K.att&&K.tg&&K.tg.length){
  const t=K.att,g=tokById(K.tg[0]),dv=(typeof smiteSlots==='function'?smiteSlots(t):[])||[],sp=(typeof smiteSpellOpts==='function'?smiteSpellOpts(t):[])||[];
  if(g&&(dv.length||sp.length)){K.__smAsk=1;const K0=K,args=[parts,crit,label,cb];
    smitePrompt(t,g,dv,sp,choice=>{if(K!==K0)return;const before=stExtraParts(g).map(x=>JSON.stringify(x));
      if(choice&&choice.k==='dv')K.smite=choice.v;else if(choice&&choice.k==='sp')K.smsp=choice.v;
      if(choice){const now=stExtraParts(g);const left=before.slice();now.forEach(x=>{const j=left.indexOf(JSON.stringify(x));if(j>=0)left.splice(j,1);else args[0]=args[0].concat([x])});
        if(choice.k==='dv'&&!args[0].some(x=>x.type==='radiant'&&x.s===8)){const l=+String(choice.v).slice(1)||1,ut=/fiend|undead/i.test((g.sheet&&g.sheet.mon&&g.sheet.mon.type)||'');args[0]=args[0].concat([{n:1+l+(ut?1:0),s:8,f:0,type:'radiant'}])}
        if(choice.k==='dv'){try{spendSmite(t,choice.v)}catch(e){}K.smite=''}
        send({k:'sys',text:tr('smiteLog',t.name,choice.name)})}
      _rp69.apply(this,args)});return}}}catch(e){console.error(e)}return _rp69.apply(this,arguments)}}
function smitePrompt(t,g,dv,sp,cb){const old=$('#smitePick');if(old)old.remove();
  const box=hE('div',{id:'smitePick',className:'rxBox'},hE('b',{textContent:tr('smAskH',t.name,g.name)}),hE('small',{textContent:tr('smAskT')}));
  const opts=[...dv.map(o=>({k:'dv',v:o.v,name:'Divine Smite',label:`Divine Smite — ${o.label}`})),...sp.map(o=>({k:'sp',v:o.v,name:o.label.replace(/\s*\(.*$/,''),label:o.label}))];
  const list=hE('div',{style:'display:flex;flex-direction:column;gap:4px'});opts.forEach(o=>{const b=hE('button',{textContent:'✨ '+o.label});b.onclick=()=>{box.remove();cb(o)};list.append(b)});
  const no=hE('button',{className:'primary',textContent:tr('smNo')});no.onclick=()=>{box.remove();cb(null)};box.append(list,no);document.body.append(box);no.focus()}

/* ---------- 3. tryb narracyjny: rzuty i animacje bez automatycznego odejmowania PW i nakładania stanów ---------- */
RULE_OPTS.calc={modes:['anim','narr'],def:'anim'};
let NARR=0;
{const _ap69=apply;apply=function(a){const on=rm('calc')==='narr'&&a&&(a.k==='cast'||a.k==='atk');if(on)NARR++;try{return _ap69.apply(this,arguments)}finally{if(on)NARR--}}}
{const _dd69=dealDmg;dealDmg=function(t,amt,type,o){if(NARR>0){const parts=Array.isArray(amt)?amt:[[amt,type]],tot=parts.reduce((s,p)=>s+(p[0]>0?p[0]:0),0);if(isHost&&tot>0)setTimeout(()=>say(tr('narrDmg',t.name,tot,parts.map(p=>dmgName(p[1])).filter(Boolean).join('/')),'sys'),0);return 0}return _dd69.apply(this,arguments)}}
{const _ha69=healApply;healApply=function(t,n,type){if(NARR>0){if(isHost&&n>0)setTimeout(()=>say(tr('narrHeal',t.name,n),'sys'),0);return}return _ha69.apply(this,arguments)}}
{const _af69=addFx;addFx=function(tid,o){if(NARR>0){const t=tokById(tid);if(isHost&&t)setTimeout(()=>say(tr('narrFx',t.name,o.n||(CONDS[o.c]||[])[1]||o.c),'sys'),0);return}return _af69.apply(this,arguments)}}

/* ---------- 4. usuwanie żetonu: bez podwójnego kliknięcia; przycisk w panelu żetonu i klawisz Delete ---------- */
{const _r69=render;render=function(){_r69.apply(this,arguments);try{S.tokens.forEach(t=>{const e=$('#t'+t.id);if(!e)return;e.ondblclick=ev=>{ev.preventDefault();if(t.sheet&&(isHost||t.owner===me)){try{openSheets(t)}catch(x){}}}})}catch(e){}}}
function tokDelAsk(t){if(!t||!isHost)return;if(confirm(tr('delToken',t.name)))send({k:'del',id:t.id})}
{const _hx69=hudExtra;hudExtra=function(){_hx69.apply(this,arguments);try{const h=$('#hud'),t=selected;let b=$('#hudDel');if(!isHost||!h||!t){b&&b.remove();return}
  if(!b){b=hE('button',{id:'hudDel',className:'danger',textContent:'🗑 '+tr('delTok')});h.append(b)}b.onclick=()=>tokDelAsk(selected)}catch(e){}}}
document.addEventListener('keydown',e=>{if(e.key!=='Delete'||!isHost||!selected)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;e.preventDefault();tokDelAsk(selected)});

addI18n({tpPick:'choose the damage type',pwkLog:'{0} has 100 HP or fewer — Power Word Kill kills it.',stdLog:'{0} is stabilized.',revLog:'{0} returns to life with 1 HP.',restLog:'{0}: removed {1}.',
  rn_smiteAsk:'Smite after a hit',rd_smiteAsk:'2024 rules: a smite is cast as a Bonus Action right after a hit. Ask: the game asks after every weapon hit if a smite is available. Off: choose before the roll.',
  psmD:'Cast Divine Smite once without a spell slot.',smAskH:'{0} hits {1}!',smAskT:'Cast a smite (Bonus Action) before damage is rolled?',smNo:'No smite — roll damage',smiteLog:'✨ {0} casts {1}.',
  rn_calc:'Game mode',rd_calc:'Animated: the game counts damage, healing and conditions. Narrative: dice and animations stay, but nothing is subtracted or applied — the DM enters the results.',rm_anim:'Animated (automatic)',rm_narr:'Narrative (DM enters)',
  narrDmg:'📝 {0}: {1} damage ({2}) — for the DM to apply.',narrHeal:'📝 {0}: {1} healing — for the DM to apply.',narrFx:'📝 {0}: {1} — for the DM to apply.',delTok:'Delete token'},
 {tpPick:'wybierz typ obrażeń',pwkLog:'{0} ma 100 PW lub mniej — Power Word Kill zabija.',stdLog:'{0} zostaje ustabilizowany.',revLog:'{0} wraca do życia z 1 PW.',restLog:'{0}: usunięto {1}.',
  rn_smiteAsk:'Smite po trafieniu',rd_smiteAsk:'Zasady 2024: smite rzucasz akcją dodatkową zaraz po trafieniu. Pytaj: gra pyta po każdym trafieniu bronią, jeśli smite jest dostępny. Wyłączone: wybór przed rzutem.',
  psmD:'Raz rzuć Divine Smite bez slotu czaru.',smAskH:'{0} trafia {1}!',smAskT:'Rzucić smite (akcja dodatkowa), zanim padną obrażenia?',smNo:'Bez smite — rzuć obrażenia',smiteLog:'✨ {0} rzuca {1}.',
  rn_calc:'Tryb gry',rd_calc:'Animowany: gra liczy obrażenia, leczenie i stany. Narracyjny: kości i animacje zostają, ale nic nie jest odejmowane ani nakładane — wyniki wpisuje MG.',rm_anim:'Animowany (automatyczny)',rm_narr:'Narracyjny (wpisuje MG)',
  narrDmg:'📝 {0}: {1} obrażeń ({2}) — do wpisania przez MG.',narrHeal:'📝 {0}: {1} leczenia — do wpisania przez MG.',narrFx:'📝 {0}: {1} — do nałożenia przez MG.',delTok:'Usuń żeton'});
/* grupa w oknie zasad */
try{RULE_GROUPS[0][1].unshift('calc');RULE_GROUPS[0][1].push('smiteAsk')}catch(e){}

