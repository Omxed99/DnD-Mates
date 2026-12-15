/* ================= m91: czary i przedmioty z paczek MG dostępne u graczy — przez przeglądarkę, tylko na czas sesji =================
   Gracz po dołączeniu prosi MG (cq); przeglądarka MG odsyła tylko jemu czary i przedmioty z paczek innych niż SRD (cdefs).
   Gdy MG wczyta paczkę w trakcie gry — dostają wszyscy. U gracza dane są tylko w pamięci; serwer pokoi tylko przekazuje wiadomości.
   Potwory nie są wysyłane: gracz widzi tylko tokeny na mapie (bez bloku statystyk — tak było i zostaje). */
const csIsSrd=p=>/^SRD 5\.2/.test(p&&p.source||'')||/^SRD 5\.2/.test(p&&p.name||'');
async function csPack(){const ps=await packsOp('readonly',s=>s.getAll());const sid=new Set(),iid=new Set();
  (ps||[]).filter(p=>!csIsSrd(p)).forEach(p=>{(p.spells||[]).forEach(x=>x&&sid.add(x.id));(p.items||[]).forEach(x=>x&&iid.add(x.id))});
  const cp=x=>JSON.parse(JSON.stringify(x));
  return{spells:(CAT.spells||[]).filter(x=>sid.has(x.id)).map(cp),items:(CAT.items||[]).filter(x=>iid.has(x.id)).map(cp)}}
let CS_DEFS=null,CS_ASKED=false,CS_CAT=null;
function csMerge(){try{if(isHost||!CS_DEFS||!CAT)return;if(CS_CAT===CAT&&CAT.__cs===CS_DEFS)return;CS_CAT=CAT;CAT.__cs=CS_DEFS;
  const add=(arr,list)=>{const have=new Set(arr.map(x=>x.id));(list||[]).forEach(x=>{if(x&&x.id&&!have.has(x.id)){arr.push(x);have.add(x.id)}})};
  CAT.spells=CAT.spells||[];add(CAT.spells,CS_DEFS.spells);
  if((CS_DEFS.items||[]).length){if(!CAT.items||!CAT.items.length)CAT.items=BASE_ITEMS.slice();add(CAT.items,CS_DEFS.items);try{_allItems=null}catch(e){}}}catch(e){}}
function csAsk(){try{if(isHost||CS_ASKED||typeof hostConn==='undefined'||!hostConn||!hostConn.open)return;CS_ASKED=true;hostConn.send({t:'act',a:{k:'cq'}})}catch(e){CS_ASKED=false}}
const _hg91=hostGuard;hostGuard=function(a,c){if(a&&a.k==='cq'){csPack().then(d=>{if((d.spells.length||d.items.length)&&c&&c.open)c.send({t:'act',a:Object.assign({k:'cdefs'},d)})}).catch(()=>{});return false}
  if(a&&a.k==='cdefs')return false;return _hg91.apply(this,arguments)};
{const _lc=loadCatalog;loadCatalog=async function(){const r=await _lc.apply(this,arguments);try{if(isHost&&typeof conns!=='undefined'&&conns.length){const d=await csPack();if(d.spells.length||d.items.length)send(Object.assign({k:'cdefs'},d))}}catch(e){}CS_CAT=null;csMerge();return r}}
const _ap91=apply;apply=function(a){if(a&&a.k==='cdefs'){if(!isHost){CS_DEFS={spells:a.spells||[],items:a.items||[]};CS_CAT=null;csMerge();
    try{if(typeof wz!=='undefined'&&wz&&!lu&&!$('#pcWiz').hidden)wzRender();else if(sheetIsOpen())smRender()}catch(e){}}return}
  if(a&&a.k==='cq')return;return _ap91.apply(this,arguments)};
const _rn91=render;render=function(){if(!isHost){csAsk();csMerge()}return _rn91.apply(this,arguments)};
