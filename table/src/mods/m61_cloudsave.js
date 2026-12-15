/* ================= m61: zapis kampanii „do chmury” bez treści z prywatnych paczek =================
   Do chmury trafia szkielet: mapa, żetony, PW/KP, notatki, SRD i homebrew DM-a.
   Wpisy z paczek oznaczonych „tylko lokalnie” zastępuje odnośnik {$cloud:'ref',k,id,name,keep}.
   Po wczytaniu przeglądarka DM-a dokleja treść z własnych, lokalnych paczek. */
const CLOUD_KINDS=['monsters','spells','items','feats','species','backgrounds','subclasses'];
async function cloudFlags(){return(await kvGet('cloudSafe'))||{}}
/* paczka może trafić do chmury: decyzja DM-a, a domyślnie tylko SRD na licencji CC i paczki bez śladów importu z zewnątrz */
function cloudOkPack(p,flags){if(p&&Object.prototype.hasOwnProperty.call(flags,p.id))return!!flags[p.id];
  if(CLOUD_KINDS.some(k=>(p[k]||[]).some(e=>e&&(e.book||e.fsrc))))return false;
  return/SRD/i.test((p.source||'')+' '+(p.name||''))&&/CC|Creative Commons/i.test(p.license||'')}
async function cloudIndex(){const packs=await loadCatalog(),flags=await cloudFlags(),safe={},unsafe={},names={};
  CLOUD_KINDS.forEach(k=>{safe[k]=new Set();unsafe[k]=new Set()});
  (packs||[]).forEach(p=>{const ok=cloudOkPack(p,flags);CLOUD_KINDS.forEach(k=>(p[k]||[]).forEach(e=>{if(!e||!e.id)return;(ok?safe:unsafe)[k].add(e.id);if(!ok)names[k+':'+e.id]=p.name}))});return{safe,unsafe,names,packs,flags}}
const cloudGuess=o=>o.cr!==undefined||o.actions?'monsters':o.school||o.castingTime?'spells':o.rarity||o.weight!==undefined?'items':o.prerequisite!==undefined?'feats':null;
function cloudKindOf(o,ix){if(typeof o.id!=='string'||typeof o.name!=='string')return null;
  for(const k of CLOUD_KINDS)if(ix.unsafe[k].has(o.id)&&!ix.safe[k].has(o.id))return k;
  if(o.book||o.fsrc)return cloudGuess(o)||'x';return null}
/* zostają tylko krótkie fakty (liczby, krótkie słowa); opisy i bloki tekstu odpadają */
function cloudKeep(o){const r={};for(const[k,v]of Object.entries(o)){if(['book','fsrc','src','desc','fluff','text','entries'].includes(k))continue;
  if(typeof v==='number'||typeof v==='boolean')r[k]=v;else if(typeof v==='string'&&v.length<=40)r[k]=v;
  else if(Array.isArray(v)&&v.every(x=>typeof x==='string'&&x.length<=30))r[k]=v.slice();
  else if(k==='stats'&&v&&typeof v==='object')r[k]=Object.assign({},v)}return r}
function cloudStrip(o,ix,rep){if(Array.isArray(o))return o.map(x=>cloudStrip(x,ix,rep));if(!o||typeof o!=='object')return o;
  const k=cloudKindOf(o,ix);if(k){rep.n++;const pk=ix.names[k+':'+o.id];if(pk)rep.packs.add(pk);return{$cloud:'ref',k,id:o.id,name:o.name,keep:cloudKeep(o)}}
  const r={};for(const key of Object.keys(o))r[key]=cloudStrip(o[key],ix,rep);return r}
function cloudFind(k,id){const ks=k==='x'?CLOUD_KINDS:[k];for(const kk of ks){const e=(CAT[kk]||[]).find(x=>x&&x.id===id);if(e)return e}return null}
function cloudHydrate(o,rep){if(Array.isArray(o))return o.map(x=>cloudHydrate(x,rep));if(!o||typeof o!=='object')return o;
  if(o.$cloud==='ref'){const e=cloudFind(o.k,o.id);if(e){rep.ok++;return JSON.parse(JSON.stringify(e))}rep.miss.add(o.name);return Object.assign({id:o.id,name:o.name},o.keep||{},{missingPack:true})}
  const r={};for(const key of Object.keys(o))r[key]=cloudHydrate(o[key],rep);return r}
/* paczka do chmury: to samo co pełna kopia, ale bez treści z paczek „tylko lokalnie” */
async function cloudBundle(){const ix=await cloudIndex(),rep={n:0,packs:new Set()};const b=await bkBundle();
  const out=cloudStrip(b,ix,rep);out.format='goblinvtt-cloud';out.v=1;out.needs=[...rep.packs];out.stripped=rep.n;return out}
async function cloudRestore(o){await loadCatalog();const rep={ok:0,miss:new Set()};const b=cloudHydrate(o,rep);b.format='dndmates-backup';return{b,rep}}
async function cloudDownload(){const o=await cloudBundle();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));
  a.download=bkName().replace(/^dnd-mates/,'goblinvtt').replace(/\.json$/,'')+'.cloud.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  say(tr('cloudDl',o.stripped,esc(o.needs.join(', ')||'—')),'sys')}
/* wczytanie pliku w formacie chmury: doklejenie treści z lokalnych paczek, potem zwykłe przywrócenie kopii */
{const fi=$('#fImp');if(fi){const old=fi.onchange;fi.onchange=async e=>{const f=e.target.files[0];if(!f)return;let o=null;try{o=JSON.parse(await f.text())}catch(x){}
  if(o&&o.format==='goblinvtt-cloud'){const{b,rep}=await cloudRestore(o);const blob=new File([JSON.stringify(b)],f.name,{type:'application/json'});
    const dt=new DataTransfer();dt.items.add(blob);const fake={target:{files:dt.files,value:''}};Object.defineProperty(fake.target,'value',{set(){},get(){return''}});
    await old.call(fi,fake);say(tr('cloudIn',rep.ok,rep.miss.size?tr('cloudMiss',esc([...rep.miss].slice(0,8).join(', '))):''),'sys');e.target.value='';return}
  old.call(fi,e)}}}
/* nazwa plików kopii: nowa nazwa gry */
try{const _bn61=bkName;bkName=function(){return _bn61().replace(/^dnd-mates/,'goblinvtt')}}catch(e){}
/* lista paczek: przełącznik „☁ do chmury / 🔒 tylko lokalnie” */
const _pr61=packsRender;packsRender=async function(){await _pr61.apply(this,arguments);try{PK_ALL=true;let packs=[];try{packs=await packsOp('readonly',s=>s.getAll())}finally{PK_ALL=false}packs.sort((a,b)=>(a.added||0)-(b.added||0));const flags=await cloudFlags();const rows=[...document.querySelectorAll('#pkList > .pk.pkSrc')];
  rows.forEach((row,i)=>{const p=packs[i];if(!p||row.querySelector('.pkCloud'))return;const ok=cloudOkPack(p,flags);const b=document.createElement('button');b.className='pkCloud';
    b.textContent=ok?'☁ '+tr('cloudYes'):'🔒 '+tr('cloudNo');b.title=tr('cloudT');b.onclick=async()=>{const f=await cloudFlags();f[p.id]=!ok;if(!ok&&!confirm(tr('cloudQ',p.name)))return;await kvPut('cloudSafe',f);packsRender()};
    const del=row.querySelector('button');del?del.before(b):row.append(b)})}catch(e){console.error(e)}};
/* panel kampanii: pobranie wersji „do chmury” */
const _cu61=typeof campUi==='function'?campUi:null;if(_cu61){campUi=async function(){const r=await _cu61.apply(this,arguments);try{const dl=$('#cDl');if(dl&&!$('#cCloud')){const b=document.createElement('button');b.id='cCloud';b.textContent='☁ '+tr('cloudBtn');b.title=tr('cloudBtnT');b.onclick=cloudDownload;dl.after(b)}}catch(e){}return r}}
addI18n({cloudYes:'cloud',cloudNo:'local only',cloudT:'Whether this pack’s content may be saved with the campaign in the cloud. Local-only packs are replaced by references and restored from this browser.',
  cloudQ:'Allow saving content of “{0}” in the cloud? Do this only for your own content or content under a free licence (e.g. CC).',cloudBtn:'Cloud copy',cloudBtnT:'Download the campaign in cloud format: without texts from local-only packs',
  cloudDl:'☁ Cloud copy saved: {0} entries from local-only packs replaced by references (needed packs: {1}).',cloudIn:'☁ Cloud copy loaded: {0} entries restored from your packs.{1}',cloudMiss:' Missing packs for: {0}.'},
 {cloudYes:'chmura',cloudNo:'tylko lokalnie',cloudT:'Czy treść tej paczki może trafić do zapisu kampanii w chmurze. Paczki „tylko lokalnie” zastępują odnośniki, a treść wraca z tej przeglądarki.',
  cloudQ:'Pozwolić zapisywać treść paczki „{0}” w chmurze? Zrób to tylko dla własnych treści albo na wolnej licencji (np. CC).',cloudBtn:'Kopia do chmury',cloudBtnT:'Pobierz kampanię w formacie chmury: bez tekstów z paczek „tylko lokalnie”',
  cloudDl:'☁ Zapisano kopię do chmury: {0} wpisów z paczek „tylko lokalnie” zastąpiono odnośnikami (potrzebne paczki: {1}).',cloudIn:'☁ Wczytano kopię z chmury: przywrócono {0} wpisów z Twoich paczek.{1}',cloudMiss:' Brak paczek dla: {0}.'});
