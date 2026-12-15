/* ---------- Żetony, mapa, siatka ---------- */
$('#bTok').onclick=()=>{
  const name=prompt(tr('tokenName'),me);if(!name)return;
  send({k:'add',t:{id:uid(),name,color:COLORS[S.tokens.length%COLORS.length],x:0,y:0}});
};
$('#bNewPc').onclick=openWizard;
$('#gSize').onchange=e=>send({k:'grid',grid:Math.max(20,Math.min(200,+e.target.value||50))});



