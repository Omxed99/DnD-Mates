/* ================= ZASOBY KLAS, KOŚCI WYTRZYMAŁOŚCI, ODPOCZYNEK ================= */
const BI_DIE=l=>l>=15?'d12':l>=10?'d10':l>=5?'d8':'d6';
const METAMAGIC=[['careful','Careful Spell',1,'Chosen creatures auto-succeed on the save against your spell.'],['distant','Distant Spell',1,'Double the spell’s range (touch becomes 30 ft).'],['empowered','Empowered Spell',1,'Reroll up to CHA-mod damage dice (once per spell).'],['extended','Extended Spell',1,'Double a duration of 1 minute or more (max 24 h).'],['heightened','Heightened Spell',2,'One target has Disadvantage on its first save against the spell.'],['quickened','Quickened Spell',2,'Cast a 1-action spell as a Bonus Action.'],['seeking','Seeking Spell',1,'Reroll a missed spell attack roll (use the new roll).'],['subtle','Subtle Spell',1,'Cast without Verbal or Somatic components.'],['transmuted','Transmuted Spell',1,'Change the spell’s damage type among a few options.'],['twinned','Twinned Spell',-1,'Target a second creature; costs SP equal to the spell’s level (min 1).']];
const INVOCATIONS=[['agonizing-blast','Agonizing Blast',1,'Add CHA mod to the damage of one chosen damage cantrip.'],['armor-of-shadows','Armor of Shadows',1,'Cast Mage Armor on yourself at will.'],['ascendant-step','Ascendant Step',5,'Cast Levitate on yourself at will.'],['devils-sight','Devil’s Sight',1,'See normally in darkness (magical too) to 120 ft.'],['eldritch-mind','Eldritch Mind',1,'Advantage on Constitution saves to maintain Concentration.'],['eldritch-smite','Eldritch Smite',5,'Pact of the Blade: expend a Pact slot on a hit for extra Force damage and Prone.'],['fiendish-vigor','Fiendish Vigor',1,'Cast False Life on yourself at will.'],['gift-of-the-depths','Gift of the Depths',5,'Breathe water and gain a swim Speed.'],['lessons-of-the-first-ones','Lessons of the First Ones',2,'Gain an Origin feat.'],['lifedrinker','Lifedrinker',9,'Pact of the Blade: extra Necrotic damage equal to CHA mod.'],['mask-of-many-faces','Mask of Many Faces',1,'Cast Disguise Self at will.'],['master-of-myriad-forms','Master of Myriad Forms',7,'Cast Alter Self at will.'],['misty-visions','Misty Visions',1,'Cast Silent Image at will.'],['one-with-shadows','One with Shadows',5,'Become Invisible in dim light or darkness.'],['otherworldly-leap','Otherworldly Leap',5,'Cast Jump on yourself at will.'],['pact-of-the-blade','Pact of the Blade',1,'Conjure a pact weapon; attack with CHA.'],['pact-of-the-chain','Pact of the Chain',1,'Find Familiar with special forms.'],['pact-of-the-tome','Pact of the Tome',1,'A Book of Shadows with extra cantrips and rituals.'],['repelling-blast','Repelling Blast',1,'Push a creature hit by your cantrip up to 10 ft.'],['thirsting-blade','Thirsting Blade',5,'Pact of the Blade: attack twice with the pact weapon.'],['visions-of-distant-realms','Visions of Distant Realms',15,'Cast Arcane Eye at will.'],['whispers-of-the-grave','Whispers of the Grave',7,'Cast Speak with Dead at will.'],['witch-sight','Witch Sight',15,'See through illusions and shapechangers to 30 ft.']];
const sdesc=(s)=>s;
function resDefs(info){
  const L=c=>clsLv(info,c),P=info.prof||2,m=k=>abMod((info.abilities||{})[k]||10),o=[],sp=info.species&&info.species.id;
  const add=(id,name,max,rest,x)=>{if(max>0)o.push(Object.assign({id,name,max,rest},x||{}))};
  const b=L('barbarian');if(b)add('rage','Rage',b>=20?99:[2,2,3,3,3,4,4,4,4,4,4,5,5,5,5,5,6,6,6][b-1],'short1',{act:'rage',d:`Resistance to Bludgeoning/Piercing/Slashing, Advantage on Str checks/saves, +${b>=16?4:b>=9?3:2} damage on Strength melee hits. Regain 1 on a Short Rest, all on a Long Rest.`});
  if(L('monk')>=2)add('focus','Focus Points',L('monk'),'both',{d:'Fuel Flurry of Blows, Patient Defense and Step of the Wind. Regained on a Short or Long Rest.'});
  if(L('sorcerer')>=2)add('sp','Sorcery Points',L('sorcerer'),'long',{pool:1,d:'Fuel Metamagic and Flexible Casting. Regained on a Long Rest.'});
  const bd=L('bard');if(bd)add('bi','Bardic Inspiration ('+BI_DIE(bd)+')',Math.max(1,m('cha')),bd>=5?'both':'long',{act:'inspire',d:'Give an ally a die to add to a d20 Test within 1 hour.'});
  const cl=L('cleric');if(cl>=2)add('cd','Channel Divinity',cl>=18?4:cl>=6?3:2,'short1',{act:'log',d:'Regain 1 on a Short Rest, all on a Long Rest.'});
  const pl=L('paladin');if(pl){add('loh','Lay on Hands',5*pl,'long',{pool:1,act:'loh',d:'A pool of healing; touch a creature and spend any amount of it as HP.'});add('ds','Divine Sense',Math.max(1,m('cha')),'long',{act:'log',d:'Detect Celestials, Fiends and Undead within 60 ft.'});if(pl>=3)add('cd','Channel Divinity',pl>=11?3:2,'short1',{act:'log',d:'Regain 1 on a Short Rest, all on a Long Rest.'})}
  const dr=L('druid');if(dr>=2)add('ws','Wild Shape',dr>=17?4:dr>=6?3:2,'short1',{act:'log',d:'Assume a Beast form. Regain 1 on a Short Rest, all on a Long Rest.'});
  const ft=L('fighter');if(ft){add('sw','Second Wind',ft>=10?4:ft>=4?3:2,'short1',{act:'secondwind',d:`Bonus Action: heal 1d10 + ${ft}. Regain 1 on a Short Rest, all on a Long Rest.`});
    if(ft>=2)add('as','Action Surge',ft>=17?2:1,'short',{act:'surge',d:'Take one additional action (not Magic) on your turn.'});if(ft>=9)add('ind','Indomitable',ft>=17?3:ft>=13?2:1,'long',{act:'log',d:'Reroll a failed saving throw with a bonus equal to Fighter level.'})}
  const rg=L('ranger');if(rg)add('fe','Favored Enemy',rg>=17?6:rg>=13?5:rg>=9?4:rg>=5?3:2,'long',{d:'Cast Hunter’s Mark without a spell slot.'});
  if(L('rogue')>=20)add('sol','Stroke of Luck',1,'short',{act:'log',d:'Turn a miss into a hit, or a failed d20 Test into a 20.'});
  if(L('wizard'))add('ar','Arcane Recovery',1,'long',{act:'log',d:`Once per day on a Short Rest: recover slots with a combined level up to ${Math.ceil(L('wizard')/2)} (none above 5th).`});
  if(L('warlock')>=2)add('mc','Magical Cunning',1,'long',{act:'log',d:'1-minute rite to regain half your expended Pact Magic slots.'});
  if(sp==='dragonborn')add('breath','Breath Weapon',P,'long',{d:'Exhale destructive energy (DEX save, DC 8 + CON + Prof).'});
  if(sp==='goliath')add('giant','Giant Ancestry',P,'long',{d:'Use your ancestry boon (Prof times per Long Rest).'});
  if(sp==='orc')add('adren','Adrenaline Rush',P,'both',{d:'Dash as a Bonus Action and gain Temp HP.'});
  if(sp==='dwarf')add('stone','Stonecunning',P,'long',{d:'Tremorsense (60 ft) as a Bonus Action for 10 minutes.'});
  return o;
}
const resLeft=(info,d)=>d.max>=99?99:Math.max(0,d.max-((info.resUsed||{})[d.id]||0));
function resSetUsed(info,id,n,max){info.resUsed=info.resUsed||{};info.resUsed[id]=Math.max(0,Math.min(max>=99?9999:max,n))}
function hdList(info){
  const by={};(info.classes||[]).forEach(c=>{const d=(CD[c.name]||{die:8}).die;by[d]=(by[d]||0)+c.level});
  return Object.entries(by).map(([d,n])=>({die:+d,total:n,used:Math.min(n,(info.hdUsed||{})[d]||0)})).sort((a,b)=>b.die-a.die);
}
/* odpoczynek na samych danych (info) */
function restInfo(info,kind){
  if(kind==='long'){
    if(info.slots)info.slots.used=Array(9).fill(0);if(info.pact)info.pact.used=0;info.tempHp=0;info.resUsed={};info.hdUsed={};
  }else{
    if(info.pact)info.pact.used=0;
    resDefs(info).forEach(d=>{const u=(info.resUsed||{})[d.id]||0;
      if(d.rest==='short'||d.rest==='both')resSetUsed(info,d.id,0,d.max);else if(d.rest==='short1'&&u>0)resSetUsed(info,d.id,u-1,d.max)});
  }
  return info;
}
function longRestTok(t){
  const s=ensureSheet(t),i=s.info;if(i)restInfo(i,'long');
  let fx=fxOf(t).filter(f=>f.c!=='raging'&&!f.dy&&!f.conc);const ex=fx.find(f=>f.c==='exhaustion');if(ex){ex.lv--;if(ex.lv<=0)fx=fx.filter(f=>f!==ex)}
  send({k:'sp',id:t.id,p:{hp:s.maxHp,info:i,fx,conc:null,death:null,dead:false,econ:null}});
  send({k:'sys',text:tr('longRestLog',t.name)});
}
function shortRestTok(t){
  const s=ensureSheet(t),i=s.info;if(i)restInfo(i,'short');
  send({k:'sp',id:t.id,p:{info:i}});send({k:'sys',text:tr('shortRestLog',t.name)});
}
function healTok(t,n,note){
  const s=ensureSheet(t),hp=Math.min(s.maxHp,s.hp+n);send({k:'sp',id:t.id,p:{hp}});floatNum(t.id,'+'+n,'heal');
  send({k:'sys',text:tr('healLog',t.name,n)+(note?' ('+note+')':'')});
}
/* użycie zasobu; ctx = {t, info, commit, hp(), setHp(v)} */
function resUse(ctx,d){
  const {t,info}=ctx,left=resLeft(info,d);
  if(d.pool&&d.act!=='loh'){return}
  if(left<=0&&d.max<99){say(tr('resEmpty',esc(d.name)),'sys');return}
  const spend=(n)=>{if(d.max<99)resSetUsed(info,d.id,((info.resUsed||{})[d.id]||0)+(n||1),d.max)};
  if(d.act==='rage'){
    if(hasC(t,'raging')){removeFx(t.id,fxOf(t).find(f=>f.c==='raging').id);send({k:'sys',text:tr('rageEnds',t.name)});return}
    spend();ctx.commit();addFx(t.id,{c:'raging',n:'Rage',r:10,res:['bludgeoning','piercing','slashing']});send({k:'sys',text:tr('rageStart',t.name,resLeft(info,d))});return}
  if(d.act==='inspire'){pickToken(tr('inspireWho'),x=>x.sheet&&x!==t,x=>{spend();ctx.commit();
    addFx(x.id,{c:'custom',n:'Bardic Inspiration '+BI_DIE(clsLv(info,'bard')),die:BI_DIE(clsLv(info,'bard')),r:600,src:t.id});send({k:'sys',text:tr('inspireLog',t.name,x.name,BI_DIE(clsLv(info,'bard')))})});return}
  if(d.act==='secondwind'){spend();const r=rnd(10),n=r+clsLv(info,'fighter');ctx.commit();ctx.heal(n,`1d10[${r}]+${clsLv(info,'fighter')}`);return}
  if(d.act==='surge'){spend();ctx.commit();econSet(t,{a:1});send({k:'sys',text:tr('surgeLog',t.name)});return}
  if(d.act==='loh'){const amt=Math.min(left,Math.max(0,parseInt(prompt(tr('lohAmt',left),String(Math.min(left,10))))||0));if(!amt)return;
    pickToken(tr('healWho'),x=>x.sheet,x=>{spend(amt);ctx.commit();healTok(x,amt,d.name)});return}
  spend();ctx.commit();send({k:'sys',text:tr('resUsedLog',t.name,d.name,resLeft(info,d)===99?'∞':resLeft(info,d))});
}
function resSpend(t,id){const i=t.sheet&&t.sheet.info;if(!i)return;const d=resDefs(i).find(x=>x.id===id);if(!d)return;resSetUsed(i,id,((i.resUsed||{})[id]||0)+1,d.max);send({k:'sp',id:t.id,p:{info:i}})}
function fxClick(t,f){
  if(f.die){const n=+f.die.slice(1),r=rnd(n);send({k:'sys',text:tr('dieUsed',t.name,f.n,f.die,r)});removeFx(t.id,f.id);return}
  if(canCtl(t)||sdoc!==document)removeFx(t.id,f.id);
}
/* ---- HUD: kompaktowe pola zasobów ---- */
function resHud(box){
  box.innerHTML='';if(!selected||!selected.sheet||!selected.sheet.info||!(selected.sheet.info.classes||[]).length)return;
  const t=selected,info=t.sheet.info,ctl=canCtl(t),defs=resDefs(info);
  const ctx={t,info,commit:()=>send({k:'sp',id:t.id,p:{info}}),heal:(n,note)=>healTok(t,n,note)};
  defs.forEach(d=>{
    const row=document.createElement('div');row.className='pips resRow';const left=resLeft(info,d);
    row.append(Object.assign(document.createElement('b'),{textContent:d.name.replace(/ \(d\d+\)/,''),title:d.d,style:'width:auto;margin-right:4px'}));
    if(d.pool||d.max>10){row.append(Object.assign(document.createElement('span'),{textContent:`${d.max>=99?'∞':left+'/'+d.max}`}));
      if(ctl&&d.pool&&d.act!=='loh'){const mk=(txt,dl)=>{const b=document.createElement('button');b.textContent=txt;b.onclick=()=>{resSetUsed(info,d.id,((info.resUsed||{})[d.id]||0)+dl,d.max);ctx.commit()};row.append(b)};mk('−',1);mk('+',-1)}}
    else for(let i=0;i<d.max;i++){const b=document.createElement('button'),spent=i>=left;b.textContent=spent?'○':'●';b.className=spent?'used':'';b.title=tr('pipHint');
      if(ctl)b.onclick=()=>{resSetUsed(info,d.id,((info.resUsed||{})[d.id]||0)+(spent?-1:1),d.max);ctx.commit()};row.append(b)}
    if(ctl&&d.act){const u=document.createElement('button');u.className='resUse';u.textContent=d.act==='rage'&&hasC(t,'raging')?'■':'▶';u.title=d.d;u.onclick=()=>resUse(ctx,d);row.append(u)}
    box.append(row)});
  const hd=hdList(info);if(hd.length){const row=document.createElement('div');row.className='pips resRow';row.append(Object.assign(document.createElement('b'),{textContent:tr('hitDice'),style:'width:auto;margin-right:4px'}));
    hd.forEach(h=>{const sp=document.createElement('span');sp.textContent=`d${h.die}: ${h.total-h.used}/${h.total} `;row.append(sp);
      if(ctl&&h.total-h.used>0){const b=document.createElement('button');b.className='resUse';b.textContent='▶';b.title=tr('spendHd');b.onclick=()=>hdSpend(ctx,h.die);row.append(b)}});box.append(row)}
}
function hdSpend(ctx,die){
  const {t,info}=ctx;info.hdUsed=info.hdUsed||{};const h=hdList(info).find(x=>x.die===die);if(!h||h.total-h.used<=0)return;
  info.hdUsed[die]=(info.hdUsed[die]||0)+1;const r=(typeof hdMaxFor==='function'&&hdMaxFor(info))?die:rnd(die),con=abMod((info.abilities||{}).con||10),n=Math.max(0,r+con);ctx.commit();ctx.heal(n,`d${die}[${r}]${sg(con)}`);
}
/* nadpisanie przycisków odpoczynku w HUD */
function hookRest(){
  $('#hudLong').onclick=()=>{if(selected&&selected.sheet.info)longRestTok(selected)};
  $('#hudShort').onclick=()=>{if(selected&&selected.sheet.info)shortRestTok(selected)};
}
hookRest();
/* ---- Karta: sekcja zasobów, Metamagia, inwokacje ---- */
function sheetExtra(t,E){
  const info=smInfo;if(!info||!(info.classes||[]).length)return;const fe=Q('#pgFeat');if(!fe)return;
  const old=Q('#pgRes');if(old)old.remove();
  const sec=E('section',{id:'pgRes',className:'pgCard'},E('h3',{textContent:tr('resourcesH')}));
  const ctx={t,info,commit:()=>{smCommit()},heal:(n,note)=>{const max=+Q('#smMaxHp').value||1;Q('#smHp').value=Math.min(max,(+Q('#smHp').value||0)+n);smCommit();floatNum(t.id,'+'+n,'heal');send({k:'sys',text:tr('healLog',t.name,n)+(note?' ('+note+')':'')})}};
  resDefs(info).forEach(d=>{
    const left=resLeft(info,d),row=E('div',{className:'pgResRow'});
    row.append(E('b',{textContent:d.name}),E('small',{textContent:d.d}));
    const ctl=E('span',{className:'pips'});
    if(d.pool||d.max>10){ctl.append(E('span',{textContent:d.max>=99?'∞':`${left}/${d.max}`}));
      if(d.pool&&d.act!=='loh'){[['−',1],['+',-1]].forEach(([x,dl])=>{const b=E('button',{textContent:x});b.onclick=()=>{resSetUsed(info,d.id,((info.resUsed||{})[d.id]||0)+dl,d.max);smCommit();smView()};ctl.append(b)})}
      else ctl.append(E('span',{textContent:''}))}
    else for(let i=0;i<d.max;i++){const spent=i>=left,b=E('button',{textContent:spent?'○':'●',className:spent?'used':'',title:tr('pipHint')});b.onclick=()=>{resSetUsed(info,d.id,((info.resUsed||{})[d.id]||0)+(spent?-1:1),d.max);smCommit();smView()};ctl.append(b)}
    if(d.act){const u=E('button',{className:'pgUse',textContent:d.act==='rage'&&hasC(t,'raging')?tr('endRage'):tr('useRes')});u.onclick=()=>{resUse(ctx,d);setTimeout(smView,60)};ctl.append(u)}
    row.append(ctl);sec.append(row)});
  const hd=hdList(info);if(hd.length){const row=E('div',{className:'pgResRow'},E('b',{textContent:tr('hitDice')}),E('small',{textContent:tr('hdNote')}));const ctl=E('span',{className:'pips'});
    hd.forEach(h=>{ctl.append(E('span',{textContent:`d${h.die}: ${h.total-h.used}/${h.total}`}));if(h.total-h.used>0){const b=E('button',{className:'pgUse',textContent:tr('spendHd')});b.onclick=()=>{hdSpend(ctx,h.die);setTimeout(smView,60)};ctl.append(b)}});row.append(ctl);sec.append(row)}
  /* Sorcerer: Metamagia i Flexible Casting */
  const sc=clsLv(info,'sorcerer');
  if(sc>=2){
    const need=sc>=17?6:sc>=10?4:2;info.metamagic=info.metamagic||[];
    const spd=resDefs(info).find(x=>x.id==='sp'),spLeft=spd?resLeft(info,spd):0;
    const mm=E('div',{className:'pgResRow'},E('b',{textContent:tr('metamagic')+` (${info.metamagic.length}/${need})`}));
    const grid=E('div',{className:'pgMm'});
    METAMAGIC.forEach(([id,n,c,desc])=>{const on=info.metamagic.includes(id),b=E('button',{className:'pgMmB'+(on?' on':''),title:desc});b.innerHTML=`${esc(n)} <small>${c<0?'X':c} SP</small>`;
      b.onclick=e=>{if(e.shiftKey||!on&&info.metamagic.length<need&&e.altKey){info.metamagic=on?info.metamagic.filter(x=>x!==id):info.metamagic.concat([id]);smCommit();smView();return}
        if(!on){if(info.metamagic.length<need){info.metamagic.push(id);smCommit();smView()}return}
        const cost=c<0?Math.max(1,parseInt(prompt(tr('twinLvl'),'1'))||1):c;if(spLeft<cost){say(tr('resEmpty',esc('Sorcery Points')),'sys');return}
        resSetUsed(info,'sp',((info.resUsed||{}).sp||0)+cost,spd.max);smCommit();send({k:'sys',text:tr('mmLog',t.name,n,cost,spLeft-cost)});smView()};
      grid.append(b)});
    mm.append(grid,E('small',{className:'smd',textContent:tr('mmHint')}));
    const fx=E('div',{className:'pgMm'}),b1=E('button',{className:'pgMmB',textContent:tr('slotToSp')}),b2=E('button',{className:'pgMmB',textContent:tr('spToSlot')});
    b1.onclick=()=>{const l=parseInt(prompt(tr('slotLvlQ'),'1'));if(!l||!info.slots||!info.slots.max[l-1])return;if((info.slots.used[l-1]||0)>=info.slots.max[l-1]){say(tr('noSlotL',l),'sys');return}
      info.slots.used[l-1]=(info.slots.used[l-1]||0)+1;resSetUsed(info,'sp',((info.resUsed||{}).sp||0)-l,spd.max);smCommit();smView()};
    b2.onclick=()=>{const l=parseInt(prompt(tr('slotLvlQ2'),'1'));const cost=[0,2,3,5,6,7][l];if(!cost||!info.slots||!info.slots.max[l-1])return;if(spLeft<cost){say(tr('resEmpty',esc('Sorcery Points')),'sys');return}
      info.slots.used[l-1]=Math.max(0,(info.slots.used[l-1]||0)-1);resSetUsed(info,'sp',((info.resUsed||{}).sp||0)+cost,spd.max);smCommit();smView()};
    fx.append(b1,b2);mm.append(fx);sec.append(mm)}
  /* Warlock: inwokacje */
  const wl=CD.warlock&&clsLv(info,'warlock');
  if(wl>=1){const max=CD.warlock.inv[Math.min(20,wl)-1],lv=wl;info.invocations=info.invocations||[];
    const row=E('div',{className:'pgResRow'},E('b',{textContent:tr('invocations')+` (${info.invocations.length}/${max})`}),E('small',{className:'smd',textContent:tr('invHint')}));
    const grid=E('div',{className:'pgMm'});
    INVOCATIONS.forEach(([id,n,min,desc])=>{const on=info.invocations.includes(id),dis=lv<min;const b=E('button',{className:'pgMmB'+(on?' on':'')+(dis?' dim':''),title:(dis?`(${tr('level')} ${min}+) `:'')+desc});b.innerHTML=`${esc(n)}${min>1?` <small>${min}+</small>`:''}`;
      b.onclick=()=>{if(on)info.invocations=info.invocations.filter(x=>x!==id);else if(!dis&&info.invocations.length<max)info.invocations.push(id);else return;smCommit();smView()};grid.append(b)});
    row.append(grid);
    if(info.invocations.length)row.append(E('div',{className:'smd',innerHTML:info.invocations.map(id=>{const x=INVOCATIONS.find(y=>y[0]===id);return x?`<b>${esc(x[1])}.</b> ${esc(x[3])}`:''}).join('<br>')}));
    sec.append(row)}
  fe.prepend(sec);
}
/* zamiana funkcji odpoczynku z karty */
pgLongRest=function(){const t=smTok();if(!t)return;smCommit();longRestTok(t);setTimeout(()=>{sheetReload&&sheetReload()},80)};
pgShortRest=function(){const t=smTok();if(!t)return;smCommit();shortRestTok(t);setTimeout(()=>{sheetReload&&sheetReload()},80)};
addI18n({resourcesH:'Class resources',hitDice:'Hit Dice',spendHd:'Spend a Hit Die and heal',hdNote:'Short Rest: spend dice to heal. Long Rest regains all.',useRes:'Use',endRage:'End Rage',resEmpty:'{0}: none left.',resUsedLog:'{0} uses {1} ({2} left).',
  rageStart:'{0} flies into a Rage! ({1} uses left)',rageEnds:'{0}’s Rage ends.',inspireWho:'Inspire whom?',inspireLog:'{0} inspires {1} with a {2}.',surgeLog:'{0} uses Action Surge — an extra action!',lohAmt:'Lay on Hands: how many points? (pool left: {0})',healWho:'Heal whom?',healLog:'{0} regains {1} HP.',dieUsed:'{0} uses {1}: {2} = {3}',
  metamagic:'Metamagic',mmHint:'Click an option to pick it (up to the limit), then click again to spend Sorcery Points. Shift+click removes.',twinLvl:'Spell level (for Twinned cost):',mmLog:'{0} uses {1} ({2} SP; {3} left).',slotToSp:'Slot → Sorcery Points',spToSlot:'Sorcery Points → Slot',slotLvlQ:'Expend a slot of level:',slotLvlQ2:'Create a slot of level (1–5):',noSlotL:'No level {0} slot left.',invocations:'Eldritch Invocations',invHint:'Short paraphrases — check your rulebook for exact wording and prerequisites.'},
 {resourcesH:'Zasoby klasy',hitDice:'Kości wytrzymałości',spendHd:'Wydaj kość i ulecz się',hdNote:'Krótki odpoczynek: wydaj kości, aby się leczyć. Długi przywraca wszystkie.',useRes:'Użyj',endRage:'Zakończ Szał',resEmpty:'{0}: brak użyć.',resUsedLog:'{0} używa: {1} (zostało {2}).',
  rageStart:'{0} wpada w Szał! (zostało użyć: {1})',rageEnds:'Szał {0} ustaje.',inspireWho:'Kogo zainspirować?',inspireLog:'{0} inspiruje {1} kością {2}.',surgeLog:'{0} używa Action Surge — dodatkowa akcja!',lohAmt:'Lay on Hands: ile punktów? (w puli: {0})',healWho:'Kogo uleczyć?',healLog:'{0} odzyskuje {1} HP.',dieUsed:'{0} używa {1}: {2} = {3}',
  metamagic:'Metamagia',mmHint:'Kliknij opcję, aby ją wybrać (do limitu), potem kliknij ponownie, aby wydać Punkty Czarodziejstwa. Shift+klik usuwa.',twinLvl:'Poziom czaru (koszt Twinned):',mmLog:'{0} używa {1} ({2} PC; zostało {3}).',slotToSp:'Slot → Punkty Czarodziejstwa',spToSlot:'Punkty Czarodziejstwa → Slot',slotLvlQ:'Wydaj slot poziomu:',slotLvlQ2:'Stwórz slot poziomu (1–5):',noSlotL:'Brak slotu poziomu {0}.',invocations:'Inwokacje Czarnoksiężnika',invHint:'Krótkie parafrazy — dokładne brzmienie i wymagania sprawdź w podręczniku.'});
