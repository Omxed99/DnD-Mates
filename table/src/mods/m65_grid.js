/* ================= m65: rozmiary żetonów i odległości po skosie ================= */
RULE_OPTS.diag={modes:['5105','5','euclid'],def:'5105'};
RULE_OPTS.tsize={modes:['on','off'],def:'on'};
const SZ_LIST=['Tiny','Small','Medium','Large','Huge','Gargantuan'];
const SZ_CELLS={Tiny:1,Small:1,Medium:1,Large:2,Huge:3,Gargantuan:4};
const SZ_VIS={Tiny:.5,Small:.8};
const normSz=x=>{x=String(x||'').toLowerCase().trim();return x.startsWith('ti')?'Tiny':x.startsWith('sm')?'Small':x.startsWith('la')?'Large':x.startsWith('hu')?'Huge':x.startsWith('ga')?'Gargantuan':'Medium'};
/* rozmiar: ręczne ustawienie MG > statblok potwora > pochodzenie postaci > Medium */
function tokSize(t){if(!t)return'Medium';if(t.size)return normSz(t.size);const s=t.sheet;if(!s)return'Medium';
  if(s.mon&&s.mon.size)return normSz(String(s.mon.size).split(/[ ,/]/)[0]);
  try{if(s.info&&s.info.species){const f=speciesFx(s.info);if(f&&f.size)return normSz(String(f.size).split(/[ ,/]/)[0])}}catch(e){}return'Medium'}
function tokCells(t){return rm('tsize')==='off'?1:(SZ_CELLS[tokSize(t)]||1)}
/* odległość w stopach dla przesunięcia o dx,dy kratek */
function gridFt(dx,dy){dx=Math.abs(Math.round(dx));dy=Math.abs(Math.round(dy));const mx=Math.max(dx,dy),mn=Math.min(dx,dy),m=rm('diag');
  return m==='5'?mx*5:m==='euclid'?Math.round(Math.hypot(dx,dy))*5:(mx+Math.floor(mn/2))*5}
/* odległość między żetonami: od najbliższych pól, które zajmują (duże istoty) */
tokDist=(a,b)=>{const g=S.grid,ax=Math.round(a.x/g),ay=Math.round(a.y/g),bx=Math.round(b.x/g),by=Math.round(b.y/g),ca=tokCells(a),cb=tokCells(b);
  const dx=Math.max(0,bx-(ax+ca-1),ax-(bx+cb-1)),dy=Math.max(0,by-(ay+ca-1),ay-(by+cb-1));return gridFt(dx,dy)};

/* A* z parzystością skosów (5/10/5), trudny teren ×2, miejsce dla dużych istot */
pfPath=function(sx,sy,tx,ty,maxN,sz){sz=sz||1;const W=Math.ceil(S.w/S.grid),H=Math.ceil(S.h/S.grid);if(tx<0||ty<0||tx+sz>W||ty+sz>H)return null;if(sx===tx&&sy===ty)return{pts:[[sx,sy]],cost:0};
  const mode=rm('diag'),N=W*H,gS=new Float64Array(2*N).fill(Infinity),from=new Int32Array(2*N).fill(-1),closed=new Uint8Array(2*N),id=(x,y)=>y*W+x;
  const h=(x,y)=>{const dx=Math.abs(x-tx),dy=Math.abs(y-ty);return mode==='euclid'?Math.hypot(dx,dy)*5:gridFt(dx,dy)};
  const blk=(cx,cy,nx,ny)=>{for(let oy=0;oy<sz;oy++)for(let ox=0;ox<sz;ox++)if(pfBlocked(cx+ox,cy+oy,nx+ox,ny+oy))return true;return false};
  const dif=(x,y)=>{for(let oy=0;oy<sz;oy++)for(let ox=0;ox<sz;ox++)if(pfDiff(x+ox,y+oy))return true;return false};
  const heap=[];const push=(f,i)=>{heap.push([f,i]);let k=heap.length-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
  const s0=id(sx,sy)*2;gS[s0]=0;push(h(sx,sy),s0);let n=0,goal=-1;
  while(heap.length){const[,cur]=pop();if(closed[cur])continue;closed[cur]=1;if(++n>(maxN||20000))break;const par=cur&1,cell=cur>>1,cx=cell%W,cy=(cell-cx)/W;if(cx===tx&&cy===ty){goal=cur;break}
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx+sz>W||ny+sz>H)continue;
      if(blk(cx,cy,nx,ny))continue;if(dx&&dy&&(blk(cx,cy,nx,cy)||blk(cx,cy,cx,ny)))continue;
      const dg=dx&&dy;let step=!dg?5:mode==='5105'?(par?10:5):mode==='euclid'?5*Math.SQRT2:5.01;if(dif(nx,ny))step*=2;
      const np=dg&&mode==='5105'?par^1:par,ni=id(nx,ny)*2+np;if(closed[ni])continue;const ng=gS[cur]+step;if(ng<gS[ni]){gS[ni]=ng;from[ni]=cur;push(ng+h(nx,ny),ni)}}}
  if(goal<0)return null;const pts=[];for(let k=goal;k>=0;k=from[k]){const c=k>>1;pts.unshift([c%W,Math.floor(c/W)])}
  const raw=gS[goal];return{pts,cost:mode==='euclid'?Math.round(raw/5)*5:Math.round(raw)}};

/* wygląd: duże zajmują 2×2/3×3/4×4, małe i drobne są mniejsze na środku pola */
function tokBox(t){const g=S.grid,c=tokCells(t),sz=tokSize(t),v=rm('tsize')==='off'?1:(SZ_VIS[sz]||1),w=c*g*v-6,off=(c*g-c*g*v)/2;return{w,off,c}}
place=function(t){const e=$('#t'+t.id);if(!e)return;const b=tokBox(t);e.style.left=(t.x+3+b.off)+'px';e.style.top=(t.y+3+b.off)+'px'};
function tokSizeApply(){S.tokens.forEach(t=>{const e=$('#t'+t.id);if(!e||e.classList.contains('drag'))return;const b=tokBox(t);
  e.style.width=e.style.height=Math.max(10,b.w)+'px';e.style.fontSize=b.c>1?Math.round(14*Math.min(2.2,1+.45*(b.c-1)))+'px':b.w<S.grid*.6?'10px':'';e.dataset.sz=tokSize(t);place(t)})}
{const _r65=render;render=function(){_r65.apply(this,arguments);try{tokSizeApply()}catch(e){console.error(e)}}}
{const _a65=apply;apply=function(a){const r=_a65.apply(this,arguments);try{if(a&&(a.k==='move'||a.k==='tkp'||a.k==='setting'))tokSizeApply()}catch(e){}return r}}

/* MG: ręczna zmiana rozmiaru w panelu żetonu */
{const _hx65=hudExtra;hudExtra=function(){_hx65.apply(this,arguments);try{const h=$('#hud'),t=selected;let row=$('#hudSz');if(!isHost||!h||!t){row&&row.remove();return}
  if(!row){row=document.createElement('div');row.id='hudSz';row.className='smRow hudSzRow';(($('#hudImg')&&$('#hudImg').nextSibling)?h.insertBefore(row,$('#hudImg').nextSibling):h.append(row))}
  row.innerHTML='';const l=document.createElement('label');l.className='smd';l.textContent=tr('size')+' ';const s=document.createElement('select');
  s.append(new Option(tr('szAuto',tr('sz_'+tokSize(Object.assign({},t,{size:null})))),''));SZ_LIST.forEach(z=>s.append(new Option(tr('sz_'+z),z)));s.value=t.size?normSz(t.size):'';
  s.onchange=()=>send({k:'tkp',id:t.id,p:{size:s.value||null}});l.append(s);row.append(l)}catch(e){}}}

addI18n({rn_diag:'Diagonal movement',rd_diag:'How a diagonal square is counted for movement, ranges and the ruler.',rm_5105:'5/10/5 (DMG variant)',rm_5:'Always 5 ft (PHB)',rm_euclid:'Real distance',
  rn_tsize:'Creature size on the grid',rd_tsize:'Large takes 2×2 squares, Huge 3×3, Gargantuan 4×4; Small and Tiny tokens are drawn smaller. Off: every token takes one square.',
  szAuto:'Automatic ({0})',sz_Tiny:'Tiny',sz_Small:'Small',sz_Medium:'Medium',sz_Large:'Large',sz_Huge:'Huge',sz_Gargantuan:'Gargantuan'},
 {rn_diag:'Ruch po skosie',rd_diag:'Jak liczyć kratkę po skosie przy ruchu, zasięgu i linijce.',rm_5105:'5/10/5 (wariant z DMG)',rm_5:'Zawsze 5 ft (PHB)',rm_euclid:'Odległość rzeczywista',
  rn_tsize:'Rozmiar istot na siatce',rd_tsize:'Duża (Large) zajmuje 2×2 pola, Ogromna 3×3, Gigantyczna 4×4; Mała i Drobna są rysowane mniejsze. Wyłączone: każdy żeton zajmuje jedno pole.',
  szAuto:'Automatycznie ({0})',sz_Tiny:'Drobny (Tiny)',sz_Small:'Mały (Small)',sz_Medium:'Średni (Medium)',sz_Large:'Duży (Large)',sz_Huge:'Ogromny (Huge)',sz_Gargantuan:'Gigantyczny (Gargantuan)'});
{const st=document.createElement('style');st.textContent='#hudSz label{display:flex;align-items:center;gap:6px;width:100%}#hudSz select{flex:1;min-width:0;max-width:100%}';document.head.append(st)}
/* ---------- okno zasad kampanii: grupy + gotowe tryby (zapisywane w kampanii, gracze widzą tylko do odczytu) ---------- */
const RULE_GROUPS=[['rgTable',['diag','tsize','econ','doors']],['rgFeat',['hi','indom','relentless','lr','gmind','sculpt','feat']],['rgReact',['counter','cutting','deflect']],['rgPlayers',['pccreate']],['rgLook',['autoart','autoico']]];
const RULE_PRESETS={
  raw:{},
  auto:{indom:'auto',gmind:'auto',relentless:'auto',lr:'auto',hi:'auto',sculpt:'auto',feat:'auto',econ:'warn'},
  ask:{indom:'ask',gmind:'ask',relentless:'ask',lr:'ask',hi:'ask',sculpt:'ask',feat:'ask',counter:'ask',cutting:'ask',deflect:'ask',econ:'block',doors:'dm'},
  light:{diag:'5',tsize:'off',econ:'off',doors:'near',indom:'auto',gmind:'auto',relentless:'auto',lr:'auto',hi:'auto',sculpt:'auto',feat:'auto'}};
function rulesCur(){return Object.assign({},(S.settings&&S.settings.rules)||{})}
function rulesPresetOf(r){const keys=Object.keys(RULE_OPTS);return Object.keys(RULE_PRESETS).find(p=>{const P=RULE_PRESETS[p];return keys.every(k=>(P[k]||RULE_OPTS[k].def)===(r[k]||RULE_OPTS[k].def))})||'custom'}
rulesOpen=function(){let m=$('#rulesBox');if(m){m.remove();return}const ro=!isHost;
  m=hE('div',{id:'rulesBox',className:'rxBox'});const head=hE('div',{className:'fpHead'},hE('b',{textContent:'⚙ '+tr('rulesH')}),hE('button',{className:'x',textContent:'×'}));head.querySelector('.x').onclick=()=>m.remove();
  m.append(head,hE('div',{className:'smd',textContent:tr(ro?'rulesRo':'rulesCamp')}));
  const r=rulesCur(),cur=rulesPresetOf(r),pr=hE('div',{className:'rulesPresets'});
  ['raw','auto','ask','light','custom'].forEach(p=>{const b=hE('button',{className:'rpBtn'+(p===cur?' on':''),title:tr('rp_'+p+'T')},hE('b',{textContent:tr('rp_'+p)}),hE('small',{textContent:tr('rp_'+p+'T')}));
    b.disabled=ro||p==='custom';b.onclick=()=>{send({k:'setting',key:'rules',val:Object.assign({},RULE_PRESETS[p])});setTimeout(()=>{$('#rulesBox')&&$('#rulesBox').remove();rulesOpen()},80)};pr.append(b)});
  m.append(pr);
  const used=new Set();const row=k=>{used.add(k);const sel=hE('select');RULE_OPTS[k].modes.forEach(v=>sel.append(new Option(tr('rm_'+v),v)));sel.value=rm(k);sel.disabled=ro;
    sel.onchange=()=>{send({k:'setting',key:'rules',val:Object.assign(rulesCur(),{[k]:sel.value})});setTimeout(()=>{$('#rulesBox')&&$('#rulesBox').remove();rulesOpen()},80)};
    return hE('div',{className:'rulesRow'},hE('div',{},hE('b',{textContent:tr('rn_'+k)}),hE('small',{textContent:tr('rd_'+k)})),sel)};
  RULE_GROUPS.forEach(([g,ks])=>{const rows=ks.filter(k=>RULE_OPTS[k]).map(row);if(!rows.length)return;const d=hE('details',{className:'rulesGrp',open:true},hE('summary',{textContent:tr(g)}));d.append(...rows);m.append(d)});
  const rest=Object.keys(RULE_OPTS).filter(k=>!used.has(k));if(rest.length){const d=hE('details',{className:'rulesGrp'},hE('summary',{textContent:tr('rgOther')}));d.append(...rest.map(row));m.append(d)}
  document.body.append(m)};
/* gracze też mogą podejrzeć zasady (tylko odczyt) */
setTimeout(()=>{try{const p=$('#hmSess')&&$('#hmSess')._p;const b=p&&p.querySelector('#bRules');if(b){b.onclick=rulesOpen;b.classList.remove('host-only')}}catch(e){}},1800);
{const st=document.createElement('style');st.textContent=`.rulesPresets{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin:4px 0}
.rpBtn{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;padding:7px 9px;white-space:normal}.rpBtn small{opacity:.75;font-size:11px;line-height:1.25}.rpBtn.on{outline:2px solid var(--gold,#d4af37)}
.rulesGrp{border:0;margin-top:4px}.rulesGrp summary{cursor:pointer;font-weight:700;margin:6px 0 4px;color:var(--gold,#d4af37)}.rulesGrp .rulesRow{margin-bottom:5px}.rulesRow select{max-width:48%}`;document.head.append(st)}
addI18n({rulesH:'Campaign rules',rulesB:'Campaign rules',rulesCamp:'Saved with this campaign and sent to every player. Pick a ready mode or set each rule yourself.',rulesRo:'Rules of this campaign, set by the DM.',
  rp_raw:'2024 rules',rp_rawT:'Defaults: ask before optional features, 5/10/5 diagonals, creature sizes.',rp_auto:'Fast play',rp_autoT:'Optional features fire automatically; action limits only warn.',
  rp_ask:'Full control',rp_askT:'Everything asks; strict action limits; only the DM opens doors.',rp_light:'Light',rp_lightT:'Every square 5 ft, one square per token, no action limits.',rp_custom:'Custom',rp_customT:'Your own mix.',
  rgTable:'Map and combat',rgFeat:'Class features and feats',rgReact:'Reactions',rgPlayers:'Players',rgLook:'Look',rgOther:'Other'},
 {rulesH:'Zasady kampanii',rulesB:'Zasady kampanii',rulesCamp:'Zapisują się razem z kampanią i trafiają do każdego gracza. Wybierz gotowy tryb albo ustaw każdą zasadę sam.',rulesRo:'Zasady tej kampanii, ustawione przez MG.',
  rp_raw:'Zasady 2024',rp_rawT:'Domyślne: pytanie przed opcjonalnymi cechami, skosy 5/10/5, rozmiary istot.',rp_auto:'Szybka gra',rp_autoT:'Opcjonalne cechy działają same; limity akcji tylko ostrzegają.',
  rp_ask:'Pełna kontrola',rp_askT:'Wszystko pyta; ścisłe limity akcji; drzwi otwiera tylko MG.',rp_light:'Lekka',rp_lightT:'Każda kratka 5 ft, każdy żeton na jednym polu, bez limitów akcji.',rp_custom:'Własne',rp_customT:'Twoje własne ustawienia.',
  rgTable:'Mapa i walka',rgFeat:'Cechy klas i featy',rgReact:'Reakcje',rgPlayers:'Gracze',rgLook:'Wygląd',rgOther:'Inne'});
/* środek żetonu = środek zajmowanego obszaru (zasięgi, obszary czarów, światło, linie wzroku) */
tokenCenter=function(t){const g=S.grid,c=t?tokCells(t):1;return{x:t.x+c*g/2,y:t.y+c*g/2}};
/* środki wszystkich pól zajmowanych przez żeton */
function tokPts(t){const g=S.grid,c=tokCells(t),x0=Math.round(t.x/g)*g,y0=Math.round(t.y/g)*g,o=[];for(let i=0;i<c;i++)for(let j=0;j<c;j++)o.push({x:x0+i*g+g/2,y:y0+j*g+g/2});return o}
/* strefy trwałe (Spirit Guardians, Cloudkill…): dowolne zajmowane pole */
{const _iz65=inZone;inZone=function(z,t){if(!t||tokCells(t)<=1)return _iz65(z,t);const g=S.grid;return tokPts(t).some(P=>_iz65(z,{x:P.x-g/2,y:P.y-g/2,size:'Medium',sheet:t.sheet}))}}
