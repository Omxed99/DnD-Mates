/* ================= POTWORY NA KARCIE: ataki, czary, doładowania, akcje legendarne ================= */
function monSnap(m){const c=JSON.parse(JSON.stringify(m));c.rech={};c.uses={};c.leg=0;return c}
function monPatch(t,fn){const mon=JSON.parse(JSON.stringify(t.sheet.mon));fn(mon);send({k:'sp',id:t.id,p:{mon}})}
function monMarkUsed(t,o){if(!t.sheet||!t.sheet.mon)return;monPatch(t,m=>{if(o.rech)(m.rech=m.rech||{})[o.name]=0;if(o.perDay)(m.uses=m.uses||{})[o.name]=((m.uses||{})[o.name]||0)+1})}
function monTurnStart(t){
  const mon=t.sheet&&t.sheet.mon;if(!mon)return;let changed=false;const log=[];const m=JSON.parse(JSON.stringify(mon));
  monLines(m.actions.concat(m.bonusActions||[])).forEach(a=>{const p=parseMonAct(a);if(p.rech&&m.rech&&m.rech[p.name]===0){const r=rnd(6);if(r>=p.rech){m.rech[p.name]=1;changed=true;log.push(tr('rechargedLog',t.name,p.name,r))}else log.push(tr('rechargeFail',t.name,p.name,r))}});
  if(m.leg){m.leg=0;changed=true}
  if(changed||log.length)send({k:'sp',id:t.id,p:{mon:m}});log.forEach(x=>send({k:'sys',text:x}));
}
function legMax(mon){const l=(mon.legendary||[])[0];const m=l&&/Uses:\s*(\d+)/i.exec(l);return m?+m[1]:3}
function monLegendary(t){
  const mon=t.sheet.mon;if(!mon||!(mon.legendary||[]).length)return[];
  return monLines(mon.legendary).filter(x=>!/^Legendary Action Uses/i.test(x)).map(x=>parseMonAct(x));
}
function legUse(t,p){
  const mon=t.sheet.mon,cost=p.cost||1,left=legMax(mon)-(mon.leg||0);
  if(left<cost&&!confirm(tr('legNone',t.name)))return;
  monPatch(t,m=>{m.leg=(m.leg||0)+cost});send({k:'sys',text:tr('legLog',t.name,p.name,cost,Math.max(0,left-cost))});
  if(p.kind==='atk'||p.kind==='save')startStrike(t,p);
}
function listPick(title,items){
  let p=$('#tkPick');if(p)p.remove();p=document.createElement('div');p.id='tkPick';
  p.innerHTML=`<div class="fpHead"><b>${esc(title)}</b><button id="tpX">×</button></div><div class="tpList"></div>`;document.body.append(p);p.querySelector('#tpX').onclick=()=>p.remove();
  items.forEach(it=>{const b=document.createElement('button');b.innerHTML=`<b>${esc(it.label)}</b> <small>${esc(it.sub||'')}</small>`;b.onclick=()=>{p.remove();it.fn()};p.querySelector('.tpList').append(b)});
}
function monHud(h){
  let b=$('#hudLeg');if(!b){b=document.createElement('button');b.id='hudLeg';h.insertBefore(b,$('#hudEdit'))}
  const mon=selected&&selected.sheet&&selected.sheet.mon,leg=mon?monLegendary(selected):[];
  b.hidden=!leg.length||!isHost;if(!b.hidden){b.textContent=`👑 ${tr('legendary')} (${legMax(mon)-(mon.leg||0)}/${legMax(mon)})`;
    b.onclick=()=>listPick(tr('legendary'),leg.map(p=>({label:p.name+(p.cost>1?` (${p.cost})`:''),sub:(p.body||'').slice(0,70),fn:()=>legUse(selected,p)})))}
}
/* panel statystyk w arkuszu żetonu-potwora */
const _smView1=smView;
smView=function(){
  _smView1();
  try{const t=smTok();if(t&&t.sheet&&t.sheet.mon)monSheet(t)}catch(e){console.error('mon sheet',e)}
};
function monSheet(t){
  const E=wzEl,mon=t.sheet.mon;
  Q('#smSub').textContent=[mon.size,mon.type,mon.alignment].filter(Boolean).join(', ')+(mon.cr?` · CR ${mon.cr}`:'');
  ['#pgLvl'].forEach(s=>{const e=Q(s);if(e)e.hidden=true});
  const ac=Q('#pgActions');ac.innerHTML='';
  const kv=(k,v)=>v?E('div',{className:'smd',innerHTML:`<b>${esc(k)}</b> ${esc(v)}`}):null;
  const info=E('div',{className:'monInfo'});
  [kv('AC',String(mon.ac)),kv('HP',`${mon.hp}${mon.hitDice?' ('+mon.hitDice+')':''}`),kv(tr('speed'),mon.speed),kv(tr('senses'),mon.senses),kv(tr('languages'),mon.languages),
   kv(tr('resistances'),(mon.resist||[]).map(dmgName).join(', ')),kv(tr('vulnerabilities'),(mon.vulnerable||[]).map(dmgName).join(', ')),kv(tr('immunities'),(mon.immune||[]).map(dmgName).join(', ')),kv(tr('condImm'),(mon.conditionImmunities||[]).join(', '))].filter(Boolean).forEach(x=>info.append(x));
  ac.append(info);
  /* cechy potwora jako rzuty */
  if(mon.stats){const row=E('div',{className:'pgChips'});ABIL_KEYS.forEach(k=>{const v=mon.stats[k]||10,m=abMod(v),b=pgBtn(`${ABIL_PL[k]} ${tr('check')}`,`${ABIL_PL[k]} ${v} (${sg(m)})`,d20(m),{kind:'check',ab:k});row.append(b)});ac.append(row)}
  const legN=legMax(mon);
  const entry=(line,section)=>{
    const p=parseMonAct(line),box=E('div',{className:'monAct'});
    const head=E('div',{className:'monHead'},E('b',{textContent:p.name}));
    if(p.rech){const spent=mon.rech&&mon.rech[p.name]===0,b=E('button',{className:'fxChip',textContent:`⚡ ${p.rech}+ ${spent?'✗':'✓'}`,title:tr('rechargeHint')});
      b.onclick=()=>monPatch(t,m=>{(m.rech=m.rech||{})[p.name]=spent?1:0});head.append(b)}
    if(p.perDay){const used=(mon.uses||{})[p.name]||0;for(let i=0;i<p.perDay;i++){const sp=i<used,b=E('button',{className:'pgMmB'+(sp?'':' on'),textContent:sp?'○':'●',title:tr('pipHint')});
      b.onclick=()=>monPatch(t,m=>{(m.uses=m.uses||{})[p.name]=Math.max(0,Math.min(p.perDay,used+(sp?-1:1)))});head.append(b)}}
    if(p.cost>1)head.append(E('small',{textContent:`(${p.cost})`}));
    box.append(head);
    if(p.kind==='atk'){const row=E('div',{className:'monRoll'});
      row.append(pgBtn(p.name,sg(p.hit),d20(p.hit),{kind:'atk'}));
      p.parts.forEach(x=>{const expr=x.n?`${x.n}d${x.s}${x.f?sg(x.f):''}`:String(x.f);row.append(/d/.test(expr)?pgBtn(`${p.name} (${dmgName(x.type)})`,`${expr} ${dmgName(x.type)}`,expr):E('span',{className:'smd',textContent:`${expr} ${dmgName(x.type)}`}))});
      row.append(E('small',{className:'smd',textContent:p.melee?`${tr('reach')} ${p.reach} ft`:(p.range?`${tr('range')} ${p.range[0]}/${p.range[1]} ft`:'')}));
      box.append(row)}
    else if(p.kind==='save'){const row=E('div',{className:'monRoll'});row.append(E('span',{className:'chip'},E('small',{textContent:tr('save')}),E('b',{textContent:`${ABIL_PL[p.ab]} DC ${p.dc}`})));
      p.parts.forEach(x=>{const expr=`${x.n}d${x.s}${x.f?sg(x.f):''}`;row.append(pgBtn(`${p.name} (${dmgName(x.type)})`,`${expr} ${dmgName(x.type)}`,expr))});
      row.append(E('small',{className:'smd',textContent:(p.half?tr('halfOnSave'):'')+(p.area?` · ${p.area} ft ${p.areaShape}`:'')}));box.append(row)}
    if(p.kind==='atk'||p.kind==='save'){const sb=E('button',{className:'fxAdd',textContent:'⚔ '+tr('attackOnMap')});sb.onclick=()=>strikeMenu&&startStrike(t,p);box.lastChild.append(sb)}
    if(section==='legendary'&&p.cost!=null||section==='legendary'&&!/^Legendary Action Uses/i.test(line)){const ub=E('button',{className:'fxAdd',textContent:'👑 '+tr('legUse')});ub.onclick=()=>legUse(t,p);box.append(ub)}
    box.append(E('div',{className:'smd monTxt',textContent:p.body||p.raw}));
    return box;
  };
  const sec=(title,list,key)=>{if(!list||!list.length)return;const c=E('section',{className:'pgCard'},E('h3',{textContent:title}));
    if(key==='legendary'){const used=mon.leg||0,row=E('div',{className:'pips'});row.append(E('b',{textContent:tr('legUses'),style:'width:auto;margin-right:6px'}));
      for(let i=0;i<legN;i++){const sp=i<used,b=E('button',{textContent:sp?'○':'●',className:sp?'used':'',title:tr('pipHint')});b.onclick=()=>monPatch(t,m=>{m.leg=Math.max(0,Math.min(legN,used+(sp?-1:1)))});row.append(b)}c.append(row)}
    monLines(list).filter(x=>!(key==='legendary'&&/^Legendary Action Uses/i.test(x))).forEach(l=>c.append(entry(l,key)));ac.append(c)};
  sec(tr('actionsH'),mon.actions,'actions');sec(tr('bonusH'),mon.bonusActions,'bonus');sec(tr('reactionsH'),mon.reactions,'reactions');sec(tr('legendaryH'),mon.legendary,'legendary');
  const fe=Q('#pgFeat');fe.innerHTML='';sec2(fe,tr('traitsH'),mon.traits,E,t,mon);
  if(mon.desc)fe.append(E('section',{className:'pgCard'},E('h3',{textContent:tr('descH')}),E('div',{className:'smd',textContent:mon.desc})));
  pgTab('actions');
}
function sec2(host,title,list,E,t,mon){
  if(!list||!list.length)return;const c=E('section',{className:'pgCard'},E('h3',{textContent:title}));
  monLines(list).forEach(l=>{const p=parseMonAct(l),box=E('div',{className:'monAct'}),head=E('div',{className:'monHead'},E('b',{textContent:p.name}));
    if(p.perDay){const used=(mon.uses||{})[p.name]||0;for(let i=0;i<p.perDay;i++){const sp=i<used,b=E('button',{className:'pgMmB'+(sp?'':' on'),textContent:sp?'○':'●'});b.onclick=()=>monPatch(t,m=>{(m.uses=m.uses||{})[p.name]=Math.max(0,Math.min(p.perDay,used+(sp?-1:1)))});head.append(b)}}
    box.append(head,E('div',{className:'smd monTxt',textContent:p.body||p.raw}));c.append(box)});
  host.append(c);
}
addI18n({rechargeHint:'Click to toggle: ready / spent. Recharge is rolled at the start of its turn.',rechargedLog:'{0}: {1} recharges! (d6 = {2})',rechargeFail:'{0}: {1} does not recharge (d6 = {2}).',legendary:'Legendary',legUse:'Use (spend)',legUses:'Legendary Actions',legNone:'{0} has no Legendary Actions left. Use anyway?',legLog:'{0} uses {1} (cost {2}; {3} left).',halfOnSave:'half on success',reach:'Reach',descH:'Description'},
 {rechargeHint:'Kliknij, aby przełączyć: gotowy / zużyty. Doładowanie rzuca się na początku tury potwora.',rechargedLog:'{0}: {1} się doładowuje! (k6 = {2})',rechargeFail:'{0}: {1} się nie doładowuje (k6 = {2}).',legendary:'Legendarne',legUse:'Użyj (zużyj)',legUses:'Akcje legendarne',legNone:'{0} nie ma już akcji legendarnych. Użyć mimo to?',legLog:'{0} używa {1} (koszt {2}; zostało {3}).',halfOnSave:'połowa po udanym rzucie',reach:'Zasięg',descH:'Opis'});
