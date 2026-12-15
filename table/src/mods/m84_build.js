/* ================= m84: budowa postaci po jej stworzeniu =================
   1. Wybory z poziomów klasy: zwiększenie cech albo feat (4/8/12/16, wojownik 6/14, łotr 10), Epic Boon (19), Fighting Style.
      Każdy wybór jest zapisany w info.picks[slot] razem z tym, ile faktycznie dodał do cech (d), więc można go zmienić albo cofnąć.
   2. Respec: gracz bez zgody MG może tylko uzupełnić brakujące wybory; resztę edycji odblokowuje MG (info.edit) albo zasada „swobodnie”.
      Host pilnuje tego także po swojej stronie (hostGuard), więc zmiana nie przejdzie bokiem.
   3. Awans zapisuje wybór w info.picks, kreator zakłada nowy zapis (picksV=1).
   Postacie sprzed tej zmiany: istniejące featy trafiają do pasujących slotów, a puste sloty dostają stan „?” (do potwierdzenia przez MG). */
RULE_OPTS.pcedit={modes:['lock','free'],def:'lock'};
try{const g=RULE_GROUPS.find(x=>x[0]==='rgPlayers');if(g&&!g[1].includes('pcedit'))g[1].push('pcedit')}catch(e){}

const BD_FS={fighter:1,paladin:2,ranger:2};
function bdSlots(info){const out=[];
  (info.classes||[]).forEach(c=>{const L=Math.min(20,c.level|0);
    for(let l=1;l<=L;l++)if(asiLevel(c.name,l))out.push({id:c.name+':'+l,cls:c.name,lv:l,kind:l===19?'boon':'asi'});
    const fs=BD_FS[c.name];if(fs&&L>=fs)out.push({id:c.name+':fs',cls:c.name,lv:fs,kind:'fs'});
    if(c.name==='fighter'&&L>=7){let sn='';try{const s=subFor(info,'fighter');sn=s?s.name:''}catch(e){}if(/champion/i.test(sn||info.subclass||''))out.push({id:'fighter:fs7',cls:'fighter',lv:7,kind:'fs'})}});
  return out.sort((a,b)=>a.lv-b.lv||a.cls.localeCompare(b.cls))}
const bdPick=(info,id)=>(info.picks||{})[id]||{t:info.picksV?'':'?'};
/* slot „do uzupełnienia”: pusty, ASI bez wybranej cechy albo feat z premią, ale bez wybranej cechy — gracz może go wypełnić bez zgody MG */
const bdOpen=(p,f)=>!p||p.t===''||(p.t==='asi'&&!Object.keys(p.a||{}).length)||(p.t==='feat'&&!p.lg&&!p.fa&&bdFeatAb(f||ftById(p.f)).length>0);
/* świeżo uzupełniony wybór gracz może poprawić przez 15 min (czas nadaje MG przy zapisie) */
const BD_GRACE=15*60e3;const bdGrace=p=>!!(p&&p.ft&&Date.now()-p.ft<BD_GRACE);
const bdPending=info=>bdSlots(info).filter(s=>{const p=bdPick(info,s.id);return p.t==='?'||bdOpen(p)});
/* stara postać: istniejące featy do slotów (premie do cech zostają takie, jak są w wartościach), puste sloty „?” */
function bdMigrate(info){if(!info||info.picksV)return false;info.picks=info.picks||{};
  const pool=(info.feats||[]).map(id=>({id,f:ftById(id),used:false}));
  const take=pred=>{const x=pool.find(p=>!p.used&&p.f&&pred(p.f));if(x){x.used=true;return x.id}return null};
  bdSlots(info).forEach(s=>{if(info.picks[s.id])return;let f=null;
    if(s.kind==='fs')f=take(x=>x.category==='Fighting Style');
    else if(s.kind==='boon')f=take(x=>x.category==='Epic Boon')||take(x=>x.category==='General');
    else f=take(x=>x.category==='General');
    info.picks[s.id]=f?{t:'feat',f,d:{},lg:1}:{t:'?'}});
  info.picksV=1;return true}
/* ustawienie wyboru: najpierw cofa poprzedni (dokładnie o tyle, ile dodał), potem stosuje nowy z limitem cechy */
function bdSet(info,id,np){info.picks=info.picks||{};info.abilities=info.abilities||{};const old=info.picks[id];
  if(old){Object.entries(old.d||{}).forEach(([k,v])=>{info.abilities[k]=(info.abilities[k]||10)-v});
    if(old.t==='feat'&&old.f){const i=(info.feats||[]).indexOf(old.f);if(i>=0)info.feats.splice(i,1)}}
  const p={t:np.t||''},add=(k,v,cap)=>{const cur=info.abilities[k]||10,inc=Math.max(0,Math.min(v,cap-cur));if(inc){info.abilities[k]=cur+inc;p.d[k]=(p.d[k]||0)+inc}};
  if(p.t==='asi'){p.a={};p.d={};Object.entries(np.a||{}).forEach(([k,v])=>{if(ABIL_KEYS.includes(k)&&v>0){p.a[k]=v;add(k,v,20)}})}
  else if(p.t==='feat'&&np.f){p.f=np.f;p.fa=np.fa||'';p.d={};info.feats=[...(info.feats||[]),np.f];const f=ftById(np.f);if(f&&f.asi&&p.fa)add(p.fa,f.asi.amount||1,f.asi.max||20)}
  if(!bdOpen(p)&&p.t!=='?'&&p.t!=='old')p.ft=(old&&old.ft)||Date.now();
  info.picks[id]=p;return p}
/* slot spoza obecnych poziomów (np. po obniżeniu poziomu) cofa się sam */
function bdPrune(info){const ids=new Set(bdSlots(info).map(s=>s.id));let ch=false;
  Object.keys(info.picks||{}).forEach(id=>{if(!ids.has(id)){bdSet(info,id,{t:''});delete info.picks[id];ch=true}});return ch}
const bdFeatAb=f=>f&&f.asi?(f.asi.choose&&f.asi.choose.length?f.asi.choose:ABIL_KEYS):[];
function bdFeatsFor(info,s,cur){const tmp=Object.assign({},info,{feats:(info.feats||[]).slice()});
  if(cur&&cur.t==='feat'){const i=tmp.feats.indexOf(cur.f);if(i>=0)tmp.feats.splice(i,1)}
  return(CAT.feats||[]).filter(f=>f.id!=='ability-score-improvement'&&(s.kind==='fs'?f.category==='Fighting Style':true)&&(f.category!=='Epic Boon'||s.kind==='boon'||(info.level|0)>=19)&&featOk(f,tmp,info.level|0))}
function bdCan(t,info){if(isHost||rm('pcedit')==='free')return true;return!!((info&&info.edit)||(t&&t.sheet&&t.sheet.info&&t.sheet.info.edit))}

/* ---------- karta „Featy i zwiększenia cech” w zakładce Edycja ---------- */
function bdCard(t,info,box,can){const E=wzEl,slots=bdSlots(info),abName=k=>ABIL_PL[k]||k;
  const c=E('section',{className:'shCard bdCard'},E('h2',{textContent:tr('bdH')}));
  const pend=bdPending(info);
  c.append(E('div',{className:'smd',textContent:slots.length?tr('bdHint'):tr('bdNone')}));
  if(pend.length)c.append(E('div',{className:'bdPend',textContent:tr('bdPendN',pend.length)}));
  const rer=()=>smRender();
  slots.forEach(s=>{const p=bdPick(info,s.id);
    const may=can||(p.t!=='?'&&(bdOpen(p)||bdGrace(p)));/* bez zgody: tylko sloty do uzupełnienia */
    const head=E('div',{className:'bdHead'},E('b',{textContent:`${clsLabel(s.cls)} ${s.lv}`}),E('span',{className:'smd',textContent:' · '+tr(s.kind==='fs'?'bdKFs':s.kind==='boon'?'bdKBoon':'bdKAsi')}));
    const row=E('div',{className:'bdRow'+(p.t===''||p.t==='?'?' bdTodo':'')},head);
    const feats=bdFeatsFor(info,s,p),opts=[];
    if(p.t===''||!may)opts.push(['',tr('bdChoose')]);
    if(p.t==='?')opts.push(['?',tr('bdLegacy')]);
    if(can&&s.kind!=='fs')opts.push(['old',tr('bdOld')]);
    if(s.kind!=='fs')opts.push(['asi',tr('bdAsi')]);
    feats.forEach(f=>opts.push(['f:'+f.id,`${f.name} (${f.category})`]));
    if(p.t==='feat'&&p.f&&!feats.some(f=>f.id===p.f)){const f=ftById(p.f);opts.push(['f:'+p.f,f?`${f.name} (${f.category})`:p.f])}
    const cur=p.t==='feat'?'f:'+p.f:p.t;
    const sel=wzSel(opts,cur,v=>{if(v===cur)return;if(v.startsWith('f:')){const f=ftById(v.slice(2)),ab=bdFeatAb(f);bdSet(info,s.id,{t:'feat',f:v.slice(2),fa:ab.length===1?ab[0]:''})}else bdSet(info,s.id,{t:v});rer()});
    sel.className='bdSel';if(may)sel.dataset.pend=1;else sel.disabled=true;row.append(sel);
    if(p.t==='asi'){const ks=Object.keys(p.a||{}),a=ks[0]||'',b=ks.length>1?ks[1]:'';
      const opA=[['',tr('bdAbPick')],...ABIL_KEYS.map(k=>[k,`${abName(k)} (${info.abilities[k]||10})`])];
      const sa=wzSel(opA,a,v=>{const na={};if(v){if(b&&b!==v){na[v]=1;na[b]=1}else na[v]=2}bdSet(info,s.id,{t:'asi',a:na});rer()});
      const sb=wzSel([['',tr('bdPlus2')],...ABIL_KEYS.filter(k=>k!==a).map(k=>[k,'+1 '+abName(k)])],b,v=>{const na={};if(a){if(v){na[a]=1;na[v]=1}else na[a]=2}bdSet(info,s.id,{t:'asi',a:na});rer()});
      [sa,sb].forEach(x=>{if(may)x.dataset.pend=1;else x.disabled=true});
      row.append(E('div',{className:'bdSub'},E('span',{textContent:'+'+(b?1:2)+' '}),sa,E('span',{textContent:' '}),sb));
      const lost=Object.entries(p.a||{}).filter(([k,v])=>(p.d||{})[k]!==v);if(lost.length)row.append(E('div',{className:'smd bdWarn',textContent:tr('bdCap')}))}
    if(p.t==='feat'){const f=ftById(p.f),ab=bdFeatAb(f);
      if(ab.length){const sf=wzSel([['',tr('bdAbPick')],...ab.map(k=>[k,`+${f.asi.amount||1} ${abName(k)} (${info.abilities[k]||10})`])],p.fa||'',v=>{bdSet(info,s.id,{t:'feat',f:p.f,fa:v});rer()});if(may)sf.dataset.pend=1;else sf.disabled=true;
        row.append(E('div',{className:'bdSub'},sf));if(!p.fa&&!p.lg)row.append(E('div',{className:'smd bdWarn',textContent:tr('bdFeatAb')}))}
      if(p.lg)row.append(E('div',{className:'smd',textContent:tr('bdLgFeat')}));
      if(f)row.append(E('details',{className:'featItem'},E('summary',{textContent:tr('bdDesc')}),...(f.fluff?[E('div',{className:'fluff',textContent:f.fluff})]:[]),E('div',{textContent:f.desc||''})))}
    if(p.t==='?')row.append(E('div',{className:'smd bdWarn',textContent:tr(can?'bdLegacyHint':'bdLegacyAsk')}));
    if(p.t==='old')row.append(E('div',{className:'smd',textContent:tr('bdOldHint')}));
    c.append(row)});
  /* featy spoza slotów: z pochodzenia i dodatkowe (od MG) */
  const inPicks=[];Object.values(info.picks||{}).forEach(p=>{if(p.t==='feat'&&p.f)inPicks.push(p.f)});
  const rest=(info.feats||[]).slice();inPicks.forEach(id=>{const i=rest.indexOf(id);if(i>=0)rest.splice(i,1)});
  const origin=rest.filter(id=>{const f=ftById(id);return f&&f.category==='Origin'}),extra=rest.filter(id=>!origin.includes(id));
  const list=(title,ids)=>{if(!ids.length)return;c.append(E('h3',{className:'bdH3',textContent:title}));
    ids.forEach(id=>{const f=ftById(id),x=E('button',{textContent:'×',title:tr('bdRemove')});x.onclick=()=>{const i=(info.feats||[]).indexOf(id);if(i>=0){info.feats.splice(i,1);rer()}};if(!can)x.disabled=true;
      c.append(E('details',{className:'featItem'},E('summary',{textContent:f?`${f.name} (${f.category})`:id},' ',x),...(f&&f.fluff?[E('div',{className:'fluff',textContent:f.fluff})]:[]),E('div',{textContent:f?f.desc||'':''})))})};
  list(tr('bdOrigin'),origin);list(tr('bdExtra'),extra);
  if(can){const fl=(CAT.feats||[]).filter(f=>f.id!=='ability-score-improvement'&&featOk(f,info,info.level|0));
    if(fl.length){const add=wzSel([['',tr('bdAddExtra')],...fl.map(f=>[f.id,`${f.name} (${f.category})`])],'',v=>{if(v){info.feats=[...(info.feats||[]),v];rer()}});add.className='bdSel';c.append(add)}}
  if(!(CAT.feats||[]).length)c.append(E('div',{className:'smd bdWarn',textContent:tr('bdNoCat')}));
  return c}

/* pasek u góry zakładki Edycja: zgoda MG / prośba gracza */
function bdBar(t,info,can){const E=wzEl,bar=E('div',{className:'bdBar'});
  if(isHost){if(rm('pcedit')==='free'){bar.append(E('span',{textContent:tr('bdFreeDm')}));return bar}
    const owner=t.owner&&t.owner!==me;
    const cb=E('input',{type:'checkbox',checked:!!info.edit});cb.dataset.free=1;cb.onchange=()=>{info.edit=cb.checked;smRender();send({k:'sys',text:tr(cb.checked?'bdGranted':'bdRevoked',t.name)})};
    bar.append(E('label',{className:'bdLbl'},cb,' '+tr('bdAllow')),E('span',{className:'smd',textContent:' '+tr(owner?'bdAllowHint':'bdAllowHintNo')}));return bar}
  if(rm('pcedit')==='free'){bar.append(E('span',{textContent:tr('bdFreePl')}));return bar}
  if(can){const done=E('button',{textContent:tr('bdDone')});done.dataset.free=1;done.onclick=()=>{info.edit=false;smRender();send({k:'sys',text:tr('bdFinished',t.name)})};
    bar.append(E('span',{textContent:'🔓 '+tr('bdUnlocked')+' '}),done);return bar}
  const ask=E('button',{textContent:tr('bdAsk')});ask.dataset.free=1;ask.onclick=()=>{send({k:'rsq',id:t.id,who:me});ask.disabled=true;ask.textContent=tr('bdAsked')};
  bar.append(E('span',{textContent:'🔒 '+tr('bdLocked')+' '}),ask);return bar}

const _smr84=smRender;smRender=function(){
  try{if(smInfo&&!smInfo.picksV&&(smInfo.classes||[]).length)bdMigrate(smInfo)}catch(e){console.error(e)}
  const r=_smr84.apply(this,arguments);
  try{const box=Q('#smChar'),info=smInfo,t=smTok();if(!box||!info||!t)return r;
    const can=bdCan(t,info);
    if(can&&bdPrune(info)){return smRender()}
    /* stara lista featów z karty „Gatunek i featy” → zastąpiona nową kartą */
    const h=[...box.querySelectorAll('h2')].find(x=>x.textContent===tr('feats'));
    if(h){let n=h.nextElementSibling;while(n&&(n.matches('details.featItem')||(n.tagName==='SELECT'&&n.options[0]&&n.options[0].text===tr('addFeat')))){const nx=n.nextElementSibling;n.remove();n=nx}h.remove()}
    const cls=[...box.querySelectorAll(':scope>section')].find(s=>{const x=s.querySelector('h2');return x&&x.textContent===tr('classSec')});
    if((info.classes||[]).length){const card=bdCard(t,info,box,can);if(cls)cls.after(card);else box.append(card)}
    if(isPc(t)||t.owner){box.prepend(bdBar(t,info,can))}
    if(!can){box.querySelectorAll('input,select,button,textarea').forEach(el=>{if(!el.dataset.pend&&!el.dataset.free)el.disabled=true});
      const ty=Q('#smTypes');if(ty)ty.querySelectorAll('select').forEach(el=>el.disabled=true)}
    else{const ty=Q('#smTypes');if(ty)ty.querySelectorAll('select').forEach(el=>el.disabled=false)}
    bdBadge(info)}catch(e){console.error(e)}
  return r};
function bdBadge(info){try{const b=sdoc.querySelector('.pgTabs button[data-tab=build]');if(!b)return;let s=b.querySelector('.bdBadge');const n=bdPending(info).length;
  if(!n){if(s)s.remove();return}if(!s){s=sdoc.createElement('span');s.className='bdBadge';b.append(s)}s.textContent=n}catch(e){}}

/* kreator: nowa postać ma od razu nowy zapis wyborów (puste sloty do uzupełnienia) */
const _wzi84=wzInfo;wzInfo=function(){const i=_wzi84.apply(this,arguments);if(i){i.picksV=1;i.picks=i.picks||{}}return i};

/* awans: wybór zapisany w slocie, z dokładną premią do cech */
let BD_LU=null;
const _lua84=luApply;luApply=function(){try{if(lu&&lu.info){bdMigrate(lu.info);const cls=lu.cls,nl=luNewLvl();
    BD_LU={id:lu.t.id,slot:asiLevel(cls,nl)?cls+':'+nl:null,ab:Object.assign({},lu.info.abilities),feat:lu.asi&&lu.asi.featId||'',fa:lu.asi&&lu.asi.fa||'',asi:lu.asi?Object.assign({},lu.asi):null}}}catch(e){BD_LU=null}
  try{return _lua84.apply(this,arguments)}finally{BD_LU=null}};
const _snd84=send;send=function(a){try{if(BD_LU&&a&&a.k==='sheet'&&a.id===BD_LU.id&&a.sheet&&a.sheet.info){const n=a.sheet.info,L=BD_LU;a.lvup=1;
    n.picks=n.picks||{};n.picksV=1;
    if(L.slot&&!n.picks[L.slot]){const d={};ABIL_KEYS.forEach(k=>{const v=(n.abilities[k]||10)-(L.ab[k]||10);if(v>0)d[k]=v});
      if(L.feat)n.picks[L.slot]={t:'feat',f:L.feat,fa:L.fa,d};
      else if(Object.keys(d).length){const ar={};if(L.asi&&L.asi.two&&L.asi.b){ar[L.asi.a]=1;ar[L.asi.b]=1}else if(L.asi&&L.asi.a)ar[L.asi.a]=2;n.picks[L.slot]={t:'asi',a:ar,d}}
      else n.picks[L.slot]={t:''}}
    BD_LU=null}}catch(e){console.error(e)}return _snd84.apply(this,arguments)};

/* ---------- host: prośba o respec i pilnowanie zmian w budowie postaci ---------- */
function bdAsk(t,who){if(!isHost)return;let box=$('#bdAsk');if(box)box.remove();box=hE('div',{id:'bdAsk',className:'rxBox'});
  box.append(hE('b',{textContent:'🛠 '+tr('bdReqT',who||'?',t.name)}),hE('div',{className:'smd',textContent:tr('bdReqQ')}));
  const row=hE('div',{className:'rxBtns'}),y=hE('button',{className:'primary',textContent:tr('bdReqYes')}),n=hE('button',{textContent:tr('bdReqNo')});
  y.onclick=()=>{box.remove();const sh=JSON.parse(JSON.stringify(t.sheet));sh.info.edit=true;send({k:'sheet',id:t.id,sheet:sh});send({k:'sys',text:tr('bdGranted',t.name)})};
  n.onclick=()=>{box.remove();send({k:'sys',text:tr('bdDenied',t.name)})};row.append(y,n);box.append(row);document.body.append(box)}
const BD_KEYS=['abilities','classes','species','background','subclass','saveProf','feats'];
const bdSig=i=>JSON.stringify(BD_KEYS.map(k=>k==='feats'?(i.feats||[]).slice().sort():k==='abilities'?ABIL_KEYS.map(x=>(i.abilities||{})[x]||10):i[k]==null?null:i[k]));
/* czy zmiana to tylko: migracja starej postaci albo uzupełnienie pustych slotów (z premiami zgodnymi z wyborem) */
function bdOnlyFill(o,n){const op=o.picks||{},np=n.picks||{},exp={};BD_KEYS.forEach(k=>exp[k]=o[k]);exp.abilities=Object.assign({},o.abilities);exp.feats=(o.feats||[]).slice();
  for(const id of new Set([...Object.keys(op),...Object.keys(np)])){const a=op[id],b=np[id];if(JSON.stringify(a||null)===JSON.stringify(b||null))continue;
    if(!o.picksV&&!a&&b&&(b.t==='?'||(b.t==='feat'&&b.lg&&!Object.keys(b.d||{}).length)))continue;/* migracja starej postaci */
    if(!o.picksV&&!a)return false;
    if(a&&!bdOpen(a)&&!bdGrace(a))return false;if(!b)return false;
    if(a){Object.entries(a.d||{}).forEach(([k,v])=>{exp.abilities[k]=(exp.abilities[k]||10)-v});if(a.t==='feat'&&a.f){const i=exp.feats.indexOf(a.f);if(i>=0)exp.feats.splice(i,1)}}
    let sum=0;for(const[k,v]of Object.entries(b.d||{})){if(!ABIL_KEYS.includes(k)||!(v>0))return false;sum+=v;exp.abilities[k]=(exp.abilities[k]||10)+v}
    if(b.t==='asi'){if(sum>2)return false}
    else if(b.t==='feat'){const f=ftById(b.f);if(!f||b.lg)return false;exp.feats.push(b.f);if(sum>((f.asi&&f.asi.amount)||0))return false}
    else if(b.t!==''||sum)return false}
  if(bdSig(exp)!==bdSig(n))return false;
  Object.keys(np).forEach(id=>{const a=op[id],b=np[id];if(JSON.stringify(a||null)===JSON.stringify(b||null))return;if(bdOpen(b)||b.t==='?'){delete b.ft;return}b.ft=a&&a.ft&&!bdOpen(a)?a.ft:Date.now()});
  return true}
/* poprawioną kartę odsyłamy autorowi zmiany (pozostali dostają ją w zwykłym rozgłoszeniu) */
function bdEcho(c,id){setTimeout(()=>{try{const t=tokById(id);if(t&&c&&c.open)c.send({t:'act',a:{k:'sheet',id,sheet:JSON.parse(JSON.stringify(t.sheet))}})}catch(e){}},0)}
const _hg84=hostGuard;hostGuard=function(a,c){try{
  if(a&&a.k==='rsq'){const t=tokById(a.id);if(t&&t.sheet)bdAsk(t,(c&&c.__name)||a.who);return false}
  if(a&&a.k==='sheet'&&a.sheet&&a.sheet.info&&rm('pcedit')!=='free'){const t=tokById(a.id),o=t&&t.sheet&&t.sheet.info,n=a.sheet.info;
    if(o&&(o.classes||[]).length){if(n.edit&&!o.edit)n.edit=false;
      const lvOk=a.lvup&&(n.classes||[]).reduce((s,x)=>s+(x.level|0),0)===(o.classes||[]).reduce((s,x)=>s+(x.level|0),0)+1;
      const pickSame=JSON.stringify(o.picks||{})===JSON.stringify(n.picks||{})&&!!o.picksV===!!n.picksV;
      if(!o.edit&&!lvOk&&!(bdSig(o)===bdSig(n)&&pickSame)&&!bdOnlyFill(o,n)){
        BD_KEYS.concat(['picks','picksV']).forEach(k=>{if(o[k]===undefined)delete n[k];else n[k]=JSON.parse(JSON.stringify(o[k]))});
        try{deriveInfo(n)}catch(e){}send({k:'sys',text:tr('bdBlocked',t.name)});bdEcho(c,a.id)}
      else if(o.edit!==n.edit&&!o.edit)bdEcho(c,a.id)}}
  }catch(e){console.error(e)}return _hg84.apply(this,arguments)};

(()=>{const s=document.createElement('style');s.id='bdCss';s.textContent=`.bdCard{grid-column:1/-1}.bdRow{display:grid;grid-template-columns:minmax(140px,190px) minmax(0,1fr);gap:4px 10px;align-items:center;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.035);margin:4px 0}
.bdRow>.bdSub,.bdRow>.smd,.bdRow>details{grid-column:2}.bdRow.bdTodo{outline:1px solid var(--gold,#e0b25a);background:rgba(224,178,90,.08)}.bdSel{max-width:100%}.bdSub{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.bdPend{color:var(--gold,#e0b25a);font-weight:600;margin:4px 0}.bdWarn{color:#f0a35a}.bdH3{font-size:12px;color:var(--mute);margin:10px 0 2px}.bdBar{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,.05)}
.bdLbl{display:flex;gap:6px;align-items:center;font-weight:600}.bdBadge{display:inline-block;min-width:16px;height:16px;line-height:16px;border-radius:8px;background:var(--gold,#e0b25a);color:#1b1408;font-size:10px;font-weight:700;margin-left:5px;padding:0 4px;vertical-align:1px}
@media(max-width:560px){.bdRow{grid-template-columns:1fr}.bdRow>.bdSub,.bdRow>.smd,.bdRow>details{grid-column:1}}`;document.head.append(s)})();
/* karta postaci może być w osobnym oknie: tam też potrzebne style */
const _bsu84=typeof bindSheetUI==='function'?bindSheetUI:null;
if(_bsu84)bindSheetUI=function(d){const r=_bsu84.apply(this,arguments);try{if(d&&d!==document&&!d.getElementById('bdCss')){const s=d.createElement('style');s.id='bdCss';s.textContent=document.getElementById('bdCss').textContent;d.head.append(s)}}catch(e){}return r};

addI18n({bdH:'Feats & ability score improvements',bdHint:'Every choice your class levels give you. You can change them later (respec) — the ability scores are corrected automatically.',bdNone:'No choices at the current levels.',
  bdPendN:'Choices left: {0}',bdKAsi:'Ability Score Improvement or feat',bdKBoon:'Epic Boon or feat',bdKFs:'Fighting Style',bdChoose:'— choose —',bdLegacy:'Not recorded (older character)',bdOld:'Already included in the ability scores',
  bdAsi:'Ability score improvement (+2 or +1/+1)',bdAbPick:'— ability —',bdPlus2:'(+2 to one)',bdCap:'Part of the bonus was lost to the cap (20).',bdFeatAb:'Choose the ability this feat increases.',bdLgFeat:'Recorded before this update: its ability bonus, if any, is already in the scores.',
  bdDesc:'Description',bdLegacyHint:'Older character: if this increase is already in the ability scores, choose “Already included”; otherwise pick an increase or a feat.',bdLegacyAsk:'Older character: the DM confirms this choice (or unlocks editing).',
  bdOldHint:'Counted as already included; nothing is added.',bdOrigin:'Origin feats (background, species)',bdExtra:'Extra feats (granted by the DM)',bdRemove:'Remove',bdAddExtra:'+ Extra feat (from the DM)…',
  bdNoCat:'No feats in the catalog — load the SRD pack or a pack with feats.',bdAllow:'The player may edit this character (respec)',bdAllowHint:'Without this, the player can only fill in missing choices.',bdAllowHintNo:'You can always edit it as the DM.',
  bdFreeDm:'🔓 Campaign rule: players edit their characters freely.',bdFreePl:'🔓 Campaign rule: you can edit your character freely.',bdDone:'Finish editing',bdUnlocked:'The DM unlocked editing (respec).',bdLocked:'Editing is locked — you can fill in missing choices only.',
  bdAsk:'Ask the DM for a respec',bdAsked:'Request sent',bdReqT:'{0} asks to edit {1}',bdReqQ:'Allow editing the character (respec)? You can lock it again in the Edit tab.',bdReqYes:'Allow',bdReqNo:'Not now',
  bdGranted:'🛠 DM: {0} can now be edited (respec).',bdRevoked:'🔒 DM: editing of {0} is locked again.',bdDenied:'🔒 DM: respec of {0} not now.',bdFinished:'🔒 {0}: editing finished.',bdBlocked:'🔒 Changes to how {0} is built need the DM’s permission (respec) — they were not saved.',
  rn_pcedit:'Editing player characters',rd_pcedit:'With the DM’s permission: players fill in missing choices themselves, anything else (respec) after the DM unlocks it. Freely: players edit everything.',rm_lock:'With DM permission',rm_free:'Freely'},
 {bdH:'Featy i zwiększenia cech',bdHint:'Wszystkie wybory, które dają poziomy klas. Możesz je później zmienić (respec) — wartości cech poprawiają się same.',bdNone:'Na obecnych poziomach nie ma wyborów.',
  bdPendN:'Zostało do wybrania: {0}',bdKAsi:'Zwiększenie cech albo feat',bdKBoon:'Epic Boon albo feat',bdKFs:'Fighting Style',bdChoose:'— wybierz —',bdLegacy:'Nie zapisano (starsza postać)',bdOld:'Już wliczone w wartości cech',
  bdAsi:'Zwiększenie cech (+2 albo +1/+1)',bdAbPick:'— cecha —',bdPlus2:'(+2 do jednej)',bdCap:'Część premii przepadła przez limit (20).',bdFeatAb:'Wybierz cechę, którą zwiększa ten feat.',bdLgFeat:'Zapisany przed tą aktualizacją: jego ewentualna premia do cechy jest już w wartościach.',
  bdDesc:'Opis',bdLegacyHint:'Starsza postać: jeśli to zwiększenie jest już w wartościach cech, wybierz „Już wliczone”; jeśli nie — wybierz zwiększenie albo feat.',bdLegacyAsk:'Starsza postać: ten wybór potwierdza MG (albo odblokowuje edycję).',
  bdOldHint:'Liczone jako już wliczone; nic nie jest dodawane.',bdOrigin:'Featy z pochodzenia (tło, gatunek)',bdExtra:'Dodatkowe featy (od MG)',bdRemove:'Usuń',bdAddExtra:'+ Dodatkowy feat (od MG)…',
  bdNoCat:'Brak featów w katalogu — wczytaj paczkę SRD albo paczkę z featami.',bdAllow:'Gracz może edytować tę postać (respec)',bdAllowHint:'Bez tego gracz może tylko uzupełnić brakujące wybory.',bdAllowHintNo:'Jako MG zawsze możesz ją edytować.',
  bdFreeDm:'🔓 Zasada kampanii: gracze swobodnie edytują swoje postacie.',bdFreePl:'🔓 Zasada kampanii: możesz swobodnie edytować swoją postać.',bdDone:'Zakończ edycję',bdUnlocked:'MG odblokował edycję (respec).',bdLocked:'Edycja zablokowana — możesz tylko uzupełnić brakujące wybory.',
  bdAsk:'Poproś MG o respec',bdAsked:'Prośba wysłana',bdReqT:'{0} prosi o edycję postaci {1}',bdReqQ:'Pozwolić na edycję postaci (respec)? Możesz ją znów zablokować w zakładce Edycja.',bdReqYes:'Pozwól',bdReqNo:'Nie teraz',
  bdGranted:'🛠 MG: postać {0} można teraz edytować (respec).',bdRevoked:'🔒 MG: edycja postaci {0} znów zablokowana.',bdDenied:'🔒 MG: respec postaci {0} — nie teraz.',bdFinished:'🔒 {0}: edycja zakończona.',bdBlocked:'🔒 Zmiany w budowie postaci {0} wymagają zgody MG (respec) — nie zostały zapisane.',
  rn_pcedit:'Edycja postaci graczy',rd_pcedit:'Za zgodą MG: gracze sami uzupełniają brakujące wybory, resztę (respec) po odblokowaniu przez MG. Swobodnie: gracze edytują wszystko.',rm_lock:'Za zgodą MG',rm_free:'Swobodnie'});

/* ---------- featy z paczek MG dostępne u graczy (homebrew, nowe źródła): MG wysyła ich definicje ---------- */
const bdDefs=()=>(CAT.feats||[]).map(f=>JSON.parse(JSON.stringify(f)));
const _rs84=redactState;redactState=function(){const o=_rs84.apply(this,arguments);try{if(isHost)o.fdefs=bdDefs()}catch(e){}return o};
const _lc84=loadCatalog;loadCatalog=async function(){const r=await _lc84.apply(this,arguments);try{if(isHost&&typeof conns!=='undefined'&&conns.length)send({k:'fdefs',f:bdDefs()})}catch(e){}BD_CAT=null;return r};
const _ap84=apply;apply=function(a){if(a&&a.k==='fdefs'){if(!isHost&&Array.isArray(a.f)){S.fdefs=a.f;bdMerge()}return}return _ap84.apply(this,arguments)};
let BD_CAT=null,BD_DEFS=null;
function bdMerge(){try{if(isHost||!S||!Array.isArray(S.fdefs)||!CAT)return;if(BD_CAT===CAT&&BD_DEFS===S.fdefs)return;BD_CAT=CAT;BD_DEFS=S.fdefs;
  CAT.feats=CAT.feats||[];const have=new Set(CAT.feats.map(f=>f.id));S.fdefs.forEach(f=>{if(f&&f.id&&!have.has(f.id)){CAT.feats.push(f);have.add(f.id)}})}catch(e){}}
const _rn84=render;render=function(){bdMerge();return _rn84.apply(this,arguments)};
const _olu84=openLevelUp;openLevelUp=function(){bdMerge();return _olu84.apply(this,arguments)};
const _ow84=openWizard;openWizard=function(){bdMerge();return _ow84.apply(this,arguments)};
{const _sm=smRender;smRender=function(){bdMerge();return _sm.apply(this,arguments)}}
