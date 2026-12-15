/* ================= v6: kreator starcia, PD, skarbiec drużyny, magiczne przedmioty ================= */
const CR_XP={'0':10,'1/8':25,'1/4':50,'1/2':100,'1':200,'2':450,'3':700,'4':1100,'5':1800,'6':2300,'7':2900,'8':3900,'9':5000,'10':5900,'11':7200,'12':8400,'13':10000,'14':11500,'15':13000,'16':15000,'17':18000,'18':20000,'19':22000,'20':25000,'21':33000,'22':41000,'23':50000,'24':62000,'25':75000,'26':90000,'27':105000,'28':120000,'29':135000,'30':155000};
/* budżet XP na postać (DMG 2024): [Low, Moderate, High] */
const ENC_BUDGET=[[50,75,100],[100,150,200],[150,225,400],[250,375,500],[500,750,1100],[600,1000,1400],[750,1300,1700],[1000,1700,2100],[1300,2000,2600],[1600,2300,3100],[1900,2900,4100],[2200,3700,4700],[2600,4200,5400],[2900,4900,6200],[3300,5400,7800],[3800,6100,9800],[4500,7200,11700],[5000,8700,14200],[5500,10700,17200],[6400,13200,22000]];
const XP_LVL=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
const crXp=cr=>CR_XP[String(cr)]??0;
const crNum=cr=>String(cr).includes('/')?(()=>{const[a,b]=String(cr).split('/');return+a/+b})():+cr||0;
const party=()=>(S.party=S.party||{coins:{cp:0,sp:0,ep:0,gp:0,pp:0},items:[],xpPool:0,mode:'xp'});
function partySend(p){send({k:'party',p})}
/* ---------- kreator starcia ---------- */
const ENC={list:[],q:'',cr:'',hid:false,size:0,lvl:0};
function encParty(){const ps=partyToks();return{n:ENC.size||ps.length||4,lvls:ENC.size?Array(ENC.size).fill(ENC.lvl||1):(ps.length?ps.map(t=>t.sheet.info.level||1):Array(4).fill(ENC.lvl||1))}}
function encBudget(){const p=encParty();return[0,1,2].map(k=>p.lvls.reduce((a,l)=>a+ENC_BUDGET[Math.min(20,Math.max(1,l))-1][k],0))}
function encXp(){return ENC.list.reduce((a,e)=>{const m=CAT.monsters.find(x=>x.id===e.id);return a+(m?crXp(m.cr)*e.n:0)},0)}
function encOpen(){
  let p=$('#encPanel');if(!p){p=document.createElement('div');p.id='encPanel';document.body.append(p)}p.hidden=false;encRender();
}
function encRender(){
  const p=$('#encPanel');if(!p||p.hidden)return;const ae=document.activeElement,keepQ=ae&&ae.id==='encQ',pos=keepQ?ae.selectionStart:0;
  const b=encBudget(),xp=encXp(),pp=encParty(),lbl=xp===0?'—':xp<=b[0]?tr('encLow'):xp<=b[1]?tr('encMod'):xp<=b[2]?tr('encHigh'):tr('encDeadly');
  const cls=xp<=b[0]?'lo':xp<=b[1]?'mo':xp<=b[2]?'hi':'dd',w=v=>Math.min(100,v/(b[2]*1.25)*100);
  const q=ENC.q.toLowerCase(),mons=CAT.monsters.filter(m=>(!q||m.name.toLowerCase().includes(q)||String(m.type).toLowerCase().includes(q))&&(!ENC.cr||String(m.cr)===ENC.cr)).sort((a,b)=>crNum(a.cr)-crNum(b.cr)||a.name.localeCompare(b.name)).slice(0,80);
  const crs=[...new Set(CAT.monsters.map(m=>String(m.cr)))].sort((a,b)=>crNum(a)-crNum(b));
  let saved={};try{saved=JSON.parse(localStorage.getItem('dnd-enc')||'{}')}catch(e){}
  p.innerHTML=`<div class="cbHead"><b>🐉 ${esc(tr('encTitle'))}</b><button id="encX">×</button></div>
  <div class="encParty">${esc(tr('encPartyL'))}: <b>${pp.n}</b> × ${esc(tr('level'))} ${[...new Set(pp.lvls)].join('/')}${partyToks().length?` <small>(${esc(tr('encFromMap'))})</small>`:''}
   <label>${esc(tr('encOverride'))} <input id="encSz" type="number" min="0" max="10" value="${ENC.size||''}" placeholder="—" style="width:46px"> × <input id="encLv" type="number" min="1" max="20" value="${ENC.lvl||''}" placeholder="lvl" style="width:50px"></label></div>
  <div class="encBar"><i class="b0" style="left:${w(b[0])}%"></i><i class="b1" style="left:${w(b[1])}%"></i><i class="b2" style="left:${w(b[2])}%"></i><span class="${cls}" style="width:${w(xp)}%"></span></div>
  <div class="encNums"><span>${esc(tr('encLow'))} ${b[0]}</span><span>${esc(tr('encMod'))} ${b[1]}</span><span>${esc(tr('encHigh'))} ${b[2]}</span><b class="${cls}">XP ${xp} · ${esc(lbl)}</b></div>
  <div class="encCols"><div class="encSrc"><div class="smRow"><input id="encQ" placeholder="${esc(tr('encSearch'))}" value="${esc(ENC.q)}"><select id="encCr"><option value="">CR</option>${crs.map(c=>`<option ${ENC.cr===c?'selected':''}>${c}</option>`).join('')}</select></div>
   <div class="encList">${CAT.monsters.length?mons.map(m=>`<button class="encM" data-id="${esc(m.id)}"><span>${esc(m.name)}</span><small>CR ${esc(m.cr)} · ${crXp(m.cr)} XP · ${esc(m.type||'')}</small></button>`).join(''):`<div class="smd">${esc(tr('encNoPack'))}</div>`}</div></div>
   <div class="encSel">${ENC.list.length?ENC.list.map((e,i)=>{const m=CAT.monsters.find(x=>x.id===e.id);return m?`<div class="cbRow"><span class="cbNm">${esc(m.name)}</span><small>${crXp(m.cr)*e.n} XP</small><button data-i="${i}" data-d="-1">−</button><b>${e.n}</b><button data-i="${i}" data-d="1">+</button></div>`:''}).join(''):`<div class="smd">${esc(tr('encEmpty'))}</div>`}
   <label class="fpChk"><input type="checkbox" id="encHid" ${ENC.hid?'checked':''}> ${esc(tr('addHidden'))}</label>
   <div class="cbBtns"><button id="encPlace" class="primary" ${ENC.list.length?'':'disabled'}>📍 ${esc(tr('encPlace'))}</button><button id="encFight" ${ENC.list.length?'':'disabled'}>⚔ ${esc(tr('encFight'))}</button><button id="encClr">${esc(tr('encClear'))}</button></div>
   <div class="smRow"><button id="encSave" ${ENC.list.length?'':'disabled'}>💾 ${esc(tr('encSave'))}</button><select id="encLoad"><option value="">${esc(tr('encLoad'))}</option>${Object.keys(saved).map(k=>`<option>${esc(k)}</option>`).join('')}</select></div></div></div>`;
  const P=s=>p.querySelector(s);
  P('#encX').onclick=()=>p.hidden=true;
  P('#encQ').oninput=e=>{ENC.q=e.target.value;encRender()};P('#encCr').onchange=e=>{ENC.cr=e.target.value;encRender()};
  P('#encSz').onchange=e=>{ENC.size=Math.max(0,+e.target.value||0);encRender()};P('#encLv').onchange=e=>{ENC.lvl=Math.max(0,Math.min(20,+e.target.value||0));encRender()};
  p.querySelectorAll('.encM').forEach(b=>b.onclick=()=>{const e=ENC.list.find(x=>x.id===b.dataset.id);if(e)e.n++;else ENC.list.push({id:b.dataset.id,n:1});encRender()});
  p.querySelectorAll('.encSel button[data-d]').forEach(b=>b.onclick=()=>{const e=ENC.list[+b.dataset.i];e.n+=+b.dataset.d;if(e.n<=0)ENC.list.splice(+b.dataset.i,1);encRender()});
  P('#encHid').onchange=e=>ENC.hid=e.target.checked;
  P('#encPlace').onclick=()=>encPlace(false);P('#encFight').onclick=()=>encPlace(true);P('#encClr').onclick=()=>{ENC.list=[];encRender()};
  P('#encSave').onclick=()=>{const n=prompt(tr('encSaveQ'),'');if(!n)return;saved[n]=ENC.list;try{localStorage.setItem('dnd-enc',JSON.stringify(saved))}catch(e){}encRender()};
  P('#encLoad').onchange=e=>{if(saved[e.target.value]){ENC.list=JSON.parse(JSON.stringify(saved[e.target.value]));encRender()}};
  if(keepQ){const i=P('#encQ');i.focus();i.setSelectionRange(pos,pos)}
}
function monToken(m,x,y,name){const spells=(m.spells||[]).filter(id=>castable(CAT.spells.find(s=>s.id===id)));
  return{t:{id:uid(),name,color:'#f08a8a',x,y,hid:!!ENC.hid,sheet:{mon:monSnap(m),hp:m.hp,maxHp:m.hp,ac:m.ac,resist:m.resist.slice(),vulnerable:m.vulnerable.slice(),immune:m.immune.slice(),spells,info:m.stats?{abilities:Object.assign({},m.stats)}:undefined}},defs:defsFor(spells)}}
function encPlace(fight){
  const g=S.grid,cx=Math.round(((stage.clientWidth/2-V.x)/V.z)/g),cy=Math.round(((stage.clientHeight/2-V.y)/V.z)/g),occ=new Set();
  const cellsOf=t=>typeof tokCells==='function'?tokCells(t):1,mark=(x,y,c)=>{for(let i=0;i<c;i++)for(let j=0;j<c;j++)occ.add((x+i)+','+(y+j))};
  /* Tiny z tego wystawienia: do 4 na jednym polu (tn = ile nowych Tiny stoi na polu); do istot już stojących nie dosiadają się */
  const isT=t=>typeof tinyIs==='function'&&tinyIs(t),tn={},big=new Set();
  S.tokens.forEach(t=>{if(t.off)return;mark(Math.round(t.x/g),Math.round(t.y/g),cellsOf(t))});
  /* miejsce dla istoty zajmującej c×c pól: spirala od środka widoku */
  const spotT=()=>{for(let r=0;r<30;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const k=(cx+dx)+','+(cy+dy);
    if(tn[k]>0&&tn[k]<4&&!big.has(k)){tn[k]++;return[cx+dx,cy+dy]}}const p=spot(1);tn[p[0]+','+p[1]]=1;return p};
  const spot=c=>{for(let r=0;r<30;r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++){if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const x=cx+dx,y=cy+dy;
    if(x<0||y<0||(x+c)*g>S.w||(y+c)*g>S.h)continue;let ok=true;for(let i=0;i<c&&ok;i++)for(let j=0;j<c&&ok;j++)if(occ.has((x+i)+','+(y+j)))ok=false;if(ok){mark(x,y,c);return[x,y]}}return[cx,cy]};
  const ids=[];
  ENC.list.forEach(e=>{const m=CAT.monsters.find(x=>x.id===e.id);if(!m)return;let n0=S.tokens.filter(t=>t.name===m.name||t.name.startsWith(m.name+' ')).length;
    const c=cellsOf({sheet:{mon:m}}),tiny=isT({sheet:{mon:m}});
    for(let i=0;i<e.n;i++){const sp=tiny?spotT():spot(c);const nm=(e.n>1||n0)?`${m.name} ${++n0}`:m.name;const o=monToken(m,sp[0]*g,sp[1]*g,nm);ids.push(o.t.id);send({k:'add',t:o.t,defs:o.defs})}});
  send({k:'sys',text:tr('encPlacedLog',ids.length,encXp())});$('#encPanel').hidden=true;
  if(fight)setTimeout(()=>{if(!S.combat)cbCreate();setTimeout(()=>{S.tokens.filter(t=>ids.includes(t.id)).forEach(t=>cbAdd(t));setTimeout(()=>{cbRoll('npc');const cp=$('#cbPanel');cp.classList.remove('off');cbRender()},150)},150)},100);
}
/* ---------- PD ---------- */
const nextXp=lv=>XP_LVL[Math.min(19,lv)]||null;
function xpOfTok(t){const m=t.sheet&&t.sheet.mon;return m?crXp(m.cr):0}
/* pokonany potwór → pula PD (host) */
const _sp11=spApply;
spApply=function(a){
  const before={};(a.list||[{id:a.id,p:a.p}]).forEach(x=>{const t=tokById(x.id);if(t&&t.sheet)before[x.id]=!!(t.sheet.dead||fxOf(t).some(f=>f.dy))});
  _sp11(a);
  if(!isHost)return;(a.list||[{id:a.id,p:a.p}]).forEach(x=>{const t=tokById(x.id);if(!t||isPc(t)||!t.sheet||!t.sheet.mon||t.sheet.xpDone||t.sheet.summoner||t.sheet.ws)return;
    const down=!!(t.sheet.dead||fxOf(t).some(f=>f.dy));if(down&&!before[x.id]){t.sheet.xpDone=1;const xp=xpOfTok(t);if(xp&&party().mode!=='milestone'){setTimeout(()=>{partySend({xpPool:(party().xpPool||0)+xp});send({k:'sys',text:tr('xpGainLog',t.name,xp)})},20)}}});
};
function awardXp(total){const ps=partyToks();if(!ps.length||!(total>0))return;const each=Math.floor(total/ps.length);
  ps.forEach(t=>{const i=t.sheet.info;i.xp=(+i.xp||0)+each;send({k:'sp',id:t.id,p:{info:i}});if(nextXp(i.level)&&i.xp>=nextXp(i.level))send({k:'sys',text:tr('lvlReadyLog',t.name)})});
  send({k:'sys',text:tr('xpAwardLog',total,ps.length,each)});}
function milestone(){const ps=partyToks();ps.forEach(t=>{const i=t.sheet.info;i.lvlReady=1;send({k:'sp',id:t.id,p:{info:i}})});send({k:'sys',text:tr('milestoneLog')})}
const lvlReady=t=>{const i=t&&t.sheet&&t.sheet.info;if(!i||!isPc(t)||i.level>=20)return false;return party().mode==='milestone'?!!i.lvlReady:(+i.xp||0)>=nextXp(i.level)};
/* ---------- skarbiec drużyny ---------- */
const COIN=['cp','sp','ep','gp','pp'];
function splitCoins(){const ps=partyToks();if(!ps.length)return;const pc=party().coins,left={};
  COIN.forEach(c=>{const v=+pc[c]||0,each=Math.floor(v/ps.length);left[c]=v-each*ps.length;ps.forEach(t=>{const i=t.sheet.info;i.coins=i.coins||{};i.coins[c]=(+i.coins[c]||0)+each})});
  ps.forEach(t=>send({k:'sp',id:t.id,p:{info:t.sheet.info}}));partySend({coins:left});send({k:'sys',text:tr('splitLog',ps.length)})}
function stashGive(idx,tid){const pt=party(),it=pt.items[idx],t=tokById(tid);if(!it||!t||!t.sheet.info)return;const i=t.sheet.info;i.items=i.items||[];
  i.items.push(Object.assign({},it,{uid:uid(),equipped:false,attuned:false}));send({k:'sp',id:t.id,p:{info:i}});partySend({items:pt.items.filter((_,k)=>k!==idx)});send({k:'sys',text:tr('stashGiveLog',it.name,t.name)})}
function stashAdd(it){partySend({items:party().items.concat([Object.assign({},it,{uid:uid(),qty:it.qty||1})])})}
function partyExtra(sec){
  const pt=party(),ps=partyToks();const d=document.createElement('div');d.className='pExtra';
  const pool=pt.xpPool||0;
  d.innerHTML=`<div class="cbBtns"><button id="pEnc" class="primary">🐉 ${esc(tr('encTitle'))}</button></div>
  <h4>${esc(tr('xpH'))}</h4><div class="smRow"><select id="pMode"><option value="xp" ${pt.mode!=='milestone'?'selected':''}>${esc(tr('modeXp'))}</option><option value="milestone" ${pt.mode==='milestone'?'selected':''}>${esc(tr('modeMs'))}</option></select></div>
  ${pt.mode==='milestone'?`<div class="cbBtns"><button id="pMs">⬆ ${esc(tr('milestoneBtn'))}</button></div>`:`<div class="smd">${esc(tr('xpPoolL'))}: <b>${pool}</b> XP</div><div class="cbBtns"><button id="pAward" ${pool?'':'disabled'}>🏆 ${esc(tr('xpAward',ps.length))}</button><input id="pXp" type="number" min="0" placeholder="+XP" style="width:70px"><button id="pXpAdd">+</button></div>`}
  <div class="smd">${ps.map(t=>{const i=t.sheet.info,n=nextXp(i.level);return `${esc(t.name)} · ${esc(tr('level'))} ${i.level}${pt.mode==='milestone'?'':` · ${+i.xp||0}${n?'/'+n:''} XP`}${lvlReady(t)?' ⬆':''}`}).join('<br>')}</div>
  <h4>${esc(tr('stashH'))}</h4><div class="smRow pCoins">${COIN.map(c=>`<label>${c.toUpperCase()} <input type="number" min="0" data-c="${c}" value="${+pt.coins[c]||0}"></label>`).join('')}</div>
  <div class="cbBtns"><button id="pSplit" ${ps.length?'':'disabled'}>⚖ ${esc(tr('splitCoins',ps.length))}</button></div>
  <div class="cbList">${(pt.items||[]).map((it,k)=>`<div class="cbRow"><span class="cbNm">${esc(it.name)}${it.qty>1?' ×'+it.qty:''}</span><select data-k="${k}"><option value="">${esc(tr('giveTo'))}</option>${ps.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select><button data-del="${k}">×</button></div>`).join('')||`<small class="smd">${esc(tr('stashEmpty'))}</small>`}</div>
  <div class="smRow"><input id="pItem" list="pItemList" placeholder="${esc(tr('stashAddPh'))}"><datalist id="pItemList">${itemCatalog().map(i=>`<option value="${esc(i.name)}">`).join('')}</datalist><button id="pItemAdd">+</button></div>`;
  sec.append(d);const P=s=>d.querySelector(s);
  P('#pEnc').onclick=encOpen;P('#pMode').onchange=e=>partySend({mode:e.target.value});
  if(P('#pMs'))P('#pMs').onclick=()=>{if(confirm(tr('milestoneQ')))milestone()};
  if(P('#pAward'))P('#pAward').onclick=()=>{awardXp(pool);partySend({xpPool:0})};
  if(P('#pXpAdd'))P('#pXpAdd').onclick=()=>{const v=+P('#pXp').value||0;if(v>0)awardXp(v)};
  d.querySelectorAll('.pCoins input').forEach(i=>i.onchange=()=>partySend({coins:Object.assign({},party().coins,{[i.dataset.c]:Math.max(0,+i.value||0)})}));
  P('#pSplit').onclick=()=>{if(confirm(tr('splitQ',ps.length)))splitCoins()};
  d.querySelectorAll('select[data-k]').forEach(s=>s.onchange=()=>{if(s.value)stashGive(+s.dataset.k,s.value)});
  d.querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>partySend({items:party().items.filter((_,k)=>k!==+b.dataset.del)}));
  P('#pItemAdd').onclick=()=>{const v=P('#pItem').value.trim();if(!v)return;const b=itemCatalog().find(i=>i.name.toLowerCase()===v.toLowerCase());
    if(b){const it=JSON.parse(JSON.stringify(b));it.ref=b.id;delete it.id;stashAdd(it)}else stashAdd({name:v,kind:'gear',weight:0,qty:1})};
}
/* karta: PD, awans, wspólny ekwipunek */
const _smView11=smView;
smView=function(){_smView11();try{const t=smTok();if(!t||!isPc(t))return;const i=t.sheet.info,h=Q('.pgId');if(!h)return;
  let x=Q('#pgXp');if(!x){x=sdoc.createElement('div');x.id='pgXp';x.className='pgXp';h.append(x)}
  const n=nextXp(i.level),cur=+i.xp||0,ms=party().mode==='milestone',prev=XP_LVL[Math.max(0,(i.level||1)-1)]||0;
  x.innerHTML=ms?'':`<span class="xpBar"><i style="width:${n?Math.min(100,(cur-prev)/(n-prev)*100):100}%"></i></span><small>${cur}${n?' / '+n:''} XP</small>`;
  if(lvlReady(t)){const b=sdoc.createElement('button');b.className='pgLvlUp';b.textContent='⬆ '+tr('lvlReadyBtn');b.onclick=()=>{i.lvlReady=0;pgLevelUp()};x.append(b)}
  const inv=Q('[data-pane="items"]')||Q('#pgItems');if(inv&&!Q('#pgStash')){const pt=party(),sec=wzEl('section',{id:'pgStash',className:'pgCard'},wzEl('h3',{textContent:tr('stashH')}));
    sec.append(wzEl('div',{className:'smd',textContent:COIN.filter(c=>pt.coins[c]).map(c=>`${pt.coins[c]} ${c}`).join(' · ')||tr('noCoins')}));
    (pt.items||[]).forEach((it,k)=>{const row=wzEl('div',{className:'smRow'},wzEl('span',{textContent:it.name+(it.qty>1?' ×'+it.qty:'')}));const b=wzEl('button',{textContent:tr('take')});b.onclick=()=>{stashGive(k,t.id)};row.append(b);sec.append(row)});
    const own=(smInfo.items||[]);if(own.length){const sel=wzEl('select');sel.append(new Option(tr('toStash'),''));own.forEach((it,k)=>sel.append(new Option(it.name,String(k))));
      sel.onchange=()=>{const k=+sel.value;if(sel.value==='')return;const it=own[k];smInfo.items=own.filter((_,j)=>j!==k);smCommit();stashAdd(Object.assign({},it,{equipped:false,attuned:false}));};sec.append(sel)}
    inv.append(sec)}}catch(e){console.error('xp/stash',e)}};
/* HUD: znacznik awansu */
const _hudExtra11=hudExtra;
hudExtra=function(){_hudExtra11();const h=$('#hud');let b=$('#hudLvlUp');if(!b){b=document.createElement('button');b.id='hudLvlUp';b.className='primary';h.insertBefore(b,$('#hudEdit'))}
  b.hidden=!selected||!canCtl(selected)||!lvlReady(selected);b.textContent='⬆ '+tr('lvlReadyBtn');b.onclick=()=>{const t=selected;if(t.sheet.info.lvlReady)t.sheet.info.lvlReady=0;openLevelUp(t)}};
const _apply11=apply;
apply=function(a){if(a.k==='party'){S.party=Object.assign(party(),a.p);if(isHost)save();try{dmRefreshForce()}catch(e){}try{if(smTokId&&!smDirty){const s=Q('#pgStash');if(s)s.remove();smView()}}catch(e){}renderHud();return}_apply11(a)};
function dmRefreshForce(){const p=$('#dmPanel');if(!p||p.classList.contains('off'))return;const ae=document.activeElement;if(ae&&p.contains(ae)&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'))return;p.innerHTML='';dmRefresh()}
const _cbr11=cbRender;cbRender=function(){_cbr11();try{const cp=$('#cbPanel');if(isHost&&!S.combat&&cp&&!cp.querySelector('#cbEnc')){const b=document.createElement('button');b.id='cbEnc';b.textContent='🐉 '+tr('encTitle');b.onclick=encOpen;(cp.querySelector('.cbBtns')||cp).append(b)}}catch(e){}};
/* ---------- magiczne przedmioty SRD (opisy w skrócie) ---------- */
const MI=(id,name,kind,rarity,o)=>Object.assign({id,name,kind,rarity,weight:0},o||{});
const MAGIC_ITEMS=[
 MI('potion-of-climbing','Potion of Climbing','consumable','common',{desc:'Climb Speed equal to your Speed for 1 hour.'}),
 MI('potion-of-giant-strength-hill','Potion of Hill Giant Strength','consumable','uncommon',{desc:'Strength 21 for 1 hour.'}),
 MI('potion-of-fire-breath','Potion of Fire Breath','consumable','uncommon',{desc:'Bonus Action: exhale fire at a target within 30 ft (DEX save DC 13, 4d6 Fire, half on success). 3 uses within 1 hour.'}),
 MI('potion-of-resistance','Potion of Resistance','consumable','uncommon',{desc:'Resistance to one damage type for 1 hour.'}),
 MI('potion-of-speed','Potion of Speed','consumable','very rare',{desc:'Gain the effects of Haste for 1 minute (no Concentration).'}),
 MI('potion-of-invisibility','Potion of Invisibility','consumable','rare',{desc:'Invisible for 1 hour; ends early if you attack, deal damage or cast a spell.'}),
 MI('potion-of-heroism','Potion of Heroism','consumable','rare',{desc:'10 Temporary Hit Points and the effect of Bless for 1 hour.'}),
 MI('antitoxin','Antitoxin','consumable','common',{desc:'Advantage on saves against Poisoned for 1 hour.'}),
 MI('spell-scroll-cantrip','Spell Scroll (Cantrip)','consumable','common',{desc:'Cast the cantrip written on the scroll (save DC 13, attack +5).'}),
 MI('spell-scroll-1','Spell Scroll (1st level)','consumable','common',{desc:'Cast the level 1 spell on the scroll (save DC 13, attack +5).'}),
 MI('spell-scroll-2','Spell Scroll (2nd level)','consumable','uncommon',{desc:'Cast the level 2 spell on the scroll (save DC 13, attack +5).'}),
 MI('spell-scroll-3','Spell Scroll (3rd level)','consumable','uncommon',{desc:'Cast the level 3 spell on the scroll (save DC 15, attack +7).'}),
 MI('amulet-of-health','Amulet of Health','magic','rare',{attune:true,desc:'Your Constitution is 19 while you wear it (set the score manually).'}),
 MI('gauntlets-of-ogre-power','Gauntlets of Ogre Power','magic','uncommon',{attune:true,desc:'Your Strength is 19 while you wear them (set the score manually).'}),
 MI('headband-of-intellect','Headband of Intellect','magic','uncommon',{attune:true,desc:'Your Intelligence is 19 while you wear it (set the score manually).'}),
 MI('belt-of-hill-giant-strength','Belt of Hill Giant Strength','magic','rare',{attune:true,desc:'Your Strength is 21 while you wear it (set the score manually).'}),
 MI('boots-of-elvenkind','Boots of Elvenkind','magic','uncommon',{desc:'Your steps make no sound: Advantage on Stealth checks that rely on moving silently.'}),
 MI('cloak-of-elvenkind','Cloak of Elvenkind','magic','uncommon',{attune:true,desc:'Hood up: Perception checks to see you have Disadvantage; Advantage on Stealth checks to hide.'}),
 MI('boots-of-speed','Boots of Speed','magic','rare',{attune:true,desc:'Bonus Action: double your Speed; Opportunity Attacks against you have Disadvantage (10 min per day).'}),
 MI('boots-of-striding-and-springing','Boots of Striding and Springing','magic','uncommon',{attune:true,desc:'Speed at least 30 ft regardless of encumbrance; jump three times as far.'}),
 MI('winged-boots','Winged Boots','magic','uncommon',{attune:true,desc:'Fly Speed equal to your Speed for up to 4 hours per day.'}),
 MI('cloak-of-displacement','Cloak of Displacement','magic','rare',{attune:true,desc:'Attack rolls against you have Disadvantage until you take damage (resets each turn).'}),
 MI('mantle-of-spell-resistance','Mantle of Spell Resistance','magic','rare',{attune:true,desc:'Advantage on saving throws against spells.'}),
 MI('ring-of-resistance','Ring of Resistance','magic','rare',{attune:true,desc:'Resistance to one damage type (set by the ring’s gem).'}),
 MI('ring-of-free-action','Ring of Free Action','magic','rare',{attune:true,desc:'Difficult terrain costs no extra movement; magic can’t reduce your Speed or make you Paralyzed or Restrained.'}),
 MI('ring-of-evasion','Ring of Evasion','magic','rare',{attune:true,desc:'Reaction (3 charges): succeed on a failed DEX save instead.'}),
 MI('ring-of-spell-storing','Ring of Spell Storing','magic','rare',{attune:true,desc:'Stores up to 5 levels of spells that the wearer can cast.'}),
 MI('ring-of-feather-falling','Ring of Feather Falling','magic','rare',{attune:true,desc:'You fall at 60 ft per round and take no falling damage.'}),
 MI('ring-of-swimming','Ring of Swimming','magic','uncommon',{desc:'Swim Speed of 40 ft.'}),
 MI('ring-of-jumping','Ring of Jumping','magic','uncommon',{attune:true,desc:'Bonus Action: cast Jump on yourself at will.'}),
 MI('ring-of-mind-shielding','Ring of Mind Shielding','magic','uncommon',{attune:true,desc:'Immune to magic that reads your thoughts or detects lies.'}),
 MI('periapt-of-wound-closure','Periapt of Wound Closure','magic','uncommon',{attune:true,desc:'You stabilize at the start of your turn when dying; Hit Dice heal double.'}),
 MI('periapt-of-health','Periapt of Health','magic','uncommon',{desc:'Advantage on saves against the Poisoned condition and diseases.'}),
 MI('stone-of-good-luck','Stone of Good Luck (Luckstone)','magic','uncommon',{attune:true,saveBonus:1,desc:'+1 to ability checks and saving throws (checks: add manually).'}),
 MI('ioun-stone-protection','Ioun Stone of Protection','magic','rare',{attune:true,acBonus:1,desc:'+1 bonus to Armor Class.'}),
 MI('robe-of-the-archmagi','Robe of the Archmagi','magic','legendary',{attune:'by a Sorcerer, Warlock or Wizard',acBonus:5,cond:'noArmor',spellAtk:2,spellDc:2,desc:'AC 15 + DEX without armor (shown as +5), +2 to spell attacks and save DC, Advantage on saves against spells.'}),
 MI('staff-of-the-magi','Staff of the Magi','magic','legendary',{attune:'by a Sorcerer, Warlock or Wizard',spellAtk:2,desc:'+2 to spell attacks; 50 charges of powerful spells; can absorb spells.'}),
 MI('wand-of-the-war-mage-2','Wand of the War Mage +2','magic','rare',{attune:'by a spellcaster',spellAtk:2,desc:'+2 to spell attack rolls; ignore Half Cover with spell attacks.'}),
 MI('wand-of-the-war-mage-3','Wand of the War Mage +3','magic','very rare',{attune:'by a spellcaster',spellAtk:3,desc:'+3 to spell attack rolls; ignore Half Cover with spell attacks.'}),
 MI('rod-of-the-pact-keeper-2','Rod of the Pact Keeper +2','magic','rare',{attune:'by a Warlock',spellAtk:2,spellDc:2,desc:'+2 to spell attacks and save DC of your Warlock spells.'}),
 MI('rod-of-the-pact-keeper-3','Rod of the Pact Keeper +3','magic','very rare',{attune:'by a Warlock',spellAtk:3,spellDc:3,desc:'+3 to spell attacks and save DC of your Warlock spells.'}),
 MI('wand-of-magic-missiles','Wand of Magic Missiles','magic','uncommon',{desc:'7 charges: cast Magic Missile (1 charge per spell level). Regains 1d6+1 at dawn.'}),
 MI('wand-of-web','Wand of Web','magic','uncommon',{attune:'by a spellcaster',desc:'7 charges: cast Web (save DC 15). Regains 1d6+1 at dawn.'}),
 MI('wand-of-fireballs','Wand of Fireballs','magic','rare',{attune:'by a spellcaster',desc:'7 charges: cast Fireball (save DC 15), more charges for a higher level.'}),
 MI('wand-of-lightning-bolts','Wand of Lightning Bolts','magic','rare',{attune:'by a spellcaster',desc:'7 charges: cast Lightning Bolt (save DC 15).'}),
 MI('staff-of-healing','Staff of Healing','magic','rare',{attune:'by a Bard, Cleric or Druid',desc:'10 charges: Cure Wounds, Lesser Restoration, Mass Cure Wounds.'}),
 MI('necklace-of-fireballs','Necklace of Fireballs','magic','rare',{desc:'Detach beads and throw them to cast Fireball (DC 15).'}),
 MI('bag-of-tricks','Bag of Tricks','magic','uncommon',{desc:'Pull a small fuzzy object that becomes a random beast.'}),
 MI('decanter-of-endless-water','Decanter of Endless Water','magic','uncommon',{desc:'Command word: produce fresh or salt water.'}),
 MI('goggles-of-night','Goggles of Night','magic','uncommon',{desc:'Darkvision 60 ft (or +60 ft).'}),
 MI('eyes-of-the-eagle','Eyes of the Eagle','magic','uncommon',{attune:true,desc:'Advantage on Perception checks that rely on sight.'}),
 MI('gloves-of-thievery','Gloves of Thievery','magic','uncommon',{desc:'+5 to Sleight of Hand checks and checks to pick locks.'}),
 MI('hat-of-disguise','Hat of Disguise','magic','uncommon',{attune:true,desc:'Cast Disguise Self at will.'}),
 MI('immovable-rod','Immovable Rod','magic','uncommon',{desc:'Press the button to fix the rod in place.'}),
 MI('lantern-of-revealing','Lantern of Revealing','magic','uncommon',{desc:'Its light reveals Invisible creatures and objects.'}),
 MI('rope-of-climbing','Rope of Climbing','magic','uncommon',{desc:'60 ft rope that moves, knots and fastens on command.'}),
 MI('sending-stones','Sending Stones','magic','uncommon',{desc:'Cast Sending to the holder of the paired stone once per day.'}),
 MI('portable-hole','Portable Hole','magic','rare',{desc:'Extradimensional hole 6 ft wide and 10 ft deep.'}),
 MI('flame-tongue','Flame Tongue (Longsword)','weapon','rare',{attune:true,cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],vers:'1d10',mastery:'sap',weight:3,desc:'Bonus Action: ignite the blade for +2d6 Fire damage on hits (toggle in the attack panel).'}),
 MI('frost-brand','Frost Brand (Longsword)','weapon','very rare',{attune:true,cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],vers:'1d10',mastery:'sap',weight:3,desc:'+1d6 Cold damage on hits; Resistance to Fire.'}),
 MI('sun-blade','Sun Blade','weapon','rare',{attune:true,bonus:2,cat:'martial',dice:'1d8',dtype:'radiant',props:['finesse','versatile'],vers:'1d10',mastery:'sap',weight:3,desc:'+2 weapon; Radiant damage, +1d8 against Undead.'}),
 MI('vicious-weapon','Vicious Weapon (Longsword)','weapon','rare',{cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],vers:'1d10',mastery:'sap',weight:3,desc:'On a natural 20, the target takes an extra 2d6 damage.'}),
 MI('dragon-slayer','Dragon Slayer (Longsword)','weapon','rare',{bonus:1,cat:'martial',dice:'1d8',dtype:'slashing',props:['versatile'],vers:'1d10',mastery:'sap',weight:3,desc:'+1 weapon; +3d6 damage against Dragons.'}),
 MI('mace-of-disruption','Mace of Disruption','weapon','rare',{attune:true,cat:'simple',dice:'1d6',dtype:'bludgeoning',props:[],mastery:'sap',weight:4,desc:'+2d6 Radiant against Fiends and Undead.'}),
 MI('javelin-of-lightning','Javelin of Lightning','weapon','uncommon',{cat:'simple',dice:'1d6',dtype:'piercing',props:['thrown'],range:'30/120',mastery:'slow',weight:2,desc:'Once per dawn: turn into a 120-ft line of lightning (DEX DC 13, 4d6).'}),
 MI('adamantine-armor','Adamantine Armor (Plate)','armor','uncommon',{cat:'heavy',base:18,dexMax:0,str:15,stealth:true,weight:65,desc:'Critical Hits against you become normal hits.'}),
 MI('mithral-armor','Mithral Armor (Chain Shirt)','armor','uncommon',{cat:'medium',base:13,dexMax:2,weight:10,desc:'No Strength requirement or Stealth Disadvantage.'}),
 MI('elven-chain','Elven Chain','armor','rare',{cat:'medium',base:13,dexMax:2,bonus:1,weight:10,desc:'+1 armor; counts as trained even without Medium armor training.'}),
 MI('glamoured-studded-leather','Glamoured Studded Leather','armor','rare',{cat:'light',base:12,bonus:1,weight:13,desc:'+1 armor; can look like ordinary clothing.'}),
 MI('animated-shield','Animated Shield','shield','very rare',{attune:true,cat:'shield',weight:6,desc:'Bonus Action: the shield floats and protects you, leaving your hands free.'}),
 MI('sentinel-shield','Sentinel Shield','shield','uncommon',{cat:'shield',weight:6,desc:'Advantage on Initiative and Perception checks.'})
];
/* odmiany +1/+2/+3 broni, zbroi i tarcz */
function plusItems(){const o=[],R=['uncommon','rare','very rare'];
  BASE_ITEMS.filter(i=>i.kind==='weapon'||i.kind==='armor'||i.kind==='shield').forEach(b=>{for(let n=1;n<=3;n++)o.push(Object.assign(JSON.parse(JSON.stringify(b)),{id:b.id+'-plus'+n,name:`+${n} ${b.name}`,bonus:n,rarity:b.kind==='weapon'?R[n-1]:R[Math.min(2,n)],desc:(b.desc?b.desc+' ':'')+`+${n} ${b.kind==='weapon'?'to attack and damage rolls':'to Armor Class'}.`}))});return o}
let _allItems=null;
itemCatalog=function(){if(_allItems&&_allItems.n===(CAT.items||[]).length)return _allItems.l;const seen=new Set(),l=[];[CAT.items||[],BASE_ITEMS,MAGIC_ITEMS,plusItems()].forEach(a=>a.forEach(i=>{if(!seen.has(i.id)){seen.add(i.id);l.push(i)}}));_allItems={n:(CAT.items||[]).length,l};return l};
/* wyszukiwarka w zakładce ekwipunku */
const _ri11=renderItems;
renderItems=function(){_ri11.apply(this,arguments);try{const sel=[...QA('select')].find(s=>s.options[0]&&s.options[0].text===tr('addItem'));if(!sel||sel.dataset.srch)return;sel.dataset.srch=1;
  const dl=sdoc.createElement('datalist');dl.id='pgItemDl';[...sel.options].slice(1).forEach(o=>{const x=sdoc.createElement('option');x.value=o.text;dl.append(x)});
  const inp=sdoc.createElement('input');inp.setAttribute('list','pgItemDl');inp.placeholder=tr('itemSearch');inp.className='pgItemSearch';
  inp.onchange=()=>{const v=inp.value.trim().toLowerCase();if(!v)return;const o=[...sel.options].find(o=>o.text.toLowerCase()===v);if(o){inp.value='';sel.value=o.value;sel.dispatchEvent(new Event('change'))}};
  sel.before(inp,dl)}catch(e){console.error(e)}};
addI18n({encTitle:'Encounter builder',encPartyL:'Party',encFromMap:'from the map',encOverride:'Override',encLow:'Low',encMod:'Moderate',encHigh:'High',encDeadly:'Beyond High',encSearch:'Search name or type…',encNoPack:'Load a data pack with monsters first.',encEmpty:'Click monsters on the left to add them.',
  encPlace:'Place on map',encFight:'Place & start combat',encClear:'Clear',encSave:'Save',encLoad:'Load saved…',encSaveQ:'Name of this encounter:',encPlacedLog:'Encounter placed: {0} monsters ({1} XP).',
  xpH:'Experience',modeXp:'Experience points',modeMs:'Milestones',milestoneBtn:'Milestone: everyone levels up',milestoneQ:'Give every player character a level up?',milestoneLog:'Milestone reached — the party can level up!',xpPoolL:'XP from defeated foes',xpAward:'Award to party ({0})',
  xpGainLog:'{0} defeated: +{1} XP to the pool.',xpAwardLog:'{0} XP awarded: {2} XP each for {1} characters.',lvlReadyLog:'{0} can level up!',lvlReadyBtn:'Level up!',
  stashH:'Party treasure',splitCoins:'Split coins ({0})',splitQ:'Split the party coins evenly among {0} characters?',splitLog:'Coins split among {0} characters.',giveTo:'Give to…',stashEmpty:'No shared items.',stashAddPh:'Add item (type a name)…',stashGiveLog:'{0} goes to {1}.',
  noCoins:'No shared coins.',take:'Take',toStash:'Put into party treasure…',itemSearch:'Search items…'},
 {encTitle:'Kreator starcia',encPartyL:'Drużyna',encFromMap:'z mapy',encOverride:'Zmień',encLow:'Łatwe',encMod:'Średnie',encHigh:'Trudne',encDeadly:'Ponad trudne',encSearch:'Szukaj nazwy lub typu…',encNoPack:'Najpierw wczytaj paczkę z potworami.',encEmpty:'Klikaj potwory po lewej, by je dodać.',
  encPlace:'Postaw na mapie',encFight:'Postaw i zacznij walkę',encClear:'Wyczyść',encSave:'Zapisz',encLoad:'Wczytaj zapisane…',encSaveQ:'Nazwa tego starcia:',encPlacedLog:'Starcie na mapie: {0} potworów ({1} PD).',
  xpH:'Doświadczenie',modeXp:'Punkty doświadczenia',modeMs:'Kamienie milowe',milestoneBtn:'Kamień milowy: wszyscy awansują',milestoneQ:'Dać awans wszystkim postaciom graczy?',milestoneLog:'Kamień milowy — drużyna może awansować!',xpPoolL:'PD z pokonanych wrogów',xpAward:'Rozdaj drużynie ({0})',
  xpGainLog:'{0} pokonany: +{1} PD do puli.',xpAwardLog:'Rozdano {0} PD: po {2} PD dla {1} postaci.',lvlReadyLog:'{0} może awansować!',lvlReadyBtn:'Awans!',
  stashH:'Skarbiec drużyny',splitCoins:'Podziel monety ({0})',splitQ:'Podzielić monety drużyny po równo między {0} postaci?',splitLog:'Monety podzielone między {0} postaci.',giveTo:'Daj…',stashEmpty:'Brak wspólnych przedmiotów.',stashAddPh:'Dodaj przedmiot (wpisz nazwę)…',stashGiveLog:'{0} trafia do: {1}.',
  noCoins:'Brak wspólnych monet.',take:'Weź',toStash:'Odłóż do skarbca drużyny…',itemSearch:'Szukaj przedmiotu…'});
