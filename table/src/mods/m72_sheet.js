
/* ================= m72: karta postaci — inspiracja, rzuty przeciw śmierci, stany, opis postaci ================= */
const BIO_F=[['appear',3],['pers',2],['ideals',2],['bonds',2],['flaws',2],['story',6]],BIO_S=['age','height','weight','eyes','hair','skin'];
const COND_ADD=['blinded','charmed','deafened','frightened','grappled','incapacitated','invisible','paralyzed','petrified','poisoned','prone','restrained','stunned','unconscious'];
function pgStatBar(){const t=smTok(),top=Q('.pgTop');if(!t||!top||!isPc(t))return;const old=Q('#pgStat');if(old)old.remove();const E=wzEl,s=t.sheet;
  const bar=E('div',{id:'pgStat',className:'pgStat'});
  /* inspiracja bohaterska */
  const hi=E('button',{className:'pgHi'+(hiHas(t)?' on':''),textContent:'✦ '+tr('heroicInsp'),title:tr('hiTip')});
  hi.onclick=e=>{e.preventDefault();const on=!hiHas(t);send({k:'sp',id:t.id,p:{hi:on?1:0}});send({k:'sys',text:tr(on?'hiGiven':'hiLost',t.name)})};bar.append(hi);
  /* rzuty przeciw śmierci */
  if(s.hp<=0||s.death){const d=s.death||{s:0,f:0},box=E('span',{className:'pgDeath'});
    if(d.dead)box.append(E('b',{textContent:'☠ '+tr('pgDead')}));
    else if(d.st)box.append(E('b',{textContent:'💤 '+tr('pgStable')}));
    else{box.append(E('b',{textContent:tr('deathSave')+':'}));
      const pips=(k,ic,cls)=>{const w=E('span',{className:'pips '+cls});for(let n=1;n<=3;n++){const b=E('button',{textContent:n<=(d[k]||0)?ic:'○',title:k==='s'?tr('pgSucc'):tr('pgFail')});
        b.onclick=e=>{e.preventDefault();const v=(d[k]||0)>=n?n-1:n;send({k:'sp',id:t.id,p:{death:Object.assign({s:0,f:0},d,{[k]:v})}})};w.append(b)}return w};
      box.append(pips('s','✔','ok'),pips('f','✖','bad'));const r=E('button',{textContent:'🎲 '+tr('pgRollDs')});r.onclick=e=>{e.preventDefault();deathSave(t)};box.append(r)}
    bar.append(box)}
  /* stany i wyczerpanie */
  const cw=E('span',{className:'pgConds'});const fx=fxOf(t).filter(f=>f.c&&CONDS[f.c]&&!f.hideBar);
  fx.forEach(f=>{const nm=f.c==='exhaustion'?`${CONDS.exhaustion[1]} ${+f.lv||1}`:(f.c==='custom'?f.n:(CONDS[f.c][1]));const ch=E('span',{className:'pgCond',title:f.c==='custom'?(f.note||f.n||''):(lang==='pl'&&typeof COND_PL!=='undefined'&&COND_PL[f.c])||CONDS[f.c][2]||''},document.createTextNode(`${CONDS[f.c][0]} ${nm}`));
    if(canCtl(t)){const x=E('button',{textContent:'×',title:tr('pgRm')});x.onclick=e=>{e.preventDefault();removeFx(t.id,f.id)};ch.append(x)}cw.append(ch)});
  if(canCtl(t)){const add=wzSel([['','+ '+tr('pgCondAdd')],...COND_ADD.map(c=>[c,CONDS[c][0]+' '+CONDS[c][1]]),['exhaustion',CONDS.exhaustion[0]+' '+CONDS.exhaustion[1]+' +1']],'',v=>{if(!v)return;
      if(v==='exhaustion'){const lv=exhLv(t),cur=fxOf(t).find(f=>f.c==='exhaustion');if(cur)removeFx(t.id,cur.id);addFx(t.id,{c:'exhaustion',lv:Math.min(6,lv+1),n:'Exhaustion '+Math.min(6,lv+1)})}
      else addFx(t.id,{c:v})});add.className='pgCondAdd';cw.append(add)}
  if(!fx.length)cw.prepend(E('small',{className:'smd',textContent:tr('pgNoConds')}));bar.append(cw);
  top.after(bar)}
function pgBioCard(){const i=smInfo,fe=Q('#pgFeat');if(!i||!fe||!i.classes)return;const old=Q('#pgBio');if(old)old.remove();const E=wzEl,b=i.bio||{};
  const set=(k,v)=>{i.bio=Object.assign({},i.bio||{},{[k]:v});smTouch()};
  const phys=E('div',{className:'pgBioS'});BIO_S.forEach(k=>{const inp=E('input',{type:'text',value:b[k]||''});inp.oninput=()=>set(k,inp.value);phys.append(E('label',{},E('small',{textContent:tr('bio_'+k)}),inp))});
  const sec=E('details',{id:'pgBio',className:'pgCard'});if(b.__open)sec.open=true;sec.ontoggle=()=>{i.bio=Object.assign({},i.bio||{},{__open:sec.open?1:0})};
  sec.append(E('summary',{},E('h3',{textContent:'📜 '+tr('bioH'),style:'display:inline'})),phys);
  BIO_F.forEach(([k,rows])=>{const ta=E('textarea',{rows,value:b[k]||''});ta.oninput=()=>set(k,ta.value);sec.append(E('label',{className:'pgBioF'},E('small',{textContent:tr('bio_'+k)}),ta))});
  fe.append(sec)}
{const _sv=smView;smView=function(){_sv();try{pgStatBar();pgBioCard()}catch(e){console.error(e)}}}

(()=>{const s=document.createElement('style');s.textContent=`
.pgStat{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:6px 0 2px;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--panel2,transparent)}
.pgStat .pgHi{border-radius:999px;padding:3px 10px;opacity:.65}.pgStat .pgHi.on{opacity:1;background:var(--accent,#c9a227);color:#111;font-weight:700}
.pgStat .pgDeath{display:flex;gap:6px;align-items:center}.pgStat .pips button{min-width:24px;padding:1px 4px}
.pgStat .pips.ok button{color:#3fb26b}.pgStat .pips.bad button{color:#e0564b}
.pgStat .pgConds{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.pgStat .pgCond{display:inline-flex;gap:2px;align-items:center;border:1px solid var(--line);border-radius:999px;padding:1px 4px 1px 8px;font-size:12px}
.pgStat .pgCond button{border:0;background:none;padding:0 4px;cursor:pointer}.pgStat .pgCondAdd{font-size:12px;max-width:160px}
#pgBio summary{cursor:pointer}#pgBio .pgBioS{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0}#pgBio .pgBioS input{width:100%}
#pgBio .pgBioF{display:block;margin-top:6px}#pgBio textarea{width:100%;resize:vertical}`;
  document.head.append(s);try{const sd=typeof sdoc!=='undefined'&&sdoc;if(sd&&sd!==document)sd.head.append(s.cloneNode(true))}catch(e){}})();
addI18n({heroicInsp:'Heroic Inspiration',hiTip:'Spend it to reroll any die immediately after rolling it. Click to give or remove.',hiLost:'{0} spends Heroic Inspiration.',pgDead:'Dead',pgStable:'Stable',pgSucc:'Success',pgFail:'Failure',pgRollDs:'Roll',
  pgCondAdd:'Condition',pgNoConds:'No conditions',pgRm:'Remove',bioH:'Character description',bio_appear:'Appearance',bio_pers:'Personality traits',bio_ideals:'Ideals',bio_bonds:'Bonds',bio_flaws:'Flaws',bio_story:'Backstory',
  bio_age:'Age',bio_height:'Height',bio_weight:'Weight',bio_eyes:'Eyes',bio_hair:'Hair',bio_skin:'Skin'},
 {heroicInsp:'Inspiracja bohaterska',hiTip:'Wydaj ją, by od razu przerzucić dowolną kość. Kliknij, aby dać albo zabrać.',hiLost:'{0} wydaje inspirację bohaterską.',pgDead:'Martwy',pgStable:'Ustabilizowany',pgSucc:'Sukces',pgFail:'Porażka',pgRollDs:'Rzuć',
  pgCondAdd:'Stan',pgNoConds:'Brak stanów',pgRm:'Usuń',bioH:'Opis postaci',bio_appear:'Wygląd',bio_pers:'Cechy osobowości',bio_ideals:'Ideały',bio_bonds:'Więzi',bio_flaws:'Wady',bio_story:'Historia',
  bio_age:'Wiek',bio_height:'Wzrost',bio_weight:'Waga',bio_eyes:'Oczy',bio_hair:'Włosy',bio_skin:'Skóra'});
