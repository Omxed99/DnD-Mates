/* ================= m62: premie z przedmiotów do testów cech ================= */
/* premie z przedmiotów do testów cech (np. Stone of Good Luck): testy, umiejętności, pasywne, inicjatywa */
const ITEM_CHK=[[/stone of good luck|luckstone/i,1]];
function itemChk(info){let n=0;(info&&info.items||[]).forEach(it=>{if(!itemActive(it))return;const v=+it.checkBonus||((ITEM_CHK.find(([re])=>re.test(it.name||''))||[])[1])||0;n+=v});return n}
{const _sm62=skillMod;skillMod=function(info,k){return _sm62.apply(this,arguments)+itemChk(info)}}
{const _im62=initMod;initMod=function(info){return _im62.apply(this,arguments)+itemChk(info)}}
{const _ifx62=itemFx;itemFx=function(info){const r=_ifx62.apply(this,arguments);r.chk=itemChk(info);return r}}
/* stała poprawka KP zapisana w starszych kartach (to, czego gra sama nie wylicza) */
{const _ac62=autoAc;autoAc=function(info){const r=_ac62.apply(this,arguments);if(info&&+info.acAdj){r.ac+=+info.acAdj;r.parts.push(tr('acAdjL')+' '+(info.acAdj>0?'+':'')+info.acAdj)}return r}}
/* starsze karty z gotowymi liczbami pochodzenia: odporności i PW już są w statystykach — nie doliczamy drugi raz */
try{const _sf62=speciesFx;speciesFx=function(info){const f=_sf62.apply(this,arguments);if(info&&info.species&&info.species.ddb&&f)return Object.assign({},f,{hp:0,resist:[]});return f}}catch(e){}
addI18n({acAdjL:'AC adjustment'},{acAdjL:'Poprawka KP'});
