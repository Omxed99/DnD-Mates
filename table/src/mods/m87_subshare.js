/* ================= m87: podklasy z paczek MG dostępne u graczy — tylko w trakcie sesji =================
   Paczki zostają w przeglądarce MG. Gracz po dołączeniu prosi MG o definicje podklas (sdq), MG odsyła je tylko jemu (sdefs).
   Serwer pokoi tylko przekazuje wiadomości; u gracza definicje są wyłącznie w pamięci (bez zapisu), w chmurze kampanii zostaje sama nazwa podklasy. */
const SD_SRD=new Set((typeof SRD_CLS!=='undefined'&&SRD_CLS.subclasses||[]).map(s=>s.id));
let SD_DEFS=null,SD_ASKED=false,SD_CAT=null;
const sdPack=()=>(CAT.subclasses||[]).filter(s=>s&&!SD_SRD.has(s.id)).map(s=>({id:s.id,name:s.name,class:s.class,level:s.level,desc:s.desc||'',features:s.features||[],spells:s.spells||[],book:s.book||''}));
function sdMerge(){try{if(isHost||!SD_DEFS||!CAT)return;if(SD_CAT===CAT&&CAT.__sd===SD_DEFS)return;SD_CAT=CAT;CAT.__sd=SD_DEFS;
  CAT.subclasses=CAT.subclasses||[];const have=new Set(CAT.subclasses.map(s=>s.id));SD_DEFS.forEach(s=>{if(s&&s.id&&s.class&&!have.has(s.id)){CAT.subclasses.push(s);have.add(s.id)}})}catch(e){}}
function sdAsk(){try{if(isHost||SD_ASKED||typeof hostConn==='undefined'||!hostConn||!hostConn.open)return;SD_ASKED=true;hostConn.send({t:'act',a:{k:'sdq'}})}catch(e){SD_ASKED=false}}
/* host: odpowiedź tylko pytającemu; przy zmianie paczek — wszystkim */
const _hg87=hostGuard;hostGuard=function(a,c){if(a&&a.k==='sdq'){try{const l=sdPack();if(l.length&&c&&c.open)c.send({t:'act',a:{k:'sdefs',l}})}catch(e){}return false}
  if(a&&a.k==='sdefs')return false;return _hg87.apply(this,arguments)};
const _lc87=loadCatalog;loadCatalog=async function(){const r=await _lc87.apply(this,arguments);try{if(isHost&&typeof conns!=='undefined'&&conns.length){const l=sdPack();if(l.length)send({k:'sdefs',l})}}catch(e){}SD_CAT=null;sdMerge();return r};
const _ap87=apply;apply=function(a){if(a&&a.k==='sdefs'){if(!isHost&&Array.isArray(a.l)){SD_DEFS=a.l;SD_CAT=null;sdMerge();
    try{if(typeof wz!=='undefined'&&wz&&!lu&&!$('#pcWiz').hidden)wzRender();else if(typeof lu!=='undefined'&&lu&&!$('#pcWiz').hidden)luRender();else if(sheetIsOpen())smRender()}catch(e){}}return}
  if(a&&a.k==='sdq')return;return _ap87.apply(this,arguments)};
const _rn87=render;render=function(){if(!isHost){sdAsk();sdMerge()}return _rn87.apply(this,arguments)};
