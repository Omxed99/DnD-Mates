/* ================= m51: losowe tabele akcji (Eye Rays), formy i przemiany potworów, przywołania z czarów (statystyki zależne od poziomu i rzucającego) ================= */

/* ---------- 1. losowe tabele akcji: „roll 1d10” + lista „• 1: Charm Ray …” ---------- */
const _pma51=parseMonAct;parseMonAct=function(str){const o=_pma51(str);try{const body=String(o.body||'');if(!/•\s*\d+(?:\s*[–-]\s*\d+)?:/.test(body))return o;
  const die=/\broll (?:a )?1?d(\d+)\b/i.exec(body);if(!die)return o;const rows=[];
  body.split(/\n|•/).forEach(l=>{const m=/^\s*(\d+)(?:\s*[–-]\s*(\d+))?:\s*([^.]+?)\s+((?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) Saving Throw:[\s\S]*|(?:Melee|Ranged) Attack Roll:[\s\S]*)$/.exec(l.trim());
    if(!m)return;const p2=parseMonAct(m[3].trim()+'. '+m[4].trim());if(!p2||!(p2.kind==='atk'||p2.kind==='save'))return;
    const rg=/within (\d+) feet/i.exec(body);if(rg&&p2.kind==='save'&&!p2.area){p2.range=+rg[1];p2.single=1}rows.push({lo:+m[1],hi:+(m[2]||m[1]),op:p2})});
  if(rows.length>=2){o.kind='rand';o.die=+die[1];o.rows=rows;o.noRepeat=/reroll if|reroll duplicates|already used that ray/i.test(body)}}catch(e){}return o};
function randPick(t,p,extra){const used=((t.sheet.mon||{}).rayUsed||{});const turn=S.combat?S.combat.r+':'+S.combat.t:'x';const u=(used.turn===turn?used.list||[]:[]).concat(extra||[]);
  let r=0,row=null,guard=0;do{r=rnd(p.die);row=p.rows.find(x=>r>=x.lo&&r<=x.hi);guard++}while((!row||(p.noRepeat&&u.includes(row.op.name)))&&guard<40);
  if(!row)return null;const nl=u.concat([row.op.name]);monPatch(t,m=>{m.rayUsed={turn,list:nl}});send({k:'sys',text:tr('randLog',t.name,p.name,p.die,r,row.op.name)});return row.op}
function seqResolve51(t){if(!K||!K.seq)return;const used=[K.opt&&K.opt.name?String(K.opt.name).split(': ').pop():''];K.seq=K.seq.map(x=>{if(!x||x.kind!=='rand')return x;const y=randPick(t,x,used);if(!y)return x;used.push(y.name);const z=JSON.parse(JSON.stringify(y));z.name=x.name+': '+y.name;return z})}
const _ss51=startStrike;startStrike=function(t,op){try{if(op&&op.kind==='rand'){const x=randPick(t,op);if(!x)return;const y=JSON.parse(JSON.stringify(x));y.name=op.name+': '+x.name;return _ss51(t,y)}}catch(e){console.error(e)}return _ss51.apply(this,arguments)};
/* odsyłacze („uses Eye Rays”) mogą prowadzić do tabeli; menu ataku pokazuje tabelę jako jedną opcję */
const _rt51=refTargets;refTargets=function(t,p){const r=_rt51(t,p);try{const R=p.ref||{};const all=monAll49(t);R.uses.concat(R.atk).forEach(n=>{const x=all.find(z=>z.kind==='rand'&&nrm49(z.name)===nrm49(n));if(x&&!r.some(y=>nrm49(y.name)===nrm49(x.name)))r.push(x)})}catch(e){}const seen=new Set();return r.filter(x=>{const k=x.kind+'|'+nrm49(x.name);if(seen.has(k))return false;seen.add(k);return true})};
const _mso51=monStrikeOpts;monStrikeOpts=function(t){const o=_mso51(t);try{const m=t.sheet.mon;if(m)monLines(m.actions).concat(monLines(m.bonusActions)).forEach(a=>{const p=parseMonAct(a);if(p.kind==='rand')o.push(p)})}catch(e){}return o};
/* sekwencje (Multiattack „uses Eye Rays three times”): każdy promień losowany osobno */
const _ss51b=startStrike;startStrike=function(t,op){const r=_ss51b.apply(this,arguments);try{if(K&&K.seq&&K.seq.some(x=>x&&x.kind==='rand'))seqResolve51(t)}catch(e){}return r};

/* ---------- 2. formy potworów („(Wolf or Hybrid Form Only)”) i przemiana w innego potwora ---------- */
function formsOf(mon){if(!mon)return{list:[],trueF:''};const set=new Set();const lines=['actions','bonusActions','reactions','legendary','traits'].flatMap(k=>mon[k]||[]);
  lines.forEach(l=>{const m=/\(([^)]*?) Forms? Only\)/i.exec(String(l).split('.')[0]);if(m)m[1].split(/,\s*|\s+or\s+/).forEach(x=>x&&set.add(cap1(x.trim().toLowerCase())))});
  const ss=lines.find(l=>/^Shape-?Shift/i.test(String(l)))||'';const tf=/(?:returns? to|revert(?:s|ing)? to) its true (\w+(?:[- ]\w+)?) form/i.exec(ss);const trueF=tf?cap1(tf[1].toLowerCase()):'';if(trueF)set.add(trueF);
  return{list:[...set],trueF,ss:String(ss)}}
const formOk=(t,name)=>{const m=/\(([^)]*?) Forms? Only\)/i.exec(String(name||''));if(!m)return true;const cur=(t.sheet.form||formsOf(t.sheet.mon).trueF||'').toLowerCase();if(!cur)return true;
  return m[1].split(/,\s*|\s+or\s+/).some(x=>x.trim().toLowerCase()===cur)};
const _mso51b=monStrikeOpts;monStrikeOpts=function(t){const o=_mso51b(t);try{if(t.sheet&&t.sheet.mon&&formsOf(t.sheet.mon).list.length)return o.filter(x=>formOk(t,x.name))}catch(e){}return o};
const _ml51=monLegendary;monLegendary=function(t){const o=_ml51(t);try{return o.filter(x=>formOk(t,x.name))}catch(e){return o}};
function formMenu(t){const mon=t.sheet.mon;if(!mon)return;const F=formsOf(mon),cur=t.sheet.form||F.trueF;const items=F.list.map(f=>({label:(f===cur?'● ':'')+f,sub:f===F.trueF?tr('trueForm'):'',fn:()=>{send({k:'sp',id:t.id,p:{form:f===F.trueF?null:f}});send({k:'sys',text:tr('formLog',t.name,f)})}}));
  items.push({label:'🐾 '+tr('formOther'),sub:tr('formOtherS'),fn:()=>{const q=prompt(tr('formOtherQ'),'');if(!q)return;const m=CAT.monsters.find(x=>x.name.toLowerCase()===q.toLowerCase())||CAT.monsters.find(x=>x.name.toLowerCase().includes(q.toLowerCase()));if(!m)return say(tr('compNone'),'sys');shapeInto(t,m)}});
  if(t.sheet.monOrig)items.unshift({label:'↩ '+tr('formBack',t.sheet.monOrig.name),sub:'',fn:()=>shapeBack(t)});listPick('🔄 '+t.name,items)}
function shapeInto(t,m){const s=t.sheet;const orig=s.monOrig||{mon:s.mon,ac:s.ac,resist:s.resist,vulnerable:s.vulnerable,immune:s.immune,name:s.mon&&s.mon.name,info:s.info};
  send({k:'sp',id:t.id,p:{monOrig:orig,mon:monSnap(m),ac:m.ac,resist:(m.resist||[]).slice(),vulnerable:(m.vulnerable||[]).slice(),immune:(m.immune||[]).slice(),form:null,info:m.stats?Object.assign({},s.info||{},{abilities:Object.assign({},m.stats)}):s.info}});
  send({k:'sys',text:tr('shapeLog',t.name,m.name)})}
function shapeBack(t){const o=t.sheet.monOrig;if(!o)return;send({k:'sp',id:t.id,p:{mon:o.mon,ac:o.ac,resist:o.resist,vulnerable:o.vulnerable,immune:o.immune,info:o.info,monOrig:null,form:null}});send({k:'sys',text:tr('shapeBackLog',t.name)})}
const _mh51=monHud;monHud=function(h){_mh51.apply(this,arguments);try{let b=$('#hudForm');if(!b){b=document.createElement('button');b.id='hudForm';h.insertBefore(b,$('#hudEdit'))}
  const t=selected,mon=t&&t.sheet&&t.sheet.mon;const F=mon?formsOf(mon):{list:[]};const show=!!mon&&isHost&&(F.list.length||F.ss||t.sheet.monOrig);b.hidden=!show;
  if(show){b.textContent='🔄 '+(t.sheet.monOrig?t.sheet.mon.name:(t.sheet.form||F.trueF||tr('formBtn')));b.onclick=()=>formMenu(t)}}catch(e){}};

/* ---------- 3. przywołania z czarów: statystyki z formuł (poziom czaru, modyfikatory rzucającego) ---------- */
const SPIRIT=()=>(CAT.monsters||[]).filter(m=>m.summonSpell);
function spiritReg(){SPIRIT().forEach(m=>{if(!SUMMON_SP[m.summonSpell]||SUMMON_SP[m.summonSpell].kind==='spirit'){SUMMON_SP[m.summonSpell]={kind:'spirit'};const s=getSpell(m.summonSpell);if(s){s.__augs=0;summonAug(s)}}})}
spiritReg();const _lc51=loadCatalog;loadCatalog=async function(){const r=await _lc51.apply(this,arguments);try{spiritReg()}catch(e){}return r};
const variantsOf=m=>{const set=new Set();const txt=[m.hpF,m.acF].concat(m.traits||[],m.actions||[],m.bonusActions||[],m.reactions||[]).join('\n');[...txt.matchAll(/\(([A-Z][\w ,]*?)(?: and ([A-Z]\w+))? Only\)/gi)].forEach(x=>{x[1].split(/,\s*|\s+or\s+|\s+and\s+/).forEach(v=>{v=v.trim();if(v&&!/Form$/i.test(v))set.add(cap1(v.toLowerCase()))});if(x[2])set.add(cap1(x[2].toLowerCase()))});return[...set]};
function spiritMon(m,variant,L,caster){const i=(caster&&caster.sheet&&caster.sheet.info)||{};const pb=i.prof||2,atk=i.spellAtk!=null?i.spellAtk:pb+abMod((i.abilities||{})[i.spellAb||'wis']||10),dc=i.spellDc||(8+atk);
  const amod=a=>abMod((i.abilities||{})[a]||10);const V=String(variant||'').toLowerCase();const okV=s=>{const m2=/\(([^)]*?) Only\)/i.exec(String(s));if(!m2||/Form/i.test(m2[1]))return true;return !V||m2[1].toLowerCase().split(/,\s*|\s+or\s+|\s+and\s+/).some(x=>x.trim()===V)};
  const evalF=(f,def)=>{let s=String(f||'');if(!s)return def;const parts=s.split(/\s+or\s+/);let base=null;
    parts.forEach(p=>{const n=/^\s*(\d+)/.exec(p);if(!n)return;const vm=/\(([^)]*?) only\)/i.exec(p);if(base==null&&(!vm||(V&&vm[1].toLowerCase().split(/,\s*|\s+and\s+|\s+or\s+/).some(x=>x.trim()===V))))base=+n[1]});if(base==null){const n=/(\d+)/.exec(s);base=n?+n[1]:def}
    let v=base;if(/\+ the spell's level|plus the spell's level|\+ \d+ per spell level|\d+ per spell level/i.test(s)){const k=/(\d+) per spell level/i.exec(s);v+=k?+k[1]*L:/the spell's level/i.test(s)?L:0}
    const each=/\+ (\d+) for each spell level above (\d+)/i.exec(s);if(each)v+=+each[1]*Math.max(0,L-+each[2]);
    const ex=/\+ (\d+) \(([^)]*?) only\)/i.exec(s);if(ex&&V&&ex[2].toLowerCase().split(/,\s*|\s+and\s+/).some(x=>x.trim()===V))v+=+ex[1];
    const tl=/(?:plus |\+ )?(\w+) times your (\w+) level/i.exec(s);if(tl&&caster){const k=NUMW[tl[1].toLowerCase()]||+tl[1]||1;v+=k*clsLv(i,tl[2].toLowerCase())}
    const am=/(?:plus|\+) your (\w+) modifier/i.exec(s);if(am){const a=({strength:'str',dexterity:'dex',constitution:'con',intelligence:'int',wisdom:'wis',charisma:'cha'})[am[1].toLowerCase()];if(a)v+=amod(a)}
    return Math.max(1,v)};
  const fixLine=l=>{let s=String(l);s=s.replace(/\s*\([^)]*? Only\)\s*/i,m=>/Form/i.test(m)?m:'').replace(/\s+\./,'.');s=s.replace(/\s*\+\s*summonSpellLevel/gi," + the spell's level");
    s=s.replace(/Bonus equals your spell attack modifier/gi,sg(atk)).replace(/your spell save DC/gi,'DC '+dc).replace(/equals your spell save DC/gi,dc).replace(/DC equals your spell save DC/gi,'DC '+dc);
    s=s.replace(/a number of ((?:[A-Z][\w']* )*)attacks equal to half this spell's level(?: \(round down\))?/i,(a,w)=>{const n=Math.max(1,Math.floor(L/2));return['','one','two','three','four','five'][n]+' '+(w||'')+(n>1?'attacks':'attack')});
    s=s.replace(/(\d+)d(\d+)((?:\s*\+\s*\d+)*)((?:\s*(?:\+|plus)\s*(?:the spell's level|this spell's level|your \w+ modifier|your Proficiency Bonus))+)/gi,(all,n,d,flat,ext)=>{let k=0;(flat.match(/\d+/g)||[]).forEach(x=>k+=+x);
      if(/spell's level/i.test(ext))k+=L;const am=/your (\w+) modifier/i.exec(ext);if(am){const a=({strength:'str',dexterity:'dex',constitution:'con',intelligence:'int',wisdom:'wis',charisma:'cha'})[am[1].toLowerCase()];if(a)k+=amod(a)}if(/Proficiency Bonus/i.test(ext))k+=pb;
      const avg=Math.floor(+n*(+d+1)/2)+k;return`${avg} (${n}d${d}${k?(k>0?' + ':' - ')+Math.abs(k):''})`});
    s=s.replace(/Hit: (?!\d+ \()(\d+d\d+(?: [+-] \d+)?)/g,(a,x)=>{const p=parseDmgExpr(x.replace(/\s/g,''));return p?`Hit: ${Math.floor(p.n*(p.s+1)/2)+(p.f||0)} (${x})`:a});
    s=s.replace(/((?:Bludgeoning|Piercing|Slashing|Acid|Cold|Fire|Force|Lightning|Necrotic|Poison|Psychic|Radiant|Thunder))(?:, (?:Bludgeoning|Piercing|Slashing|Acid|Cold|Fire|Force|Lightning|Necrotic|Poison|Psychic|Radiant|Thunder))*,? or (?:Bludgeoning|Piercing|Slashing|Acid|Cold|Fire|Force|Lightning|Necrotic|Poison|Psychic|Radiant|Thunder) damage(?: \(your choice[^)]*\))?/g,'$1 damage');
    return s};
  const c=JSON.parse(JSON.stringify(m));['traits','actions','bonusActions','reactions','legendary'].forEach(k=>{c[k]=(c[k]||[]).filter(okV).map(fixLine)});
  c.ac=evalF(m.acF,m.ac||10);c.hp=evalF(m.hpF,m.hp||10);c.name=m.name+(variant?' ('+variant+')':'');c.desc=(c.desc?c.desc+'\n':'')+tr('spiritDesc',L);if(m.pbNote)c.traits=(c.traits||[]).concat([`Proficiency. ${tr('spiritPb',pb)}`]);
  return c}
const _sp51=summonPanel;summonPanel=function(t,sid,slot){try{const def=SUMMON_SP[sid];if(def&&def.kind==='spirit'){const sp=getSpell(sid)||{},L=Math.max(slot||0,sp.level||1);
    const mons=SPIRIT().filter(m=>m.summonSpell===sid);const items=[];mons.forEach(m=>{const vs=variantsOf(m);(vs.length?vs:['']).forEach(v=>items.push({label:m.name+(v?' — '+v:''),sub:`${tr('level')} ${L}`,fn:()=>{
        S.tokens.filter(x=>x.sheet&&x.sheet.summoner===t.id&&x.sheet.summonSid===sid).forEach(x=>send({k:'del',id:x.id}));
        const c=spiritMon(m,v,L,t);const id=summonPlace(t,c,`${c.name} (${t.name})`,{kind:'spirit',conc:!!sp.concentration,color:'#a8e0ff'});
        setTimeout(()=>{const k=tokById(id);if(k)send({k:'sp',id,p:{summonSid:sid,hp:c.hp,maxHp:c.hp,ac:c.ac}})},120);send({k:'sys',text:tr('spiritLog',t.name,c.name,L)})}}))});
    if(items.length)return listPick('🐾 '+(sp.name||sid),items)}}catch(e){console.error(e)}return _sp51.apply(this,arguments)};
/* koncentracja: gdy rzucający ją traci, przywołaniec znika */
const _ap51=apply;apply=function(a){let before=null;try{if(isHost&&a&&a.k==='sp'&&a.p&&'conc' in a.p){const t=tokById(a.id);before=t&&t.sheet&&t.sheet.conc&&t.sheet.conc.sid}}catch(e){}
  const r=_ap51.apply(this,arguments);
  try{if(before){const t=tokById(a.id);const now=t&&t.sheet&&t.sheet.conc&&t.sheet.conc.sid;if(now!==before)S.tokens.filter(x=>x.sheet&&x.sheet.summoner===a.id&&x.sheet.summonConc&&(!x.sheet.summonSid||x.sheet.summonSid===before)).forEach(x=>{send({k:'del',id:x.id});send({k:'sys',text:tr('spiritGone',x.name)})})}}catch(e){}
  return r};

/* zachowaj pola przywołań i form w paczkach */
const _cp51=cleanPack;cleanPack=function(raw){const out=_cp51(raw);try{const src=new Map(((raw&&raw.monsters)||[]).filter(x=>x&&x.id).map(x=>[x.id,x]));
  (out.monsters||[]).forEach(m=>{const r=src.get(m.id);if(!r)return;['summonSpell','summonClass','acF','hpF','pbNote'].forEach(k=>{if(typeof r[k]==='string')m[k]=r[k].slice(0,300)});['traits','actions','bonusActions','reactions','legendary'].forEach(k=>{if(Array.isArray(r[k])&&r[k].some(x=>typeof x==='string'&&x.length>1990))m[k]=r[k].filter(x=>typeof x==='string').slice(0,60).map(x=>x.slice(0,6000))});if(r.summonLvl)m.summonLvl=+r.summonLvl||0})}catch(e){}return out};

addI18n({randLog:'🎲 {0}: {1} — d{2} = {3} → {4}',trueForm:'true form',formLog:'🔄 {0} changes into its {1} form.',formOther:'Another creature…',formOtherS:'stat block from the catalog, HP kept',formOtherQ:'Change into which creature? (name from the catalog)',
  formBack:'Back to {0}',shapeLog:'🔄 {0} shape-shifts into {1} (Hit Points stay the same).',shapeBackLog:'🔄 {0} returns to its true form.',formBtn:'Form',
  spiritDesc:'Summoned with a level {0} slot. Acts right after its summoner; obeys commands (Bonus Action).',spiritPb:'Uses your Proficiency Bonus (+{0}).',spiritLog:'🐾 {0} summons {1} (level {2}).',spiritGone:'🐾 {0} disappears (Concentration ended).'},
 {randLog:'🎲 {0}: {1} — k{2} = {3} → {4}',trueForm:'prawdziwa forma',formLog:'🔄 {0} przybiera formę: {1}.',formOther:'Inne stworzenie…',formOtherS:'statystyki z katalogu, PW bez zmian',formOtherQ:'W jakie stworzenie się zmienia? (nazwa z katalogu)',
  formBack:'Powrót do: {0}',shapeLog:'🔄 {0} zmienia się w: {1} (PW bez zmian).',shapeBackLog:'🔄 {0} wraca do prawdziwej formy.',formBtn:'Forma',
  spiritDesc:'Przywołany slotem {0}. poziomu. Działa zaraz po przywołującym; słucha poleceń (akcja bonusowa).',spiritPb:'Używa twojej premii z biegłości (+{0}).',spiritLog:'🐾 {0} przywołuje: {1} (poziom {2}).',spiritGone:'🐾 {0} znika (koniec koncentracji).'});
/* Multiattack z tabelą (Eye Rays ×3): losuj każdy promień, także gdy sekwencję ustawiono po starcie */
const _str51=stRender;stRender=function(){try{if(K&&K.att){if(K.opt&&K.opt.kind==='rand'){const x=randPick(K.att,K.opt);if(x){const nm=K.opt.name;K.opt=JSON.parse(JSON.stringify(x));K.opt.name=nm+': '+x.name;K.rid={};(K.opt.riders||[]).forEach((r,i)=>K.rid[i]=!r.opt)}}
  if(K.seq&&K.seq.some(x=>x&&x.kind==='rand'))seqResolve51(K.att)}}catch(e){console.error(e)}return _str51.apply(this,arguments)};
/* Multiattack: „uses Eye Rays three times”, „uses Frightful Presence and makes two Claw attacks” */
const _mp51=multiPlan;multiPlan=function(t){const r=_mp51.apply(this,arguments);try{const mon=t.sheet&&t.sheet.mon;const ma=mon&&(mon.actions||[]).find(a=>/^Multiattack/i.test(a));if(!ma)return r;
  const all=monStrikeOpts(t);const by=n=>all.find(o=>nrm49(o.name)===nrm49(n));const T={once:1,twice:2,'two times':2,'three times':3,'four times':4};const uses=[];
  [...String(ma).matchAll(/\buses (?!Spellcasting)([A-Z][\w'’ -]+?)(?:\s+(once|twice|two times|three times|four times|\d+ times))?(?=[.,;]| and | or |$)/g)].forEach(m=>{const o=by(m[1]);if(!o)return;const n=T[m[2]]||parseInt(m[2])||1;for(let i=0;i<n;i++)uses.push(o)});
  if(!uses.length)return r;const expl=[];const re=/\b(one|two|three|four|five|six|\d+)\s+([A-Z][\w'’ -]*?)\s+attacks?\b/g;let m;while((m=re.exec(ma))){const n=NUMW[m[1].toLowerCase()]||+m[1]||1,o=by(m[2]);if(o)for(let i=0;i<n;i++)expl.push(o)}
  return{plan:uses.concat(expl),text:ma,alts:(r&&r.alts)||all}}catch(e){return r}};
