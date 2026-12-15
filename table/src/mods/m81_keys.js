
/* ================= m81: ruch strzałkami — kratka po kratce, płynny poślizg, przewidywanie u gracza, kamera za postacią ================= */
/* Strzałki (lub klawiatura numeryczna 1–9) przesuwają zaznaczony żeton albo — u gracza — jego postać. Dwie strzałki naraz = skos.
   Przytrzymanie = ruch ciągły. Ściany, zamknięte drzwi, krawędź mapy i brak ruchu w turze walki zatrzymują postać.
   Gracz widzi ruch od razu (akcja stosuje się u niego przed wysłaniem do stołu MG), a echo od stołu nie powtarza animacji ani kosztu ruchu. */
const KM={held:new Set(),iv:0,step:150,warnAt:0,cam:0};
const KM_DIR={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],Numpad8:[0,-1],Numpad2:[0,1],Numpad4:[-1,0],Numpad6:[1,0],Numpad7:[-1,-1],Numpad9:[1,-1],Numpad1:[-1,1],Numpad3:[1,1]};
function kmTok(){if(selected){const t=tokById(selected.id);if(t&&canCtl(t))return t}
  if(!isHost){const mine=S.tokens.filter(t=>t.owner===me&&!(t.sheet&&t.sheet.death&&t.sheet.death.dead));return mine.find(t=>isPc(t))||mine[0]||null}return null}
function kmBusy(e){const a=document.activeElement,tg=e&&e.target;
  if(tg&&tg.closest&&tg.closest('input,textarea,select,[contenteditable],dialog[open]'))return true;if(a&&(/INPUT|TEXTAREA|SELECT/.test(a.tagName)||a.isContentEditable))return true;
  if($('#start'))return true;if(document.querySelector('#pcWiz:not([hidden]),#sheetModal:not([hidden]),dialog[open]'))return true;return false}
function kmVec(){let dx=0,dy=0;KM.held.forEach(c=>{const d=KM_DIR[c];if(d){dx+=d[0];dy+=d[1]}});return[Math.sign(dx),Math.sign(dy)]}
function kmWarn(k,...a){const n=performance.now();if(n-KM.warnAt<2500)return;KM.warnAt=n;say(tr(k,...a),'sys')}
/* --- płynny poślizg: od pozycji widocznej teraz do celu, bez szarpnięć przy szybkich krokach --- */
function kmTr(el){const v=getComputedStyle(el).translate;if(!v||v==='none')return{x:0,y:0};const p=v.split(' ').map(parseFloat);return{x:p[0]||0,y:p[1]||0}}
function kmGlide(t,fromVis,dur,ease){const el=document.getElementById('t'+t.id);if(!el)return;const goal={x:t.x,y:t.y};
  const sx=fromVis.x-t.x,sy=fromVis.y-t.y,ex=goal.x-t.x,ey=goal.y-t.y;el.getAnimations().forEach(a=>a.cancel());
  if(Math.hypot(sx-ex,sy-ey)<.5){if(ex||ey)el.animate([{translate:`${ex}px ${ey}px`},{translate:`${ex}px ${ey}px`}],{duration:1,fill:'forwards'}).id='kmHold';return}
  const an=el.animate([{translate:`${sx}px ${sy}px`},{translate:`${ex}px ${ey}px`}],{duration:dur,easing:ease||'linear',fill:'forwards'});an.id='kmGlide';
  if(!ex&&!ey)an.onfinish=()=>{try{an.cancel()}catch(e){}};try{lxKick(dur+120)}catch(e){}}
/* widoczny lewy-górny róg żetonu: stara pozycja + bieżące przesunięcie animacji */
function kmVisFrom(el,base){const o=kmTr(el);return{x:base.x+o.x,y:base.y+o.y}}
{const _ma81=moveAnim;moveAnim=function(a,from){const t=tokById(a.id),el=t&&document.getElementById('t'+a.id);
  if(a.kb&&t&&el){if(Math.hypot(t.x-from.x,t.y-from.y)<2)return;  /* echo własnego kroku: już w drodze */
    kmGlide(t,kmVisFrom(el,from),KM.step+30,KM.held.size?'linear':'cubic-bezier(.3,.7,.4,1)');return}
  if(el)el.getAnimations().forEach(x=>{if(x.id==='kmGlide'||x.id==='kmHold')x.cancel()});return _ma81.apply(this,arguments)}}
/* echo własnego ruchu u gracza (pozycja już zmieniona) nie odejmuje ruchu drugi raz */
{const _mc81=moveCost;moveCost=function(t,a){if(!isHost&&t&&a&&t.x===a.x&&t.y===a.y)return;return _mc81.apply(this,arguments)}}
/* --- jeden krok --- */
function kmStep(){const t=kmTok();if(!t)return kmStop();const[dx,dy]=kmVec();if(!dx&&!dy)return;
  const g=S.grid,c=typeof tokCells==='function'?tokCells(t):1,p={x:t.x,y:t.y},nx=p.x+dx*g,ny=p.y+dy*g;
  if(nx<0||ny<0||nx>S.w-c*g||ny>S.h-c*g)return;
  const c0={x:p.x+c*g/2,y:p.y+c*g/2},c1={x:nx+c*g/2,y:ny+c*g/2};
  if(t.sheet!==undefined&&moveSegs().some(s=>segX(c0,c1,{x:s.x1,y:s.y1},{x:s.x2,y:s.y2})))return kmWarn('blockedMove');
  const cost=(typeof difficultAt==='function'&&difficultAt(c1.x,c1.y))?10:5,cb=S.combat;
  if(!isHost&&cb&&cb.started&&t.sheet&&t.sheet.econ){const cur=cb.l[cb.t];if(cur&&cur.id===t.id&&(+t.sheet.econ.mv||0)-cost<0)return kmWarn('kmNoMove',t.name)}
  send({k:'move',id:t.id,x:nx,y:ny,kb:1});kmFollow(t,{x:nx,y:ny})}
/* kamera: gdy postać zbliża się do krawędzi ekranu, widok płynnie przesuwa się za nią */
function kmFollow(t,pos){const g=S.grid,c=typeof tokCells==='function'?tokCells(t):1,cx=(pos.x+c*g/2)*V.z+V.x,cy=(pos.y+c*g/2)*V.z+V.y,W=stage.clientWidth,H=stage.clientHeight,m=Math.min(160,W*.18,H*.18);
  let ox=0,oy=0;if(cx<m)ox=m-cx;else if(cx>W-m)ox=W-m-cx;if(cy<m)oy=m-cy;else if(cy>H-m)oy=H-m-cy;if(!ox&&!oy)return;
  const x0=V.x,y0=V.y,t0=performance.now(),d=KM.step+60;cancelAnimationFrame(KM.cam);
  const f=n=>{const k=Math.min(1,(n-t0)/d),e=1-Math.pow(1-k,2);V.x=x0+ox*e;V.y=y0+oy*e;view();if(k<1)KM.cam=requestAnimationFrame(f)};KM.cam=requestAnimationFrame(f)}
function kmStart(){KM.go=0;if(KM.iv)return;kmStep();KM.iv=setInterval(kmStep,KM.step)}
function kmStop(){clearInterval(KM.iv);KM.iv=0}
document.addEventListener('keydown',e=>{if(!KM_DIR[e.code]||e.altKey||e.ctrlKey||e.metaKey||kmBusy(e))return;const t=kmTok();if(!t)return;e.preventDefault();
  if(KM.held.has(e.code))return;KM.held.add(e.code);if(!KM.iv){clearTimeout(KM.go);KM.go=setTimeout(kmStart,28)}});
document.addEventListener('keyup',e=>{if(!KM_DIR[e.code]||!KM.held.has(e.code))return;
  if(!KM.iv&&KM.go){clearTimeout(KM.go);KM.go=0;kmStep()}  /* krótkie stuknięcie: jeden krok */
  KM.held.delete(e.code);if(!KM.held.size)kmStop()});
window.addEventListener('blur',()=>{KM.held.clear();kmStop()});
addI18n({kmNoMove:'{0} has no movement left this turn.',kmHint:'Arrow keys move your character (two arrows = diagonal).'},{kmNoMove:'{0} nie ma już ruchu w tej turze.',kmHint:'Strzałki przesuwają postać (dwie strzałki naraz = skos).'});
/* jednorazowa podpowiedź po wejściu do gry */
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#go'))return;setTimeout(()=>{try{if(localStorage.getItem('gvKmHint'))return;localStorage.setItem('gvKmHint','1');say('⌨ '+tr('kmHint'),'sys')}catch(x){}},2500)},true);
