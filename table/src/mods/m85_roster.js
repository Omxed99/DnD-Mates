/* ================= m85: postacie żyją w kampanii, żeton to tylko znacznik na mapie =================
   Postać gracza (żeton z kartą i klasą) nie znika po „usunięciu” — schodzi z mapy (off), a karta, ekwipunek, czary i rzuty działają dalej.
   Poza mapą: niewidoczna, nie bierze udziału w walce, świetle ani ruchu (pozycja daleko poza planszą, ostatnia zapamiętana w ox/oy).
   Na mapę wraca przyciskiem w karcie postaci. Usunięcie na stałe: tylko MG, osobnym przyciskiem z potwierdzeniem. */
const RO_FAR=-100000;
const roChar=t=>!!(t&&isPc(t)&&!(t.sheet&&t.sheet.summoner));
const roOffP=t=>({off:1,ox:t.off?t.ox:t.x,oy:t.off?t.oy:t.y,x:RO_FAR,y:RO_FAR});
function roDropCombat(id){try{const c=S.combat;if(!c||!c.l.some(y=>y.id===id))return;const cur=c.started&&c.l[c.t]?c.l[c.t].id:null,l=c.l.filter(y=>y.id!==id);
  cbSend(Object.assign({},c,{l,t:cur&&cur!==id?Math.max(0,l.findIndex(y=>y.id===cur)):Math.min(c.t,Math.max(0,l.length-1))}))}catch(e){}}
function roPark(t){if(!roChar(t)||t.off)return;roDropCombat(t.id);if(selected&&selected.id===t.id){try{deselect()}catch(e){}}
  _snd85({k:'tkp',id:t.id,p:roOffP(t)});_snd85({k:'sys',text:tr('roParked',t.name)})}
/* środek widoku na mapie, przyciągnięty do siatki, na wolnym polu */
function roSpot(){const g=S.grid||50;let x=g*2,y=g*2;
  try{const st=$('#stage').getBoundingClientRect(),m=$('#map').getBoundingClientRect(),k=m.width/(S.w||m.width)||1;x=(st.left+st.width/2-m.left)/k;y=(st.top+st.height/2-m.top)/k}catch(e){}
  const W=(S.w||1000)-g,H=(S.h||800)-g,cl=(v,mx)=>Math.max(0,Math.min(mx,Math.round(v/g)*g));x=cl(x,W);y=cl(y,H);
  const busy=(px,py)=>S.tokens.some(o=>!o.off&&Math.abs(o.x-px)<g&&Math.abs(o.y-py)<g);
  for(let r=0;r<12&&busy(x,y);r++){let found=false;for(let dx=-r;dx<=r&&!found;dx++)for(let dy=-r;dy<=r&&!found;dy++){const nx=cl(x+dx*g,W),ny=cl(y+dy*g,H);if(!busy(nx,ny)){x=nx;y=ny;found=true}}}
  return{x,y}}
function roPlace(t){if(!t||!t.off)return;const p=roSpot();send({k:'tkp',id:t.id,p:{off:0,x:p.x,y:p.y}});send({k:'sys',text:tr('roPlaced',t.name)});
  setTimeout(()=>{try{const n=tokById(t.id);if(n){selectToken(n);centerOn(n)}}catch(e){}},80)}
function roDeleteForever(t){if(!isHost||!t)return;if(!confirm(tr('roDelQ',t.name)))return;roDropCombat(t.id);_snd85({k:'del',id:t.id,hard:1});send({k:'sys',text:tr('roDeleted',t.name)})}

/* „usuń” postać gracza = zdejmij z mapy */
const _snd85=send;send=function(a){try{if(a&&a.k==='del'&&!a.hard){const t=tokById(a.id);if(roChar(t)){roPark(t);return}}}catch(e){console.error(e)}return _snd85.apply(this,arguments)};
/* host: gracz (także ze starszą wersją) nie skasuje postaci na stałe */
/* autor zmiany nie dostaje rozgłoszenia własnej akcji, więc poprawkę odsyłamy mu osobno */
const roEcho=(c,a)=>setTimeout(()=>{try{if(c&&c.open)c.send({t:'act',a})}catch(e){}},0);
const _hg85=hostGuard;hostGuard=function(a,c){try{if(a&&a.k==='del'){const t=tokById(a.id);if(roChar(t)){
    if(a.hard||t.off){roEcho(c,{k:'del',id:t.id});roEcho(c,{k:'add',t:redactTok(t)});return false}
    roDropCombat(t.id);a.k='tkp';a.p=roOffP(t);delete a.hard;roEcho(c,{k:'tkp',id:t.id,p:a.p});setTimeout(()=>send({k:'sys',text:tr('roParked',t.name)}),0)}}}catch(e){}return _hg85.apply(this,arguments)};

/* poza mapą: niewidoczna, bez walki, bez światła, bez ruchu strzałkami */
const _rn85=render;render=function(){const r=_rn85.apply(this,arguments);roMark();try{if(sheetIsOpen())roHead()}catch(e){}return r};
function roMark(){try{S.tokens.forEach(t=>{const e=document.getElementById('t'+t.id);if(e)e.classList.toggle('tokOff',!!t.off)})}catch(e){}}
const _cba85=cbAdd;cbAdd=function(t){if(t&&t.off)return;return _cba85.apply(this,arguments)};
const _kmt85=kmTok;kmTok=function(){const r=_kmt85.apply(this,arguments);if(r&&r.off){if(!isHost){const m=S.tokens.find(t=>t.owner===me&&!t.off&&isPc(t));return m||null}return null}return r};

/* karta postaci: lista postaci z oznaczeniem „poza mapą” i przyciski w nagłówku */
const _rc85=renderChars;renderChars=function(){const r=_rc85.apply(this,arguments);try{const box=Q('#pgChars');if(!box)return r;const{pcs}=sheetTokens();const bs=[...box.querySelectorAll('.pgChar')];
    pcs.forEach((t,i)=>{const b=bs[i];if(!b||!t.off)return;b.classList.add('roOff');const ctx=b.querySelector('.pgCtx');if(ctx&&!ctx.querySelector('.roTag'))ctx.append(wzEl('span',{className:'roTag',textContent:tr('roOffTag')}))})}catch(e){console.error(e)}return r};
function roHead(){try{const lvl=Q('#pgLvl');if(!lvl)return;let box=Q('#roHead');if(!box){box=sdoc.createElement('span');box.id='roHead';box.className='roHead';lvl.after(box)}box.innerHTML='';
  const t=smTok();if(!t||!roChar(t)||!canCtl(t))return;
  const B=(txt,fn,cls)=>{const b=sdoc.createElement('button');b.textContent=txt;if(cls)b.className=cls;b.onclick=e=>{e.preventDefault();fn()};box.append(b);return b};
  if(t.off){B('📍 '+tr('roPlaceB'),()=>roPlace(tokById(t.id)),'primary').title=tr('roPlaceT');if(isHost)B('🗑 '+tr('roDelB'),()=>roDeleteForever(tokById(t.id)),'danger').title=tr('roDelT')}
  else B(tr('roParkB'),()=>roPark(tokById(t.id))).title=tr('roParkT')}catch(e){console.error(e)}}
const _sv85=smView;smView=function(){const r=_sv85.apply(this,arguments);roHead();return r};
/* pasek w karcie: informacja, że postać jest poza mapą */
const _smr85=smRender;smRender=function(){const r=_smr85.apply(this,arguments);try{const t=smTok(),box=Q('#smChar');if(t&&t.off&&box&&!box.querySelector('.roNote'))box.prepend(wzEl('div',{className:'roNote',textContent:'🗺 '+tr('roNote')}))}catch(e){}return r};

(()=>{const css=`.tok.tokOff{display:none!important}.pgChar.roOff{opacity:.72}.pgChar .roTag{display:inline-block;font-size:10px;color:var(--gold,#e0b25a);border:1px solid currentColor;border-radius:6px;padding:0 5px;margin-top:2px;width:max-content}
.roHead{display:inline-flex;gap:6px;flex-wrap:wrap}.roNote{grid-column:1/-1;padding:8px 10px;border-radius:8px;background:rgba(224,178,90,.08);border:1px solid rgba(224,178,90,.35);font-size:12.5px}`;
  const s=document.createElement('style');s.id='roCss';s.textContent=css;document.head.append(s)})();
if(typeof bindSheetUI==='function'){const _b85=bindSheetUI;bindSheetUI=function(d){const r=_b85.apply(this,arguments);try{if(d&&d!==document&&!d.getElementById('roCss')){const s=d.createElement('style');s.id='roCss';s.textContent=document.getElementById('roCss').textContent;d.head.append(s)}}catch(e){}return r}}

addI18n({roParked:'🗺 {0} left the map — the character sheet stays in the campaign (Character sheets).',roPlaced:'📍 {0} is back on the map.',roOffTag:'off the map',
  roPlaceB:'Place on map',roPlaceT:'Put the token back in the middle of the current view',roParkB:'Remove from map',roParkT:'The token leaves the map; the character and the sheet stay in the campaign',
  roDelB:'Delete character',roDelT:'Delete the character and the sheet for good',roDelQ:'Delete {0} for good, with the whole character sheet? This cannot be undone.',roDeleted:'🗑 DM deleted the character {0}.',
  roNote:'This character is off the map. The sheet, items, spells and rolls work as usual; use “Place on map” when they are needed on the board.'},
 {roParked:'🗺 {0} zeszła z mapy — karta postaci zostaje w kampanii (Karty postaci).',roPlaced:'📍 {0} wraca na mapę.',roOffTag:'poza mapą',
  roPlaceB:'Postaw na mapie',roPlaceT:'Postaw żeton na środku obecnego widoku',roParkB:'Zdejmij z mapy',roParkT:'Żeton schodzi z mapy; postać i karta zostają w kampanii',
  roDelB:'Usuń postać',roDelT:'Usuń postać razem z kartą na stałe',roDelQ:'Usunąć na stałe postać {0} razem z całą kartą? Tego nie da się cofnąć.',roDeleted:'🗑 MG usunął postać {0}.',
  roNote:'Ta postać jest poza mapą. Karta, ekwipunek, czary i rzuty działają normalnie; „Postaw na mapie”, gdy będzie potrzebna na planszy.'});
/* widzenie i mgła: postacie poza mapą niczego nie odkrywają */
{const _fv85=fogVision;fogVision=function(){return _fv85.apply(this,arguments).filter(t=>!t.off)}}
if(typeof viewers==='function'){const _vw85=viewers;viewers=function(){const r=_vw85.apply(this,arguments);return Array.isArray(r)?r.filter(t=>!t||!t.off):r}}
