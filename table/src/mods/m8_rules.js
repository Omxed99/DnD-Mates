/* ================= REGUŁY v3: efekty czarów, grapple/shove, mastery, efekty ataków potworów ================= */
/* --- czas trwania z tekstu czaru --- */
function durRounds(txt){const s=String(txt||'').toLowerCase(),m=/(\d+)\s*(round|minute|hour|day)/.exec(s);if(!m)return/instant/.test(s)?1:0;const n=+m[1];return m[2]==='round'?n:m[2]==='minute'?n*10:m[2]==='hour'?n*600:n*14400}
/* --- tabela efektów czarów (SRD 5.2). on: fail|hit|all; es: powtarzany rzut na końcu tury; u: start|end|srcStart|srcEnd --- */
const SPELL_RIDERS={
  'hold-person':{sh:'single',rays:{base:1,perSlot:1},fx:[{c:'paralyzed',on:'fail',es:'wis'}]},
  'hold-monster':{sh:'single',rays:{base:1,perSlot:1},fx:[{c:'paralyzed',on:'fail',es:'wis'}]},
  'blindness-deafness':{sh:'single',rays:{base:1,perSlot:1},pick:['blinded','deafened'],fx:[{c:'$pick',on:'fail',es:'con'}]},
  'bane':{sh:'single',rays:{base:3,perSlot:1},fx:[{c:'baned',on:'fail',atkB:-4,svB:-4}]},
  'bless':{sh:'single',rays:{base:3,perSlot:1},ally:1,self:1,save:null,fx:[{c:'bless',on:'all',atkB:4,svB:4}]},
  'charm-person':{sh:'single',rays:{base:1,perSlot:1},fx:[{c:'charmed',on:'fail',note:'Ends if you or your allies damage it.'}]},
  'charm-monster':{sh:'single',rays:{base:1,perSlot:1},fx:[{c:'charmed',on:'fail',note:'Ends if you or your allies damage it.'}]},
  'command':{sh:'single',rays:{base:1,perSlot:1},pick:['Approach','Drop','Flee','Grovel','Halt'],fx:[{c:'commanded',on:'fail',r:1,u:'end'}]},
  'entangle':{sh:'cube',sz:20,fx:[{c:'restrained',on:'fail',esc:{ab:['str']}}]},
  'web':{sh:'cube',sz:20,fx:[{c:'restrained',on:'fail',esc:{ab:['str']}}]},
  'faerie-fire':{fx:[{c:'faerie',on:'fail'}]},
  'fear':{fx:[{c:'frightened',on:'fail',note:'Must Dash away; repeats the save only when it ends its turn out of your sight.'}]},
  'hideous-laughter':{sh:'single',fx:[{c:'prone',on:'fail',r:0,linked:1},{c:'incapacitated',n:'Hideous Laughter',on:'fail',es:'wis',esDmg:1}]},
  'hypnotic-pattern':{fx:[{c:'charmed',n:'Hypnotic Pattern',on:'fail',inc:1,spd0:1,endOnDmg:1}]},
  'sleep':{fx:[{c:'incapacitated',n:'Sleep',on:'fail',r:2,u:'end',es:'wis',esFail:{c:'unconscious',n:'Sleep',endOnDmg:1},endOnDmg:1}]},
  'slow':{fx:[{c:'slowed',n:'Slow',on:'fail',ac:-2,svFix:{dex:-2},spdMul:.5,es:'wis',note:'No reactions; Action or Bonus Action (not both); one attack only.'}]},
  'haste':{sh:'single',ally:1,self:1,save:null,fx:[{c:'hasted',on:'all',ac:2,spdMul:2,sadv:'dex'}]},
  'invisibility':{sh:'single',rays:{base:1,perSlot:1},ally:1,self:1,save:null,fx:[{c:'invisible',on:'all',note:'Ends when the target attacks, deals damage or casts a spell.',brk:1}]},
  'greater-invisibility':{sh:'single',ally:1,self:1,save:null,fx:[{c:'invisible',on:'all'}]},
  'shield-of-faith':{sh:'single',ally:1,self:1,save:null,fx:[{c:'custom',n:'Shield of Faith',on:'all',ac:2}]},
  'shield':{self:1,only:1,save:null,fx:[{c:'custom',n:'Shield',on:'all',ac:5,r:1,u:'start'}]},
  'mage-armor':{sh:'single',ally:1,self:1,save:null,fx:[{c:'custom',n:'Mage Armor',on:'all',mage:1}]},
  'barkskin':{sh:'single',ally:1,self:1,save:null,fx:[{c:'custom',n:'Barkskin',on:'all',acMin:17}]},
  'heroism':{sh:'single',rays:{base:1,perSlot:1},ally:1,self:1,save:null,fx:[{c:'custom',n:'Heroism',on:'all',thp:'mod',note:'Immune to Frightened; Temp HP each turn.'}]},
  'longstrider':{sh:'single',rays:{base:1,perSlot:1},ally:1,self:1,save:null,fx:[{c:'custom',n:'Longstrider',on:'all',spd:10}]},
  'enlarge-reduce':{sh:'single',pick:['Enlarge','Reduce'],fx:[{c:'custom',n:'$pick',on:'fail',enl:1}]},
  'protection-from-evil-and-good':{sh:'single',ally:1,self:1,save:null,fx:[{c:'custom',n:'Protection from Evil and Good',on:'all',note:'Aberrations, Celestials, Elementals, Fey, Fiends and Undead have Disadvantage to attack you.'}]},
  'sanctuary':{sh:'single',ally:1,self:1,save:null,fx:[{c:'custom',n:'Sanctuary',on:'all',note:'Attackers must make a WIS save or choose another target.'}]},
  'blur':{self:1,only:1,save:null,fx:[{c:'custom',n:'Blur',on:'all',dDis:1}]},
  'mirror-image':{self:1,only:1,save:null,fx:[{c:'custom',n:'Mirror Image (3)',on:'all',note:'Attacks may hit a duplicate (d20 ≥ 3/6/8 with 3/2/1 images).'}]},
  'banishment':{sh:'single',rays:{base:1,perSlot:1},fx:[{c:'incapacitated',n:'Banished',on:'fail',note:'Removed from the map plane for the duration.'}]},
  'dominate-person':{sh:'single',fx:[{c:'charmed',n:'Dominated',on:'fail',esDmg:1}]},
  'dominate-beast':{sh:'single',fx:[{c:'charmed',n:'Dominated',on:'fail',esDmg:1}]},
  'dominate-monster':{sh:'single',fx:[{c:'charmed',n:'Dominated',on:'fail',esDmg:1}]},
  'suggestion':{sh:'single',fx:[{c:'charmed',n:'Suggestion',on:'fail',endOnDmg:1}]},
  'compulsion':{sh:'circle',sz:30,fx:[{c:'charmed',n:'Compulsion',on:'fail'}]},
  'confusion':{fx:[{c:'custom',n:'Confused',on:'fail',es:'wis',noreact:1,note:'Roll d10 at the start of each turn for behavior.'}]},
  'eyebite':{sh:'single',pick:['Asleep','Panicked','Sickened'],fx:[{c:'$pick',on:'fail'}]},
  'flesh-to-stone':{sh:'single',fx:[{c:'restrained',n:'Flesh to Stone',on:'fail',es:'con',note:'Three failed saves: Petrified.'}]},
  'power-word-stun':{sh:'single',save:null,fx:[{c:'stunned',on:'all',es:'con',hpMax:150}]},
  'stinking-cloud':{fx:[{c:'poisoned',n:'Stinking Cloud',on:'fail',r:1,u:'end',note:'Can’t take an action or Bonus Action while Poisoned this way.'}]},
  'color-spray':{fx:[{c:'blinded',n:'Color Spray',on:'fail',u:'srcEnd',skip:1}]},
  'grease':{sh:'cube',sz:10,fx:[{c:'prone',on:'fail',r:0}]},
  'sleet-storm':{fx:[{c:'prone',on:'fail',r:0}]},
  'black-tentacles':{sh:'cube',sz:20,fx:[{c:'restrained',n:'Black Tentacles',on:'fail',esc:{ab:['str','dex']}}]},
  'calm-emotions':{sh:'circle',sz:20,fx:[{c:'custom',n:'Calm Emotions',on:'fail',note:'Immune to Charmed and Frightened (or indifferent).'}]},
  'contagion':{sh:'single',fx:[{c:'poisoned',n:'Contagion',on:'fail',r:70,note:'Disadvantage on saves of one chosen ability.'}]},
  'ray-of-sickness':{fx:[{c:'poisoned',n:'Ray of Sickness',on:'hit',u:'srcEnd',skip:1}]},
  'ray-of-frost':{fx:[{c:'slowed',n:'Ray of Frost',on:'hit',spd:-10,u:'srcStart'}]},
  'guiding-bolt':{fx:[{c:'guided',on:'hit',use:'def',u:'srcEnd',skip:1}]},
  'shocking-grasp':{fx:[{c:'noreact',on:'hit',u:'start',noreact:1}]},
  'chill-touch':{fx:[{c:'custom',n:'Chill Touch',on:'hit',u:'srcEnd',skip:1,note:'Can’t regain Hit Points.'}]},
  'vicious-mockery':{fx:[{c:'mocked',on:'fail',use:'atk',u:'end'}]},
  'starry-wisp':{fx:[{c:'custom',n:'Starry Wisp',on:'hit',u:'srcEnd',skip:1,note:'Can’t benefit from Invisible.'}]},
  'thunderwave':{fx:[{push:10,on:'fail'}]},
  'gust-of-wind':{sh:'line',sz:60,fx:[{push:15,on:'fail'}]},
  'hex':{sh:'single',save:null,noDmg:1,fx:[{c:'hex',n:'Hex',on:'all',dm:'1d6',dt:'necrotic'}]},
  'hunters-mark':{sh:'single',save:null,noDmg:1,fx:[{c:'hex',n:'Hunter’s Mark',on:'all',dm:'1d6',dt:'force'}]},
  'bestow-curse':{sh:'single',noDmg:1,pick:['Disadvantage on checks/saves of one ability','Disadvantage on attacks against you','WIS save each turn or waste it','+1d8 Necrotic from your hits'],fx:[{c:'custom',n:'Cursed',on:'fail',curse:1}]},
  'irresistible-dance':{sh:'single',fx:[{c:'custom',n:'Dancing',on:'fail',atkDis:1,sdis:'dex',dAdv:1,es:'wis',note:'Must use all movement to dance.'}]},
  'phantasmal-killer':{fx:[{c:'frightened',n:'Phantasmal Killer',on:'fail',es:'wis'}]},
  'weird':{fx:[{c:'frightened',n:'Weird',on:'fail',es:'wis'}]},
  'mind-spike':{fx:[{c:'custom',n:'Mind Spike',on:'fail',note:'Can’t become Invisible to you; you know its location.'}]},
  'dissonant-whispers':{fx:[{c:'custom',n:'Dissonant Whispers',on:'fail',r:1,u:'end',noreact:1,note:'Must use its Reaction to move away from you.'}]},
  'sunbeam':{sh:'line',sz:60,fx:[{c:'blinded',n:'Sunbeam',on:'fail',u:'srcStart'}]},
  'sunburst':{fx:[{c:'blinded',n:'Sunburst',on:'fail',r:10,es:'con'}]},
  'true-strike':{self:1,only:1,save:null,fx:[]},
  'arcane-hand':{},'telekinesis':{}
};
const PICK_C={blinded:'blinded',deafened:'deafened',Asleep:'unconscious',Panicked:'frightened',Sickened:'poisoned'};
/* uzupełnia definicje czarów (kształt, liczba celów, flagi), żeby kontrolne czary dało się rzucić */
function augSpell(s){
  const r=SPELL_RIDERS[s.id];if(!r||s.__aug)return s;s.__aug=1;
  if(r.only){s.shape='single';s.range=0;s.selfOnly=1}
  else if(r.sh&&!SHAPES.includes(s.shape)){s.shape=r.sh;if(r.sz)s.size=r.sz}
  else if(!SHAPES.includes(s.shape)&&(r.fx||[]).length){s.shape='single'}
  if(r.rays&&!s.rays)s.rays=r.rays;
  if('save' in r)s.save=r.save;if(r.noDmg)s.noDmg=1;if(r.ally)s.ally=1;if(r.self)s.selfOk=1;if(r.pick)s.pick=r.pick;
  if((r.fx||[]).length&&!(s.dice&&s.type&&!s.noDmg))s.fxOnly=1;
  return s;
}
function augAll(){(CAT.spells||[]).forEach(augSpell)}
augAll();
const _lc=loadCatalog;loadCatalog=async function(){const r=await _lc();augAll();setTimeout(refreshSpellLists,0);return r};
/* host: dopisz kontrolne czary do list żetonów, które już je znają w księdze */
function refreshSpellLists(){
  if(!isHost)return;S.tokens.forEach(t=>{const i=t.sheet&&t.sheet.info;if(!i||!i.book)return;const cur=new Set(t.sheet.spells||[]);let add=false;
    Object.values(i.book).forEach(b=>[...(b.c||[]),...(b.p||[])].forEach(id=>{const d=getSpell(id);if(castable(d)&&!cur.has(id)){cur.add(id);add=true}}));
    if(add){const sheet=Object.assign({},t.sheet,{spells:[...cur]});send({k:'sheet',id:t.id,sheet,defs:defsFor(sheet.spells)})}});
}
const hasDmg=s=>!!(s&&s.dice&&s.type&&!s.noDmg);
/* --- AC, szybkość, premie z efektów --- */
function acOf(t){const s=t.sheet||{};let ac=+s.ac||10;const fx=fxOf(t);
  if(fx.some(f=>f.mage)){const i=s.info,dx=i&&i.abilities?abMod(i.abilities.dex||10):0;ac=Math.max(ac,13+dx)}
  fx.forEach(f=>{if(f.ac)ac+=f.ac});fx.forEach(f=>{if(f.acMin)ac=Math.max(ac,f.acMin)});return ac}
/* premia z kości (Bless/Bane): zwraca {v, txt}; kind: atk|save */
function d20Bonus(t,kind){let v=0,txt='';fxOf(t).forEach(f=>{const d=kind==='atk'?f.atkB:f.svB;if(d){const r=rnd(Math.abs(d))*Math.sign(d);v+=r;txt+=` ${d>0?'+':'−'}1d${Math.abs(d)}[${Math.abs(r)}]`}});return{v,txt}}
const SIZES=['tiny','small','medium','large','huge','gargantuan'];
function sizeOf(t){const s=t.sheet||{},m=s.mon&&s.mon.size,i=s.info;let z=String(m||(i&&i.species&&i.species.size)||'Medium').toLowerCase();
  if(fxOf(t).some(f=>f.enl&&/enlarge/i.test(f.n)))return Math.min(5,Math.max(0,SIZES.indexOf(z))+1);
  if(fxOf(t).some(f=>f.enl&&/reduce/i.test(f.n)))return Math.max(0,SIZES.indexOf(z)-1);
  const k=SIZES.indexOf(z);return k<0?2:k}
function crPb(cr){const v=String(cr||'0').includes('/')?0:+cr||0;return v<5?2:v<9?3:v<13?4:v<17?5:v<21?6:v<25?7:v<29?8:9}
function profOf(t){const s=t.sheet||{};return s.info&&s.info.prof?s.info.prof:s.mon?crPb(s.mon.cr):2}
function abOf(t,k){const s=t.sheet||{},i=s.info;if(i&&i.abilities&&i.abilities[k]!=null)return abMod(i.abilities[k]);if(s.mon&&s.mon.stats&&s.mon.stats[k]!=null)return abMod(s.mon.stats[k]);return 0}
function skillOf(t,sk,ab){const i=t.sheet&&t.sheet.info;if(i&&i.classes&&i.classes.length&&i.skills)return skillMod(i,sk);
  const m=t.sheet&&t.sheet.mon;if(m&&m.skills){const x=new RegExp(sk+'\\s*([+-]\\d+)','i').exec(Array.isArray(m.skills)?m.skills.join(', '):String(m.skills));if(x)return+x[1]}return abOf(t,ab)}
/* --- przesuwanie: popchnięcie / przyciągnięcie o N stóp (do 8 kierunków, w granicach mapy) --- */
function pushTok(src,tgt,ft,pull){
  const g=S.grid,a=tokenCenter(src),b=tokenCenter(tgt);let dx=b.x-a.x,dy=b.y-a.y;if(pull){dx=-dx;dy=-dy}
  const ang=Math.atan2(dy,dx),sx=Math.round(Math.cos(ang)),sy=Math.round(Math.sin(ang));let n=Math.round(ft/5);
  if(pull)n=Math.min(n,Math.max(0,Math.round(Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y))/g)-1));
  const x=Math.max(0,Math.min(S.w-g,tgt.x+sx*n*g)),y=Math.max(0,Math.min(S.h-g,tgt.y+sy*n*g));
  if(x!==tgt.x||y!==tgt.y)send({k:'move',id:tgt.id,x,y,forced:1});
}
/* --- zastosowanie efektu z tabeli na celu --- */
function riderFx(r,o){
  const f=Object.assign({},r);delete f.on;
  if(f.c==='$pick')f.c=PICK_C[o.pick]||'custom';if(f.n==='$pick')f.n=o.pick;
  if(o.pick&&f.curse)f.note=o.pick;if(o.pick&&f.c==='commanded')f.n='Command: '+o.pick;
  if(f.r==null)f.r=o.r||0;if(f.es)f.es={ab:f.es,dc:o.dc};if(f.esc)f.esc=Object.assign({dc:o.dc},f.esc);
  if(f.esDmg&&!f.es)f.esDmg={ab:o.save||'wis',dc:o.dc};else if(f.esDmg)f.esDmg=f.es;
  if(f.thp==='mod')f.thp=Math.max(1,o.mod||1);if(f.inc)f.c=f.c;
  f.src=o.src;if(o.conc)f.conc=1;f.srcName=o.spell;if(!f.n)f.n=(CONDS[f.c]||[])[1]||o.spell;
  return f;
}
function applyRiders(a){
  const sid=a.sid,r=SPELL_RIDERS[sid];if(!r||!(r.fx||[]).length)return;const caster=tokById(a.cid),sp=getSpell(sid)||{};
  const info=caster&&caster.sheet&&caster.sheet.info,o={src:a.cid,conc:!!a.conc,spell:sp.name||sid,dc:a.dc||(info&&info.spellDc)||13,save:sp.save,pick:a.pick,
    r:durRounds(sp.duration),mod:info&&info.spellAb?abMod((info.abilities||{})[info.spellAb]||10):3};
  const sv={},ht={};(a.sv||[]).forEach(x=>sv[x[0]]=x[3]);(a.atk||[]).forEach(x=>ht[x[0]]=x[4]);
  (a.ids||[]).forEach(id=>{const t=tokById(id);if(!t)return;
    r.fx.forEach(rd=>{
      const ok=rd.on==='all'?true:rd.on==='fail'?(id in sv?!sv[id]:!(id in ht)):rd.on==='hit'?(ht[id]==='hit'||ht[id]==='crit'||ht[id]==='auto'):false;
      if(!ok)return;
      if(rd.hpMax&&t.sheet&&t.sheet.hp>rd.hpMax){addFx(id,riderFx({c:'custom',n:'Power Word Stun (Speed 0)',spd0:1,r:1,u:'srcStart'},o));return}
      if(rd.push){if(caster)pushTok(caster,t,rd.push);return}
      if(rd.c==='commanded'&&a.pick==='Grovel'){addFx(id,{c:'prone',src:a.cid})}
      if(rd.c==='charmed'&&rd.inc){addFx(id,riderFx(Object.assign({},rd,{c:'incapacitated',inc:0}),o))}
      const f=riderFx(rd,o);if(rd.noreact&&t.sheet&&t.sheet.econ)econSet(t,{r:0});
      if(f.c==='frightened'&&fxOf(t).some(x=>/Heroism/.test(x.n)))return;
      addFx(id,f);
    })});
}
/* --- grapple: lista zależności, przeciąganie, uwalnianie --- */
function dropGrapples(id,why){const list=[];S.tokens.forEach(t=>{const fx=fxOf(t);if(fx.some(f=>f.c==='grappled'&&f.src===id)){const gone=new Set(fx.filter(f=>f.c==='grappled'&&f.src===id).map(f=>f.id));list.push({id:t.id,p:{fx:fx.filter(f=>!gone.has(f.id)&&!gone.has(f.lnk))}})}});if(list.length){send({k:'sp',list});if(why)send({k:'sys',text:tr('grappleEnds',tokById(id)?tokById(id).name:'?')})}}
const _apply5=apply;
apply=function(a){
  let prev=null;if(a.k==='move'){const t=tokById(a.id);if(t)prev={x:t.x,y:t.y}}
  _apply5(a);
  if(a.k==='move'&&isHost&&prev&&!a.forced){const dx=a.x-prev.x,dy=a.y-prev.y;if(dx||dy)S.tokens.forEach(t=>{if(fxOf(t).some(f=>f.c==='grappled'&&f.src===a.id))send({k:'move',id:t.id,x:Math.max(0,Math.min(S.w-S.grid,t.x+dx)),y:Math.max(0,Math.min(S.h-S.grid,t.y+dy)),forced:1})})}
  if(a.k==='cast'&&isHost)setTimeout(()=>applyRiders(a),30);
};
/* --- ucieczka (grapple, Web, Entangle…) --- */
function escapeFx(t,f){
  const e=f.esc||{},abs=e.ab||['str','dex'],opts=abs.map(ab=>ab==='str'?['Athletics',skillOf(t,'athletics','str')]:['Acrobatics',skillOf(t,'acrobatics','dex')]).sort((x,y)=>y[1]-x[1]);
  const [sk,mod]=opts[0],dc=e.dc||10;econSet(t,{a:0});
  quickD20cb(t,`${tr('escape')} (${sk}) DC ${dc}`,mod,'check',sk==='Athletics'?'str':'dex',tot=>{
    if(tot>=dc){removeFx(t.id,f.id);send({k:'sys',text:tr('escapedLog',t.name,f.n)})}else send({k:'sys',text:tr('escapeFail',t.name,f.n)})});
}
function quickD20cb(t,label,mod,kind,ab,cb){
  const mode=rollModeOf(t,kind,ab);mod-=d20Pen(t);const n=mode==='n'?1:2;
  diceFx(Array.from({length:n},()=>({s:20})),vals=>(mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0])+mod,`${t.name}: ${label}`,vals=>{
    const r=mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0];
    send({k:'roll',who:t.name,expr:`${label}${mode==='n'?'':' ('+modeLbl(mode)+')'} 1d20${sg(mod)}`,rolls:vals,total:r+mod});cb&&cb(r+mod,r)});
}
/* --- rzut obronny celu (używany przez grapple, shove, Topple, powtarzane rzuty) --- */
function rollSaveFor(t,ab,dc,o){
  o=o||{};let mode=o.mode||rollModeOf(t,'save',ab);if(o.adv)mode=modeOf(true,mode==='d');
  const a=rnd(20),b=rnd(20),r=mode==='a'?Math.max(a,b):mode==='d'?Math.min(a,b):a,m=saveMod(t,ab),bn=d20Bonus(t,'save'),af=autoFailSave(t,ab);
  return{r,m:m+bn.v,mode,pass:af?false:r+m+bn.v>=dc,af,txt:`${mode==='n'?'':'['+modeLbl(mode)+'] '}${af?tr('autoFail'):`${r}${sg(m)}${bn.txt} = ${r+m+bn.v}`}`};
}
addI18n({grapple:'Grapple',shove:'Shove',shovePush:'Push 5 ft',shoveProne:'Knock Prone',escape:'Escape',escapedLog:'{0} escapes: {1}.',escapeFail:'{0} fails to escape: {1}.',grappleEnds:'{0} releases its grapples.',
  grappleNote:'Target saves (STR or DEX, its better) vs DC 8 + STR + Prof. Replaces one attack.',grTooBig:'{0} is too large to grapple/shove.',grappleLog:'{0} grapples {1}!',shoveLog:'{0} shoves {1}: {2}.',resistLog:'{0} resists ({1}).',
  mastery:'Mastery',nonlethal:'Knock out instead of kill',knockedOut:'{0} is knocked out (Unconscious, stable).',smite:'Divine Smite',smiteNone:'no smite',grazeLog:'{0} grazes {1}: {2} damage.',toppleLog:'{0}: Topple — {1} CON save DC {2}: {3}',
  riderL:'On hit',applyFx:'Apply effect',fxCastLog:'<b>{0}</b> casts <b>{1}</b> on {2} target(s)',esLog:'{0} repeats the save vs {1} (DC {2}): {3} {4}',choice:'Choice',noDmgShort:'effect only'},
 {grapple:'Pochwycenie',shove:'Pchnięcie',shovePush:'Odepchnij 5 ft',shoveProne:'Przewróć',escape:'Uwolnij się',escapedLog:'{0} uwalnia się: {1}.',escapeFail:'{0} nie zdołał się uwolnić: {1}.',grappleEnds:'{0} puszcza pochwyconych.',
  grappleNote:'Cel rzuca obronny (SIŁ lub ZRĘ, lepszy) przeciw ST 8 + SIŁ + biegłość. Zastępuje jeden atak.',grTooBig:'{0} jest za duży, by go pochwycić/pchnąć.',grappleLog:'{0} chwyta {1}!',shoveLog:'{0} pcha {1}: {2}.',resistLog:'{0} się opiera ({1}).',
  mastery:'Mistrzostwo',nonlethal:'Ogłusz zamiast zabić',knockedOut:'{0} traci przytomność (nieprzytomny, stabilny).',smite:'Boskie Porażenie',smiteNone:'bez porażenia',grazeLog:'{0} drasnął {1}: {2} obrażeń.',toppleLog:'{0}: Topple — {1} rzut KON ST {2}: {3}',
  riderL:'Przy trafieniu',applyFx:'Nałóż efekt',fxCastLog:'<b>{0}</b> rzuca <b>{1}</b> na {2} cel(e)',esLog:'{0} powtarza rzut przeciw {1} (ST {2}): {3} {4}',choice:'Wybór',noDmgShort:'tylko efekt'});

/* pasek czaru: wybór wariantu (Command, Blindness/Deafness, Eyebite…) */
function castPickUi(){
  let sel=$('#cbPickFx');if(!sel){sel=document.createElement('select');sel.id='cbPickFx';$('#cbAuto').before(sel);sel.onchange=()=>{if(cast)cast.pick=sel.value}}
  const pk=castSpell&&castSpell.pick;sel.hidden=!pk||!cast||cast.stage==='pick';
  if(pk&&cast){if(sel.dataset.sp!==castSpell.id){sel.innerHTML='';pk.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;sel.append(o)});sel.dataset.sp=castSpell.id}
    if(!cast.pick)cast.pick=pk[0];sel.value=cast.pick}
  $('#cbAuto').textContent=hasDmg(castSpell)?tr('cbAuto'):'✨ '+tr('applyFx');
  if(!hasDmg(castSpell))$('#cbManual').hidden=true;
}
function breakInvis(t){if(!t)return;const f=fxOf(t),n=f.filter(x=>!x.brk);if(n.length!==f.length)send({k:'sp',id:t.id,p:{fx:n}})}
