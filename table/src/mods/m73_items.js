
/* ================= m73: przedmioty — dodatkowe obrażenia broni, ładunki odczytane z opisu ================= */
const itCat=it=>it&&((CAT.items||[]).find(x=>x.id===it.ref)||(typeof MAGIC_ITEMS!=='undefined'&&MAGIC_ITEMS.find(x=>x.id===it.ref)))||null;
const itTxt=it=>{const c=itCat(it);return[it&&it.desc,c&&c.desc,c&&c.text,c&&c.fluff].filter(x=>typeof x==='string').join(' ').replace(/\s+/g,' ')};
const DT_RE='acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder';
const CT_RE='undead|fiends?|dragons?|giants?|celestials?|aberrations?|constructs?|elementals?|fey|monstrosit(?:y|ies)|oozes?|plants?|beasts?|humanoids?|shapechangers?';
/* znane bronie (opisy w katalogu bywają skrótowe) */
const WX={'flame-tongue':{d:'2d6',t:'fire',tog:1},'frost-brand':{d:'1d6',t:'cold'},'holy-avenger':{d:'2d10',t:'radiant',vs:/fiend|undead/i},'dragon-slayer':{d:'3d6',vs:/dragon/i},
  'giant-slayer':{d:'2d6',vs:/giant/i},'mace-of-disruption':{d:'2d6',t:'radiant',vs:/fiend|undead/i},'sun-blade':{d:'1d8',t:'radiant',vs:/undead/i},'dagger-of-venom':{d:'2d10',t:'poison',tog:1},'dwarven-thrower':{d:'1d8',vs:/giant/i,thrown:1}};
const WX_RX=[[/flame tongue/i,'flame-tongue'],[/frost brand/i,'frost-brand'],[/holy avenger/i,'holy-avenger'],[/dragon slayer/i,'dragon-slayer'],[/giant slayer/i,'giant-slayer'],[/mace of disruption/i,'mace-of-disruption'],[/sun blade/i,'sun-blade'],[/dagger of venom/i,'dagger-of-venom'],[/dwarven thrower/i,'dwarven-thrower']];
function wxOf(w){if(!w)return null;if(w.wx)return w.wx;let k=WX[w.ref]?w.ref:(WX_RX.find(([r])=>r.test(w.name||''))||[])[1];if(k)return WX[k];
  const tx=itTxt(w),m=new RegExp(`(?:extra|additional|an extra)\\s+(\\d+d\\d+)\\s+(?:(${DT_RE})\\s+)?damage([^.]{0,90})`,'i').exec(tx);if(!m||/add manually/i.test(m[3]||'')&&!m[1])return null;
  const vs=new RegExp(`(?:to|against|if (?:the target|it) is)\\s+(?:an?\\s+|any\\s+)?((?:${CT_RE})(?:\\s*(?:,|or|and)\\s*(?:an?\\s+)?(?:${CT_RE}))*)`,'i').exec(m[3]||'');
  return{d:m[1],t:m[2]?m[2].toLowerCase():null,vs:vs?new RegExp(vs[1].replace(/\s*(?:,|or|and)\s*(?:an?\s+)?/gi,'|').replace(/ies\b/g,'y').replace(/s\b/g,''),'i'):null,tog:/bonus action|command word|speak|ignite|activate/i.test(tx.slice(Math.max(0,m.index-160),m.index))?1:0}}
const monType=g=>String(g&&g.sheet&&(g.sheet.mon?(g.sheet.mon.type||''):'humanoid')||'');
function wxFor(o,g){const w=o&&o.w,x=wxOf(w);if(!x||!w.equipped&&w.equipped!==undefined)return null;if(x.thrown&&o.melee)return null;
  if(x.vs&&g&&!x.vs.test(monType(g)))return null;if(x.vs&&!g)return null;return x}
{const _sr=stRender;stRender=function(){_sr.apply(this,arguments);try{const p=$('#stPanel');if(!K||!p||p.hidden||K.opt.kind!=='atk'||!K.opt.w)return;const g=tokById(K.tg[0]),x=wxFor(K.opt,g);if(!x)return;
  let opts=p.querySelector('.stOpts');if(!opts){opts=hE('div',{className:'stOpts'});p.insertBefore(opts,p.querySelector('.stBtns'))}
  const lab=`🗡 ${K.opt.w.name}: +${x.d} ${x.t?dmgName(x.t):''}${x.vs?' ('+tr('wxVs')+')':''}`;
  if(x.tog){if(K.wxOn==null)K.wxOn=!!K.opt.w.lit;const l=hE('label',{title:tr('wxTogT')});const c=hE('input',{type:'checkbox'});c.checked=K.wxOn;c.onchange=()=>{K.wxOn=c.checked;const t=K.att,i=t&&t.sheet.info,it=i&&(i.items||[]).find(z=>z.uid===K.opt.w.uid);if(it){it.lit=c.checked?1:0;send({k:'sp',id:t.id,p:{info:i}})}};l.append(c,document.createTextNode(' '+lab));opts.append(l)}
  else opts.append(hE('small',{textContent:'✨ '+lab}))}catch(e){console.error(e)}}}
{const _se=stExtraParts;stExtraParts=function(g){const ex=_se(g);try{const o=K.opt,x=o.kind==='atk'&&wxFor(o,g);if(x&&(!x.tog||K.wxOn)){const d=parseDmgExpr(x.d);if(d)ex.push({n:d.n,s:d.s,f:d.f||0,type:x.t||(o.parts[0]||{}).type||'slashing'})}}catch(e){console.error(e)}return ex}}

/* ---------- ładunki z opisu (dla przedmiotów spoza wbudowanej listy) ---------- */
function spByName(n){n=String(n||'').trim().toLowerCase().replace(/’/g,"'");return(CAT.spells||[]).find(s=>s.name.toLowerCase().replace(/’/g,"'")===n)||null}
function chParse(it){const tx=itTxt(it);if(!tx)return null;const mx=/(?:has|with|holds|contains|starts with)\s+(\d+)\s+charges/i.exec(tx)||/\b(\d+)\s+charges\b/i.exec(tx);if(!mx)return null;
  const rg=/regains?\s+(\d+d\d+(?:\s*\+\s*\d+)?|\d+|all)\s+(?:expended\s+)?charges?/i.exec(tx);
  const spells=[],seen={};const add=(nm,cost,per)=>{const sp=spByName(nm);if(sp&&!seen[sp.id]){seen[sp.id]=1;spells.push({id:sp.id,cost:Math.max(1,+cost||1),per:!!per})}};
  let m;const r1=/([A-Z][A-Za-z’' \/-]{2,40}?)\s*\((\d+)\s+charges?(\s+per spell level)?[^)]*\)/g;while((m=r1.exec(tx)))add(m[1].replace(/^.*\b(?:cast|spells?:?|following)\s+/i,''),m[2],m[3]);
  const r2=/expend\s+(\d+)\s+(?:of its\s+)?charges?\s+to\s+cast\s+(?:the\s+)?([A-Z][A-Za-z’' \/-]{2,40}?)\s+spell/gi;while((m=r2.exec(tx)))add(m[2],m[1]);
  const r3=/expend\s+(\d+)\s+charges?[^.]{0,40}?\s+to\s+cast\s+(?:the\s+)?([A-Z][A-Za-z’' \/-]{2,40}?)\s+(?:spell|from)/gi;while((m=r3.exec(tx)))add(m[2],m[1]);
  const dc=/save DC\s+(\d+)/i.exec(tx);
  return{max:+mx[1],regain:rg?(/all/i.test(rg[1])?'all':rg[1].replace(/\s+/g,'')):null,spells,dc:dc?+dc[1]:null}}
{const _co=chargeOf;chargeOf=function(it){const r=_co(it);if(r||!it)return r;const p=chParse(it);if(!p||!p.max)return null;
  return{max:it.chMax||p.max,cur:it.ch==null?(it.chMax||p.max):it.ch,c:{regain:p.regain==='all'?String(p.max):p.regain,spells:p.spells,dc:p.dc,parsed:1}}}}
function pkCast(t,it,s,fromSheet){const ch=chargeOf(it),def=getSpell(s.id);if(!ch||!def)return;let cost=s.cost,lvl=def.level;
  if(s.per&&def.level>0){const q=prompt(tr('pkLvlQ',def.name,ch.cur),String(def.level));if(q===null)return;lvl=Math.max(def.level,Math.min(9,+q||def.level));cost=s.cost*lvl}
  if(!useCharges(t,it,cost))return;if(fromSheet)smCommit();else send({k:'sp',id:t.id,p:{info:t.sheet.info}});
  selectToken(t);activateSpell(def);setTimeout(()=>{try{const sl=$('#cbSlot');if(sl&&[...sl.options].some(o=>o.value==='f')){sl.value='f';sl.dispatchEvent(new Event('change'))}castSlot=lvl;if(ch.c.dc&&$('#cbDc'))$('#cbDc').value=ch.c.dc;renderCast()}catch(e){}},120);
  send({k:'sys',text:tr('wandLog',t.name,it.name,cost,it.ch)})}
{const _ri=renderItems;renderItems=function(){_ri.apply(this,arguments);try{const t=smTok(),info=smInfo;if(!t||!info)return;QA('.pgItem').forEach((det,idx)=>{const it=info.items[idx];if(!it)return;const ch=chargeOf(it);if(!ch||!ch.c.parsed||!(ch.c.spells||[]).length)return;
  const row=det.querySelector('.pgCharge');if(!row)return;ch.c.spells.forEach(s=>{const sp=getSpell(s.id);const b=wzEl('button',{className:'pgUse',textContent:`✨ ${sp?sp.name:s.id} (${s.cost}${s.per?'/'+tr('pkLvl'):''})`});b.onclick=e=>{e.preventDefault();pkCast(smTok(),it,s,true)};row.append(b)})})}catch(e){console.error(e)}}}
addI18n({wxVs:'vs this creature type',wxTogT:'The effect must be activated (e.g. Bonus Action to ignite the blade). The choice is remembered on the item.',pkLvlQ:'{0}: spell level to cast (charges left: {1}):',pkLvl:'lvl'},
 {wxVs:'na ten typ istoty',wxTogT:'Efekt trzeba włączyć (np. akcja dodatkowa, by rozpalić ostrze). Wybór zapamiętuje się w przedmiocie.',pkLvlQ:'{0}: poziom czaru (zostało ładunków: {1}):',pkLvl:'poz.'});
