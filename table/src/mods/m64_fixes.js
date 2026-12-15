/* ================= m64: poprawki z przeglądu ================= */
addI18n({spell:'spell',spells:'spells'},{spell:'czar',spells:'czary',saveRolls:'Rzuty obronne'});
{const st=document.createElement('style');st.textContent='.cbody p{white-space:pre-line}';document.head.append(st)}
/* nazwy akcji: po polsku z angielską nazwą zasad w nawiasie (rozpoznawanie akcji w m52 dalej działa) */
addI18n({aDash:'Dash',aDodge:'Dodge',aDis:'Disengage',aHelp:'Help',aHide:'Hide'},{aDash:'Sprint (Dash)',aDodge:'Unik (Dodge)',aDis:'Odskok (Disengage)',aHelp:'Pomoc (Help)',aHide:'Ukrycie (Hide)'});
/* opisy zasobów klas po polsku */
const RES_PL={'1-minute rite to regain half your expended Pact Magic slots.':'Minutowy rytuał: odzyskujesz połowę zużytych slotów magii paktu.',
 'A pool of healing; touch a creature and spend any amount of it as HP.':'Pula leczenia: dotknij istoty i wydaj z niej dowolną liczbę PW.',
 'Assume a Beast form. Regain 1 on a Short Rest, all on a Long Rest.':'Przyjmij formę bestii. 1 użycie wraca po krótkim odpoczynku, wszystkie po długim.',
 'Cast Hunter’s Mark without a spell slot.':'Rzuć Hunter’s Mark bez slotu czaru.',
 'Cast your Magic Initiate level 1 spell once without a slot.':'Raz rzuć czar 1. poziomu z Magic Initiate bez slotu.',
 'Dash as a Bonus Action and gain Temp HP.':'Sprint jako akcja dodatkowa i tymczasowe PW.',
 'Detect Celestials, Fiends and Undead within 60 ft.':'Wykrywasz niebian, czarty i nieumarłych w promieniu 60 ft.',
 'Exhale destructive energy (DEX save, DC 8 + CON + Prof).':'Zionięcie niszczycielską energią (RO ZRĘ, ST 8 + KON + biegłość).',
 'Fuel Flurry of Blows, Patient Defense and Step of the Wind. Regained on a Short or Long Rest.':'Zasila Flurry of Blows, Patient Defense i Step of the Wind. Wracają po krótkim lub długim odpoczynku.',
 'Fuel Metamagic and Flexible Casting. Regained on a Long Rest.':'Zasilają metamagię i Flexible Casting. Wracają po długim odpoczynku.',
 'Give an ally a die to add to a d20 Test within 1 hour.':'Daj sojusznikowi kość do dodania do testu k20 w ciągu godziny.',
 'Regain 1 on a Short Rest, all on a Long Rest.':'1 użycie wraca po krótkim odpoczynku, wszystkie po długim.',
 'Reroll a failed saving throw with a bonus equal to Fighter level.':'Przerzuć nieudany rzut obronny z premią równą poziomowi wojownika.',
 'Spend one for Advantage on a d20 Test (attack panel) or to impose Disadvantage on an attack against you.':'Wydaj punkt na przewagę w teście k20 (panel ataku) albo utrudnienie dla ataku przeciw tobie.',
 'Take one additional action (not Magic) on your turn.':'Dodatkowa akcja w twojej turze (nie Magic).',
 'Tremorsense (60 ft) as a Bonus Action for 10 minutes.':'Wyczuwanie drgań (60 ft) jako akcja dodatkowa na 10 minut.',
 'Turn a failed INT, WIS or CHA save into a success.':'Zamień nieudany RO INT, MDR lub CHA w sukces.',
 'Turn a miss into a hit, or a failed d20 Test into a 20.':'Zamień pudło w trafienie albo nieudany test k20 w 20.',
 'Use your ancestry boon (Prof times per Long Rest).':'Dar przodków (tyle razy, ile premia z biegłości, na długi odpoczynek).'};
{const _rd64=resDefs;resDefs=function(info){const o=_rd64.apply(this,arguments);if(lang==='pl')(o||[]).forEach(x=>{if(x&&RES_PL[x.d])x.d=RES_PL[x.d]});return o}}
/* atrybucja portretów po polsku */
try{if(typeof attrHtml==='function'&&typeof ART_ATTR!=='undefined'){const _ah64=attrHtml;const PL_ATTR='Portrety potworów z Battle for Wesnoth (https://www.wesnoth.org), autorzy: artyści Wesnoth — GNU GPL v2+ / CC BY-SA 4.0. „The Free Monsters”, autor Justin Nichol (https://opengameart.org/content/the-free-monsters) — CC BY-SA 4.0.';
  attrHtml=function(){const h=_ah64.apply(this,arguments);if(lang!=='pl')return h;const a=esc(ART_ATTR).replace(/(https:\/\/[^\s)]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>'),b=esc(PL_ATTR).replace(/(https:\/\/[^\s)]+)/g,'<a href="$1" target="_blank" rel="noopener">$1</a>');return h.replace(a,b)}}}catch(e){}
/* telefon: nic nie wystaje poza ekran (kolumna siatki mogła się rozciągać do szerokości nagłówka) */
{const st=document.createElement('style');st.textContent=`@media(max-width:800px){
 body{grid-template-columns:minmax(0,1fr)!important}
 header{min-width:0;padding:8px 10px}
 #hdrTop{flex-wrap:wrap;row-gap:6px;min-width:0}
 #hdrTop #status{flex:1 1 140px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #hdrTop .langSel,#hdrTop #animSel{max-width:120px}
 #hdrTools{min-width:0}
 #stage,aside,#log{min-width:0;max-width:100%}
 aside .row{display:flex;min-width:0;gap:6px}aside .row>select{flex:0 0 auto;max-width:110px}
 #chat{min-width:0;flex:1 1 auto;width:auto}
 #musicPanel{max-width:calc(100vw - 16px)}
 #diceWin{left:8px;right:8px;width:auto;max-width:none;bottom:80px;max-height:calc(100% - 90px);overflow:auto;padding:8px}
 #diceWin .dwDice{grid-template-columns:repeat(7,1fr);gap:4px}
 #diceWin .dieB{padding:4px 0}#diceWin .dieB .dieI{width:26px;height:26px}#diceWin .dieB span{font-size:11px}
}`;document.head.append(st)}
/* waga monet: można ją wyłączyć  */
{const _iw64=itemWeight;itemWeight=function(info){const w=_iw64.apply(this,arguments);if(!info||!info.noCoinW)return w;const c=info.coins||{};return w-['cp','sp','ep','gp','pp'].reduce((a,k)=>a+(+c[k]||0),0)/50}}
addI18n({coinW:'Coins have weight (50 = 1 lb)'},{coinW:'Monety ważą (50 = 1 lb)'});
/* przełącznik pod wagą w ekwipunku */
{const _ri64=renderItems;renderItems=function(){_ri64.apply(this,arguments);try{const box=Q('#pgItems'),info=smInfo;if(!box||!info)return;const el=[...box.querySelectorAll('.pgCard .smd')].find(e=>/ lb \(/.test(e.textContent));if(!el)return;
  const d=box.ownerDocument,l=d.createElement('label');l.className='smd pgCoinW';l.style.cssText='display:flex;gap:6px;align-items:center;margin-top:4px';const cb=d.createElement('input');cb.type='checkbox';cb.checked=!info.noCoinW;
  cb.onchange=()=>{if(cb.checked)delete info.noCoinW;else info.noCoinW=true;smTouch();smView()};l.append(cb,d.createTextNode(tr('coinW')));el.after(l)}catch(e){}}}
