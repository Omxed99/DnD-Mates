/* ================= m50: czary z paczek — automatyczne efekty z opisu (stany, powtarzany rzut, obrażenia co turę, leczenie, PW tymczasowe, smite'y, dodatkowe obrażenia broni) ================= */
const CN50='Blinded|Charmed|Deafened|Frightened|Grappled|Incapacitated|Paralyzed|Petrified|Poisoned|Prone|Restrained|Stunned|Unconscious|Invisible';
const NUM50={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12};
const SKIP50=new Set(['dispel-evil-and-good','magic-circle','antipathy-sympathy','imprisonment','modify-memory','dream','divine-word','holy-aura','conjure-elemental','conjure-fey','contact-other-plane','magic-jar','symbol','prismatic-spray','prismatic-wall','cacophonic-shield']);
const dmgT50=w=>{const t=String(w||'').toLowerCase();return DMG_TYPES.some(d=>d[0]===t)?t:null};
/* efekty z tekstu (czar) */
function fx50(s,txt){const T0=String(txt||'');const t=String(txt||'').split(/(?<=[.!])\s+/).filter(x=>!/\bend(?:s|ing)?\b (?:the|one|any|that|an?)\b|immune|can't be|Advantage on saving throws|\bremov|suppress|cur(?:e|es|ing)\b/i.test(x)).join(' ');const out=[];const ab=s.save||null;
  const rep=/repeats? the save at the end of each of its turns|at the end of each of its turns,[^.]{0,40}(?:repeats?|makes?) (?:the|a) [\w ]*sav/i.test(T0);
  let u=/until the end of (?:its|the target's) next turn/i.test(T0)?'end':/until the start of your next turn/i.test(T0)?'srcStart':/until the end of your next turn/i.test(T0)?'srcEnd':'';
  const inst=/Instantaneous/i.test(s.duration||'')&&!s.concentration;
  const cs=[...new Set([...t.matchAll(new RegExp('\\b(?:has|have|gains?|is|becomes?|falls?) (?:the )?('+CN50+')(?: condition)?\\b','gi'))].map(m=>m[1].toLowerCase()))].filter(c=>c!=='invisible'||!ab);
  if(cs.length>2)return[];
  cs.forEach(c=>{const f={c,on:ab?'fail':s.attack?'hit':'all'};const uu=u||(inst&&c!=='prone'?'end':'');if(uu)f.u=uu;if(rep&&ab)f.es=ab;out.push(f)});
  const og=new RegExp('takes? (\\d+d\\d+(?: ?\\+ ?\\d+)?) (\\w+) damage at the (?:start|end) of each of (?:its|their) turns|at the (?:start|end) of each of (?:its|their) turns[^.]*?takes? (\\d+d\\d+(?: ?\\+ ?\\d+)?) (\\w+) damage','i').exec(t);
  if(og){const d=(og[1]||og[3]).replace(/\s/g,''),ty=dmgT50(og[2]||og[4]);if(ty){const f={c:'custom',n:s.name+' ⟳',on:ab?'fail':s.attack?'hit':'all',sod:{d,t:ty}};if(rep&&ab)f.sod.ab=ab;out.push(f)}}
  const sb=/subtracts? (?:1d|a d)(\d+) from (?:the |its |their )?(?:next )?(saving throws?|attack rolls?)/i.exec(t);
  if(sb)out.push({c:'custom',n:s.name+' −1d'+sb[1],on:ab?'fail':s.attack?'hit':'all',[/sav/i.test(sb[2])?'svB':'atkB']:-(+sb[1]),u:u||'srcEnd',es:rep&&ab?ab:undefined});
  if(/can't take Reactions/i.test(t))out.push({c:'noreact',n:s.name+': no Reactions',on:ab?'fail':'all',u:u||'srcStart'});
  if(/(?:its|their) Speed (?:is|becomes) 0|Speed is reduced to 0/i.test(t))out.push({c:'custom',n:s.name+': Speed 0',on:ab?'fail':'all',spd0:1,u:u||''});
  if(/has Disadvantage on attack rolls/i.test(t)&&!cs.length)out.push({c:'custom',n:s.name,on:ab?'fail':'all',atkDis:1,u:u||''});
  return out}
function aug50(s){if(!s||s.__a50)return;s.__a50=1;try{const d=String(s.desc||''),h=String(s.higher||'');
  const known=SPELL_RIDERS[s.id]||SPELL_DICE[s.id]||(typeof SMITES!=='undefined'&&SMITES[s.id]);if(known)return;
  /* smite: akcja bonusowa po trafieniu bronią */
  if(s.id==='divine-smite')return;
  const smite=/Bonus Action/i.test(s.castingTime||'')&&(/\bSmite\b/.test(s.name)||/after (?:you )?hit(?:ting)? (?:a |the )?(?:target|creature) with an? (?:Melee )?(?:weapon|attack)|Unarmed Strike/i.test(d+' '+(s.castingTime||'')));
  if(smite&&s.dice&&s.type&&typeof SMITES!=='undefined'){const p=parseDmgExpr(s.dice);if(p){const push=/pushed? (?:up to )?(\d+) feet/i.exec(d);
    SMITES[s.id]={lv:s.level||1,n:p.n,s:p.s,t:s.type,melee:/Melee weapon|melee attack/i.test(d)?1:0,gen:{save:s.save,fx:!s.save?[]:fx50(s,d).map(f=>Object.assign(f,{on:undefined})),push:push?+push[1]:0,prone:/(?:knocked |has the )Prone/i.test(d)}};return}}
  /* leczenie / tymczasowe PW (czary bez obrażeń) */
  if(!s.dice&&!/\d+d\d+ \w+ damage/i.test(d)&&!/summon|conjure/i.test(s.name+' '+d.slice(0,200))){let m=/regains? (?:a number of )?Hit Points equal to (\d+d\d+|\d+)( \+ your spellcasting ability modifier)?/i.exec(d)||/regains? (\d+d\d+(?: ?\+ ?\d+)?|\d+) Hit Points/i.exec(d);let ty='healing';
    if(!m){m=/gains? (\d+d\d+(?: ?\+ ?\d+)?|\d+) Temporary Hit Points/i.exec(d)||/Temporary Hit Points equal to (\d+d\d+|\d+)( \+ your spellcasting ability modifier)?/i.exec(d);ty='temphp'}
    if(m){s.dice=m[1].replace(/\s/g,'');s.type=ty;s.addMod=/spellcasting ability modifier/i.test(m[0])?1:0;s.heal=1;s.ally=1;s.selfOk=1;s.save=null;
      if(!SHAPES.includes(s.shape))s.shape='single';const r=/up to (\w+) (?:willing )?creatures/i.exec(d);if(r&&s.shape==='single'){const n=NUM50[r[1].toLowerCase()]||+r[1]||1;s.rays={base:n,perSlot:/one additional creature for each/i.test(h)?1:0}}
      if(!s.scaling){const sc=scalingFromText(h)||(/(?:Hit Points|healing) increases by (\d+d\d+) for each (?:spell )?slot level above (\d)/i.exec(h)||[]).slice(1);if(sc&&sc.dice)s.scaling=sc;else if(sc&&sc[0])s.scaling={dice:sc[0],above:+sc[1]}}
      if(!s.range)s.selfOnly=s.selfOnly||0;return}}
  /* dodatkowe obrażenia broni (buff na siebie / dotyk) */
  const wd=/(?:weapon|weapon attacks?|attacks? with (?:a |that )?weapon)[^.]{0,90}?(?:deals?|deal) an extra (\d+d\d+) (\w+) damage|deals? an extra (\d+d\d+) (\w+) damage[^.]{0,40}(?:weapon|on a hit)/i.exec(d);
  if(wd&&!s.save&&!s.attack&&(s.range||0)<=5){const dd=wd[1]||wd[3],ty=dmgT50(wd[2]||wd[4]);if(ty){SPELL_RIDERS[s.id]={sh:'single',save:null,ally:1,self:1,fx:[{c:'custom',n:s.name,on:'all',wdm:dd,wdt:ty}]};augSpell(s);return}}
  /* stany i efekty po rzucie / trafieniu */
  if(!s.save&&!s.attack)return;if(SKIP50.has(s.id)||(!s.range&&!SHAPES.includes(s.shape)))return;const fx=fx50(s,d);if(fx.length){s.__g50=1;const rr=/up to (\w+) creatures/i.exec(d);const r={fx};if(rr&&!SHAPES.includes(s.shape)){const n=NUM50[rr[1].toLowerCase()]||+rr[1]||1;r.sh='single';r.rays={base:n,perSlot:/one additional creature for each/i.test(h)?1:0}}
    SPELL_RIDERS[s.id]=r;augSpell(s)}}catch(e){console.error(e)}}
function augAll50(){(CAT.spells||[]).forEach(aug50)}
augAll50();
const _lc50=loadCatalog;loadCatalog=async function(){const r=await _lc50.apply(this,arguments);augAll50();setTimeout(()=>{try{refreshSpellLists()}catch(e){}},0);return r};

/* smite'y z opisu: rzut obronny i efekty po trafieniu */
const _ah50=afterHit;afterHit=function(t,g,o,abm){const sm=typeof smParse==='function'?smParse(K&&K.smsp):null;_ah50.apply(this,arguments);try{if(!sm||!sm.d||!sm.d.gen||!g)return;const G=sm.d.gen,i=infoOf(t)||{},dc=i.spellDc||13,sp=getSpell(sm.id)||{},nm=sp.name||sm.id;
  setTimeout(()=>{const k=tokById(g.id);if(!k||tokDown(k))return;let fail=true;
    if(G.save){const r=rollSaveFor(k,G.save,dc,mrOpt(k));fail=!r.pass;send({k:'sys',text:tr('sm50Log',k.name,nm,G.save.toUpperCase(),dc,r.txt,r.pass?'✓':'✗')})}
    if(!fail)return;const conc=!!sp.concentration,rd=durRounds(sp.duration);
    (G.fx||[]).forEach((f,n)=>{const x=Object.assign({},f,{src:t.id,srcName:nm,r:f.u?0:rd});if(x.es)x.es={ab:x.es,dc};if(x.sod&&x.sod.ab)x.sod=Object.assign({},x.sod,{dc});if(conc)x.conc=1;if(!x.n)x.n=(CONDS[x.c]||[])[1]||nm;setTimeout(()=>addFx(k.id,x),40*(n+1))});
    if(G.push)pushTok(t,k,G.push);if(G.prone&&!(G.fx||[]).some(f=>f.c==='prone'))addFx(k.id,{c:'prone',src:t.id})},420)}catch(e){console.error(e)}};

addI18n({sm50Log:'✨ {0}: {1} — {2} save DC {3}: {4} {5}'},{sm50Log:'✨ {0}: {1} — rzut {2} ST {3}: {4} {5}'});

/* dopisz ST do obrażeń co turę z czarów (riderFx uzupełnia tylko es) */
const _rf50=riderFx;riderFx=function(r,o){const f=_rf50.apply(this,arguments);try{if(f.sod&&f.sod.ab&&!f.sod.dc)f.sod=Object.assign({},f.sod,{dc:o.dc})}catch(e){}return f};
