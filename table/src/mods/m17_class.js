/* ================= v12: Aura of Protection, przyciski cech klas, manewry, dwie bronie, atuty, multiklasa, Magic Initiate ================= */
const hasFeat=(t,id)=>!!(t&&t.sheet&&t.sheet.info&&(t.sheet.info.feats||[]).includes(id));
const upMode=m=>m==='d'?'n':'a';
/* ---------- 38. Aura of Protection / Courage ---------- */
function auraPals(t,minLv){return S.tokens.filter(p=>{const i=p.sheet&&p.sheet.info,l=i?clsLv(i,'paladin'):0;return l>=minLv&&partySide(p)===partySide(t)&&p.sheet.hp>0&&!cflags(p).inc&&tokDist(p,t)<=(l>=18?30:10)})}
function auraBonus(t){if(!t||!t.sheet)return 0;return auraPals(t,6).reduce((b,p)=>Math.max(b,Math.max(1,abMod((p.sheet.info.abilities||{}).cha||10))),0)}
const _sm17=saveMod;saveMod=function(t,k){return _sm17(t,k)+auraBonus(t)};
const _af17=addFx;addFx=function(tid,o){const t=tokById(tid);if(o&&o.c==='frightened'&&t&&auraPals(t,10).length){send({k:'sys',text:tr('courageLog',t.name)});return}return _af17(tid,o)};
/* ---------- zasoby: kości przewagi, Lucky, Magic Initiate ---------- */
const isBM=i=>clsLv(i,'fighter')>=3&&/battle/i.test(i.subclass||'');
const supDie=i=>{const l=clsLv(i,'fighter');return l>=18?12:l>=10?10:8};
const _rd17=resDefs;
resDefs=function(info){const o=_rd17(info),P=info.prof||2,l=clsLv(info,'fighter');
  if(isBM(info))o.push({id:'sup',name:`Superiority Dice (d${supDie(info)})`,max:l>=15?6:l>=7?5:4,rest:'short',d:'Fuel Battle Master maneuvers; regained on a Short or Long Rest.'});
  if((info.feats||[]).includes('lucky'))o.push({id:'luck',name:'Luck Points',max:P,rest:'long',d:'Spend one for Advantage on a d20 Test (attack panel) or to impose Disadvantage on an attack against you.'});
  if(info.mi&&info.mi.l1)o.push({id:'mi',name:'Magic Initiate (free cast)',max:1,rest:'long',d:'Cast your Magic Initiate level 1 spell once without a slot.'});
  return o};
const resLeftId=(t,id)=>{const i=t.sheet.info,d=resDefs(i).find(x=>x.id===id);return d?resLeft(i,d):0};
function resTake(t,id,n){const i=t.sheet.info,d=resDefs(i).find(x=>x.id===id);if(!d)return false;if(resLeft(i,d)<(n||1)){say(tr('resEmpty',esc(d.name)),'sys');return false}resSetUsed(i,id,((i.resUsed||{})[id]||0)+(n||1),d.max);send({k:'sp',id:t.id,p:{info:i}});return true}
/* ---------- 39. przyciski cech klas na pasku akcji ---------- */
const _abr17=actBarRender;
actBarRender=function(){_abr17();try{const ab=$('#actBar'),t=actTarget();if(!ab||ab.hidden||!t||!canCtl(t)||!isPc(t))return;const i=t.sheet.info,e=econOf(t);
  const B=(txt,fn,title)=>{const b=document.createElement('button');b.className='abBtn cls';b.innerHTML=txt;b.title=title||'';b.onclick=fn;ab.append(b)};
  const bonus=()=>{if(!e.b)say(tr('noActionLeft',esc(t.name)),'sys');return{b:0}};
  const unarmed=()=>pcStrikeOpts(t).find(o=>o.unarmed);
  const mk=clsLv(i,'monk');
  if(mk){B('👊 '+tr('maBonus'),()=>{econSet(t,bonus());const o=unarmed();if(o){startStrike(t,o);K.uses='free'}},tr('maBonusD'));
    if(mk>=2){B('🌀 Flurry',()=>{if(!resTake(t,'focus'))return;econSet(t,bonus());const o=unarmed();if(o){startStrike(t,o);K.uses='free';K.flurry=mk>=10?3:2;send({k:'sys',text:tr('flurryLog',t.name,K.flurry)});stRender()}},tr('flurryD'));
      B('🛡 Patient Def.',()=>{const fp=resLeftId(t,'focus')>0&&confirm(tr('pdQ'));if(fp)resTake(t,'focus');econSet(t,Object.assign(bonus(),{dis:1}));if(fp)addFx(t.id,{c:'dodge',r:1,u:'start',n:'Dodge'});send({k:'sys',text:tr(fp?'pdLog2':'pdLog',t.name)})},tr('pdD'));
      B('💨 Step of Wind',()=>{const fp=resLeftId(t,'focus')>0&&confirm(tr('swQ'));if(fp)resTake(t,'focus');const sp=speedOf(t);econSet(t,Object.assign(bonus(),{mv:e.mv+sp,mx:e.mx+sp},fp?{dis:1}:{}));send({k:'sys',text:tr(fp?'swLog2':'swLog',t.name)})},tr('swD'))}}
  const rg=clsLv(i,'rogue');
  if(rg>=2){B('🏃 '+tr('aDash')+' (BA)',()=>{const sp=speedOf(t);econSet(t,Object.assign(bonus(),{mv:e.mv+sp,mx:e.mx+sp}));send({k:'sys',text:tr('caLog',t.name,'Dash')})},'Cunning Action');
    B('↩ '+tr('aDis')+' (BA)',()=>{econSet(t,Object.assign(bonus(),{dis:1}));send({k:'sys',text:tr('caLog',t.name,'Disengage')})},'Cunning Action');
    B('🫥 '+tr('aHide')+' (BA)',()=>{econSet(t,bonus());quickD20(t,'Stealth',skillMod(i,'stealth'),'check','dex')},'Cunning Action');
    if(rg>=3)B('🎯 Steady Aim',()=>{if(e.mv<e.mx)return say(tr('saMoved'),'sys');econSet(t,Object.assign(bonus(),{mv:0}));addFx(t.id,{c:'helped',n:'Steady Aim',use:'atk',u:'end'});send({k:'sys',text:tr('saLog',t.name)})},tr('saD'))}
  if(clsLv(i,'barbarian')>=2){const on=fxOf(t).some(f=>f.reckless);B((on?'✓ ':'')+'😤 Reckless',()=>{if(on)return;addFx(t.id,{c:'custom',n:'Reckless Attack',reckless:1,dAdv:1,u:'start'});send({k:'sys',text:tr('recklessLog',t.name)})},tr('recklessD'))}
}catch(er){console.error(er)}};
/* Reckless Attack: przewaga na ataki wręcz (Siła); Grappler: przewaga na chwyconego; Sharpshooter: bez utrudnienia w zwarciu */
const _am17=atkModeOf;
atkModeOf=function(att,tgt,o){o=o||{};if(o.melee===false&&hasFeat(att,'sharpshooter'))o=Object.assign({},o,{melee:undefined});let m=_am17(att,tgt,o);
  if(o.melee!==false&&fxOf(att).some(f=>f.reckless))m=upMode(m);if(tgt&&hasFeat(att,'grappler')&&fxOf(tgt).some(f=>f.c==='grappled'&&f.src===att.id))m=upMode(m);return m};
/* ---------- manewry Battle Mastera ---------- */
const MANEUVERS={precision:['Precision Attack','Add the die to a missed attack roll.'],trip:['Trip Attack','+die damage; STR save or Prone (Large or smaller).'],pushing:['Pushing Attack','+die damage; STR save or pushed 15 ft (Large or smaller).'],
  menacing:['Menacing Attack','+die damage; WIS save or Frightened until the end of your next turn.'],disarming:['Disarming Attack','+die damage; STR save or drops one held item.'],distracting:['Distracting Strike','+die damage; next attack against it by someone else has Advantage.'],
  goading:['Goading Attack','+die damage; WIS save or Disadvantage on attacks against others.'],lunging:['Lunging Attack','+5 ft reach for this attack; +die damage.'],sweeping:['Sweeping Attack','On a hit, deal the die to another creature within 5 ft.'],feinting:['Feinting Attack','Bonus Action: Advantage on this attack and +die damage.']};
const manDc=t=>8+profOf(t)+Math.max(abOf(t,'str'),abOf(t,'dex'));
/* ---------- 40. dwie bronie i opcje z atutów ---------- */
const POLEARMS=/glaive|halberd|quarterstaff|spear|pike/i;
const _so17=strikeOpts;
strikeOpts=function(t){const o=_so17(t);if(!isPc(t))return o;const i=t.sheet.info,P=i.prof||2;
  o.forEach(op=>{if(op.w){const pr=op.w.props||[];if(hasFeat(t,'great-weapon-fighting')&&!op.w.ranged&&(pr.includes('two-handed')||/\(two-handed|\(oburącz/i.test(op.name)))op.gwf=1;
    if(hasFeat(t,'great-weapon-master')&&pr.includes('heavy')&&op.parts[0])op.parts.push({n:0,s:0,f:P,type:op.parts[0].type,gwm:1})}});
  const lights=(i.items||[]).filter(w=>w.kind==='weapon'&&w.equipped&&(w.props||[]).includes('light'));
  if(lights.length>=2){const nick=lights.some(w=>w.mastery==='nick'&&(i.mastery||[]).includes(w.ref||w.name));
    lights.forEach(w=>{const base=o.find(x=>x.w===w&&!/\(/.test(x.name.replace(/^\+\d /,'')));if(!base)return;const c=JSON.parse(JSON.stringify(Object.assign({},base,{w:null})));c.w=w;c.name=`${base.name} (${tr('offhand')})`;
      const abm=(c.parts[0].f||0)-(+w.bonus||0);if(abm>0&&!hasFeat(t,'two-weapon-fighting'))c.parts[0].f-=abm;c.offUses=nick?'free':'bonus';c.off=1;o.push(c)})}
  if(hasFeat(t,'polearm-master')){const pw=(i.items||[]).find(w=>w.kind==='weapon'&&w.equipped&&POLEARMS.test(w.name));if(pw){const a=weaponAtk(i,pw),pe=parseDmgExpr(a.dmg);
    o.push({kind:'atk',name:`${pw.name} (${tr('buttEnd')})`,hit:a.hit,melee:true,reach:(pw.props||[]).includes('reach')?10:5,w:pw,offUses:'bonus',parts:[{n:1,s:4,f:pe?pe.f:0,type:'bludgeoning'}]})}}
  return o};
const _ss17=startStrike;startStrike=function(t,op){_ss17(t,op);if(K&&op&&op.offUses){K.uses=op.offUses;stRender()}if(K)K.man=''};
/* panel ataku: manewry, Lucky, Savage Attacker, Sharpshooter */
const _str17=stRender;
stRender=function(){_str17();if(!K||K.opt.kind!=='atk')return;const p=$('#stPanel'),t=K.att,i=t.sheet&&t.sheet.info;if(!p||!i||!isPc(t))return;
  let box=p.querySelector('.stOpts');if(!box){box=document.createElement('div');box.className='stOpts';p.insertBefore(box,p.querySelector('.stBtns'))}
  if(isBM(i)&&(K.opt.w||K.opt.unarmed)){const l=document.createElement('label');l.textContent='⚔ '+tr('maneuver')+` (${resLeftId(t,'sup')}×d${supDie(i)}) `;const s=document.createElement('select');
    s.append(new Option('—',''));Object.entries(MANEUVERS).forEach(([k,[n,d]])=>{const op=new Option(n,k);op.title=d;s.append(op)});s.value=K.man||'';s.onchange=()=>{K.man=s.value;if(K.man==='feinting'&&K.tg[0])K.mode[K.tg[0]]='a';if(K.man==='lunging')K.opt.reach=(K.opt.reach||5)+5;drawStrikeRange();stRender()};l.append(s);box.append(l)}
  if(resDefs(i).some(d=>d.id==='luck')){const b=document.createElement('button');b.textContent=`🍀 Lucky (${resLeftId(t,'luck')})`;b.title=tr('luckyD');b.onclick=()=>{if(!K.tg[0])return;if(resTake(t,'luck')){K.mode[K.tg[0]]=upMode(K.mode[K.tg[0]]||stDefMode(tokById(K.tg[0])));stRender()}};box.append(b)}
  if(K.opt.w&&hasFeat(t,'savage-attacker')&&!(t.sheet.econ&&t.sheet.econ.sav))box.append(Object.assign(document.createElement('small'),{textContent:'🗡 Savage Attacker: '+tr('savageD')}));
  if(K.opt.flurry||K.flurry)box.append(Object.assign(document.createElement('small'),{textContent:'🌀 '+tr('flurryLeft',K.flurry||0)}));
};
/* precyzja: dodaj kość do chybionego ataku; Sharpshooter: ignoruje osłonę; daleki zasięg bez utrudnienia */
function supRoll(t){if(!resTake(t,'sup'))return 0;return rnd(supDie(t.sheet.info))}
function sharpCover(t,o,g){if(!(o&&o.w&&o.w.ranged&&hasFeat(t,'sharpshooter')))return 0;const f=fxOf(g).find(x=>x.cov);return f?f.ac:0}
const _stRange17=stRange;stRange=function(t){const r=_stRange17(t);if(K&&K.opt.w&&K.opt.w.ranged&&hasFeat(K.att,'sharpshooter'))r.long=false;return r};
/* dodatkowe kości obrażeń (manewr) i Great Weapon Fighting / Savage Attacker w rzucie */
const _sep17=stExtraParts;
stExtraParts=function(g){const x=_sep17(g);if(K&&K.man&&K.man!=='precision'&&K.man!=='sweeping'){const i=K.att.sheet.info;if(resLeftId(K.att,'sup')>0)x.push({n:1,s:supDie(i),f:0,type:(K.opt.parts[0]||{}).type||'bludgeoning',man:1})}return x};
const _rp17=rollParts;
rollParts=function(parts,crit,label,cb){const k=K,gw=k&&k.opt&&k.opt.gwf,sav=k&&k.opt&&k.opt.w&&hasFeat(k.att,'savage-attacker')&&!(k.att.sheet.econ&&k.att.sheet.econ.sav);
  if(!gw&&!sav)return _rp17(parts,crit,label,cb);const base=k.opt.parts.length;
  _rp17(parts,crit,label,(out,dd)=>{let q=0;const o2=parts.map((p,pi)=>{const n=p.n*(crit?2:1),own=pi<base&&!p.gwm;let s=p.f||0,alt=p.f||0;
    for(let j=0;j<n;j++){let v=dd[q++][0];if(gw&&own&&v<3)v=3;s+=v;if(sav&&own){let w=rnd(p.s);if(gw&&w<3)w=3;alt+=w}}return[Math.max(0,sav&&own?Math.max(s,alt):s),p.type]});
    if(sav){if(k.att.sheet.econ)econSet(k.att,{sav:1});}cb(o2,dd)})};
/* po trafieniu: efekt manewru, Flurry, Sentinel, Great Weapon Master (Hew) */
const _ah17=afterHit;
afterHit=function(t,g,o,abm){_ah17(t,g,o,abm);const k=K;if(!k)return;
  if(k.man&&k.man!=='precision'){const m=k.man;k.man='';if(!resTake(t,'sup'))return;const dc=manDc(t),big=sizeOf(g)<=3;
    const sv=(ab,fn)=>{const r=rollSaveFor(g,ab,dc);send({k:'sys',text:tr('manLog',t.name,MANEUVERS[m][0],g.name,ABIL_PL[ab],dc,r.txt,r.pass?'✓':'✗')});if(!r.pass)fn()};
    if(m==='trip'&&big)sv('str',()=>addFx(g.id,{c:'prone',src:t.id}));
    else if(m==='pushing'&&big)sv('str',()=>pushTok(t,g,15));
    else if(m==='menacing')sv('wis',()=>addFx(g.id,{c:'frightened',n:'Frightened ('+t.name+')',u:'srcEnd',skip:1,src:t.id}));
    else if(m==='disarming')sv('str',()=>send({k:'sys',text:tr('disarmLog',g.name)}));
    else if(m==='goading')sv('wis',()=>addFx(g.id,{c:'custom',n:'Goaded ('+t.name+')',atkDis:1,u:'srcEnd',skip:1,src:t.id}));
    else if(m==='distracting')addFx(g.id,{c:'guided',n:'Distracted',use:'def',u:'srcStart',src:t.id});
    else send({k:'sys',text:tr('manLog2',t.name,MANEUVERS[m][0])})}
  if(k.oa&&hasFeat(t,'sentinel'))addFx(g.id,{c:'custom',n:'Sentinel (Speed 0)',spd0:1,u:'end'});
  if(o.w&&hasFeat(t,'great-weapon-master')&&(o.w.props||[]).includes('heavy'))setTimeout(()=>{if(g.sheet.hp===0)send({k:'sys',text:tr('hewLog',t.name)})},200);
  if(k.flurry>1){k.flurry--;setTimeout(()=>{if(K===k){K.res=null;stRender()}},50)}else if(k.flurry)k.flurry=0;
};
/* Precision Attack: wywoływane przy pudle, zanim aplikacja rzuci obrażenia */
function precTry(t,need){const i=t.sheet.info;if(!K||need>supDie(i)||need<1||resLeftId(t,'sup')<1)return 0;if(!confirm(tr('precQ',need)))return 0;const v=supRoll(t);K.man='';if(v>=need)send({k:'sys',text:tr('precHit',t.name)});return v}
/* Sentinel i Polearm Master: atak okazyjny także mimo Disengage oraz przy wejściu w zasięg */
oaCheck=function(t,prev){
  const c=S.combat;if(!c||!c.started||!t.sheet)return;
  S.tokens.forEach(h=>{if(h===t||!h.sheet||!hostile(h,t)||h.hid&&!isHost||cflags(h).inc||(h.sheet.dead||(h.sheet.death&&h.sheet.death.dead))||!rxAvail(h)||!iCtl(h))return;
    if(econOf(t).dis&&!hasFeat(h,'sentinel'))return;
    const r=meleeReach(h),d0=tokDist(h,Object.assign({},t,prev)),d1=tokDist(h,t);
    if(d0<=r&&d1>r)oaPrompt(h,t,prev);else if(hasFeat(h,'polearm-master')&&d0>r&&d1<=r)oaPrompt(h,t,prev)});
};
/* ---------- 41. atuty spoza SRD (krótkie opisy) ---------- */
const EXTRA_FEATS=[
  {id:'great-weapon-master',name:'Great Weapon Master',category:'General',prereq:'Level 4+, Strength 13+',minLevel:4,repeatable:false,asi:null,needs:null,desc:'Heavy weapon hits made as part of the Attack action deal extra damage equal to your Proficiency Bonus. After a Critical Hit or dropping a creature to 0 HP with a melee weapon, you can make one more attack as a Bonus Action.'},
  {id:'sharpshooter',name:'Sharpshooter',category:'General',prereq:'Level 4+, Dexterity 13+',minLevel:4,repeatable:false,asi:null,needs:null,desc:'Your ranged weapon attacks ignore Half and Three-Quarters Cover, don’t get Disadvantage at long range, and aren’t hindered by an enemy within 5 feet.'},
  {id:'lucky',name:'Lucky',category:'Origin',prereq:'',minLevel:1,repeatable:false,asi:null,needs:null,desc:'You have Luck Points equal to your Proficiency Bonus (regained on a Long Rest). Spend one for Advantage on a d20 Test, or to give an attack against you Disadvantage.'},
  {id:'sentinel',name:'Sentinel',category:'General',prereq:'Level 4+, Strength or Dexterity 13+',minLevel:4,repeatable:false,asi:null,needs:null,desc:'Creatures provoke your Opportunity Attacks even if they Disengage, and a creature you hit with one has its Speed reduced to 0 for the rest of the turn.'},
  {id:'polearm-master',name:'Polearm Master',category:'General',prereq:'Level 4+, Strength or Dexterity 13+',minLevel:4,repeatable:false,asi:null,needs:null,desc:'With a Quarterstaff, Spear or a Heavy Reach weapon you can make a Bonus Action attack with the other end (1d4 Bludgeoning), and creatures that enter your reach provoke an Opportunity Attack.'}
];
function featAug(){CAT.feats=CAT.feats||[];EXTRA_FEATS.forEach(f=>{if(!CAT.feats.some(x=>x.id===f.id))CAT.feats.push(Object.assign({extra:1},f))})}
featAug();const _lc17=loadCatalog;loadCatalog=async function(){const r=await _lc17();featAug();return r};
/* ---------- 42. multiklasa: cecha czarowania z klasy czaru; Magic Initiate ---------- */
const castClassAb=(info,id)=>{if(!info)return null;if(info.mi&&[...(info.mi.c||[]),info.mi.l1].includes(id))return info.mi.ab;const b=info.book||{};
  const cl=Object.keys(b).find(c=>[...(b[c].c||[]),...(b[c].p||[])].includes(id));return cl&&CD[cl]&&CD[cl].ab||null};
function castAbFor(sp){const i=casterInfo();return sp&&castClassAb(i,sp.id)||(i&&i.spellAb)}
function abDcAtk(info,ab){const base=info.spellAb||ab,d=abMod((info.abilities||{})[ab]||10)-abMod((info.abilities||{})[base]||10);return{dc:(info.spellDc||13)+d,atk:(info.spellAtk||5)+d}}
const _ici17=initCastInputs;
initCastInputs=function(){_ici17();try{const i=casterInfo();if(!i||!castSpell)return;const ab=castClassAb(i,castSpell.id);if(!ab||ab===i.spellAb)return;const r=abDcAtk(i,ab);$('#cbDc').value=r.dc;$('#cbAtk').value=r.atk}catch(e){}};
/* karta: lista ST/atak dla każdej klasy oraz wybór Magic Initiate */
const _sv17=smView;
smView=function(){_sv17();try{const t=smTok(),i=smInfo;if(!t||!i)return;
  const sp=Q('[data-pane="spells"]');if(sp){let x=Q('#pgCastAb');const cls=(i.classes||[]).filter(c=>CD[c.name]&&CD[c.name].ab).map(c=>c.name);const abs=[...new Set(cls.map(c=>CD[c].ab).concat(i.mi?[i.mi.ab]:[]))];
    if(abs.length>1){if(!x){x=sdoc.createElement('div');x.id='pgCastAb';x.className='smd pgCastAb';sp.prepend(x)}x.textContent=cls.map(c=>{const r=abDcAtk(i,CD[c].ab);return `${cap1(c)}: ${ABIL_PL[CD[c].ab]} · ST ${r.dc} · ${sg(r.atk)}`}).concat(i.mi?[`Magic Initiate: ${ABIL_PL[i.mi.ab]} · ST ${abDcAtk(i,i.mi.ab).dc} · ${sg(abDcAtk(i,i.mi.ab).atk)}`]:[]).join('   |   ')}else if(x)x.remove()}
  if((i.feats||[]).includes('magic-initiate'))miCard(i)}catch(e){console.error('mi',e)}};
function miCard(i){const fe=Q('#pgFeat');if(!fe)return;const old=Q('#pgMi');if(old)old.remove();const E=wzEl,mi=i.mi||(i.mi={list:'wizard',ab:'int',c:[],l1:''});
  const sec=E('section',{id:'pgMi',className:'pgCard'},E('h3',{textContent:'Magic Initiate'}));
  const lists=['cleric','druid','wizard'],pool=lv=>(CAT.spells||[]).filter(s=>(s.classes||[]).includes(mi.list)&&s.level===lv).sort((a,b)=>a.name.localeCompare(b.name));
  const sel=(opts,val,fn)=>{const s=E('select');opts.forEach(([v,l])=>s.append(new Option(l,v)));s.value=val||'';s.onchange=()=>{fn(s.value);smTouch();smView()};return s};
  const row=E('div',{className:'smRow'});row.append(sel(lists.map(l=>[l,cap1(l)]),mi.list,v=>{mi.list=v;mi.c=[];mi.l1=''}),sel([['int','INT'],['wis','WIS'],['cha','CHA']],mi.ab,v=>mi.ab=v));sec.append(row);
  const c0=pool(0).map(s=>[s.id,s.name]),c1=pool(1).map(s=>[s.id,s.name]);
  const r2=E('div',{className:'smRow'});[0,1].forEach(k=>r2.append(sel([['','— cantrip —']].concat(c0),mi.c[k],v=>{mi.c[k]=v})));r2.append(sel([['','— level 1 —']].concat(c1),mi.l1,v=>mi.l1=v));sec.append(r2);
  sec.append(E('div',{className:'smd',textContent:tr('miNote')}));fe.prepend(sec)}
/* czary z Magic Initiate trafiają na listę żetonu */
const _send17=send;
send=function(a){if(a.k==='sheet'&&a.sheet&&a.sheet.info&&a.sheet.info.mi){const m=a.sheet.info.mi,ids=[...(m.c||[]),m.l1].filter(Boolean).filter(id=>castable(getSpell(id)));if(ids.length){a=Object.assign({},a,{sheet:Object.assign({},a.sheet,{spells:[...new Set((a.sheet.spells||[]).concat(ids))]})});a.defs=Object.assign({},a.defs||{},defsFor(ids))}}_send17(a)};
const _ssi17=smSpellIds;smSpellIds=function(){const l=_ssi17(),m=smInfo&&smInfo.mi;if(!m)return l;const have=new Set(l.map(s=>s.id));[...(m.c||[]),m.l1].filter(id=>id&&!have.has(id)).map(getSpell).filter(Boolean).forEach(s=>l.push(s));return l.sort((a,b)=>(a.level||0)-(b.level||0)||a.name.localeCompare(b.name))};
addI18n({courageLog:'{0} is protected by Aura of Courage — not Frightened.',maBonus:'Martial Arts',maBonusD:'Bonus Action: one Unarmed Strike.',flurryD:'1 Focus Point, Bonus Action: two Unarmed Strikes (three from level 10).',flurryLog:'{0} uses Flurry of Blows ({1} strikes).',flurryLeft:'Flurry: {0} strike(s) left — pick the target and roll again.',
  pdD:'Bonus Action: Disengage (with 1 Focus Point: also Dodge).',pdQ:'Spend 1 Focus Point to also Dodge?',pdLog:'{0} uses Patient Defense (Disengage).',pdLog2:'{0} uses Patient Defense (Disengage + Dodge).',swD:'Bonus Action: Dash (with 1 Focus Point: also Disengage).',swQ:'Spend 1 Focus Point to also Disengage?',swLog:'{0} uses Step of the Wind (Dash).',swLog2:'{0} uses Step of the Wind (Dash + Disengage).',
  caLog:'{0}: Cunning Action — {1}.',saD:'Bonus Action (if you haven’t moved): Advantage on your next attack; Speed 0 this turn.',saMoved:'Steady Aim: you have already moved this turn.',saLog:'{0} takes Steady Aim.',recklessD:'Advantage on your melee attacks this turn; attacks against you have Advantage until your next turn.',recklessLog:'{0} attacks recklessly!',
  maneuver:'Maneuver',luckyD:'Spend a Luck Point: Advantage on this attack.',savageD:'weapon damage rolled twice, higher result (once per turn).',offhand:'off-hand',buttEnd:'butt end, Bonus Action',
  manLog:'{0}: {1} — {2} {3} save DC {4}: {5} {6}',manLog2:'{0} uses {1}.',disarmLog:'{0} drops one item it is holding.',hewLog:'{0} can make a Bonus Action attack (Great Weapon Master: Hew).',precQ:'Missed by {0}. Spend a Superiority Die on Precision Attack?',precHit:'{0}: Precision Attack turns the miss into a hit!',
  miNote:'Pick the spell list, your spellcasting ability, two cantrips and one level 1 spell. They appear in your spells and in the HUD; the level 1 spell can be cast once per Long Rest for free (see Class resources).'},
 {courageLog:'{0} jest chroniony przez Aurę Odwagi — nie zostaje Przestraszony.',maBonus:'Sztuki walki',maBonusD:'Akcja bonusowa: jeden Unarmed Strike.',flurryD:'1 Punkt Skupienia, akcja bonusowa: dwa uderzenia (od 10. poziomu trzy).',flurryLog:'{0} używa Flurry of Blows ({1} uderzenia).',flurryLeft:'Flurry: zostało {0} uderzeń — wybierz cel i rzuć ponownie.',
  pdD:'Akcja bonusowa: Disengage (za 1 Punkt Skupienia także Dodge).',pdQ:'Wydać 1 Punkt Skupienia, by też użyć Dodge?',pdLog:'{0} używa Patient Defense (Disengage).',pdLog2:'{0} używa Patient Defense (Disengage + Dodge).',swD:'Akcja bonusowa: Dash (za 1 Punkt Skupienia także Disengage).',swQ:'Wydać 1 Punkt Skupienia, by też użyć Disengage?',swLog:'{0} używa Step of the Wind (Dash).',swLog2:'{0} używa Step of the Wind (Dash + Disengage).',
  caLog:'{0}: Cunning Action — {1}.',saD:'Akcja bonusowa (jeśli się nie ruszałeś): przewaga na następny atak; Szybkość 0 w tej turze.',saMoved:'Steady Aim: w tej turze już się ruszałeś.',saLog:'{0} używa Steady Aim.',recklessD:'Przewaga na ataki wręcz w tej turze; ataki na Ciebie mają przewagę do Twojej następnej tury.',recklessLog:'{0} atakuje lekkomyślnie!',
  maneuver:'Manewr',luckyD:'Wydaj Punkt Szczęścia: przewaga na ten atak.',savageD:'obrażenia broni rzucane dwa razy, wyższy wynik (raz na turę).',offhand:'druga ręka',buttEnd:'drugi koniec, akcja bonusowa',
  manLog:'{0}: {1} — {2} rzut {3} ST {4}: {5} {6}',manLog2:'{0} używa {1}.',disarmLog:'{0} upuszcza jeden trzymany przedmiot.',hewLog:'{0} może zaatakować w akcji bonusowej (Great Weapon Master: Hew).',precQ:'Pudło o {0}. Wydać kość przewagi na Precision Attack?',precHit:'{0}: Precision Attack zamienia pudło w trafienie!',
  miNote:'Wybierz listę czarów, cechę czarowania, dwie sztuczki i jeden czar 1. poziomu. Pojawią się w czarach i w HUD; czar 1. poziomu możesz raz na długi odpoczynek rzucić za darmo (zob. Zasoby klasy).'});
