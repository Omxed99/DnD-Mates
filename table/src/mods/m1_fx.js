/* ================= STANY, EFEKTY CZASOWE, ŚMIERĆ, KONCENTRACJA ================= */
function addI18n(en,pl){Object.assign(D.en,en);Object.assign(D.pl,pl||{})}
const tokById=id=>S.tokens.find(t=>t.id===id);
const isPc=t=>!!(t&&t.sheet&&t.sheet.info&&(t.sheet.info.classes||[]).length);
const canCtl=t=>!!t&&(isHost||t.owner===me);
const CONDS={
  blinded:['🕶️','Blinded','You can’t see. Your attack rolls have Disadvantage; attack rolls against you have Advantage.'],
  charmed:['💕','Charmed','You can’t attack the charmer or target them with harmful effects; the charmer has Advantage on social checks against you.'],
  deafened:['🔇','Deafened','You can’t hear and automatically fail checks that rely on hearing.'],
  exhaustion:['😮‍💨','Exhaustion','Each level: d20 Tests −2 and Speed −5 ft. At level 6 you die.'],
  frightened:['😱','Frightened','Disadvantage on ability checks and attack rolls while the source of fear is in sight; you can’t willingly move closer to it.'],
  grappled:['✊','Grappled','Speed 0. Disadvantage on attack rolls against anyone other than the grappler.'],
  incapacitated:['💫','Incapacitated','You can’t take actions, Bonus Actions or Reactions; concentration is broken.'],
  invisible:['👻','Invisible','Advantage on your attack rolls; attack rolls against you have Disadvantage.'],
  paralyzed:['⚡','Paralyzed','Incapacitated, Speed 0, automatically fail Str and Dex saves. Attacks against you have Advantage; hits from within 5 ft are Critical Hits.'],
  petrified:['🗿','Petrified','Turned to stone: Incapacitated, Speed 0, Resistance to all damage, auto-fail Str/Dex saves, attacks against you have Advantage.'],
  poisoned:['🤢','Poisoned','Disadvantage on attack rolls and ability checks.'],
  prone:['⬇️','Prone','Your attacks have Disadvantage. Attacks against you have Advantage from within 5 ft, otherwise Disadvantage. Standing up costs half your Speed.'],
  restrained:['⛓️','Restrained','Speed 0. Attacks against you have Advantage; your attacks and Dex saves have Disadvantage.'],
  stunned:['💥','Stunned','Incapacitated; automatically fail Str and Dex saves; attacks against you have Advantage.'],
  unconscious:['💤','Unconscious','Incapacitated and Prone, unaware. Auto-fail Str/Dex saves; attacks against you have Advantage; hits from within 5 ft are Critical Hits.'],
  dodge:['🛡️','Dodging','Attacks against you have Disadvantage and you have Advantage on Dex saves, until the start of your next turn.'],
  helped:['🤝','Helped','Your next attack roll (or check) has Advantage.'],
  faerie:['✨','Outlined','Attack rolls against you have Advantage; you can’t benefit from Invisible.'],
  raging:['🔥','Raging','Resistance to Bludgeoning/Piercing/Slashing, Advantage on Strength checks and saves, bonus damage on Strength melee attacks.'],
  hasted:['⚡','Hasted','Extra Action and +2 AC, doubled Speed, Advantage on Dex saves.'],
  hex:['🔮','Marked','Takes extra damage from the caster’s attacks (see effect).'],
  bless:['🙏','Blessed','+1d4 to attack rolls and saving throws (rolled automatically).'],
  baned:['👎','Baned','−1d4 to attack rolls and saving throws (rolled automatically).'],
  commanded:['🗣️','Commanded','Follows a one-word command on its next turn.'],
  sapped:['😵','Sapped','Disadvantage on your next attack roll.'],
  noreact:['🚫','No Reactions','Can’t take Reactions.'],
  vexed:['🎯','Vex','Advantage on your next attack roll against the marked creature.'],
  mocked:['🗯️','Mocked','Disadvantage on your next attack roll.'],
  guided:['🎯','Guided','The next attack roll against you has Advantage.'],
  slowed:['🐌','Slowed','Speed reduced (apply manually).'],
  custom:['•','Effect','']
};
const FX_PRESETS=[
  {n:'Hold Person',c:'paralyzed',r:10,conc:1},{n:'Hold Monster',c:'paralyzed',r:10,conc:1},{n:'Blindness',c:'blinded',r:10},
  {n:'Entangle',c:'restrained',r:10,conc:1},{n:'Web',c:'restrained',r:10,conc:1},{n:'Fear',c:'frightened',r:10,conc:1},
  {n:'Hideous Laughter',c:'incapacitated',r:10,conc:1},{n:'Hypnotic Pattern',c:'incapacitated',r:10,conc:1},{n:'Sleep',c:'unconscious',r:10,conc:1},
  {n:'Faerie Fire',c:'faerie',r:10,conc:1},{n:'Color Spray',c:'blinded',r:1,u:'end'},{n:'Hex',c:'hex',r:600,conc:1,dm:'1d6',dt:'necrotic'},
  {n:'Hunter’s Mark',c:'hex',r:600,conc:1,dm:'1d6',dt:'force'},{n:'Bless',c:'bless',r:10,conc:1},{n:'Haste',c:'hasted',r:10,conc:1},
  {n:'Rage',c:'raging',r:10,res:['bludgeoning','piercing','slashing']},{n:'Dodge',c:'dodge',r:1,u:'start'},{n:'Help',c:'helped',r:1,u:'start'},
  {n:'Invisibility',c:'invisible',r:600,conc:1},{n:'Vicious Mockery',c:'custom',r:1,u:'end',note:'Disadvantage on next attack roll'}
];
const dmTypes=()=>typeof DMG_TYPES!=='undefined'?DMG_TYPES.map(d=>d[0]):[];
const fxOf=t=>(t&&t.sheet&&t.sheet.fx)||[];
const hasC=(t,c)=>fxOf(t).some(f=>f.c===c);
const exhLv=t=>fxOf(t).filter(f=>f.c==='exhaustion').reduce((a,f)=>Math.max(a,+f.lv||1),0);
/* z listy efektów liczy flagi wpływające na rzuty */
function cflags(t){
  const o={atkDis:0,atkAdv:0,chkDis:0,chkAdv:0,inc:0,sp0:0,af:{},sdis:{},sadv:{},dAdv:0,dDis:0,dAdvClose:0,dDisFar:0,critClose:0,pen:2*exhLv(t),resAll:0,names:[]};
  fxOf(t).forEach(f=>{const c=f.c;
    if(c==='blinded'){o.atkDis=1;o.dAdv=1}
    else if(c==='frightened'||c==='poisoned'){o.atkDis=1;o.chkDis=1}
    else if(c==='grappled'){o.sp0=1;o.gr=f.src||1}
    else if(c==='incapacitated')o.inc=1;
    else if(c==='invisible'){o.atkAdv=1;o.dDis=1}
    else if(c==='paralyzed'||c==='unconscious'||c==='stunned'||c==='petrified'){o.inc=1;o.sp0=1;o.af.str=o.af.dex=1;o.dAdv=1;if(c!=='stunned'&&c!=='petrified')o.critClose=1;if(c==='petrified')o.resAll=1;if(c==='unconscious'){o.atkDis=o.atkDis;o.dDisFar=1;o.dAdvClose=1}}
    else if(c==='prone'){o.atkDis=1;o.dAdvClose=1;o.dDisFar=1}
    else if(c==='restrained'){o.sp0=1;o.atkDis=1;o.dAdv=1;o.sdis.dex=1}
    else if(c==='dodge'){o.dDis=1;o.sadv.dex=1}
    else if(c==='helped'){o.atkAdv=1;o.chkAdv=1}
    else if(c==='faerie'||c==='guided'){o.dAdv=1}
    else if(c==='mocked'){o.atkDis=1}
    else if(c==='raging'){o.chkAdv=o.chkAdv;o.rage=1;o.sadv.str=1}
    else if(c==='hasted'){o.sadv.dex=1}
    if(c==='sapped')o.atkDis=1;
    if(f.atkDis)o.atkDis=1;if(f.atkAdv)o.atkAdv=1;if(f.dDis)o.dDis=1;if(f.dAdv)o.dAdv=1;if(f.sdis)o.sdis[f.sdis]=1;if(f.sadv)o.sadv[f.sadv]=1;if(f.inc)o.inc=1;if(f.spd0)o.sp0=1;
    if(CONDS[c])o.names.push(f.n||CONDS[c][1])});
  return o;
}
const modeOf=(adv,dis)=>adv&&!dis?'a':dis&&!adv?'d':'n';
let tokDist=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))/S.grid*5;
/* tryb d20 ataku: atakujący, cel, {melee, dist} */
function atkModeOf(att,tgt,o){
  o=o||{};const A=cflags(att),T=tgt?cflags(tgt):{},d=o.dist==null?(tgt?tokDist(att,tgt):5):o.dist;
  let adv=!!(A.atkAdv||T.dAdv||(d<=5&&T.dAdvClose)),dis=!!(A.atkDis||T.dDis||(d>5&&T.dDisFar));
  if(tgt){const gr=fxOf(att).find(f=>f.c==='grappled');if(gr&&gr.src&&gr.src!==tgt.id)dis=true;
    if(fxOf(att).some(f=>f.c==='vexed'&&f.tgt===tgt.id))adv=true;
    if(o.melee===false&&d<=5&&S.tokens.some(x=>x!==att&&x.sheet&&!isPc(x)!==!isPc(att)&&!cflags(x).inc&&!(x.sheet.dead||(x.sheet.death&&x.sheet.death.dead))&&tokDist(att,x)<=5))dis=true;}
  return modeOf(adv,dis);
}
const autoCritVs=(att,tgt,melee)=>!!(tgt&&cflags(tgt).critClose&&tokDist(att,tgt)<=5);
/* test cechy / rzut obronny / atak własny */
function rollModeOf(t,kind,ab){
  const F=cflags(t);
  if(kind==='save')return modeOf(F.sadv[ab],F.sdis[ab]);
  if(kind==='atk')return modeOf(F.atkAdv,F.atkDis);
  return modeOf(F.chkAdv||(F.rage&&ab==='str'),F.chkDis);
}
const autoFailSave=(t,ab)=>!!cflags(t).af[ab];
const d20Pen=t=>2*exhLv(t);
/* modyfikatory istniejących przepływów: rzut obronny i obrażenia */
const _saveModBase=saveMod;
saveMod=function(t,k){return _saveModBase(t,k)-d20Pen(t)+fxOf(t).reduce((a,f)=>a+((f.svFix&&f.svFix[k])||0),0)};
const _resistBase=resistAdjust;
resistAdjust=function(sheet,type,amount){
  const fx=sheet.fx||[];
  if(fx.some(f=>f.c==='petrified'))amount=Math.floor(amount/2);
  else if(fx.some(f=>(f.res||[]).includes(type))&&!sheet.resist.includes(type)&&!sheet.immune.includes(type)&&!sheet.vulnerable.includes(type))amount=Math.floor(amount/2);
  return _resistBase(sheet,type,amount);
};
/* zadawanie obrażeń: temp HP, odporności, hooki (host) */
function dealDmg(t,amt,type,o){
  o=o||{};const s=ensureSheet(t);
  const parts=Array.isArray(amt)?amt:[[amt,type]];
  if(!parts.some(p=>p[0]>0))return 0;
  let real=parts.reduce((a,p)=>a+(p[0]>0?resistAdjust(s,p[1],p[0]):0),0);const old=s.hp;
  if(s.info&&s.info.tempHp>0){const a=Math.min(s.info.tempHp,real);s.info.tempHp-=a;real-=a}
  s.hp=Math.max(0,s.hp-real);
  const over=real-old;
  if(real>0||old===0)setTimeout(()=>afterDmg(t.id,old,real,over,!!o.crit),0);
  return real;
}
const castHooks=[];
const nlHit={};
function afterDmg(id,old,real,over,crit){
  if(!isHost)return;const t=tokById(id);if(!t||!t.sheet)return;const s=t.sheet;
  if(s.death&&s.death.dead)return;
  if(real>0){const fx=fxOf(t),drop=fx.filter(f=>f.endOnDmg);const keep=fx.filter(f=>!f.endOnDmg);
    if(drop.length){send({k:'sp',id:t.id,p:{fx:keep}});drop.forEach(f=>send({k:'sys',text:tr('fxExpired',f.n,t.name)}))}
    keep.filter(f=>f.esDmg).forEach(f=>{const e=f.esDmg,r=rollSaveFor(t,e.ab,e.dc,{adv:1});send({k:'sys',text:tr('esLog',t.name,f.n,e.dc,r.txt,r.pass?'✓':'✗')});if(r.pass)removeFx(t.id,f.id)})}
  if(old>0&&s.hp===0)dropGrapples(t.id,1);
  if(old>0&&s.hp===0&&nlHit[t.id]&&!isPc(t)){delete nlHit[t.id];send({k:'sp',id:t.id,p:{fx:fxOf(t).filter(f=>!f.dy).concat([{id:uid(),n:'Unconscious',c:'unconscious',dy:1}]),conc:null}});send({k:'sys',text:tr('knockedOut',t.name)});endConc(t.id,{silent:1});return}
  if(old>0&&s.hp===0){
    if(isPc(t)){
      if(over>=s.maxHp){spk(t,'dead');send({k:'sys',text:tr('instantDeath',t.name)});return}
      const fx=fxOf(t).filter(f=>!f.dy).concat([{id:uid(),n:'Unconscious',c:'unconscious',dy:1}]);
      endConc(t.id,{silent:1});
      send({k:'sp',id:t.id,p:{fx,death:{s:0,f:0},conc:null,dead:false}});
      send({k:'sys',text:tr('goesDown',t.name)});
    }else{send({k:'sp',id:t.id,p:{dead:true,conc:null}});send({k:'sys',text:tr('defeated',t.name)});endConc(t.id,{silent:1})}
  }else if(old===0&&real>0&&isPc(t)){deathFail(t,crit?2:1,true)}
  else if(s.hp>0&&s.conc&&real>0){concCheck(t,real)}
}
function spk(t,what){if(what==='dead')send({k:'sp',id:t.id,p:{death:{s:0,f:3,dead:true},fx:fxOf(t).filter(f=>!f.dy),conc:null}})}
function deathFail(t,n,fromDmg){
  const s=ensureSheet(t),d=Object.assign({s:0,f:0},s.death||{});if(d.dead)return;
  d.f+=n;d.st=false;
  if(d.f>=3){d.dead=true;send({k:'sp',id:t.id,p:{death:d}});send({k:'sys',text:tr('dies',t.name)})}
  else{send({k:'sp',id:t.id,p:{death:d}});send({k:'sys',text:tr('deathFailLog',t.name,d.f)})}
}
function deathSave(t){
  const s=ensureSheet(t);if(!isPc(t)||s.hp>0||(s.death&&(s.death.dead||s.death.st)))return;
  if(typeof sdoc!=='undefined'&&sdoc!==document)return applyDeathRoll(t,rnd(20));
  diceFx([{s:20}],v=>v[0],`${t.name}: ${tr('deathSave')}`,vals=>applyDeathRoll(t,vals[0]));
}
function applyDeathRoll(t,r){
  const s=ensureSheet(t),d=Object.assign({s:0,f:0},s.death||{});
  if(r===20){send({k:'sp',id:t.id,p:{hp:1,death:null,fx:fxOf(t).filter(f=>!f.dy)}});send({k:'sys',text:tr('nat20Death',t.name)});return}
  if(r===1)d.f+=2;else if(r>=10)d.s++;else d.f++;
  let msg=tr('deathRollLog',t.name,r,d.s,d.f);
  if(d.f>=3){d.dead=true;msg+=' — '+tr('dies',t.name)}
  else if(d.s>=3){d.st=true;d.s=0;d.f=0;msg+=' — '+tr('stabilized',t.name)}
  send({k:'sp',id:t.id,p:{death:d}});send({k:'sys',text:msg});
}
/* koncentracja */
const saveBonusAdv=t=>((t.sheet.info&&t.sheet.info.feats)||[]).includes('war-caster');
function concCheck(t,dmg){
  const dc=Math.max(10,Math.floor(dmg/2)),mod=saveMod(t,'con');
  let mode=rollModeOf(t,'save','con');if(saveBonusAdv(t))mode=modeOf(true,mode==='d');
  const a=rnd(20),b=rnd(20),r=mode==='a'?Math.max(a,b):mode==='d'?Math.min(a,b):a,ok=autoFailSave(t,'con')?false:r+mod>=dc;
  send({k:'sys',text:tr('concLog',t.name,t.sheet.conc.n,dc,(mode==='n'?'':`[${modeLbl(mode)}] `)+`${r}${sg(mod)}=${r+mod}`,ok?'✓':'✗')});
  if(!ok)endConc(t.id);
}
function endConc(casterId,o){
  const c=tokById(casterId);if(!c)return;
  const list=[];S.tokens.forEach(t=>{if(t.sheet&&fxOf(t).some(f=>f.src===casterId&&f.conc))list.push({id:t.id,p:{fx:fxOf(t).filter(f=>!(f.src===casterId&&f.conc))}}) });
  if(c.sheet&&c.sheet.conc){const e=list.find(x=>x.id===casterId);if(e)e.p.conc=null;else list.push({id:casterId,p:{conc:null}})}
  if(list.length)send({k:'sp',list});
  if(!(o&&o.silent)&&c.sheet&&c.sheet.conc)send({k:'sys',text:tr('concEnds',c.name,c.sheet.conc.n)});
}
function startConc(casterId,name){
  const c=tokById(casterId);if(!c)return;
  if(c.sheet&&c.sheet.conc&&c.sheet.conc.n!==name)endConc(casterId,{silent:1});
  send({k:'sp',id:casterId,p:{conc:{n:name}}});
}
/* dodanie efektu (z picker-a, czaru, akcji) */
function makeFx(o){return Object.assign({id:uid(),n:(CONDS[o.c]||[])[1]||o.n||'Effect'},o)}
function addFx(tid,o){
  const t=tokById(tid);if(!t)return;ensureSheet(t);
  let fx=fxOf(t).slice();
  if(o.c==='exhaustion'){const cur=fx.find(f=>f.c==='exhaustion');if(cur){cur.lv=Math.min(6,(+cur.lv||1)+(o.lv||1));fx=fx.map(f=>f.id===cur.id?cur:f)}else fx.push(makeFx(Object.assign({lv:o.lv||1},o)))}
  else fx.push(makeFx(o));
  send({k:'sp',id:tid,p:{fx}});
  if(['incapacitated','paralyzed','stunned','unconscious','petrified'].includes(o.c)||o.inc)setTimeout(()=>dropGrapples(tid,1),10);
  if(o.conc&&o.src)startConc(o.src,o.srcName||o.n);
  const ex=fx.find(f=>f.c==='exhaustion');if(ex&&ex.lv>=6&&isPc(t))send({k:'sp',id:tid,p:{death:{s:0,f:3,dead:true}}});
}
function removeFx(tid,fid){const t=tokById(tid);if(!t)return;send({k:'sp',id:tid,p:{fx:fxOf(t).filter(f=>f.id!==fid&&f.lnk!==fid)}})}
/* przeliczanie ruchu: nowa runda / koniec tury */
function tickRound(){
  const list=[];S.tokens.forEach(t=>{const fx=fxOf(t);if(!fx.some(f=>f.r>0&&!f.u))return;
    const nf=[],gone=[];fx.forEach(f=>{if(f.r>0&&!f.u){f.r--;if(f.r<=0){gone.push(f);return}}nf.push(f)});
    list.push({id:t.id,p:{fx:nf}});gone.forEach(f=>send({k:'sys',text:tr('fxExpired',f.n,t.name)}))});
  if(list.length)send({k:'sp',list});
}
function fxDuration(f){return f.r>0?(f.u==='start'?tr('untilStart'):f.u==='end'?tr('untilEnd'):tr('nRounds',f.r)):''}
/* akcja 'sp' = częściowa zmiana arkusza żetonu; 'tkp' = właściwości żetonu */
function spApply(a){
  (a.list||[{id:a.id,p:a.p}]).forEach(x=>{const t=tokById(x.id);if(!t)return;ensureSheet(t);
    const old=t.sheet.hp;Object.assign(t.sheet,x.p);
    if(x.p.hp!=null&&isHost&&old===0&&x.p.hp>0)reviveHook(t)});
}
function reviveHook(t){const s=t.sheet;if(s.death&&!s.death.dead||fxOf(t).some(f=>f.dy)){send({k:'sp',id:t.id,p:{death:null,dead:false,fx:fxOf(t).filter(f=>!f.dy)}})}}
/* ===== UI: żetony z odznakami, panel efektów w HUD ===== */
const _render0=render;
render=function(){_render0();try{decorateTokens()}catch(e){console.error(e)}};
function decorateTokens(){
  const ct=typeof curTurnTok==='function'?curTurnTok():null;
  S.tokens.forEach(t=>{const e=$('#t'+t.id);if(!e||!t.sheet)return;const fx=fxOf(t),s=t.sheet;if(ct===t)e.classList.add('turn');
    const ic=[];fx.forEach(f=>{const i=(CONDS[f.c]||CONDS.custom)[0];if(i&&!ic.includes(i))ic.push(i)});
    if(s.conc)ic.unshift('🔮');
    if(s.death&&s.death.dead||s.dead)e.classList.add('dead');else if(isPc(t)&&s.hp===0)e.classList.add('dying');
    if(ic.length){const b=document.createElement('span');b.className='tb';b.textContent=ic.slice(0,5).join('');b.title=fx.map(f=>f.n).join(', ');e.append(b)}
    if(s.maxHp&&!(isHost||canCtl(t))&&!isPc(t)){/* gracze widzą potwora tylko jako stan */
      const small=e.querySelector('small');if(small){const p=s.hp/s.maxHp;small.textContent=t.name+' '+(p>=1?'':p>.5?'🟡':p>0?'🟠':'')+(p<=.5&&p>0?' '+tr('bloodied'):'')}}});
}
function hudFxBlock(){
  const h=$('#hud');let box=$('#hudFx');if(!box){box=document.createElement('div');box.id='hudFx';h.insertBefore(box,$('#hudSlots'))}
  box.innerHTML='';if(!selected||!selected.sheet)return;const t=selected,s=t.sheet;
  const row=document.createElement('div');row.className='fxRow';
  fxOf(t).forEach(f=>{const b=document.createElement('button');b.className='fxChip';
    b.innerHTML=`${(CONDS[f.c]||CONDS.custom)[0]} ${esc(f.n)}${f.c==='exhaustion'?' '+f.lv:''}${fxDuration(f)?` <small>${esc(fxDuration(f))}</small>`:''}${f.conc?' 🔮':''}`;
    b.title=((CONDS[f.c]||[])[2]||f.note||'')+'\n'+tr('fxRemoveHint');b.onclick=()=>{if(canCtl(t))fxClick(t,f)};row.append(b)});
  if(s.conc){const b=document.createElement('button');b.className='fxChip conc';b.textContent='🔮 '+s.conc.n;b.title=tr('concHint');b.onclick=()=>{if(canCtl(t)&&confirm(tr('concDrop',s.conc.n)))endConc(t.id)};row.append(b)}
  const add=document.createElement('button');add.className='fxAdd';add.textContent='+ '+tr('fxAdd');add.onclick=()=>fxPicker(t);row.append(add);
  box.append(row);
  if(isPc(t)&&s.hp===0&&!(s.death&&s.death.dead)){
    const d=s.death||{s:0,f:0},dv=document.createElement('div');dv.className='deathBox';
    dv.innerHTML=`<b>${esc(tr('deathSaves'))}</b> <span class="dp ok">${'●'.repeat(d.s)}${'○'.repeat(3-d.s)}</span> <span class="dp bad">${'●'.repeat(d.f)}${'○'.repeat(3-d.f)}</span>${d.st?' · '+esc(tr('stable')):''}`;
    if(!d.st&&canCtl(t)){const b=document.createElement('button');b.textContent='🎲 '+tr('deathSave');b.onclick=()=>deathSave(t);dv.append(b)}
    box.append(dv)}
  if(s.death&&s.death.dead||s.dead){const d=document.createElement('div');d.className='deathBox';d.textContent='☠ '+tr('deadLbl');box.append(d)}
}
const _hud0=renderHud;
renderHud=function(){_hud0();try{hudFxBlock()}catch(e){console.error(e)}try{if(typeof hudExtra==='function')hudExtra()}catch(e){console.error(e)}};
/* okno wyboru efektu */
function fxPicker(t,doc){
  doc=doc||document;let p=doc.querySelector('#fxPick');if(p)p.remove();p=document.createElement('div');p.id='fxPick';const q=x=>p.querySelector(x);
  const conds=Object.keys(CONDS).filter(k=>k!=='custom');
  const casters=S.tokens.filter(x=>x.sheet);
  p.innerHTML=`<div class="fpHead"><b>${esc(tr('fxAdd'))}: ${esc(t.name)}</b><button id="fpX">×</button></div>
   <label>${esc(tr('fxWhat'))}<select id="fpSel"><optgroup label="${esc(tr('fxPresets'))}">${FX_PRESETS.map((f,i)=>`<option value="p${i}">${esc(f.n)}${f.conc?' 🔮':''}</option>`).join('')}</optgroup>
     <optgroup label="${esc(tr('fxConds'))}">${conds.map(k=>`<option value="c${k}">${esc(CONDS[k][1])}</option>`).join('')}</optgroup><option value="x">${esc(tr('fxCustom'))}</option></select></label>
   <label id="fpNameL" hidden>${esc(tr('fxName'))}<input id="fpName"></label>
   <div class="fpRow"><label>${esc(tr('fxRounds'))}<input id="fpR" type="number" min="0" value="10"></label>
   <label>${esc(tr('fxEnds'))}<select id="fpU"><option value="">${esc(tr('fxEndRound'))}</option><option value="start">${esc(tr('fxEndStart'))}</option><option value="end">${esc(tr('fxEndEnd'))}</option></select></label></div>
   <label>${esc(tr('fxSource'))}<select id="fpSrc"><option value="">—</option>${casters.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
   <label class="fpChk"><input type="checkbox" id="fpConc"> ${esc(tr('fxConc'))}</label>
   <div class="fpRow"><label>${esc(tr('fxDmg'))}<input id="fpDm" placeholder="1d6"></label><label>${esc(tr('fxDmgType'))}<select id="fpDt"><option value="">—</option>${dmTypes().map(x=>`<option value="${x}">${esc(dmgName(x))}</option>`).join('')}</select></label></div>
   <div class="fpDesc" id="fpDesc"></div><button id="fpOk" class="primary">${esc(tr('fxApply'))}</button>`;
  doc.body.append(p);
  const sel=q('#fpSel'),fill=()=>{const v=sel.value;let f=null;
    if(v[0]==='p')f=FX_PRESETS[+v.slice(1)];else if(v[0]==='c')f={c:v.slice(1),r:CONDS[v.slice(1)][1]==='Exhaustion'?0:0};
    q('#fpNameL').hidden=v!=='x';
    if(f){q('#fpR').value=f.r||0;q('#fpU').value=f.u||'';q('#fpConc').checked=!!f.conc;q('#fpDm').value=f.dm||'';q('#fpDt').value=f.dt||'';
      q('#fpDesc').textContent=(CONDS[f.c]||[])[2]||f.note||''}
    else{q('#fpDesc').textContent=''}};
  sel.onchange=fill;fill();
  /* domyślne źródło: żeton zaznaczony/aktualna tura, jeśli rzuca czary */
  const cur=(typeof curTurnTok==='function'&&curTurnTok())||null;if(cur)q('#fpSrc').value=cur.id;
  q('#fpX').onclick=()=>p.remove();
  q('#fpOk').onclick=()=>{
    const v=sel.value;let o;
    if(v[0]==='p'){const f=FX_PRESETS[+v.slice(1)];o={n:f.n,c:f.c,res:f.res,note:f.note}}
    else if(v[0]==='c')o={c:v.slice(1)};else o={c:'custom',n:q('#fpName').value.trim()||'Effect'};
    o.r=Math.max(0,+q('#fpR').value||0);o.u=q('#fpU').value||'';o.conc=q('#fpConc').checked;
    if(q('#fpSrc').value){o.src=q('#fpSrc').value;const sc=tokById(o.src);o.srcName=o.n}
    else if(o.conc){o.src=t.id}
    if(q('#fpDm').value&&/^\d+d\d+([+-]\d+)?$/.test(q('#fpDm').value.trim())){o.dm=q('#fpDm').value.trim();o.dt=q('#fpDt').value||'force'}
    if(v==='cexhaustion')o.lv=1;
    addFx(t.id,o);p.remove()};
}
addI18n({fxAdd:'Condition / effect',fxWhat:'Effect',fxPresets:'Spells & actions',fxConds:'Conditions',fxCustom:'Custom…',fxName:'Name',fxRounds:'Rounds (0 = until removed)',fxEnds:'Ends',fxEndRound:'after N rounds',fxEndStart:'at start of its turn',fxEndEnd:'at end of its turn',fxSource:'Source (caster)',fxConc:'Concentration: ends when the source loses it',fxDmg:'Extra damage on source’s hits',fxDmgType:'Type',fxApply:'Apply',
  fxRemoveHint:'Click to remove',concHint:'Click to end concentration',concDrop:'End concentration on {0}?',deathSaves:'Death saves',deathSave:'Death save',stable:'stable',deadLbl:'Dead',
  goesDown:'{0} drops to 0 HP and falls unconscious!',defeated:'{0} is defeated.',instantDeath:'{0} is killed outright by massive damage!',dies:'{0} dies.',deathFailLog:'{0} suffers a death save failure ({1}/3).',
  nat20Death:'{0} rolls a natural 20 and regains 1 HP!',deathRollLog:'{0} death save: {1} — successes {2}, failures {3}',stabilized:'{0} is stable',
  concLog:'{0} concentration save ({1}) DC {2}: {3} {4}',concEnds:'{0} loses concentration on {1}.',fxExpired:'{0} ends on {1}.',untilStart:'until start of turn',untilEnd:'until end of turn',nRounds:'{0} rd',bloodied:'bloodied',autoFail:'auto-fail'},
 {fxAdd:'Stan / efekt',fxWhat:'Efekt',fxPresets:'Czary i akcje',fxConds:'Stany',fxCustom:'Własny…',fxName:'Nazwa',fxRounds:'Rundy (0 = do usunięcia)',fxEnds:'Kończy się',fxEndRound:'po N rundach',fxEndStart:'na początku jego tury',fxEndEnd:'na końcu jego tury',fxSource:'Źródło (rzucający)',fxConc:'Koncentracja: kończy się, gdy źródło ją straci',fxDmg:'Dodatkowe obrażenia przy trafieniach źródła',fxDmgType:'Typ',fxApply:'Nałóż',
  fxRemoveHint:'Kliknij, aby usunąć',concHint:'Kliknij, aby przerwać koncentrację',concDrop:'Przerwać koncentrację na {0}?',deathSaves:'Rzuty przeciw śmierci',deathSave:'Rzut przeciw śmierci',stable:'ustabilizowany',deadLbl:'Martwy',
  goesDown:'{0} spada do 0 HP i traci przytomność!',defeated:'{0} pokonany.',instantDeath:'{0} ginie na miejscu od ogromnych obrażeń!',dies:'{0} umiera.',deathFailLog:'{0}: porażka w rzucie przeciw śmierci ({1}/3).',
  nat20Death:'{0} wyrzuca naturalną 20 i odzyskuje 1 HP!',deathRollLog:'{0}, rzut przeciw śmierci: {1} — sukcesy {2}, porażki {3}',stabilized:'{0} jest ustabilizowany',
  concLog:'{0}, koncentracja ({1}) ST {2}: {3} {4}',concEnds:'{0} traci koncentrację na {1}.',fxExpired:'{0} kończy się na {1}.',untilStart:'do początku tury',untilEnd:'do końca tury',nRounds:'{0} rd',bloodied:'ranny',autoFail:'auto-porażka'});
