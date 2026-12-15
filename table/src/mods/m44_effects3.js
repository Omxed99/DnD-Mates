/* ================= m44: klocki onHit, dmgReduce, immune, drop0 ================= */
const _ce44=cleanEffects;
cleanEffects=function(arr){const base=_ce44(arr);const extra=(Array.isArray(arr)?arr:[]).slice(0,30).map(e=>{if(!e||typeof e!=='object')return null;const t=String(e.type||'');
  const dmgs=v=>(Array.isArray(v)?v:[v]).filter(d=>DMG_TYPES.some(x=>x[0]===d));const val=v=>v==='prof'||/^ab:(str|dex|con|int|wis|cha)$/.test(String(v))?String(v):Number.isFinite(+v)?+v:0;
  if(t==='immune')return{type:t,dmg:dmgs(e.dmg)};
  if(t==='dmgReduce')return{type:t,value:val(e.value),dmg:dmgs(e.dmg),armor:['light','medium','heavy'].includes(e.armor)?e.armor:null,attacksOnly:e.attacksOnly!==false};
  if(t==='onHit')return{type:t,name:String(e.name||'').slice(0,60),dice:/^\d*d\d+$/.test(e.dice||'')?e.dice:'',dmgType:e.dmgType==='weapon'?'weapon':dmgs(e.dmgType)[0]||'',bonus:val(e.bonus||0),
    when:['melee','ranged','weapon','any','thrown'].includes(e.when)?e.when:'any',reqDmg:dmgs(e.reqDmg)[0]||null,needBloodied:!!e.needBloodied,heal:!!e.heal,
    targetFx:e.targetFx&&typeof e.targetFx==='object'?{n:String(e.targetFx.n||e.name||'').slice(0,60),spd:+e.targetFx.spd||0,dAdv:!!e.targetFx.dAdv,atkDis:!!e.targetFx.atkDis}:null,cost:typeof e.cost==='string'?e.cost.slice(0,40):null};
  if(t==='trigger'&&e.on==='drop0')return{type:t,on:'drop0',healHalf:!!e.healHalf,cost:typeof e.cost==='string'?e.cost.slice(0,40):null,name:String(e.name||'').slice(0,60)};
  if(t==='bonus'&&e.stat==='ac'&&e.armor)return{type:t,stat:'ac',value:val(e.value),armor:['light','medium','heavy','none'].includes(e.armor)?e.armor:null,dexMin:+e.dexMin||0,abs:null,when:null,cond:1};
  if(t==='bonus'&&e.stat==='dmg'&&e.when==='thrown')return{type:t,stat:'dmgThrown',value:val(e.value),abs:null,when:null};
  return null}).filter(Boolean);
  /* warunkowe KP nie może dublować się z bazowym klockiem bonus:ac */
  const condAc=extra.filter(x=>x.cond);return base.filter(b=>!(b.type==='bonus'&&b.stat==='ac'&&condAc.length)).concat(extra)};
/* odporność całkowita */
const _ra44=resistAdjust;resistAdjust=function(sheet,type,amount){const i=sheet&&sheet.info;if(i&&fxList(i,'immune').some(e=>e.dmg.includes(type)))return 0;return _ra44(sheet,type,amount)};
/* KP zależne od zbroi */
const _aa44=autoAc;autoAc=function(info){const r=_aa44(info);if(!r)return r;fxList(info,'bonus').filter(e=>e.stat==='ac'&&e.cond).forEach(e=>{const w=wornArmor(info);const cat=w?w.cat:'none';if(e.armor&&e.armor!==cat)return;if(e.dexMin&&((info.abilities||{}).dex||10)<e.dexMin)return;r.ac+=fxVal(info,e.value)});return r};
/* obrażenia broni rzucanej */
const _pso44=pcStrikeOpts;pcStrikeOpts=function(t){const o=_pso44(t),i=infoOf(t);if(!i)return o;const b=fxList(i,'bonus').filter(e=>e.stat==='dmgThrown');if(!b.length)return o;
  o.forEach(x=>{if(x.w&&!x.melee&&(x.w.props||[]).includes('thrown')&&x.parts&&x.parts[0])b.forEach(e=>x.parts[0].f=(x.parts[0].f||0)+fxVal(i,e.value))});return o};
/* zmniejszenie obrażeń (np. Heavy Armor Master) – deterministycznie u wszystkich */
const _ap44=apply;apply=function(a){
  if(a&&a.k==='atk'&&a.res)a.res.forEach(x=>{if(x.t!=='a'||!(x.out==='hit'||x.out==='crit')||x.dr44!=null)return;const g=tokById(x.id),i=infoOf(g);if(!i)return;
    let red=0;fxList(i,'dmgReduce').forEach(e=>{if(e.armor){const w=wornArmor(i);if(!w||w.cat!==e.armor)return}red+=fxVal(i,e.value)});if(!red){x.dr44=0;return}
    const types=new Set(fxList(i,'dmgReduce').flatMap(e=>e.dmg));let left=red,cut=0;x.parts=(x.parts||[]).map(p=>{if(!types.has(p[1])||left<=0)return p;const c=Math.min(left,p[0]);left-=c;cut+=c;return[p[0]-c,p[1]]});
    x.dr44=cut;if(cut){a.total=Math.max(0,(a.total||0)-cut);x.bt=(x.bt||'')+` −${cut}`}});
  return _ap44(a)};
/* spadek do 0 PW → 1 PW (np. Boon of Recovery: Last Stand) */
const _dd44=dealDmg;dealDmg=function(t,amt,type,o){const s=t&&t.sheet,old=s?s.hp:0;const real=_dd44(t,amt,type,o);
  if(isHost&&s&&old>0&&s.hp===0&&isPc(t)&&s.info&&rm('feat')!=='off'){const tg=fxList(s.info,'trigger').find(e=>e.on==='drop0'&&(!e.cost||resIdLeft(t,'fe_'+e.cost)>0));
    if(tg){const go=()=>{if(t.sheet.hp!==0)return;if(tg.cost)resIdSpend(t,'fe_'+tg.cost);const hp=tg.healHalf?Math.max(1,Math.floor(t.sheet.maxHp/2)):1;
        send({k:'sp',id:t.id,p:{hp,death:null,dead:false,fx:fxOf(t).filter(f=>!f.dy&&f.c!=='unconscious')}});send({k:'sys',text:tr('d0Log',t.name,tg.name||tg.feat.name,hp)})};
      if(rm('feat')==='auto')setTimeout(go,50);else setTimeout(()=>chAsk(null,t,{title:'✨ '+tr('relT',t.name),body:tr('d0Q',tg.name||tg.feat.name),btns:[['d0','✨ '+(tg.name||tg.feat.name)]]},u=>{if(u==='d0')go()}),50)}}
  return real};
/* dodatkowe obrażenia przy trafieniu (raz na turę) – pole wyboru w panelu ataku */
function onHitList(t,o){const i=infoOf(t);if(!i||!K)return[];return fxList(i,'onHit').filter(e=>{const used=t.sheet.econ&&t.sheet.econ['oh_'+e.feat.id+e.idx];if(used)return false;if(e.cost&&resIdLeft(t,'fe_'+e.cost)<=0)return false;
  if(e.when==='melee'&&!o.melee)return false;if(e.when==='ranged'&&o.melee)return false;if(e.when==='weapon'&&!o.w&&!o.unarmed)return false;if(e.when==='thrown'&&!(o.w&&(o.w.props||[]).includes('thrown')))return false;
  if(e.reqDmg&&!(o.parts||[]).some(p=>p.type===e.reqDmg))return false;if(e.needBloodied&&!(t.sheet.hp<=t.sheet.maxHp/2))return false;return true})}
const _str44=stRender;stRender=function(){_str44.apply(this,arguments);try{const p=$('#stPanel');if(!K||!p||p.hidden||K.opt.kind!=='atk')return;const t=K.att;const L=onHitList(t,K.opt);if(!L.length)return;
  let opts=p.querySelector('.stOpts');if(!opts){opts=hE('div',{className:'stOpts'});p.insertBefore(opts,p.querySelector('.stBtns'))}K.oh=K.oh||{};
  L.forEach(e=>{const k=e.feat.id+e.idx,l=hE('label',{title:e.feat.name});const c=hE('input',{type:'checkbox'});c.checked=!!K.oh[k];c.onchange=()=>K.oh[k]=c.checked;
    const what=[e.dice?`+${e.dice}${e.bonus?sg(fxVal(infoOf(t),e.bonus)):''}${e.dmgType&&e.dmgType!=='weapon'?' '+dmgName(e.dmgType):''}`:'',e.targetFx?e.targetFx.n:''].filter(Boolean).join(' · ');
    l.append(c,document.createTextNode(` ✨ ${e.name||e.feat.name}${what?' ('+what+')':''}`));opts.append(l)})}catch(e){console.error(e)}};
const _sep44=stExtraParts;stExtraParts=function(g){const ex=_sep44(g);try{const t=K.att,i=infoOf(t);if(!K.oh||!i)return ex;onHitList(t,K.opt).forEach(e=>{if(!K.oh[e.feat.id+e.idx]||(!e.dice&&!e.bonus))return;const p=e.dice?parseDmgExpr(e.dice):{n:0,s:4,f:0};
  ex.push({n:p.n,s:p.s,f:(p.f||0)+fxVal(i,e.bonus),type:e.dmgType==='weapon'||!e.dmgType?(K.opt.parts[0]||{}).type:e.dmgType})})}catch(e){}return ex};
const _ah44=afterHit;afterHit=function(t,g,o,abm){const sel=K&&K.oh?Object.assign({},K.oh):null;const L=sel?onHitList(t,o):[];_ah44(t,g,o,abm);if(!sel)return;
  L.forEach(e=>{const k=e.feat.id+e.idx;if(!sel[k])return;if(S.combat&&S.combat.started)setTimeout(()=>econSet(t,{['oh_'+k]:1}),30);if(e.cost)resIdSpend(t,'fe_'+e.cost);
    if(e.targetFx)setTimeout(()=>addFx(g.id,{c:'custom',n:e.targetFx.n,spd:e.targetFx.spd||undefined,dAdv:e.targetFx.dAdv||undefined,u:'srcStart',src:t.id}),80);
    if(e.heal&&e.dice){const p=parseDmgExpr(e.dice);let n=(p.f||0)+fxVal(infoOf(t),e.bonus);for(let q=0;q<p.n;q++)n+=rnd(p.s);setTimeout(()=>healTok(t,n,e.name||e.feat.name),120)}
    send({k:'sys',text:tr('ohLog',t.name,e.name||e.feat.name,g.name)})});if(K)K.oh={}};

/*5E{*/
/* --- import zewnętrznego JSON: kolejne zdania (na tekście bez znaczników) --- */
const _cv44=conv5eFeat;
conv5eFeat=function(f){const out=_cv44(f);const E=out.effects;const txt=strip5e(JSON.stringify(f.entries||[]));let m;
  const has=(type,stat)=>E.some(e=>e.type===type&&(!stat||e.stat===stat));
  /* poprawione (bez znaczników) wersje wcześniejszych wzorców */
  if(!has('bonus','speed')&&(m=/Your Speed increases by (\d+) feet/i.exec(txt)))E.push({type:'bonus',stat:'speed',value:+m[1]});
  if(!has('bonus','hpPerLevel')&&!has('bonus','hpFlat')){if((m=/Hit Points? maximum increases by an amount equal to (twice|three times)? ?your (?:character )?level/i.exec(txt)))E.push({type:'bonus',stat:'hpPerLevel',value:m[1]==='twice'?2:m[1]?3:1});else if((m=/Hit Points? maximum increases by (\d+)/i.exec(txt)))E.push({type:'bonus',stat:'hpFlat',value:+m[1]})}
  if(!has('bonus','init')&&/add your Proficiency(?: Bonus)? to (?:the|your) Initiative|bonus to (?:your )?Initiative (?:rolls )?equal to your Proficiency/i.test(txt))E.push({type:'bonus',stat:'init',value:'prof'});
  /* odporność całkowita z pola immune zamiast odporności */
  (f.immune||[]).forEach(r=>{if(typeof r==='string'){const k=E.findIndex(e=>e.type==='resist'&&e.dmg&&e.dmg.length===1&&e.dmg[0]===r);if(k>=0)E.splice(k,1);E.push({type:'immune',dmg:[r]})}});
  if((m=/You have Immunity to (\w+) damage/i.exec(txt))&&!E.some(e=>e.type==='immune'))E.push({type:'immune',dmg:[m[1].toLowerCase()]});
  /* Heavy Armor Master i podobne */
  if((m=/wearing (Heavy|Medium|Light) armor, any Bludgeoning, Piercing, and Slashing damage dealt to you by that attack is reduced by an amount equal to your Proficiency/i.exec(txt)))E.push({type:'dmgReduce',value:'prof',dmg:['bludgeoning','piercing','slashing'],armor:m[1].toLowerCase()});
  if(/wearing Medium armor, you can add 3, rather than 2/i.test(txt))E.push({type:'bonus',stat:'ac',value:1,armor:'medium',dexMin:16});
  if((m=/ranged attack roll using a weapon that has the (?:T|Thrown) property, you gain a \+(\d) bonus to the damage roll/i.exec(txt)))E.push({type:'bonus',stat:'dmg',when:'thrown',value:+m[1]});
  /* spadek do 0 PW */
  if(/When you would be reduced to 0 Hit Points, you can drop to 1 Hit Points? instead and regain a number of Hit Points equal to half your Hit Points maximum/i.test(txt)){const rid=out.id+'-d0';E.push({type:'resource',id:rid,name:out.name,uses:1,rest:'long'});E.push({type:'trigger',on:'drop0',healHalf:true,cost:rid,name:(/"([^".]+)\. When you would be reduced to 0/.exec(txt)||[])[1]||out.name})}
  else if(/(?:drop|reduced) to 0 Hit Points but (?:aren't|are not) killed outright, you can (?:instead )?drop to 1 Hit Points?/i.test(txt)){const rid=out.id+'-d0';E.push({type:'resource',id:rid,name:out.name,uses:1,rest:'long'});E.push({type:'trigger',on:'drop0',cost:rid,name:out.name})}
  /* ponowny rzut obronny bez podanej cechy */
  if(!E.some(e=>e.type==='trigger'&&e.on==='failSave')&&/When you fail a saving throw, you can reroll it/i.test(txt))E.push({type:'trigger',on:'failSave',abs:'all',do:'reroll',name:out.name});
  /* raz na turę: dodatkowe obrażenia */
  if((m=/Once per turn,? when you (hit|damage) a creature[^.]*?, you can (?:also )?deal (?:an )?extra (\d*d\d+)(?: plus your Proficiency(?: Bonus)?)? (\w+) damage/i.exec(txt))){
    const ent=(function find(a){for(const x of a||[]){if(x&&typeof x==='object'&&x.name&&/Once per turn/i.test(strip5e(JSON.stringify(x.entries||[]))))return x;if(x&&x.entries){const r=find(x.entries);if(r)return r}}return null})(f.entries);
    E.push({type:'onHit',dice:m[2],bonus:/plus your Proficiency/i.test(m[0])?'prof':0,dmgType:m[3].toLowerCase(),when:/weapon/i.test(m[0])?'weapon':'any',name:ent?strip5e(ent.name):out.name})}
  if((m=/Once per turn,? when you damage a creature[^.]*?, you can also deal (\w+) damage to it\. The \w+ damage equals (\d*d\d+) \+ your proficiency bonus/i.exec(txt)))E.push({type:'onHit',dice:m[2],bonus:'prof',dmgType:m[1].toLowerCase(),when:'any',heal:/regain a number of hit points equal/i.test(txt),name:out.name});
  if(/Once per turn when you hit a creature with an attack that deals Slashing damage, you can reduce the Speed of that creature by 10 feet/i.test(txt))E.push({type:'onHit',reqDmg:'slashing',when:'any',targetFx:{n:'−10 ft Speed',spd:-10},name:'Hamstring'});
  if(/move at least 10 feet in a straight line toward a target immediately before hitting it with a melee attack roll/i.test(txt))E.push({type:'onHit',dice:'1d8',dmgType:'weapon',when:'melee',name:'Charge Attack'});
  if((m=/Once per turn, when you make an attack roll while Bloodied, you can deal extra damage to the target equal to your Proficiency/i.exec(txt)))E.push({type:'onHit',dice:'',bonus:'prof',dmgType:'weapon',needBloodied:true,when:'any',name:'Power from Pain'});
  return out};
/*}5E*/
addI18n({d0Q:'Use {0} and stay up instead of dropping to 0 HP?',d0Log:'✨ {0}: {1} — stays at {2} HP!',ohLog:'✨ {0}: {1} on {2}.'},
 {d0Q:'Użyć {0} i nie spaść do 0 PW?',d0Log:'✨ {0}: {1} — zostaje z {2} PW!',ohLog:'✨ {0}: {1} na {2}.'});
