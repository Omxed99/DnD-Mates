/* ================= m93: pasek narzędzi z ikonami liniowymi; szablony obszaru, rysowanie, wyśrodkowanie; Tiny po 4 na polu ================= */
addI18n({tbPtr:'Pointer (V)',tbHand:'Pan the view (H)',tbRuler:'Ruler (R)',tbTmpl:'Area template (T)',tbDraw:'Draw (D)',tbPing:'Ping (P)',tbFocus:'Center on the character (F)',tbFit:'Whole map (Shift+F)',tbZoom:'Zoom (+ / −)',
  tbZin:'Zoom in (+)',tbZout:'Zoom out (−)',tbZ100:'Click: 100%',tbTmplH:'Area template',tm_circle:'Circle',tm_cone:'Cone',tm_line:'Line',tm_cube:'Cube',
  tbTmplHint:'Drag from the point of origin; size snaps to 5 ft. Everyone sees it. Click or right-click a template to remove it.',tmIn:'{0} inside',
  tbDrawH:'Drawing',tbThin:'Thin',tbMid:'Medium',tbThick:'Thick',tbFade:'Fading',tbKeep:'Lasting',tbErase:'Eraser',tbFadeHint:'Fading lines vanish after a few seconds — good for pointing things out.',
  tbKeepHint:'Lasting lines stay on the map for everyone until removed.',tbEraseHint:'Drag over your lines to erase them (the DM can erase any).',tbClrMine:'Clear mine ({0})',tbClrAll:'Clear all ({0})'},
 {tbPtr:'Wskaźnik (V)',tbHand:'Przesuń widok (H)',tbRuler:'Linijka (R)',tbTmpl:'Szablon obszaru (T)',tbDraw:'Rysowanie (D)',tbPing:'Ping (P)',tbFocus:'Wyśrodkuj na postaci (F)',tbFit:'Cała mapa (Shift+F)',tbZoom:'Powiększenie (+ / −)',
  tbZin:'Przybliż (+)',tbZout:'Oddal (−)',tbZ100:'Kliknij: 100%',tbTmplH:'Szablon obszaru',tm_circle:'Koło',tm_cone:'Stożek',tm_line:'Linia',tm_cube:'Sześcian',
  tbTmplHint:'Przeciągnij od punktu startowego; rozmiar co 5 ft. Widzą go wszyscy. Kliknij szablon (lub prawy przycisk), aby go usunąć.',tmIn:'w środku: {0}',
  tbDrawH:'Rysowanie',tbThin:'Cienka',tbMid:'Średnia',tbThick:'Gruba',tbFade:'Znikająca',tbKeep:'Trwała',tbErase:'Gumka',tbFadeHint:'Znikające linie gasną po kilku sekundach — dobre do pokazywania.',
  tbKeepHint:'Trwałe linie zostają na mapie u wszystkich, dopóki ich nie usuniesz.',tbEraseHint:'Przeciągnij po swoich liniach, aby je zmazać (MG może zmazać każdą).',tbClrMine:'Wyczyść moje ({0})',tbClrAll:'Wyczyść wszystko ({0})'});

/* ---------- Tiny: do czterech na jednym polu, każdy w swojej ćwiartce ---------- */
const tinyIs=t=>{try{return!!t&&rm('tsize')!=='off'&&tokSize(t)==='Tiny'}catch(e){return false}};
const tinyKey=t=>Math.round(t.x/S.grid)+','+Math.round(t.y/S.grid);
/* czy żeton t zmieści się na polu (x,y): tylko Tiny i najwyżej 4 na polu */
function tinyFits(t,x,y){if(!tinyIs(t))return false;const g=S.grid,o=S.tokens.filter(z=>z!==t&&!z.off&&Math.round(z.x/g)===x&&Math.round(z.y/g)===y);return o.length<4&&o.every(tinyIs)}
/* przydział ćwiartek: tylko widoczne żetony (gracz nie odgadnie ukrytego stwora po przesunięciu) */
function tinySlots(){const m={};S.tokens.forEach(t=>{if(t.off||!tinyIs(t)||!document.getElementById('t'+t.id))return;(m[tinyKey(t)]=m[tinyKey(t)]||[]).push(t.id)});
  const sl={};Object.values(m).forEach(a=>{if(a.length<2)return;a.sort();a.forEach((id,i)=>sl[id]=i)});return sl}
let TINY_SL=null;
{const _pl93=place;place=function(t){const e=t&&document.getElementById('t'+t.id);if(e&&!tinyIs(t))e.classList.remove('tinyQ');if(!e||!tinyIs(t))return _pl93.apply(this,arguments);
  const i=(TINY_SL||tinySlots())[t.id];e.classList.toggle('tinyQ',i!=null);if(i==null)return _pl93.apply(this,arguments);const g=S.grid,q=i%4,ov=Math.floor(i/4)*4;
  e.style.left=(t.x+(q%2)*g/2+3+ov)+'px';e.style.top=(t.y+(q>>1)*g/2+3+ov)+'px'}}
{const _ts93=tokSizeApply;tokSizeApply=function(){TINY_SL=tinySlots();try{return _ts93.apply(this,arguments)}finally{TINY_SL=null}}}

/* ---------- widok: powiększenie do wartości, cała mapa, wyśrodkowanie ---------- */
const ZMIN=2*Math.pow(.125,1),ZMAX=2;
function zoomTo(nz,cx,cy){nz=Math.max(ZMIN,Math.min(ZMAX,nz));cx=cx==null?stage.clientWidth/2:cx;cy=cy==null?stage.clientHeight/2:cy;
  const mx=(cx-V.x)/V.z,my=(cy-V.y)/V.z;V.z=nz;V.x=cx-mx*nz;V.y=cy-my*nz;view();tbZoomUi()}
function tbZoomUi(){const zv=$('#zv');if(zv)zv.textContent=Math.round(V.z*100)+'%';const r=$('#zoom');if(r)r.value=String(100*Math.log(V.z/2)/Math.log(.125))}
function tbFit(){const W=stage.clientWidth,H=stage.clientHeight;if(!S.w||!S.h)return;const nz=Math.max(ZMIN,Math.min(ZMAX,Math.min(W/S.w,H/S.h)*.94));
  V.z=nz;V.x=(W-S.w*nz)/2;V.y=(H-S.h*nz)/2;view();tbZoomUi()}
function tbFocusTok(){if(selected&&!selected.off)return selected;
  try{if(S.combat&&S.combat.order){const c=S.combat.order[S.combat.turn|0],t=c&&tokById(c.id||c);if(t&&!t.off&&(isHost||canCtl(t)))return t}}catch(e){}
  return S.tokens.find(t=>!t.off&&t.owner&&t.owner===me)||(!isHost&&S.tokens.find(t=>!t.off&&canCtl(t)))||null}
function tbFocus(){const t=tbFocusTok();if(!t){tbFit();return}const g=S.grid,c=typeof tokCells==='function'?tokCells(t):1;
  V.x=stage.clientWidth/2-(t.x+c*g/2)*V.z;V.y=stage.clientHeight/2-(t.y+c*g/2)*V.z;view();
  const el=$('#t'+t.id);if(el){el.classList.remove('tbFlash');void el.offsetWidth;el.classList.add('tbFlash')}}

/* ---------- wspólne: wysyłanie z natychmiastowym podglądem u autora ---------- */
const TB_TOOLS=['tmpl','draw'];
function tbSend(a){if(isHost)send(a);else{apply(a);send(a)}}
const tbMine=o=>!!o&&(isHost||o.who===me);
const tbPt=e=>{const r=$('#map').getBoundingClientRect();return{x:(e.clientX-r.left)/V.z,y:(e.clientY-r.top)/V.z}};
const tbCols=['#f2c14e','#ff5a5a','#5ab0ff','#6fdc8c','#c08cff','#ffffff'];
const tbLS=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}};
const tbSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const TB={col:tbLS('gvTbCol','#f2c14e'),shape:tbLS('gvTbShape','circle'),width:+tbLS('gvTbW','4')||4,fade:tbLS('gvTbFade','1')==='1',erase:false};
function svgLayer(id,z){let s=$('#map').querySelector('#'+id);if(!s){s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.id=id;
  s.style.cssText=`position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:${z}`;$('#map').append(s)}return s}
const SVGNS='http://www.w3.org/2000/svg';const sv=(tag,at)=>{const e=document.createElementNS(SVGNS,tag);for(const k in at)e.setAttribute(k,at[k]);return e};

/* ---------- szablony obszaru (koło, stożek, linia, sześcian) — widoczne dla wszystkich ---------- */
const TM_SH=['circle','cone','line','cube'];
const tmList=()=>(S.tmpls=Array.isArray(S.tmpls)?S.tmpls:[]);
/* kształt w punktach mapy */
function tmGeo(m){const g=S.grid,L=m.ft/5*g,a=m.a||0,ux=Math.cos(a),uy=Math.sin(a),px=-uy,py=ux;
  if(m.sh==='circle')return{c:{x:m.x,y:m.y},r:L,lbl:{x:m.x,y:m.y}};
  if(m.sh==='cone')return{poly:[[m.x,m.y],[m.x+ux*L+px*L/2,m.y+uy*L+py*L/2],[m.x+ux*L-px*L/2,m.y+uy*L-py*L/2]],lbl:{x:m.x+ux*L*.62,y:m.y+uy*L*.62}};
  if(m.sh==='line'){const w=g/2;return{poly:[[m.x+px*w,m.y+py*w],[m.x+ux*L+px*w,m.y+uy*L+py*w],[m.x+ux*L-px*w,m.y+uy*L-py*w],[m.x-px*w,m.y-py*w]],lbl:{x:m.x+ux*L/2,y:m.y+uy*L/2}}}
  const sx=Math.cos(a)>=0?1:-1,sy=Math.sin(a)>=0?1:-1,x0=sx>0?m.x:m.x-L,y0=sy>0?m.y:m.y-L;return{poly:[[x0,y0],[x0+L,y0],[x0+L,y0+L],[x0,y0+L]],lbl:{x:x0+L/2,y:y0+L/2}}}
function tmInside(G,p){if(G.c)return Math.hypot(p.x-G.c.x,p.y-G.c.y)<=G.r+.5;const P=G.poly;let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];
  if(((yi>p.y)!==(yj>p.y))&&(p.x<(xj-xi)*(p.y-yi)/((yj-yi)||1e-9)+xi))ins=!ins}return ins}
function tmCount(G){const g=S.grid;return S.tokens.filter(t=>!t.off&&document.getElementById('t'+t.id)).filter(t=>{const c=typeof tokCells==='function'?tokCells(t):1;return tmInside(G,{x:t.x+c*g/2,y:t.y+c*g/2})}).length}
function tmDraw(svg,m,prev){const G=tmGeo(m),col=m.col||'#f2c14e',grp=sv('g',{'data-id':m.id||''});
  const sh=G.c?sv('circle',{cx:G.c.x,cy:G.c.y,r:G.r}):sv('polygon',{points:G.poly.map(p=>p.join(',')).join(' ')});
  sh.setAttribute('fill',col);sh.setAttribute('fill-opacity',prev?'.14':'.2');sh.setAttribute('stroke',col);sh.setAttribute('stroke-width',String(Math.max(1.5,2/V.z)));sh.setAttribute('stroke-dasharray',prev?'8 5':'');
  grp.append(sh);const n=tmCount(G);const t=sv('text',{x:G.lbl.x,y:G.lbl.y,'text-anchor':'middle','dominant-baseline':'middle',class:'tmLbl'});
  t.textContent=m.ft+' ft'+(n?' · '+tr('tmIn',n):'');grp.append(t);svg.append(grp);return grp}
function tmRender(){const svg=svgLayer('tmplSvg',2);svg.innerHTML='';tmList().forEach(m=>tmDraw(svg,m));if(TM_PREV)tmDraw(svg,TM_PREV,true)}
let TM_PREV=null;
function tmAt(p){const L=tmList();for(let i=L.length-1;i>=0;i--)if(tmInside(tmGeo(L[i]),p))return L[i];return null}
const tmSnap=p=>{const g=S.grid;return{x:Math.round(p.x/g)*g,y:Math.round(p.y/g)*g}};
function tmFromDrag(o,p){const g=S.grid,dx=p.x-o.x,dy=p.y-o.y,sh=TB.shape;let d=sh==='cube'?Math.max(Math.abs(dx),Math.abs(dy)):Math.hypot(dx,dy);
  const ft=Math.max(5,Math.round(d/g)*5);return{id:'tm'+uid(),sh,x:o.x,y:o.y,a:Math.atan2(dy,dx),ft,col:TB.col,who:me}}

/* ---------- rysowanie odręczne (znikające albo trwałe) ---------- */
const drList=()=>(S.draws=Array.isArray(S.draws)?S.draws:[]);
const DR_MAXPTS=40000;
function drD(pts){let d='';for(let i=0;i<pts.length;i+=2)d+=(i?'L':'M')+pts[i]+' '+pts[i+1];return d}
function drPath(s){return sv('path',{d:drD(s.pts),fill:'none',stroke:s.col||'#f2c14e','stroke-width':s.w||4,'stroke-linecap':'round','stroke-linejoin':'round','data-id':s.id||''})}
function drRender(){const svg=svgLayer('drawSvg',6);[...svg.querySelectorAll('path:not(.drFade):not(.drLive)')].forEach(p=>p.remove());const live=svg.querySelector('.drLive');
  drList().forEach(s=>svg.insertBefore(drPath(s),live||null))}
function drFade(s){const svg=svgLayer('drawSvg',6),p=drPath(s);p.classList.add('drFade');svg.append(p);setTimeout(()=>p.remove(),4200)}
/* uproszczenie linii (Ramer–Douglas–Peucker) */
function drSimplify(P,eps){if(P.length<3)return P;const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;const st=[[0,P.length-1]];
  while(st.length){const[a,b]=st.pop();let md=0,mi=-1;const[ax,ay]=P[a],[bx,by]=P[b],L=Math.hypot(bx-ax,by-ay)||1e-9;
    for(let i=a+1;i<b;i++){const d=Math.abs((by-ay)*P[i][0]-(bx-ax)*P[i][1]+bx*ay-by*ax)/L;if(d>md){md=d;mi=i}}if(md>eps){keep[mi]=1;st.push([a,mi],[mi,b])}}
  return P.filter((_,i)=>keep[i])}
function drHit(p){const r=Math.max(6,8/V.z),L=drList();for(let i=L.length-1;i>=0;i--){const s=L[i];if(!tbMine(s))continue;const q=s.pts;
  for(let k=0;k+3<q.length||k===0&&q.length>=2;k+=2){const x1=q[k],y1=q[k+1],x2=q[k+2]??x1,y2=q[k+3]??y1,dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1e-9;
    let u=((p.x-x1)*dx+(p.y-y1)*dy)/l2;u=Math.max(0,Math.min(1,u));if(Math.hypot(p.x-(x1+u*dx),p.y-(y1+u*dy))<=r+(s.w||4)/2)return s;if(q.length<4)break}}return null}

/* ---------- akcje sieciowe ---------- */
{const _ap93=apply;apply=function(a){if(a&&a.k==='tmpl'){try{const L=tmList();
      if(a.op==='add'&&a.t&&TM_SH.includes(a.t.sh)&&!L.some(x=>x.id===a.t.id))L.push(a.t);
      else if(a.op==='del')S.tmpls=L.filter(x=>x.id!==a.id);
      else if(a.op==='clr')S.tmpls=a.who?L.filter(x=>x.who!==a.who):[];
      tmRender();if(isHost)tbSave()}catch(e){console.error(e)}return _ap93.apply(this,arguments)}
    if(a&&a.k==='draw'){try{
      if(a.op==='add'&&a.s&&Array.isArray(a.s.pts)){if(a.s.fade)drFade(a.s);else{const L=drList();if(!L.some(x=>x.id===a.s.id)){L.push(a.s);
          let n=L.reduce((s,x)=>s+x.pts.length,0);while(n>DR_MAXPTS&&L.length>1){n-=L.shift().pts.length}}drRender();if(isHost)tbSave()}}
      else if(a.op==='del'){S.draws=drList().filter(x=>x.id!==a.id);drRender();if(isHost)tbSave()}
      else if(a.op==='clr'){S.draws=a.who?drList().filter(x=>x.who!==a.who):[];drRender();if(isHost)tbSave()}}catch(e){console.error(e)}return _ap93.apply(this,arguments)}
    return _ap93.apply(this,arguments)}}
let tbSaveT=0;function tbSave(){clearTimeout(tbSaveT);tbSaveT=setTimeout(()=>{try{save()}catch(e){}},800)}
/* host: gracz usuwa i czyści tylko swoje; autor dostaje poprawkę, gdy próbował cudzego */
{const _hg93=hostGuard;hostGuard=function(a,c){try{if(a&&(a.k==='tmpl'||a.k==='draw')){const who=(c&&c.__name)||a.who,L=a.k==='tmpl'?tmList():drList();
    if(a.op==='add'){const o=a.k==='tmpl'?a.t:a.s;if(!o)return false;o.who=who;if(a.k==='draw'){if(!Array.isArray(o.pts)||o.pts.length>3000)return false;o.pts=o.pts.slice(0,3000).map(Number).map(v=>Math.round(v*2)/2);o.w=Math.max(1,Math.min(16,+o.w||4))}
      else{o.ft=Math.max(5,Math.min(500,Math.round((+o.ft||5)/5)*5))}}
    if(a.op==='del'){const o=L.find(x=>x.id===a.id);if(o&&o.who!==who){try{c&&c.open&&c.send({t:'act',a:a.k==='tmpl'?{k:'tmpl',op:'add',t:o}:{k:'draw',op:'add',s:o}})}catch(e){}return false}}
    if(a.op==='clr')a.who=who}}catch(e){}return _hg93.apply(this,arguments)}}
{const _r93=render;render=function(){_r93.apply(this,arguments);try{tmRender();drRender();tbSync()}catch(e){}}}

/* ---------- pasek narzędzi ---------- */
function tbBtn(id,emo,it){let b=$('#'+id);if(!b){b=document.createElement('button');b.id=id}b.textContent=emo;b.dataset.it=it;b.title=tr(it);b.type='button';return b}
function tbSep(){const d=document.createElement('div');d.className='tbSep';return d}
function tbBuild(){const T=$('#tools');if(!T||T.dataset.v93)return;T.dataset.v93=1;const zf=$('#zoomFly');
  const ptr=tbBtn('bPtr','🖱','tbPtr'),hand=tbBtn('bHand','✋','tbHand'),ruler=tbBtn('bRuler','📏','tbRuler'),tm=tbBtn('bTmpl','📐','tbTmpl'),dr=tbBtn('bDraw','✏','tbDraw'),
    ping=tbBtn('bPing','📍','tbPing'),foc=tbBtn('bFocus','🧭','tbFocus'),fit=tbBtn('bFit','🖥','tbFit'),zm=tbBtn('bZoom','🔍','tbZoom');
  T.replaceChildren(ptr,hand,tbSep(),ruler,tm,dr,ping,tbSep(),foc,fit,zm,zf);
  /* powiększenie: + / − i powrót do 100% */
  if(zf&&!zf.dataset.v93){zf.dataset.v93=1;const zi=tbBtn('bZin','➕','tbZin'),zo=tbBtn('bZout','🔭','tbZout');zi.className=zo.className='tbMini';
    zi.onclick=()=>zoomTo(V.z*1.25);zo.onclick=()=>zoomTo(V.z/1.25);zf.prepend(zi);zf.append(zo);const zv=$('#zv');if(zv){zv.title=tr('tbZ100');zv.style.cursor='pointer';zv.onclick=()=>zoomTo(1)}}
  ptr.onclick=()=>{if(tool)setTool(tool);tbSync()};tm.onclick=()=>setTool('tmpl');dr.onclick=()=>setTool('draw');foc.onclick=tbFocus;fit.onclick=tbFit;
  const z=$('#zoom');if(z)z.addEventListener('input',()=>tbZoomUi())}
/* okienka opcji przy przyciskach */
function tbFly(id,btn,build){let f=$('#'+id);if(!f){f=document.createElement('div');f.id=id;f.className='tbFly';stage.append(f)}build(f);
  const b=btn.getBoundingClientRect(),s=stage.getBoundingClientRect();f.style.left=(b.right-s.left+10)+'px';f.style.top=Math.max(6,b.top-s.top-6)+'px';f.hidden=false;return f}
const fbtn=(txt,on,cls)=>{const b=document.createElement('button');b.type='button';b.textContent=txt;if(cls)b.className=cls;b.onclick=on;return b};
function tbColors(f,cb){const r=document.createElement('div');r.className='tbCols';tbCols.forEach(c=>{const b=fbtn('',()=>{TB.col=c;tbSet('gvTbCol',c);cb()},'tbCol'+(TB.col===c?' on':''));b.style.background=c;b.title=c;r.append(b)});f.append(r)}
function tmFly(){tbFly('tmFly',$('#bTmpl'),f=>{f.innerHTML='';const h=document.createElement('b');h.textContent=tr('tbTmplH');f.append(h);
  const r=document.createElement('div');r.className='tbRow';[['circle','⭕'],['cone','🔺'],['line','➖'],['cube','⬛']].forEach(([s,e])=>{const b=fbtn(e+' '+tr('tm_'+s),()=>{TB.shape=s;tbSet('gvTbShape',s);tmFly()},TB.shape===s?'on':'');r.append(b)});f.append(r);
  tbColors(f,tmFly);const n=document.createElement('div');n.className='smd';n.textContent=tr('tbTmplHint');f.append(n);
  const mine=tmList().filter(x=>x.who===me).length,all=tmList().length;const r2=document.createElement('div');r2.className='tbRow';
  r2.append(fbtn('🗑 '+tr('tbClrMine',mine),()=>{tbSend({k:'tmpl',op:'clr',who:me});tmFly()}));if(isHost)r2.append(fbtn('🗑 '+tr('tbClrAll',all),()=>{tbSend({k:'tmpl',op:'clr'});tmFly()}));f.append(r2)})}
function drFly(){tbFly('drFly',$('#bDraw'),f=>{f.innerHTML='';const h=document.createElement('b');h.textContent=tr('tbDrawH');f.append(h);tbColors(f,drFly);
  const r=document.createElement('div');r.className='tbRow';[[2,'tbThin'],[4,'tbMid'],[8,'tbThick']].forEach(([w,k])=>r.append(fbtn(tr(k),()=>{TB.width=w;tbSet('gvTbW',String(w));drFly()},TB.width===w?'on':'')));f.append(r);
  const r1=document.createElement('div');r1.className='tbRow';r1.append(fbtn(tr('tbFade'),()=>{TB.fade=true;TB.erase=false;tbSet('gvTbFade','1');drFly()},TB.fade&&!TB.erase?'on':''),fbtn(tr('tbKeep'),()=>{TB.fade=false;TB.erase=false;tbSet('gvTbFade','0');drFly()},!TB.fade&&!TB.erase?'on':''),fbtn('🧽 '+tr('tbErase'),()=>{TB.erase=!TB.erase;drFly()},TB.erase?'on':''));f.append(r1);
  const n=document.createElement('div');n.className='smd';n.textContent=tr(TB.erase?'tbEraseHint':TB.fade?'tbFadeHint':'tbKeepHint');f.append(n);
  const mine=drList().filter(x=>x.who===me).length,all=drList().length;const r2=document.createElement('div');r2.className='tbRow';
  r2.append(fbtn('🗑 '+tr('tbClrMine',mine),()=>{tbSend({k:'draw',op:'clr',who:me});drFly()}));if(isHost)r2.append(fbtn('🗑 '+tr('tbClrAll',all),()=>{tbSend({k:'draw',op:'clr'});drFly()}));f.append(r2)})}
function tbSync(){const set=(id,on)=>{const b=$('#'+id);if(b)b.classList.toggle('on',!!on)};set('bPtr',!tool);set('bTmpl',tool==='tmpl');set('bDraw',tool==='draw');
  const tf=$('#tmFly'),df=$('#drFly');if(tool==='tmpl'){if(!tf||tf.hidden)tmFly()}else if(tf)tf.hidden=true;if(tool==='draw'){if(!df||df.hidden)drFly()}else if(df)df.hidden=true;
  if(!TB_TOOLS.includes(tool)&&TM_PREV){TM_PREV=null;tmRender()}}
{const _st93=setTool;setTool=function(){const r=_st93.apply(this,arguments);try{tbSync()}catch(e){}return r}}
{const _as93=activateSpell;activateSpell=function(){const r=_as93.apply(this,arguments);try{tbSync()}catch(e){}return r}}

/* ---------- obsługa myszy na mapie: szablony i rysowanie ---------- */
{const _spd93=stage.onpointerdown;stage.onpointerdown=function(e){
  if(!TB_TOOLS.includes(tool)||e.button!==0||e.target.closest('#tools,.tbFly,#hud,#castBar'))return _spd93&&_spd93.apply(this,arguments);
  e.preventDefault();e.stopPropagation();stage.setPointerCapture(e.pointerId);
  if(tool==='tmpl'){const p0=tbPt(e),o=tmSnap(p0);let moved=false;
    stage.onpointermove=ev=>{const p=tbPt(ev);if(Math.hypot(p.x-p0.x,p.y-p0.y)*V.z>6)moved=true;if(!moved)return;TM_PREV=tmFromDrag(o,p);tmRender()};
    stage.onpointerup=ev=>{stage.onpointermove=stage.onpointerup=null;const p=tbPt(ev);
      if(!moved){TM_PREV=null;const hit=tmAt(p);if(hit&&tbMine(hit))tbSend({k:'tmpl',op:'del',id:hit.id});else tmRender();return}
      const m=tmFromDrag(o,p);TM_PREV=null;tbSend({k:'tmpl',op:'add',t:m});if($('#tmFly')&&!$('#tmFly').hidden)tmFly()};return}
  if(tool==='draw'){if(TB.erase){const er=p=>{const s=drHit(p);if(s)tbSend({k:'draw',op:'del',id:s.id})};er(tbPt(e));
      stage.onpointermove=ev=>er(tbPt(ev));stage.onpointerup=()=>{stage.onpointermove=stage.onpointerup=null;if($('#drFly')&&!$('#drFly').hidden)drFly()};return}
    const svg=svgLayer('drawSvg',6),P=[[tbPt(e).x,tbPt(e).y]],live=sv('path',{fill:'none',stroke:TB.col,'stroke-width':TB.width,'stroke-linecap':'round','stroke-linejoin':'round',class:'drLive'});svg.append(live);
    const upd=()=>live.setAttribute('d','M'+P.map(p=>p[0]+' '+p[1]).join('L'));upd();
    stage.onpointermove=ev=>{const p=tbPt(ev),l=P[P.length-1];if(Math.hypot(p.x-l[0],p.y-l[1])*V.z<2||P.length>=3000)return;P.push([p.x,p.y]);upd()};
    stage.onpointerup=()=>{stage.onpointermove=stage.onpointerup=null;live.remove();if(P.length===1)P.push([P[0][0]+.5,P[0][1]+.5]);
      const pts=drSimplify(P,.9/V.z).flat().map(v=>Math.round(v*2)/2);tbSend({k:'draw',op:'add',s:{id:'dr'+uid(),who:me,col:TB.col,w:TB.width,fade:TB.fade?1:0,pts}});if($('#drFly')&&!$('#drFly').hidden&&!TB.fade)drFly()}}}}
/* prawy przycisk na szablonie usuwa go (własny; MG każdy) */
stage.addEventListener('contextmenu',e=>{if(tool!=='tmpl')return;const m=tmAt(tbPt(e));if(m&&tbMine(m)){e.preventDefault();tbSend({k:'tmpl',op:'del',id:m.id});setTimeout(()=>{if($('#tmFly')&&!$('#tmFly').hidden)tmFly()},0)}},true);

/* ---------- skróty klawiszowe ---------- */
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const el=e.target;if(el&&(el.closest&&el.closest('input,textarea,select,[contenteditable="true"]')))return;
  if($('#start')||$('#lgPick'))return;
  const k=e.key;let done=true;
  if(k==='Escape'&&TB_TOOLS.includes(tool)){setTool(tool)}
  else if(k==='v'||k==='V')tool&&setTool(tool);else if(k==='h'||k==='H')setTool('hand');else if(k==='r'||k==='R')setTool('ruler');
  else if(k==='t'||k==='T')setTool('tmpl');else if(k==='d'||k==='D')setTool('draw');else if(k==='p'||k==='P')setTool('ping');
  else if(k==='f')tbFocus();else if(k==='F')tbFit();else if(k==='+'||k==='=')zoomTo(V.z*1.25);else if(k==='-'||k==='_')zoomTo(V.z/1.25);else done=false;
  if(done){e.preventDefault();tbSync()}});

tbBuild();tbSync();try{applyLang()}catch(e){}
