/* ================= m57: kości — przycisk d12 z tacką, tylko standardowe kości, stabilny układ panelu ================= */
const STD_DICE=[4,6,8,10,12,20,100];
/* kształty kości (SVG, kolor z currentColor) */
function dieSvg(s,lab){const P={4:'50,8 92,86 8,86',6:'14,14 86,14 86,86 14,86',8:'50,4 94,50 50,96 6,50',10:'50,4 92,40 50,96 8,40',
  12:'50,4 94,36 77,90 23,90 6,36',20:'50,3 92,27 92,73 50,97 8,73 8,27',100:'50,4 92,40 50,96 8,40'}[s];
  const inner={12:'<polygon points="50,24 72,40 64,66 36,66 28,40" fill="none" stroke="currentColor" stroke-width="3" opacity=".55"/><path d="M50 4V24M94 36L72 40M77 90L64 66M23 90L36 66M6 36L28 40" stroke="currentColor" stroke-width="3" opacity=".55"/>',
    20:'<polygon points="50,24 78,70 22,70" fill="none" stroke="currentColor" stroke-width="3" opacity=".55"/><path d="M50 3V24M92 27L78 70M92 73L78 70M50 97L78 70M50 97L22 70M8 73L22 70M8 27L22 70M8 27L50 24M92 27L50 24" stroke="currentColor" stroke-width="2.5" opacity=".45"/>',
    10:'<path d="M50 4L34 52L50 62L66 52Z M8 40L34 52 M92 40L66 52 M50 62V96" fill="none" stroke="currentColor" stroke-width="3" opacity=".55"/>',100:'<path d="M50 4L34 52L50 62L66 52Z M8 40L34 52 M92 40L66 52 M50 62V96" fill="none" stroke="currentColor" stroke-width="3" opacity=".55"/>',
    8:'<path d="M6 50H94 M50 4L28 50L50 96L72 50Z" fill="none" stroke="currentColor" stroke-width="3" opacity=".5"/>',4:'',6:''}[s]||'';
  return`<svg viewBox="0 0 100 100" class="dieI" aria-hidden="true"><polygon points="${P}" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>${inner}${lab?`<text x="50" y="${s===4?70:58}" text-anchor="middle" font-size="${String(lab).length>2?24:30}" font-weight="700" fill="currentColor" style="paint-order:stroke" stroke="var(--panel)" stroke-width="6">${lab}</text>`:''}</svg>`}
/* tylko standardowe kości w polu rzutu */
const _roll57=roll;roll=function(expr){const m=/^\s*(\d*)d(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(String(expr||''));if(m&&!STD_DICE.includes(+m[2]))return say(tr('badDie',esc(m[2])),'sys');return _roll57.apply(this,arguments)};
addI18n({diceWinH:'Dice',dwToExpr:'add to formula',badDie:'There is no d{0}. Use standard dice: d4, d6, d8, d10, d12, d20, d100.',trayT:'Dice',trayPin:'keep open'},
 {diceWinH:'Kości',dwToExpr:'dodaj do wzoru',badDie:'Nie ma kości d{0}. Dozwolone kości: d4, d6, d8, d10, d12, d20, d100.',trayT:'Kości',trayPin:'nie zamykaj'});
/* okienko kości: okrągły przycisk d12 w prawym dolnym rogu mapy; prawy panel to tylko czat */
(function(){try{const dice=$('#dice'),row=$('#expr').closest('.row'),stage=$('#stage');if(!dice||!row||!stage)return;
  const win=document.createElement('div');win.id='diceWin';win.innerHTML=`<div class="dwHead"><b>🎲 <span data-i="diceWinH">${esc(tr('diceWinH'))}</span></b><button id="dwX" aria-label="×">×</button></div>`;
  row.classList.add('rollRow');stage.append(win);win.append(dice,row);dice.classList.add('dwDice');
  [...dice.querySelectorAll('button')].forEach(b=>{const s=+String(b.textContent).replace(/^d/,'');if(!STD_DICE.includes(s))return;b.classList.add('dieB');b.title='1d'+s+' · Shift: '+tr('dwToExpr');b.innerHTML=dieSvg(s,s===100?'%':s)+`<span>d${s}</span>`;
    const on=b.onclick;b.onclick=e=>{if(e.shiftKey){const x=$('#expr');const m=/^\s*(\d*)d(\d+)\s*$/i.exec(x.value);x.value=m&&+m[2]===s?((+m[1]||1)+1)+'d'+s:'1d'+s;x.focus();return}on&&on(e);if(!$('#trayPin').checked)win.classList.remove('open')}});
  const pin=document.createElement('label');pin.className='trayPin smd';pin.innerHTML=`<input type="checkbox" id="trayPin"> <span data-i="trayPin">${esc(tr('trayPin'))}</span>`;win.append(pin);
  const _br=$('#bRoll').onclick;$('#bRoll').onclick=e=>{_br&&_br(e);if(!$('#trayPin').checked)win.classList.remove('open')};
  const b=document.createElement('button');b.id='bTray';b.className='bTray';b.title=tr('trayT');b.setAttribute('aria-label',tr('trayT'));b.innerHTML=dieSvg(12,12);
  b.onclick=e=>{e.stopPropagation();win.classList.toggle('open');if(win.classList.contains('open'))setTimeout(()=>$('#expr').focus(),30)};
  win.querySelector('#dwX').onclick=()=>win.classList.remove('open');
  stage.append(b);
  ['pointerdown','mousedown','touchstart','wheel'].forEach(ev=>win.addEventListener(ev,e=>e.stopPropagation()));b.addEventListener('pointerdown',e=>e.stopPropagation());
  document.addEventListener('pointerdown',e=>{if(win.classList.contains('open')&&!win.contains(e.target)&&!b.contains(e.target)&&!$('#trayPin').checked)win.classList.remove('open')});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')win.classList.remove('open')})}catch(e){console.error(e)}})();
