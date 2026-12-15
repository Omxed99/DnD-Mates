/* ================= v17: ruch, intensywność animacji, koniec tury, timer, monety, przygotowanie czarów, rytuały, podpowiedzi, druk ================= */
const hE=(tag,props,...kids)=>{const e=document.createElement(tag);if(props)Object.assign(e,props);kids.forEach(k=>k!=null&&e.append(k));return e};
/* ---------- 66. intensywność animacji (ustawienie lokalne) ---------- */
let ANIM=(()=>{try{return localStorage.getItem('dmAnim')||'full'}catch(e){return 'full'}})();
{const _P=P;P=function(o){if(ANIM==='off')return;if(ANIM==='low'&&Math.random()<.6)return;_P(o)};
 const _F=FX_;FX_=function(o){if(ANIM==='off'){o.end&&setTimeout(o.end,0);return}_F(o)};
 const _k=knock;knock=function(...a){if(ANIM==='full')_k(...a)};const _d=dodge;dodge=function(...a){if(ANIM!=='off')_d(...a)};
 const _sh=aShake;aShake=function(){if(ANIM==='full')_sh()};
 ['aBurst','aBolt','aBeam','aSlash','aSparkle'].forEach(n=>{try{const f=eval(n);const w=function(...a){if(ANIM==='off'){if(n==='aBolt'&&a[4])a[4]();return}return f(...a)};eval(n+'=w')}catch(e){}});}
function animSelUi(){const hd=$('.langSel');if(!hd||$('#animSel'))return;const s=hE('select',{id:'animSel',className:'langSel',title:tr('animT')});
  [['full','animFull'],['low','animLow'],['off','animOff']].forEach(([v,k])=>s.append(hE('option',{value:v,textContent:'✨ '+tr(k)})));s.value=ANIM;
  s.onchange=()=>{ANIM=s.value;try{localStorage.setItem('dmAnim',ANIM)}catch(e){}if(ANIM==='off'){VX.ps=[];VX.fx=[]}};hd.after(s)}
/* ---------- 54. animacja ruchu żetonu (kratka po kratce, kurz spod nóg) ---------- */
const _ap22=apply;
apply=function(a){
  let from=null,el=null;
  if(a.k==='move'){el=$('#t'+a.id);const t=tokById(a.id);if(el&&t){from={x:parseFloat(el.style.left)-3,y:parseFloat(el.style.top)-3,ox:t.x,oy:t.y}}}
  _ap22(a);
  if(a.k==='move'&&from&&ANIM!=='off')try{moveAnim(a,from)}catch(e){console.error(e)}
  if(a.k==='prepAsk')prepAsk(a);
};
function moveAnim(a,from){
  const el=$('#t'+a.id),t=tokById(a.id);if(!el||!t)return;const g=S.grid,dx=t.x-from.x,dy=t.y-from.y,dist=Math.hypot(dx,dy);if(dist<2)return;
  const half=g/2,dust=(x,y,n)=>{for(let i=0;i<n;i++)P({x:x+half+R(-g*.25,g*.25),y:y+g*.85,vx:R(-30,30),vy:R(-25,-5),life:.7,max:.7,sz:R(4,8),grow:1.2,t:'smoke',add:0,col:'#8a7c66',a:.8})};
  if(dist<g*.6){dust(t.x,t.y,4);return}                 /* ten, kto przeciągał: tylko lądowanie */
  if(a.forced){el.animate([{translate:`${-dx}px ${-dy}px`},{translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'});dust(t.x,t.y,6);return}
  /* ścieżka po kratkach: najpierw po skosie, potem prosto */
  const pts=[];let cx=from.x,cy=from.y;const sx=Math.sign(dx),sy=Math.sign(dy);let guard=0;
  while((Math.abs(t.x-cx)>1||Math.abs(t.y-cy)>1)&&guard++<200){const mx=Math.abs(t.x-cx)>1?sx*Math.min(g,Math.abs(t.x-cx)):0,my=Math.abs(t.y-cy)>1?sy*Math.min(g,Math.abs(t.y-cy)):0;cx+=mx;cy+=my;pts.push({x:cx,y:cy})}
  if(!pts.length)return;const n=pts.length,step=Math.max(70,Math.min(160,900/n)),dur=step*n+40;
  const kf=[{translate:`${-dx}px ${-dy}px`,scale:'1',offset:0}];
  pts.forEach((p,i)=>{const o=(i+1)/n,m=(i+.5)/n,pp=i?pts[i-1]:from;kf.push({translate:`${(pp.x+p.x)/2-t.x}px ${(pp.y+p.y)/2-t.y-g*.12}px`,scale:'1.07',offset:m});kf.push({translate:`${p.x-t.x}px ${p.y-t.y}px`,scale:'1',offset:o})});
  el.animate(kf,{duration:dur,easing:'linear'});
  pts.forEach((p,i)=>setTimeout(()=>dust(i?pts[i-1].x:from.x,i?pts[i-1].y:from.y,2),i*step));setTimeout(()=>dust(t.x,t.y,5),dur-30);
}
/* ---------- 65. koniec tury: podsumowanie akcji, potwierdzenie gdy coś zostało ---------- */
const _sts22=stSpend;stSpend=function(){const t=K&&K.att,k=K&&K.opt&&K.opt.kind,u=K&&K.uses;_sts22();
  try{if(t&&t.sheet&&S.combat&&S.combat.started&&k==='atk'&&u!=='free'&&u!=='bonus'&&u!=='reaction')econSet(t,{au:(econOf(t).au||0)+1})}catch(e){}};
function econSummary(t){const e=econOf(t),tot=atksPer(t),used=[],left=[],mv=Math.max(0,Math.round(e.mx-e.mv));
  (e.a?left:used).push(tr('actionL')+(e.au?` (${tr('attacksN')} ${e.au}/${tot})`:''));(e.b?left:used).push(tr('abBonus'));(e.r?left:used).push(tr('reactionL'));
  if(mv)used.push(`${tr('moveW')} ${mv}/${e.mx} ft`);else left.push(tr('moveW'));
  return (used.length?'✅ '+used.join(', '):'')+(used.length&&left.length?' · ':'')+(left.length?'▫ '+tr('unusedW')+': '+left.join(', '):'')}
function econLeft(t){const e=econOf(t),l=[];if(e.a)l.push(tr('actionL'));else if(e.atk>0)l.push(tr('attacksLeft',e.atk));if(e.b)l.push(tr('abBonus'));if(e.mv>=5)l.push(Math.round(e.mv)+' ft');return l}
const _te22=turnEnd;turnEnd=function(id){const t=tokById(id);try{if(isHost&&t&&t.sheet&&!t.sheet.lair&&isPc(t)&&S.combat&&S.combat.started)send({k:'sys',text:tr('turnSum',t.name,econSummary(t))})}catch(e){}_te22(id)};
const _abr22=actBarRender;actBarRender=function(){_abr22();try{const ab=$('#actBar'),t=actTarget();if(!t||ab.hidden)return;const e=econOf(t),tot=atksPer(t);
  if(e.au&&tot>1){const c=hE('span',{className:'abMove',innerHTML:`⚔ <b>${e.au}</b>/${tot}`,title:tr('attacksN')});const mv=ab.querySelector('.abMove');mv?mv.after(c):ab.append(c)}
  const end=[...ab.querySelectorAll('.abBtn')].find(b=>b.textContent.includes(tr('endTurn')));if(!end)return;
  end.onclick=()=>{const left=econLeft(t);if(left.length&&!end.dataset.sure){end.dataset.sure=1;end.classList.add('warn');end.innerHTML='⚠ '+esc(tr('endSure',left.join(', ')));setTimeout(()=>{if(end.isConnected){delete end.dataset.sure;end.classList.remove('warn');end.innerHTML='⏭ '+esc(tr('endTurn'))}},4000);return}
    isHost?cbAdvance(1):send({k:'cbnext'})}}catch(x){console.error(x)}};
/* ---------- 64. timer tury ---------- */
let ttStart=0,ttKey='',ttFired='';
const _ap22b=apply;apply=function(a){const pk=S.combat&&S.combat.started?S.combat.r+':'+S.combat.t:'';_ap22b(a);if(a.k==='cb'||a.k==='state'){const k=S.combat&&S.combat.started?S.combat.r+':'+S.combat.t:'';if(k!==pk||k!==ttKey){if(k!==ttKey){ttKey=k;ttStart=Date.now()}}}};
function ttTick(){let p=$('#ttPill');const sec=(S.settings&&+S.settings.turnSec)||0,c=S.combat,cur=curTurnTok();
  if(!sec||!c||!c.started||!cur){if(p)p.hidden=true;return}
  if(!p){p=hE('div',{id:'ttPill'});document.body.append(p)}p.hidden=false;
  const left=Math.ceil(sec-(Date.now()-ttStart)/1000),mm=Math.max(0,left);p.innerHTML=`⏱ <b>${Math.floor(mm/60)}:${String(mm%60).padStart(2,'0')}</b> · ${esc(cur.name)}`;
  p.classList.toggle('low',left<=10&&left>0);p.classList.toggle('out',left<=0);p.style.setProperty('--k',Math.max(0,Math.min(1,left/sec)));
  if(left<=0&&ttFired!==ttKey){ttFired=ttKey;try{sfx('miss')}catch(e){}if(isHost){send({k:'sys',text:tr('ttOut',cur.name)});if(S.settings.turnAuto)setTimeout(()=>cbAdvance(1),600)}}}
setInterval(ttTick,500);
const _cbr22=cbRender;cbRender=function(){_cbr22();try{const cp=$('#cbPanel');if(!isHost||!cp||cp.querySelector('#cbTimer'))return;
  const l=hE('label',{className:'cbRound',innerHTML:`⏱ ${esc(tr('ttL'))} <select id="cbTimer">${[0,30,45,60,90,120,180,300].map(s=>`<option value="${s}">${s?(s>=60?s/60+' min':s+' s'):esc(tr('ttOff'))}</option>`).join('')}</select> <label><input type="checkbox" id="cbTtAuto"> ${esc(tr('ttAuto'))}</label>`});
  cp.append(l);const s=l.querySelector('select');s.value=String((S.settings&&S.settings.turnSec)||0);s.onchange=()=>{ttStart=Date.now();send({k:'setting',key:'turnSec',val:+s.value})};
  const au=l.querySelector('#cbTtAuto');au.checked=!!(S.settings&&S.settings.turnAuto);au.onchange=()=>send({k:'setting',key:'turnAuto',val:au.checked})}catch(e){console.error(e)}};
/* ---------- 56. wymiana monet ---------- */
const COINV={cp:1,sp:10,ep:50,gp:100,pp:1000};
const _ri22=renderItems;renderItems=function(){_ri22();try{const box=Q('#pgItems');if(!box)return;const card=[...box.querySelectorAll('.pgCard')].find(c=>{const h=c.querySelector('h3');return h&&h.textContent===tr('currency')});if(!card)return;
  const info=smInfo,co=info.coins=info.coins||{},E=wzEl,ch=()=>{smTouch();smView()};
  const tot=COIN.reduce((a,k)=>a+(+co[k]||0)*COINV[k],0);
  const amt=E('input',{type:'number',min:1,value:1,style:'width:70px'}),fr=E('select',{className:'cx'}),to=E('select',{className:'cx'});COIN.forEach(k=>{fr.append(E('option',{value:k,textContent:k.toUpperCase()}));to.append(E('option',{value:k,textContent:k.toUpperCase()}))});fr.value='gp';to.value='sp';
  const go=E('button',{textContent:'⇄ '+tr('coinX')});go.onclick=()=>{const f=fr.value,t=to.value,n=Math.min(+amt.value||0,+co[f]||0);if(f===t||n<=0)return;const get=Math.floor(n*COINV[f]/COINV[t]);if(!get){say(tr('coinTooLittle'),'sys');return}
    const spend=COINV[f]>=COINV[t]?n:get*COINV[t]/COINV[f];co[f]=(+co[f]||0)-spend;co[t]=(+co[t]||0)+get;ch()};
  const gp=E('button',{textContent:'🪙 '+tr('coinToGp'),title:tr('coinToGpT')});gp.onclick=()=>{let v=tot;co.pp=0;co.ep=0;co.gp=Math.floor(v/100);v%=100;co.sp=Math.floor(v/10);co.cp=v%10;ch()};
  const up=E('button',{textContent:'⬆ '+tr('coinUp'),title:tr('coinUpT')});up.onclick=()=>{let v=tot;co.ep=0;co.pp=Math.floor(v/1000);v%=1000;co.gp=Math.floor(v/100);v%=100;co.sp=Math.floor(v/10);co.cp=v%10;ch()};
  card.append(E('div',{className:'smd',innerHTML:`${esc(tr('coinTotal'))}: <b>${+(tot/100).toFixed(2)} gp</b>`}),E('div',{className:'smRow coinX'},amt,fr,E('span',{textContent:'→'}),to,go),E('div',{className:'smRow'},gp,up))}catch(e){console.error(e)}};
/* ---------- 55. przygotowanie czarów po długim odpoczynku + rytuały ---------- */
const PREP_LR=['cleric','druid','paladin','wizard'];
const prepCls=info=>(info&&info.classes||[]).filter(c=>hasSpellcasting(c)&&CD[c.name]&&CD[c.name].prep);
const _lr22=longRestTok;longRestTok=function(t){_lr22(t);try{if(prepCls(t.sheet&&t.sheet.info).some(c=>PREP_LR.includes(c.name)))send({k:'prepAsk',id:t.id})}catch(e){}};
function prepAsk(a){const t=tokById(a.id);if(!t||!(t.owner===me||(!t.owner&&isHost)))return;
  const d=hE('div',{className:'m sys'});d.innerHTML=`📖 ${esc(tr('prepAskT',t.name))} `;const b=hE('button',{textContent:tr('prepBtn')});b.onclick=()=>prepOpen(t);d.append(b);const l=$('#log');l.append(d);l.scrollTop=l.scrollHeight}
function wizBook(info){info.wbook=info.wbook||[...new Set(((info.book||{}).wizard||{p:[]}).p)];return info.wbook}
function prepOpen(t){
  const info=JSON.parse(JSON.stringify(t.sheet.info||{}));info.book=info.book||{};const cls=prepCls(info);if(!cls.length){say(tr('prepNone'),'sys');return}
  let box=$('#prepBox');if(box)box.remove();box=hE('div',{id:'prepBox',className:'hbModal'});document.body.append(box);
  const draw=()=>{box.innerHTML='';const card=hE('div',{className:'hbCard'});box.append(card);
    card.append(hE('div',{className:'fpHead'},hE('b',{textContent:'📖 '+tr('prepTitle',t.name)}),Object.assign(hE('button',{textContent:'×'}),{onclick:()=>box.remove()})));
    cls.forEach(c=>{const d=CD[c.name],L=Math.max(1,Math.min(20,c.level)),max=d.prep[L-1],ml=maxSpellLvl(c.name,L);info.book[c.name]=info.book[c.name]||{c:[],p:[]};const sel=info.book[c.name].p;
      const sec=hE('section',{className:'pgCard'});card.append(sec);
      const cnt=hE('span',{className:'prepCnt'});const upd=()=>{cnt.textContent=`${sel.length}/${max}`;cnt.className='prepCnt'+(sel.length>max?' bad':sel.length===max?' ok':'');sec.querySelectorAll('input[data-p]').forEach(cb=>cb.disabled=!cb.checked&&sel.length>=max&&!info.rulesOff)};
      sec.append(hE('h3',{},`${clsLabel(c.name)} ${c.level} · ${tr('prepared')} `,cnt));
      if(!PREP_LR.includes(c.name))sec.append(hE('div',{className:'smd',textContent:tr('prepLvlOnly')}));
      let pool=classPool(c.name,c.level).filter(s=>s.level>=1&&s.level<=ml);
      if(c.name==='wizard'){const wb=wizBook(info);
        const add=hE('select');add.append(hE('option',{value:'',textContent:tr('bookAdd')}));pool.filter(s=>!wb.includes(s.id)).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name)).forEach(s=>add.append(hE('option',{value:s.id,textContent:`L${s.level} ${s.name}${s.ritual?' 📜':''}`})));
        add.onchange=()=>{if(add.value){wb.push(add.value);draw()}};
        sec.append(hE('div',{className:'smd',textContent:tr('bookHint',wb.length)}),add);pool=pool.filter(s=>wb.includes(s.id))}
      const flt=hE('input',{type:'search',placeholder:tr('filter')}),lst=hE('div',{className:'bk'});sec.append(flt,lst);
      pool.sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name)).forEach(s=>{const cb=hE('input',{type:'checkbox',checked:sel.includes(s.id)});cb.dataset.p=1;
        cb.onchange=()=>{const i=sel.indexOf(s.id);if(cb.checked&&i<0)sel.push(s.id);if(!cb.checked&&i>=0)sel.splice(i,1);upd()};
        const l=hE('label',{title:(s.desc||'').slice(0,300)},cb,` L${s.level} ${s.name}${s.ritual?' 📜':''}${s.concentration?' ©':''}`);l.dataset.n=s.name.toLowerCase();lst.append(l)});
      flt.oninput=()=>lst.querySelectorAll('label').forEach(l=>l.style.display=l.dataset.n.includes(flt.value.toLowerCase())?'':'none');upd()});
    const ok=hE('button',{className:'primary',textContent:'✔ '+tr('prepSave')});ok.onclick=()=>{prepSave(t,info);box.remove()};card.append(hE('div',{className:'hbBtns'},ok))};
  draw()}
function prepSave(t,info){
  const s=JSON.parse(JSON.stringify(t.sheet)),old=s.spells||[];
  const inPools=id=>info.classes.some(x=>hasSpellcasting(x)&&classPool(x.name,x.level).some(sp=>sp.id===id));
  const sp=new Set(old.filter(id=>!inPools(id)));speciesSpellIds(info).forEach(id=>sp.add(id));
  Object.values(info.book||{}).forEach(b=>[...b.c,...b.p].forEach(id=>{if(castable(getSpell(id)))sp.add(id)}));
  s.spells=[...sp];s.info=info;send({k:'sheet',id:t.id,sheet:s,defs:defsFor(s.spells)});
  const n=prepCls(info).reduce((a,c)=>a+((info.book[c.name]||{p:[]}).p.length),0);send({k:'sys',text:tr('prepLog',t.name,n)});
  try{if(smTokId===t.id)sheetReload()}catch(e){}}
/* rytuał: opcja w wyborze slotu (bez slotu, +10 min) */
const _slc22=slotChoices;slotChoices=function(){const o=_slc22();try{if(castSpell&&castSpell.ritual&&castSpell.level>0){const r={v:'r',level:castSpell.level,kind:'f',label:'📜 '+tr('ritualOpt')};
  if(!(S.combat&&S.combat.started))o.unshift(r);else o.splice(Math.max(0,o.length-1),0,r)}}catch(e){}return o};
const _snd22=send;send=function(a){if(a&&a.k==='cast'&&typeof castSlotVal!=='undefined'&&castSlotVal==='r'&&!a.rit){a=Object.assign({},a,{rit:1});_snd22(a);_snd22({k:'sys',text:tr('ritualLog',a.caster||'',a.spell||'')});return}_snd22(a)};
function ritualCast(t,def){if(castable(def)){selectToken(t);if(castSpell===def)activateSpell(def);activateSpell(def);setTimeout(()=>{try{const s=$('#cbSlot');if(s&&[...s.options].some(o=>o.value==='r')){s.value='r';s.dispatchEvent(new Event('change'))}renderCast()}catch(e){}},120)}
  else send({k:'sys',text:tr('ritualLog',t.name,def.name)})}
const _smv22=smView;smView=function(...a){const r=_smv22(...a);try{pgExtras()}catch(e){console.error(e)}return r};
function pgExtras(){const t=smTok();if(!t||!t.sheet)return;const info=smInfo,E=wzEl,sp=Q('#pgSpells');
  if(sp&&prepCls(info).length&&!Q('#pgPrepBtn')){const b=E('button',{id:'pgPrepBtn',textContent:'📖 '+tr('prepBtn')});b.onclick=()=>{smCommit();setTimeout(()=>prepOpen(tokById(t.id)),50)};
    const bar=E('div',{className:'pgChips pgPrepBar'},b);
    const wb=(info.classes||[]).some(c=>c.name==='wizard')?wizBook(info):[];const rit=wb.map(getSpell).filter(s=>s&&s.ritual&&!((info.book.wizard||{p:[]}).p.includes(s.id)));
    if(rit.length){const sel=E('select');sel.append(E('option',{value:'',textContent:'📜 '+tr('ritualBook')}));rit.forEach(s=>sel.append(E('option',{value:s.id,textContent:s.name})));sel.onchange=()=>{const d=getSpell(sel.value);if(d)ritualCast(tokById(t.id),d);sel.value=''};bar.append(sel)}
    sp.prepend(bar)}
  /* 59. druk / PDF */
  const nav=Q('.pgTabs');if(nav&&!Q('#pgPrint')){const b=E('button',{id:'pgPrint',textContent:'🖨 PDF',title:tr('printT')});b.onclick=()=>{if(typeof printPick==='function'&&!b._go)return printPick(b);smCommit();setTimeout(()=>printSheet(tokById(t.id)),60)};nav.append(b)}}
/* ---------- 59. karta do druku (Zapisz jako PDF) ---------- */
function printSheet(t){if(!t||!t.sheet)return;const s=t.sheet,i=s.info||{},ab=i.abilities||{},sgn=v=>(v>=0?'+':'')+v;
  const cls=(i.classes||[]).map(c=>clsLabel(c.name)+' '+c.level).join(' / ')+(i.subclass?` (${i.subclass})`:'');
  const abil=ABIL.map(k=>`<div class="ab"><small>${ABIL_PL[k]}</small><b>${ab[k]||10}</b><span>${sgn(abMod(ab[k]||10))}</span></div>`).join('');
  const saves=ABIL.map(k=>`<li>${(i.saveProf||[]).includes(k)?'●':'○'} ${ABIL_PL[k]} <b>${sgn(saveMod(t,k))}</b></li>`).join('');
  let sk='';try{sk=SKILLS.map(([k,n])=>`<li>${i.skills&&i.skills[k]?'●':'○'} ${esc(n)} <b>${sgn(skillMod(i,k))}</b></li>`).join('')}catch(e){}
  let atk='';try{atk=pcStrikeOpts(t).map(o=>`<tr><td>${esc(o.name)}</td><td>${sgn(o.hit)}</td><td>${(o.parts||[]).map(p=>(p.n?p.n+'d'+p.s:'')+(p.f?sgn(p.f):'')+' '+esc(dmgName(p.type))).join(' + ')}</td></tr>`).join('')}catch(e){}
  const sp=[];try{const ids=new Set(s.spells||[]);Object.values(i.book||{}).forEach(b=>[...b.c,...b.p].forEach(x=>ids.add(x)));const l=[...ids].map(getSpell).filter(Boolean).sort((a,b)=>(a.level||0)-(b.level||0)||a.name.localeCompare(b.name));
    [...new Set(l.map(x=>x.level||0))].forEach(L=>{const sl=i.slots&&L?`${i.slots.max[L-1]||0} ${tr('slotsW')}`:'';sp.push(`<h4>${L?tr('slotL',L):tr('cantrips')} <small>${sl}</small></h4><p>${l.filter(x=>(x.level||0)===L).map(x=>esc(x.name)+(x.concentration?' ©':'')+(x.ritual?' ®':'')).join(', ')}</p>`)})}catch(e){}
  const items=(i.items||[]).map(x=>`<li>${x.equipped?'■':'□'} ${esc(x.name)}${x.qty>1?' ×'+x.qty:''}${x.attuned?' ✦':''}</li>`).join('');
  const co=i.coins||{},coins=COIN.map(k=>`${k.toUpperCase()} ${co[k]||0}`).join(' · ');
  const feats=(i.feats||[]).map(f=>{const d=(CAT.feats||[]).find(x=>x.id===f)||(typeof EXTRA_FEATS!=='undefined'&&EXTRA_FEATS.find?EXTRA_FEATS.find(x=>x.id===f):null);return `<li><b>${esc(d?d.name:f)}</b></li>`}).join('');
  const fx=fxOf(t).map(f=>esc(f.n||f.c)).join(', ');
  const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(t.name)}</title><style>
  @page{size:A4;margin:12mm}body{font:11pt Georgia,serif;color:#111;margin:0}h1{margin:0;font-size:22pt}h2{font-size:12pt;border-bottom:2px solid #7a1f1f;color:#7a1f1f;margin:10px 0 4px;text-transform:uppercase;letter-spacing:.05em}
  h4{margin:6px 0 2px}h2,h4{break-after:avoid}.sub{color:#555}.row{display:flex;gap:8px;flex-wrap:wrap}.ab{border:2px solid #333;border-radius:8px;width:72px;text-align:center;padding:4px}.ab small{display:block;font-weight:bold}.ab b{font-size:18pt;display:block}
  .box{border:1.5px solid #333;border-radius:6px;padding:4px 10px;text-align:center}.box b{font-size:15pt;display:block}.cols{columns:2;column-gap:20px}ul{margin:0;padding-left:0;list-style:none}li{margin:1px 0}
  .hd{display:flex;gap:12px;align-items:center}.por{width:78px;height:78px;border-radius:10px;object-fit:cover;border:2px solid #333}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #bbb;padding:2px 6px;text-align:left}.grid{display:grid;grid-template-columns:1fr 2fr;gap:14px}p{margin:2px 0}small{color:#555}</style></head><body>
  <div class="hd">${t.img&&/^(data:image|https?:|art\/)/.test(t.img)?`<img class="por" src="${esc(t.img)}">`:''}<div><h1>${esc(t.name)}</h1><div class="sub">${esc(cls)}${i.species?' · '+esc(((CAT.species||[]).find(x=>x.id===i.species.id)||{}).name||i.species.name||i.species.id||''):''}${i.background?' · '+esc((bgById(i.background)||{}).name||i.background.name||i.background):''}${t.owner?' · '+esc(tr('playerL'))+': '+esc(t.owner):''}</div></div></div>
  <div class="row" style="margin-top:8px">${abil}</div>
  <div class="row" style="margin-top:8px"><div class="box"><small>${tr('armorClass')}</small><b>${s.ac}</b></div><div class="box"><small>${tr('hitPoints')}</small><b>${s.hp} / ${s.maxHp}</b></div><div class="box"><small>${tr('init')}</small><b>${i.abilities?sgn(initMod(i)):'—'}</b></div><div class="box"><small>${tr('speed')}</small><b>${i.speed||30} ft</b></div><div class="box"><small>${tr('profBonus')}</small><b>${sgn(i.prof||2)}</b></div>${i.spellDc?`<div class="box"><small>${tr('spellDc')}</small><b>${i.spellDc}</b></div><div class="box"><small>${tr('atk')}</small><b>${sgn(i.spellAtk)}</b></div>`:''}</div>
  <div class="grid"><div><h2>${tr('savesH')}</h2><ul>${saves}</ul><h2>${tr('skillsH')}</h2><ul style="font-size:10pt">${sk}</ul></div>
  <div><h2>${tr('tActions')}</h2><table><tr><th>${tr('weaponsT')}</th><th>${tr('colHit')}</th><th>${tr('damage')}</th></tr>${atk}</table>
  ${sp.length?`<h2>${tr('tSpellsT')}</h2>${sp.join('')}`:''}
  <h2>${tr('tItems')}</h2><ul class="cols">${items||'<li>—</li>'}</ul><p><b>${tr('currency')}:</b> ${coins}</p>
  ${feats?`<h2 class="p1f">${tr('feats')}</h2><ul class="p1f">${feats}</ul>`:''}${fx?`<p><b>${tr('fxNow')}:</b> ${fx}</p>`:''}${i.notes?`<h2>${tr('notesL')}</h2><p>${esc(i.notes)}</p>`:''}</div></div>
  ${typeof printExtra==='function'?printExtra(t):''}<p style="margin-top:14px"><small>GoblinVTT · ${new Date().toLocaleDateString()}</small></p></body></html>`;
  let f=$('#printFrame');if(f)f.remove();f=hE('iframe',{id:'printFrame'});f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.append(f);
  const d=f.contentWindow.document;d.open();d.write(html);d.close();setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){}},300)}
/* ---------- 60. podpowiedzi w czacie: stany i czary ---------- */
const COND_PL={blinded:'Nie widzisz. Twoje ataki mają utrudnienie, ataki na ciebie przewagę.',charmed:'Nie możesz atakować zauroczającego; ma on przewagę w testach społecznych wobec ciebie.',deafened:'Nie słyszysz; automatycznie oblewasz testy oparte na słuchu.',
  exhaustion:'Każdy poziom: testy k20 −2 i prędkość −5 ft. Na 6. poziomie umierasz.',frightened:'Utrudnienie na testy i ataki, gdy widzisz źródło strachu; nie możesz się do niego zbliżyć.',grappled:'Prędkość 0. Utrudnienie na ataki przeciw komuś innemu niż chwytający.',
  incapacitated:'Brak akcji, akcji dodatkowych i reakcji; koncentracja przerwana.',invisible:'Przewaga na twoje ataki; ataki na ciebie mają utrudnienie.',paralyzed:'Obezwładniony, prędkość 0, automatycznie oblewa RO SIŁ i ZRE. Ataki mają przewagę; trafienia z 5 ft są krytyczne.',
  petrified:'Zamieniony w kamień: obezwładniony, odporność na wszystkie obrażenia, oblewa RO SIŁ/ZRE, ataki na niego mają przewagę.',poisoned:'Utrudnienie na ataki i testy cech.',prone:'Twoje ataki mają utrudnienie. Ataki z 5 ft mają przewagę, z dalszej odległości utrudnienie. Wstanie kosztuje połowę ruchu.',
  restrained:'Prędkość 0. Ataki na ciebie mają przewagę; twoje ataki i RO ZRE mają utrudnienie.',stunned:'Obezwładniony; oblewa RO SIŁ i ZRE; ataki na niego mają przewagę.',unconscious:'Obezwładniony i powalony, nieświadomy. Oblewa RO SIŁ/ZRE; ataki mają przewagę; trafienia z 5 ft są krytyczne.'};
let tipRe=null,tipMap=null,tipN=-1;
function tipIndex(){const sp=(CAT.spells||[]).concat(Object.values(S.defs||{}));if(tipRe&&tipN===sp.length)return;tipN=sp.length;tipMap=new Map();
  Object.entries(CONDS).forEach(([k,v])=>{if(k!=='custom'&&v[1])tipMap.set(v[1].toLowerCase(),'c:'+k)});
  sp.forEach(s=>{if(s&&s.name&&s.name.length>3)tipMap.set(s.name.toLowerCase(),'s:'+s.id)});
  const names=[...tipMap.keys()].sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));tipRe=names.length?new RegExp('\\b('+names.join('|')+')\\b','gi'):null}
function tipify(root){tipIndex();if(!tipRe)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let n;while(n=w.nextNode()){if(n.parentElement&&n.parentElement.closest('.tip,button,input,select'))continue;tipRe.lastIndex=0;if(tipRe.test(n.data))nodes.push(n)}
  nodes.forEach(n=>{const f=document.createDocumentFragment();let last=0;tipRe.lastIndex=0;n.data.replace(tipRe,(m,_g,off)=>{f.append(n.data.slice(last,off));const s=hE('span',{className:'tip',textContent:m});s.dataset.tip=tipMap.get(m.toLowerCase());f.append(s);last=off+m.length;return m});f.append(n.data.slice(last));n.replaceWith(f)})}
function tipShow(el){let b=$('#tipBox');if(!b){b=hE('div',{id:'tipBox'});document.body.append(b)}const [k,id]=el.dataset.tip.split(/:(.*)/);let h='';
  if(k==='c'){const c=CONDS[id];h=`<b>${c[0]} ${esc(c[1])}</b><p>${esc(lang==='pl'&&COND_PL[id]||c[2])}</p>`}
  else{const s=getSpell(id);if(!s)return;h=`<b>✨ ${esc(s.name)}</b> <small>${s.level?tr('slotL',s.level):tr('cantrips')}${s.school?' · '+esc(s.school):''}</small>${spellDetails(s).replace(/<p>([\s\S]{600})[\s\S]*?<\/p>/,'<p>$1…</p>')}`}
  b.innerHTML=h;b.hidden=false;const r=el.getBoundingClientRect();b.style.left=Math.max(8,Math.min(innerWidth-340,r.left))+'px';b.style.top='0px';const bh=b.offsetHeight;b.style.top=(r.top-bh-8>8?r.top-bh-8:r.bottom+8)+'px'}
document.addEventListener('mouseover',e=>{const t=e.target.closest&&e.target.closest('.tip');if(t)tipShow(t);else{const b=$('#tipBox');if(b&&!e.target.closest('#tipBox'))b.hidden=true}});
{const lg=$('#log');if(lg)new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)try{tipify(n)}catch(e){}}))).observe(lg,{childList:true})}
setTimeout(animSelUi,0);
addI18n({animT:'Animation intensity (only on this computer)',animFull:'Full animations',animLow:'Light animations',animOff:'No animations',actionL2:'Action',attacksN:'attacks',attacksLeft:'{0} attack(s)',endSure:'Still left: {0} — click again',
  turnSum:'⏭ {0} ends the turn — {1}',ttL:'Turn timer',ttOff:'off',ttAuto:'auto end',ttOut:'⏱ Time is up for {0}!',coinX:'Exchange',coinToGp:'All to gold',coinToGpT:'Convert all coins to gp (rest in sp/cp)',coinUp:'Largest coins',coinUpT:'Use the fewest coins (pp, gp, sp, cp)',coinTotal:'Total value',coinTooLittle:'Too little to exchange.',
  prepBtn:'Prepare spells',prepAskT:'{0} finished a long rest — you can change prepared spells.',prepTitle:'Prepared spells — {0}',prepNone:'This character does not prepare spells.',prepLvlOnly:'This class normally swaps one spell only on level up.',bookAdd:'+ Copy a spell into the spellbook…',bookHint:'Spellbook: {0} spells. Wizards prepare from the book.',prepSave:'Save prepared spells',prepLog:'📖 {0} prepares spells ({1}).',
  ritualOpt:'Ritual (no slot, +10 min)',ritualLog:'📜 {0} casts {1} as a ritual (+10 minutes, no slot).',ritualBook:'Ritual from the spellbook…',printT:'Print or save as PDF',slotsW:'slots',playerL:'Player',fxNow:'Active effects',moveW:'movement',unusedW:'unused'},
 {animT:'Intensywność animacji (tylko na tym komputerze)',animFull:'Pełne animacje',animLow:'Oszczędne animacje',animOff:'Bez animacji',actionL2:'Akcja',attacksN:'ataki',attacksLeft:'{0} atak(i)',endSure:'Zostało: {0} — kliknij jeszcze raz',
  turnSum:'⏭ {0} kończy turę — {1}',ttL:'Czas tury',ttOff:'wył.',ttAuto:'auto-koniec',ttOut:'⏱ Czas minął: {0}!',coinX:'Wymień',coinToGp:'Wszystko na złoto',coinToGpT:'Zamień wszystkie monety na gp (reszta w sp/cp)',coinUp:'Najwyższe nominały',coinUpT:'Jak najmniej monet (pp, gp, sp, cp)',coinTotal:'Łączna wartość',coinTooLittle:'Za mało, żeby wymienić.',
  prepBtn:'Przygotuj czary',prepAskT:'{0} skończył(a) długi odpoczynek — możesz zmienić przygotowane czary.',prepTitle:'Przygotowane czary — {0}',prepNone:'Ta postać nie przygotowuje czarów.',prepLvlOnly:'Ta klasa zwykle wymienia jeden czar tylko przy awansie.',bookAdd:'+ Przepisz czar do księgi…',bookHint:'Księga czarów: {0} czarów. Czarodziej przygotowuje czary z księgi.',prepSave:'Zapisz przygotowane',prepLog:'📖 {0} przygotowuje czary ({1}).',
  ritualOpt:'Rytuał (bez slotu, +10 min)',ritualLog:'📜 {0} rzuca {1} jako rytuał (+10 minut, bez slotu).',ritualBook:'Rytuał z księgi…',printT:'Drukuj lub zapisz jako PDF',slotsW:'sloty',playerL:'Gracz',fxNow:'Aktywne efekty',moveW:'ruch',unusedW:'niewykorzystane'});
