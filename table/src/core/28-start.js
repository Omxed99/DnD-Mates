/* ---------- Start ---------- */
try{$('#nick').value=localStorage.getItem('nick')||''}catch(e){}
$('#go').onclick=async()=>{
  me=$('#nick').value.trim()||tr(roomId?'defPlayer':'defDm');try{localStorage.setItem('nick',me)}catch(e){}
  $('#start').remove();
  if(roomId)startJoin();else{
    /* Start MG nie zależy od bazy: gdy IndexedDB nie odpowiada, ruszamy bez zapisu (żeby nie nadpisać kampanii pustym stanem). */
    try{const s=await withTimeout(load(),3000);if(s){S=s;ensureSettings()}await withTimeout(loadCatalog(),3000)}
    catch(e){persistOk=false;say(tr('noPersist'),'sys')}
    render();startHost();
  }
  render();
};
applyLang();
