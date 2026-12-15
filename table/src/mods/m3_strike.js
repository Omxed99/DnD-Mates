/* ================= ATAKI NA MAPIE + parser akcji potworów ================= */
const DICE1=/^(\d+)d(\d+)\s*([+-]\s*\d+)?$/;
function parseDmgExpr(s){s=String(s).replace(/[\u2212\u2013]/g,'-').trim();const m=DICE1.exec(s);if(m)return{n:+m[1],s:+m[2],f:m[3]?parseInt(m[3].replace(/\s/g,'')):0};if(/^\d+$/.test(s))return{n:0,s:0,f:+s};return null}
const NUMW={one:1,two:2,three:3,four:4,five:5,six:6};
const lowType=s=>String(s||'').toLowerCase();
function parseDmgText(txt){
  txt=String(txt||'').replace(/[\u2212\u2013]/g,'-');
  const out=[];String(txt||'').split(/\bplus\b/).forEach((seg,si)=>{
    if(si>0&&/\bif\b/.test(seg))return;
    const m=/(\d+)\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\)\s*([A-Za-z]+)\s+damage/.exec(seg)||/(?:^|[\s:])(\d+)\s+([A-Za-z]+)\s+damage/.exec(seg);
    if(!m){const m2=/(\d+)\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\)/.exec(seg);if(m2&&si===0){const p=parseDmgExpr(m2[2]);if(p)out.push(Object.assign(p,{type:''}))}return}
    if(m.length===4){const p=parseDmgExpr(m[2]);if(p)out.push(Object.assign(p,{type:lowType(m[3])}))}
    else out.push({n:0,s:0,f:+m[1],type:lowType(m[2])});
  });return out;
}
/* scala rozdzielone linie ("...Saving Throw:" + "DC 21, ...") */
function monLines(list){const o=[];(list||[]).forEach(a=>{if(o.length&&(/[:]\s*$/.test(o[o.length-1])||/^DC \d+/.test(a)))o[o.length-1]+=' '+a;else o.push(a)});return o}
function parseMonAct(str){
  const m=/^([^.]+?)\.\s+([\s\S]*)$/.exec(str)||[null,str,''];let name=m[1].trim(),body=m[2];
  const o={raw:str,name,body,text:body};
  const rc=/\(Recharge\s*(\d)(?:\s*[–-]\s*\d)?\)/i.exec(name);if(rc){o.rech=+rc[1];name=name.replace(rc[0],'').trim()}
  const pd=/\((\d+)\/Day[^)]*\)/i.exec(name);if(pd){o.perDay=+pd[1];name=name.replace(pd[0],'').trim()}
  const cs=/\(Costs?\s+(\d+)\s+Actions?\)/i.exec(name);if(cs){o.cost=+cs[1];name=name.replace(cs[0],'').trim()}
  o.name=name.replace(/\s+\(.*\)\s*$/,m=>m).trim();
  const at=/(Melee|Ranged)(?:\s+or\s+(Melee|Ranged))?\s+(?:Attack\s+Roll|Weapon\s+Attack|Spell\s+Attack):\s*([+-]\d+)/i.exec(body)||/(Melee|Ranged)(?:\s+or\s+(Melee|Ranged))?\s+(?:Weapon|Spell)\s+Attack:\s*([+-]\d+)/i.exec(body);
  if(at){o.kind='atk';o.melee=/melee/i.test(at[1]);o.hit=+at[3];
    const rc2=/reach\s+(\d+)\s*ft/i.exec(body),rg=/range\s+(\d+)(?:\/(\d+))?\s*ft/i.exec(body);
    o.reach=rc2?+rc2[1]:5;if(rg)o.range=[+rg[1],+(rg[2]||rg[1])];
    if(at[2]&&rg){o.melee=true;o.alt=true}
    const hit=/Hit:\s*([\s\S]*)$/.exec(body);o.parts=parseDmgText(hit?hit[1].split(/\.\s+(?=[A-Z])/)[0]:'');o.parts=o.parts.length?o.parts:parseDmgText(hit?hit[1]:'');o.riders=parseRiders(hit?hit[1]:'')}
  const sv=/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\s+Saving\s+Throw:\s*DC\s*(\d+)/i.exec(body);
  if(sv&&!at){o.kind='save';o.ab=sv[1].slice(0,3).toLowerCase();o.dc=+sv[2];
    const ar=/(\d+)-foot[- ](Cone|Line|Sphere|Cube|Emanation|Cylinder)|within\s+(\d+)\s+feet|(\d+)\s+feet\s+of/i.exec(body);o.area=ar?+(ar[1]||ar[3]||ar[4]):0;o.areaShape=ar&&ar[2]?ar[2].toLowerCase():'';
    const f=/Failure:\s*([\s\S]*?)(?:\s*Success:|$)/.exec(body);o.parts=parseDmgText(f?f[1]:'');o.half=/Success:\s*Half\s+damage/i.test(body);
    const cd=f&&/has the (Blinded|Charmed|Deafened|Frightened|Grappled|Incapacitated|Paralyzed|Petrified|Poisoned|Prone|Restrained|Stunned|Unconscious) condition/i.exec(f[1]);if(cd)o.conds=[cd[1].toLowerCase()]}
  return o;
}
/* opcje ataku żetonu */
function pcStrikeOpts(t){
  const info=t.sheet.info,o=[];if(!info)return o;
  (info.items||[]).filter(i=>i.kind==='weapon'&&i.equipped).forEach(w=>{
    const a=weaponAtk(info,w),pr=w.props||[],melee=!w.ranged,rng=w.range?String(w.range).split('/').map(Number):null,nm=(w.bonus&&!/^\+\d/.test(w.name)?`+${w.bonus} `:'')+w.name;
    const mast=(info.mastery||[]).includes(w.ref||w.name)&&w.mastery?w.mastery:null;
    const base={kind:'atk',name:nm,hit:a.hit,melee,reach:pr.includes('reach')?10:5,range:melee?null:rng,fin:pr.includes('finesse')||!!w.ranged,w,mast};
    const p=parseDmgExpr(a.dmg);if(p)o.push(Object.assign({},base,{parts:[Object.assign({},p,{type:w.dtype})]}));
    if(a.vers){const v=parseDmgExpr(a.vers);if(v)o.push(Object.assign({},base,{name:nm+' ('+tr('twoHanded')+')',parts:[Object.assign({},v,{type:w.dtype})]}))}
    if(pr.includes('thrown')&&melee&&rng&&p)o.push(Object.assign({},base,{name:nm+' ('+tr('thrown')+')',melee:false,range:rng,parts:[Object.assign({},p,{type:w.dtype})]}));
  });
  const mk=clsLv(info,'monk'),s=abMod(info.abilities.str||10),dx=abMod(info.abilities.dex||10),m=mk?Math.max(s,dx):s;
  o.push({kind:'atk',unarmed:1,name:tr('unarmed'),hit:m+(info.prof||2),melee:true,reach:5,fin:!!mk,parts:[mk?{n:1,s:maDie(mk),f:m,type:'bludgeoning'}:{n:0,s:0,f:Math.max(1,1+s),type:'bludgeoning'}]});
  return o;
}
function monStrikeOpts(t){
  const mon=t.sheet.mon;if(!mon)return[];const o=[];
  monLines(mon.actions).concat(monLines(mon.bonusActions).map(x=>x)).forEach(a=>{const p=parseMonAct(a);if((p.kind==='atk'||p.kind==='save')&&p.parts&&p.parts.length)o.push(p)});
  return o;
}
function breathOpt(t){const i=t.sheet.info;if(!i||!i.species||i.species.id!=='dragonborn')return[];const fx=speciesFx(i),n=1+(i.level>=5)+(i.level>=11)+(i.level>=17),typ=(fx&&fx.resist&&fx.resist[0])||'fire';
  return[{kind:'save',name:'Breath Weapon',ab:'dex',dc:8+abMod((i.abilities||{}).con||10)+(i.prof||2),area:15,half:true,parts:[{n,s:10,f:0,type:typ}],spend:'breath'}]}
/* efekty po trafieniu z opisu ataku potwora */
function parseRiders(ht){
  const out=[];String(ht||'').replace(/[’]/g,"'").split(/(?<=\.)\s+/).forEach((s,si)=>{
    const sz=/If the target is a (\w+) or smaller/i.exec(s),maxSize=sz?SIZES.indexOf(sz[1].toLowerCase()):9;
    const lnk=/until the grapple ends|while grappled/i.test(s);
    const rest=s.replace(/If the target is a \w+ or smaller creature,?/i,'');
    const opt=!lnk&&/moved|instead|had Advantage|can give|if the |unless/i.test(rest);
    const u=/until the start of [^.]*?next turn/i.test(s)?'srcStart':/until the end of (?:its|the target's) next turn/i.test(s)?'end':'';
    if(/\b(has|have|gains?) the\b/i.test(s)){const cm=[...new Set([...s.matchAll(/\b(Blinded|Charmed|Deafened|Frightened|Grappled|Incapacitated|Paralyzed|Petrified|Poisoned|Prone|Restrained|Stunned|Unconscious)\b/g)].map(x=>x[1].toLowerCase()))];
      const esc=/escape DC (\d+)/i.exec(s);cm.forEach(c=>out.push({c,maxSize,u,opt,lnk,esc:esc&&c==='grappled'?+esc[1]:null,txt:s.trim().slice(0,160)}))}
    const pu=/\b(push|pull)(?:es|s)? the target (?:up to )?(\d+) (?:feet|ft)/i.exec(s);if(pu)out.push({push:+pu[2],pull:/pull/i.test(pu[1]),maxSize,opt,txt:s.trim().slice(0,160)});
  });return out;
}
/* opcje dla każdego żetonu: chwyt i pchnięcie (zastępują atak) */
const manOpts=()=>[{kind:'grapple',name:'🤼 '+tr('grapple'),melee:true,reach:5,parts:[]},{kind:'shove',name:'↔ '+tr('shove'),melee:true,reach:5,parts:[]}];
function strikeOpts(t){
  const pc=isPc(t)?pcStrikeOpts(t).concat(breathOpt(t)):[];
  return pc.concat(monStrikeOpts(t)).concat(manOpts()).concat([{kind:'atk',custom:1,name:tr('customAtk'),hit:0,melee:true,reach:5,parts:[{n:1,s:6,f:0,type:'slashing'}]}]);
}
function atksPer(t){
  const i=t.sheet.info;if(i&&i.classes&&i.classes.length){const f=clsLv(i,'fighter');let n=1;
    if(f>=5)n=2;if(f>=11)n=3;if(f>=20)n=4;['barbarian','monk','paladin','ranger'].forEach(c=>{if(clsLv(i,c)>=5)n=Math.max(n,2)});return n}
  const mon=t.sheet.mon;if(mon){const ma=(mon.actions||[]).find(a=>/^Multiattack/i.test(a));if(ma){const m=/makes\s+(one|two|three|four|five|six|\d+)/i.exec(ma);if(m)return NUMW[m[1].toLowerCase()]||+m[1]||1}}
  return 1;
}
let K=null;
function optDmgTxt(op){return(op.parts||[]).map(x=>(x.n?`${x.n}d${x.s}`:'')+(x.f?(x.n&&x.f>0?'+':'')+x.f:(x.n?'':'0'))+' '+dmgName(x.type)).join(' + ')}
function strikeMenu(t){
  const ops=strikeOpts(t);let p=$('#tkPick');if(p)p.remove();p=document.createElement('div');p.id='tkPick';
  p.innerHTML=`<div class="fpHead"><b>⚔ ${esc(t.name)}: ${esc(tr('chooseAttack'))}</b><button id="tpX">×</button></div><div class="tpList"></div>`;document.body.append(p);
  p.querySelector('#tpX').onclick=()=>p.remove();
  ops.forEach(op=>{const b=document.createElement('button');
    const spent=op.rech&&t.sheet.mon&&t.sheet.mon.rech&&t.sheet.mon.rech[op.name]===0;
    let sub=op.kind==='grapple'||op.kind==='shove'?`DC ${8+abOf(t,'str')+profOf(t)} · ${tr('grappleNote')}`:
      op.kind==='atk'?(op.custom?'':sg(op.hit)+' · '+optDmgTxt(op)):`${ABIL_PL[op.ab]||op.ab} DC ${op.dc} · ${optDmgTxt(op)}`;
    if(op.mast)sub+=` · ${tr('mastery')}: ${cap1(op.mast)}`;if(op.riders&&op.riders.length)sub+=' · '+op.riders.map(r=>r.c?(CONDS[r.c]||[])[1]||r.c:(r.pull?'pull ':'push ')+r.push+' ft').join(', ');
    if(op.rech)sub+=` · ⚡${op.rech}+${spent?' ✗':''}`;
    b.innerHTML=`<b>${esc(op.name)}</b> <small>${esc(sub)}</small>`;
    b.onclick=()=>{p.remove();startStrike(t,op)};p.querySelector('.tpList').append(b)});
}
function startStrike(t,op){
  op=JSON.parse(JSON.stringify(op));K={att:t,opt:op,tg:[],mode:{},busy:false,uses:'action',sneak:null,res:null,shv:'prone',rid:{},mast:true,smite:0,nl:false};
  (op.riders||[]).forEach((r,i)=>K.rid[i]=!r.opt);
  if(op.custom){const h=prompt(tr('customHit'),'5');if(h===null){K=null;return}op.hit=parseInt(h)||0;const d=prompt(tr('customDmg'),'1d8+3');if(d===null){K=null;return}
    const pe=parseDmgExpr(d);if(!pe){K=null;return say(tr('badRoll'),'sys')}op.parts=[Object.assign(pe,{type:'slashing'})]}
  drawStrikeRange();stRender();
}
function strikeRangeFt(){const o=K.opt;return o.kind==='save'?(o.area||30):o.melee?o.reach:(o.range?o.range[1]:60)}
function drawStrikeRange(){if(!K)return;const svg=aoeSvg(),c=tokenCenter(K.att),o=K.opt,r=strikeRangeFt()*S.grid/5;
  const r1=!o.melee&&o.range&&o.kind==='atk'?o.range[0]*S.grid/5:0;
  svg.innerHTML=`<circle cx="${c.x}" cy="${c.y}" r="${r}" fill="rgba(224,100,80,.07)" stroke="#e86a5a" stroke-width="2" stroke-dasharray="6 5"/>`+(r1?`<circle cx="${c.x}" cy="${c.y}" r="${r1}" fill="none" stroke="#e8b45a" stroke-width="2"/>`:'')}
function strikeClose(){K=null;clearAoe();const p=$('#stPanel');if(p)p.hidden=true}
function strikePick(t){
  if(!K||K.busy)return;if(K.res)K.res=null;if(t.hid&&!isHost)return;
  if(K.opt.kind==='save'){const i=K.tg.indexOf(t.id);if(i>=0)K.tg.splice(i,1);else K.tg.push(t.id)}else K.tg=[t.id];
  stRender();
}
/* tryb rzutu: dla ataku – atakujący vs cel, dla rzutów (save/grapple/shove) – rzut celu */
function manAb(g){const s=saveMod(g,'str'),d=saveMod(g,'dex');return autoFailSave(g,'str')&&!autoFailSave(g,'dex')?'dex':autoFailSave(g,'dex')&&!autoFailSave(g,'str')?'str':d>s?'dex':'str'}
function stDefMode(t){const k=K.opt.kind;if(k==='save')return rollModeOf(t,'save',K.opt.ab);if(k==='grapple'||k==='shove')return rollModeOf(t,'save',manAb(t));return atkModeOf(K.att,t,{melee:K.opt.melee,dist:tokDist(K.att,t)})}
function stRange(t){const d=tokDist(K.att,t),o=K.opt;
  if(o.kind==='save')return{d,ok:d<=(o.area||9999)+5,long:false};
  if(o.melee)return{d,ok:d<=o.reach,long:false};
  const r=o.range;if(!r)return{d,ok:true,long:false};return{d,ok:d<=r[1],long:d>r[0]}}
function sneakInfo(){
  const i=K.att.sheet.info,l=i?clsLv(i,'rogue'):0;if(!l||K.opt.kind!=='atk'||!(K.opt.fin||(K.opt.w&&K.opt.w.ranged)))return null;
  const tgt=tokById(K.tg[0]);if(!tgt)return null;const mode=K.mode[tgt.id]||stDefMode(tgt);
  const ally=S.tokens.some(x=>x!==K.att&&x!==tgt&&x.sheet&&isPc(x)&&!cflags(x).inc&&tokDist(x,tgt)<=5);
  const used=!!(K.att.sheet.econ&&K.att.sheet.econ.sa);
  return{n:Math.ceil(l/2),def:(mode==='a'||(ally&&mode!=='d'))&&!used,used}
}
/* Divine Smite: dostępne sloty paladyna */
function smiteSlots(t){const i=t.sheet.info;if(!i||clsLv(i,'paladin')<2||!K.opt.melee||K.opt.kind!=='atk')return[];const o=[];
  if(i.slots)for(let l=1;l<=5;l++){const m=i.slots.max[l-1]||0,u=i.slots.used[l-1]||0;if(m>u)o.push({v:'s'+l,l,label:`${l} (${m-u}/${m})`})}
  if(i.pact&&i.pact.max>(i.pact.used||0))o.push({v:'p'+i.pact.level,l:i.pact.level,label:`Pact ${i.pact.level}`});return o}
const MAST_INFO={topple:'Hit: CON save or Prone.',push:'Hit: push 10 ft (Large or smaller).',slow:'Hit: −10 ft Speed until your next turn.',sap:'Hit: Disadvantage on its next attack.',vex:'Hit: Advantage on your next attack against it.',graze:'Miss: damage equal to your ability modifier.',cleave:'Hit: one extra attack against a creature within 5 ft of it (once per turn).',nick:'The extra Light attack is part of the Attack action.'};
function stRender(){
  let p=$('#stPanel');if(!p){p=document.createElement('div');p.id='stPanel';document.body.append(p)}
  if(!K){p.hidden=true;return}p.hidden=false;const o=K.opt,t=K.att;p.innerHTML='';
  const E=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
  const man=o.kind==='grapple'||o.kind==='shove',dc=8+abOf(t,'str')+profOf(t);
  const head=man?`DC ${dc} (${tr('grappleNote')})`:o.kind==='atk'?`${esc(sg(o.hit))} · ${esc(optDmgTxt(o))}`:`${esc(ABIL_PL[o.ab]||o.ab)} DC ${o.dc} · ${esc(optDmgTxt(o))}`;
  const h=E('div','stHead',`<b>⚔ ${esc(t.name)} — ${esc(o.name)}</b> <span>${head}</span>`);const x=E('button','','×');x.onclick=strikeClose;h.append(x);p.append(h);
  if(!K.tg.length&&!K.res)p.append(E('div','smd',esc(o.kind==='save'?tr('pickMulti'):tr('pickOne'))));
  K.tg.forEach(id=>{const g=tokById(id);if(!g)return;const rg=stRange(g),mode=K.mode[id]||stDefMode(g);
    const row=E('div','stRow'+(rg.ok?'':' far'));
    const big=man&&sizeOf(g)>sizeOf(t)+1;
    row.innerHTML=`<b>${esc(g.name)}</b> <small>${Math.round(rg.d)} ft${rg.ok?'':' ⚠ '+esc(tr('outOfRangeS'))}${rg.long&&rg.ok?' · '+esc(tr('longRange')):''}</small>${o.kind==='atk'?` <small>AC ${acOf(g)}</small>`:''}${man?` <small>${esc(ABIL_PL[manAb(g)])} ${sg(saveMod(g,manAb(g)))}</small>`:''}${big?` <small class="bad">⚠ ${esc(tr('grTooBig',g.name))}</small>`:''}`;
    const mb=E('button','mdb',esc(modeLbl(mode)));mb.title=tr('modeHint');
    mb.onclick=()=>{const cur=K.mode[id]||stDefMode(g);K.mode[id]=MODE_NEXT[cur]||'n';stRender()};row.append(mb);
    const tf=cflags(g).names.concat(cflags(t).names);if(tf.length)row.append(E('small','',' ('+esc([...new Set(tf)].join(', '))+')'));
    p.append(row)});
  const opts=E('div','stOpts');
  const chk=(label,val,fn,title)=>{const l=E('label','');const c=document.createElement('input');c.type='checkbox';c.checked=!!val;c.onchange=()=>fn(c.checked);l.append(c,document.createTextNode(' '+label));if(title)l.title=title;opts.append(l)};
  if((o.kind==='atk'||man)&&S.combat&&S.combat.started){const u=E('label','',esc(tr('usesL'))+' ');const sel=document.createElement('select');
    [['action',tr('usesAction')],['bonus',tr('usesBonus')],['reaction',tr('usesReaction')],['free',tr('usesFree')]].forEach(([v,l])=>{const op=document.createElement('option');op.value=v;op.textContent=l;sel.append(op)});sel.value=K.uses;sel.onchange=()=>K.uses=sel.value;u.append(sel);opts.append(u)}
  if(o.kind==='shove'){const l=E('label','',esc(tr('choice'))+' ');const sel=document.createElement('select');[['prone',tr('shoveProne')],['push',tr('shovePush')]].forEach(([v,lb])=>{const op=document.createElement('option');op.value=v;op.textContent=lb;sel.append(op)});sel.value=K.shv;sel.onchange=()=>K.shv=sel.value;l.append(sel);opts.append(l)}
  const sn=sneakInfo();if(sn){if(K.sneak==null)K.sneak=sn.def;chk(`Sneak Attack +${sn.n}d6${sn.used?' ('+tr('usedThisTurn')+')':''}`,K.sneak,v=>K.sneak=v)}
  if(o.mast)chk(`${tr('mastery')}: ${cap1(o.mast)}`,K.mast,v=>K.mast=v,MAST_INFO[o.mast]||'');
  const ss=smiteSlots(t);if(ss.length){const l=E('label','',`✨ ${esc(tr('smite'))} `);const sel=document.createElement('select');[{v:'',label:tr('smiteNone')}].concat(ss).forEach(c=>{const op=document.createElement('option');op.value=c.v;op.textContent=c.label;sel.append(op)});sel.value=K.smite||'';sel.onchange=()=>K.smite=sel.value;l.append(sel);opts.append(l)}
  if(o.kind==='atk'&&o.melee)chk(tr('nonlethal'),K.nl,v=>K.nl=v);
  (o.riders||[]).forEach((r,i)=>chk(`${tr('riderL')}: ${r.c?((CONDS[r.c]||[])[1]||r.c)+(r.esc?` (escape DC ${r.esc})`:''):(r.pull?'pull ':'push ')+r.push+' ft'}${r.maxSize<9?' · ≤ '+cap1(SIZES[r.maxSize]):''}`,K.rid[i],v=>K.rid[i]=v,r.txt));
  if(cflags(t).rage&&o.melee&&o.kind==='atk')opts.append(E('small','',esc('🔥 '+tr('rageBonus',rageDmg(t)))));
  const bl=fxOf(t).filter(f=>f.atkB);if(bl.length&&o.kind==='atk')opts.append(E('small','',esc(bl.map(f=>`${f.n} ${f.atkB>0?'+':'−'}1d${Math.abs(f.atkB)}`).join(', '))));
  const ex=K.tg.map(id=>tokById(id)).filter(Boolean).flatMap(g=>fxOf(g).filter(f=>f.src===t.id&&f.dm).map(f=>`${f.n}: +${f.dm}`));if(ex.length)opts.append(E('small','',esc(ex.join(', '))));
  if(opts.childElementCount)p.append(opts);
  const bar=E('div','stBtns');const go=E('button','primary','🎲 '+esc(o.kind==='save'?tr('rollSavesDmg'):man?tr(o.kind):tr('rollAttack')));go.disabled=!K.tg.length||K.busy;go.onclick=strikeRoll;bar.append(go);
  if(K.res){bar.append(E('span','stRes',K.res));const ag=E('button','',esc(tr('again')));ag.onclick=()=>{K.res=null;K.tg=[];K.sneak=null;K.mode={};drawStrikeRange();stRender()};bar.append(ag)}
  p.append(bar);
}
const rageDmg=t=>{const l=clsLv(t.sheet.info||{},'barbarian');return l>=16?4:l>=9?3:2};
function rollParts(parts,crit,label,cb){
  const specs=[];parts.forEach(p=>{const n=p.n*(crit?2:1);for(let i=0;i<n;i++)specs.push({s:p.s})});
  const fin=vals=>{let k=0;const out=parts.map(p=>{const n=p.n*(crit?2:1);let sum=p.f||0;for(let i=0;i<n;i++)sum+=vals[k++];return[Math.max(0,sum),p.type]});cb(out,vals.map((v,i)=>[v,specs[i].s]))};
  if(!specs.length){fin([]);return}
  diceFx(specs,vals=>vals.reduce((a,b)=>a+b,0)+parts.reduce((a,p)=>a+(p.f||0),0),label,fin);
}
function stExtraParts(g){
  const t=K.att,o=K.opt,extra=[],ty=o.parts[0]?o.parts[0].type:'bludgeoning';
  if(cflags(t).rage&&o.melee&&o.kind==='atk')extra.push({n:0,s:0,f:rageDmg(t),type:ty});
  if(K.sneak){const sn=sneakInfo();if(sn)extra.push({n:sn.n,s:6,f:0,type:ty})}
  if(fxOf(t).some(f=>f.enl&&/enlarge/i.test(f.n)))extra.push({n:1,s:4,f:0,type:ty});
  if(K.smite){const l=+K.smite.slice(1),mt=String((g.sheet.mon&&g.sheet.mon.type)||'').toLowerCase();extra.push({n:1+l+(/fiend|undead/.test(mt)?1:0),s:8,f:0,type:'radiant'})}
  fxOf(g).forEach(f=>{if(f.src===t.id&&f.dm){const p=parseDmgExpr(f.dm);if(p)extra.push(Object.assign(p,{type:f.dt||'force'}))}});
  return extra;
}
function stSpend(){
  const t=K.att,k=K.opt.kind;if(!t.sheet||!S.combat||!S.combat.started||!(k==='atk'||k==='grapple'||k==='shove')||K.uses==='free')return;
  const cur=curTurnTok();if(K.uses==='action'&&cur!==t)return;const e=econOf(t);
  if(K.uses==='bonus'){if(!e.b)say(tr('noActionLeft',esc(t.name)),'sys');econSet(t,{b:0})}
  else if(K.uses==='reaction'){if(!e.r)say(tr('noActionLeft',esc(t.name)),'sys');econSet(t,{r:0})}
  else if(e.atk>0)econSet(t,{atk:e.atk-1});
  else if(e.a)econSet(t,{a:0,atk:Math.max(0,atksPer(t)-1)});
  else say(tr('noActionLeft',esc(t.name)),'sys');
}
/* zużycie jednorazowych efektów przy ataku */
function consumeOnAttack(att,tgt){
  const list=[];const fa=fxOf(att),na=fa.filter(f=>!(f.use==='atk'||f.c==='helped'||f.brk||(f.c==='vexed'&&tgt&&f.tgt===tgt.id)));
  if(na.length!==fa.length)list.push({id:att.id,p:{fx:na}});
  if(tgt&&tgt!==att){const ft=fxOf(tgt),nt=ft.filter(f=>f.use!=='def');if(nt.length!==ft.length)list.push({id:tgt.id,p:{fx:nt}})}
  if(list.length)send({k:'sp',list});
}
function strikeRoll(){
  if(!K||K.busy||!K.tg.length)return;const o=K.opt,t=K.att,ts=K.tg.map(tokById).filter(Boolean);
  const far=K.oa?[]:ts.filter(g=>!stRange(g).ok);if(far.length&&!confirm(tr('outOfRangeQ',far.map(g=>g.name).join(', '))))return;
  K.busy=true;stRender();const K0=K;
  if(o.kind==='grapple'||o.kind==='shove'){
    const g=ts[0];stSpend();
    if(sizeOf(g)>sizeOf(t)+1){send({k:'sys',text:tr('grTooBig',g.name)});K.busy=false;K.res=tr('grTooBig',g.name);stRender();return}
    const dc=8+abOf(t,'str')+profOf(t),ab=manAb(g),mode=K.mode[g.id]||stDefMode(g),n=mode==='n'?1:2,m=saveMod(g,ab),bn=d20Bonus(g,'save'),af=autoFailSave(g,ab);
    diceFx(Array.from({length:n},()=>({s:20})),vals=>(mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0])+m+bn.v,`${g.name}: ${ABIL_PL[ab]} vs ${tr(o.kind)}`,vals=>{
      if(K!==K0)return;const r=mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0],pass=af?false:r+m+bn.v>=dc;
      send({k:'roll',who:g.name,expr:`${ABIL_PL[ab]} ${tr('save')} vs ${tr(o.kind)} DC ${dc}${mode==='n'?'':' ('+modeLbl(mode)+')'}${bn.txt}`,rolls:vals,total:af?0:r+m+bn.v});
      if(pass){send({k:'sys',text:tr('resistLog',g.name,tr(o.kind))});K.res=`${g.name}: ✓`}
      else if(o.kind==='grapple'){addFx(g.id,{c:'grappled',n:'Grappled ('+t.name+')',src:t.id,esc:{dc,ab:['str','dex']}});send({k:'sys',text:tr('grappleLog',t.name,g.name)});K.res=`${g.name}: ✗ → ${tr('grapple')}`}
      else{if(K.shv==='prone')addFx(g.id,{c:'prone',src:t.id});else pushTok(t,g,5);send({k:'sys',text:tr('shoveLog',t.name,g.name,K.shv==='prone'?tr('shoveProne'):tr('shovePush'))});K.res=`${g.name}: ✗ → ${K.shv==='prone'?tr('shoveProne'):tr('shovePush')}`}
      K.busy=false;stRender()});
    return;
  }
  if(o.kind==='atk'){
    const g=ts[0],rg=stRange(g);let mode=K.mode[g.id]||stDefMode(g);if(rg.long&&mode!=='d'&&!K.mode[g.id])mode=modeOf(mode==='a',true);
    const n=mode==='n'?1:2,bn=d20Bonus(t,'atk'),mod=o.hit-d20Pen(t)+bn.v;stSpend();consumeOnAttack(t,g);
    diceFx(Array.from({length:n},()=>({s:20})),vals=>(mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0])+mod,`${t.name}: ${o.name}`,function hiCb(vals){
      if(K!==K0)return;if(typeof hiOffer==='function'&&hiOffer(t,g,vals,mode,mod,o,hiCb))return;const r=mode==='a'?Math.max(...vals):mode==='d'?Math.min(...vals):vals[0],alt=n===2?(mode==='a'?Math.min(...vals):Math.max(...vals)):null;
      const ac=acOf(g)-(typeof sharpCover==='function'?sharpCover(t,o,g):0);let out=r>=critMin(t,o)?'crit':r===1?'miss':(r+mod>=ac?'hit':'miss');if(out==='hit'&&autoCritVs(t,g,o.melee))out='crit';let pv=0;if(out==='miss'&&r!==1&&K.man==='precision'&&typeof precTry==='function'){pv=precTry(t,ac-(r+mod));if(pv){bn.txt+=` +Precision[${pv}]`;if(r+mod+pv>=ac)out='hit'}}
      K.lastR=r;K.lastMod=mod+pv;K.lastO=o;rxGate(t,g,r+mod,ac,out,(out,rx)=>{if(K!==K0)return;
      const abm=o.parts[0]?(o.parts[0].f||0)-((o.w&&o.w.bonus)||0):0;
      if(out==='miss'){
        const graze=K.mast&&o.mast==='graze'&&abm>0;
        strikeSend(t,[{id:g.id,t:'a',r,alt,m:mod+pv,ac,mode,out,bt:bn.txt,graze,parts:graze?[[abm,o.parts[0].type]]:[]}],vals.map(v=>[v,20]));return}
      const sn=K.sneak&&sneakInfo(),smite=K.smite;
      const parts=o.parts.map(p=>Object.assign({},p)).concat(stExtraParts(g));
      rollParts(parts,out==='crit',`${t.name}: ${o.name}`,(amts,dd)=>{
        if(K!==K0)return;const agg={};amts.forEach(([a,ty])=>agg[ty]=(agg[ty]||0)+a);if(rx&&rx.half)Object.keys(agg).forEach(k=>agg[k]=Math.floor(agg[k]/2));
        strikeSend(t,[{id:g.id,t:'a',r,alt,m:mod+pv,ac,mode,out,bt:bn.txt,parts:Object.entries(agg).map(([ty,a])=>[a,ty])}],vals.map(v=>[v,20]).concat(dd),{nl:K.nl&&o.melee});
        if(sn&&S.combat&&S.combat.started)econSet(t,{sa:1});
        if(smite)spendSmite(t,smite);
        afterHit(t,g,o,abm);
      });
      });
    });
  }else{
    const dc=o.dc,modes=ts.map(g=>K.mode[g.id]||stDefMode(g)),dd=d20Dice(modes);
    diceFx(dd.dice,null,`${t.name}: ${o.name}`,vals=>{
      if(K!==K0)return;let q=0;const rs=ts.map((g,i)=>{const mode=modes[i],a=vals[q++],b=dd.cnt[i]===2?vals[q++]:null,[r,alt]=pickD20(a,b,mode),bn=d20Bonus(g,'save'),m=saveMod(g,o.ab)+bn.v,af=autoFailSave(g,o.ab);
        return{id:g.id,t:'s',r,alt,m,mode,dc,bt:bn.txt,pass:af?false:r+m>=dc,af}});
      rollParts(o.parts.map(p=>Object.assign({},p)),false,`${t.name}: ${o.name}`,(amts,dd2)=>{
        if(K!==K0)return;
        const res=rs.map(x=>{const f=x.pass?(o.half?0.5:0):1;return Object.assign(x,{out:x.pass?'pass':'fail',parts:f?amts.map(([a,ty])=>[Math.floor(a*f),ty]):[]})});
        strikeSend(t,res,vals.map(v=>[v,20]).concat(dd2),{dc,ab:o.ab,conds:o.conds});
      });
    });
  }
}
function spendSmite(t,v){const i=t.sheet.info;if(!i)return;const l=+v.slice(1);
  if(v[0]==='p'&&i.pact)i.pact.used=Math.min(i.pact.max,(i.pact.used||0)+1);else if(i.slots)i.slots.used[l-1]=Math.min(i.slots.max[l-1],(i.slots.used[l-1]||0)+1);
  send({k:'sp',id:t.id,p:{info:i}});if(S.combat&&S.combat.started)econSet(t,{b:0});K&&(K.smite=0)}
/* po trafieniu: mistrzostwo broni i efekty z opisu ataku potwora */
function afterHit(t,g,o,abm){
  if(K&&K.mast&&o.mast){const pb=profOf(t),dc=8+abm+pb;
    switch(o.mast){
      case 'topple':{const r=rollSaveFor(g,'con',dc);send({k:'sys',text:tr('toppleLog',t.name,g.name,dc,r.txt+' '+(r.pass?'✓':'✗'))});if(!r.pass)addFx(g.id,{c:'prone',src:t.id});break}
      case 'push':if(sizeOf(g)<=3)pushTok(t,g,10);break;
      case 'slow':addFx(g.id,{c:'slowed',n:'Slow (mastery)',spd:-10,u:'srcStart',src:t.id});break;
      case 'sap':addFx(g.id,{c:'sapped',use:'atk',u:'srcStart',src:t.id});break;
      case 'vex':addFx(t.id,{c:'vexed',n:'Vex → '+g.name,tgt:g.id,u:'end',skip:1,src:t.id});break;
      case 'cleave':case 'nick':send({k:'sys',text:`${t.name}: ${cap1(o.mast)} — ${MAST_INFO[o.mast]}`});break;
    }}
  let grId=null;
  (o.riders||[]).forEach((r,i)=>{if(!K||!K.rid[i])return;if(sizeOf(g)>r.maxSize)return;
    if(r.push){pushTok(t,g,r.push,r.pull);return}
    const f={c:r.c,src:t.id,u:r.u||'',n:(CONDS[r.c]||[])[1]+(r.c==='grappled'?' ('+t.name+')':'')};
    if(r.c==='grappled'){f.id=grId=uid();f.esc={dc:r.esc||(8+abOf(t,'str')+profOf(t)),ab:['str','dex']}}
    if(r.lnk&&grId)f.lnk=grId;
    setTimeout(()=>addFx(g.id,f),r.lnk?60:0)});
}
function strikeSend(t,res,dice,extra){
  const o=K.opt,tot=res.reduce((a,x)=>a+(x.parts||[]).reduce((b,p)=>b+p[0],0),0);
  send(Object.assign({k:'atk',aid:t.id,an:t.name,wn:o.name,res,dice,total:tot,who:me},extra||{}));
  if(o.rech&&typeof monMarkUsed==='function')monMarkUsed(t,o);
  if(o.spend)resSpend(t,o.spend);
  if(K){K.busy=false;K.res=res.map(x=>{const g=tokById(x.id);return `${g?g.name:'?'}: ${x.t==='a'?tr(x.out):(x.out==='pass'?'✓':'✗')}${x.parts&&x.parts.length?` (${x.parts.reduce((a,p)=>a+p[0],0)})`:''}`}).join(' · ');K.sneak=null;stRender()}
}
function atkApply(a){
  const lines=[];
  (a.res||[]).forEach(x=>{const g=tokById(x.id);if(!g)return;ensureSheet(g);
    if(a.nl)nlHit[g.id]=1;
    let real=0;if(x.parts&&x.parts.length){real=dealDmg(g,x.parts,null,{crit:x.out==='crit'})}
    const md=x.mode&&x.mode!=='n'?`[${modeLbl(x.mode)}] `:'',dm=x.parts&&x.parts.length?` — ${x.parts.map(p=>p[0]+' '+esc(dmgName(p[1]))).join(' + ')}${real!==x.parts.reduce((b,p)=>b+p[0],0)?` → <b>${real}</b>`:''}`:'';
    if(x.t==='a')lines.push(`<b>${esc(g.name)}</b>: ${md}d20 ${x.r}${x.alt!=null?` (${x.alt})`:''}${sg(x.m)}${x.bt?` <small>(${esc(x.bt.trim())})</small>`:''} = ${x.r+x.m} vs AC ${x.ac} — <b>${esc(tr(x.out))}</b>${x.graze?' · Graze':''}${dm}`);
    else if(x.t==='z')lines.push(`<b>${esc(g.name)}</b>: ${x.parts.map(p=>p[0]+' '+esc(dmgName(p[1]))).join(' + ')}${real!==x.parts.reduce((b,p)=>b+p[0],0)?` → <b>${real}</b>`:''}`);
    else lines.push(`<b>${esc(g.name)}</b>: ${md}${esc(ABIL_PL[a.ab]||a.ab)} ${x.af?esc(tr('autoFail')):`${x.r}${sg(x.m)} = ${x.r+x.m}`} vs DC ${a.dc} — ${x.pass?'✓':'✗'}${real?` — <b>${real}</b>`:''}`);
    g.__fl=[x.t==='a'?x.out:(x.pass?'pass':'fail'),real];
  });
  render();
  say(`<b>${esc(a.an)}</b> · ${esc(a.wn)}<br>${lines.join('<br>')}`,'roll');
  (a.res||[]).forEach(x=>{const g=tokById(x.id);if(!g)return;const f=g.__fl||[];delete g.__fl;
    if(f[1]>0){floatNum(g.id,'−'+f[1],f[0]==='crit'?'crit':'dmg');const el=$('#t'+g.id);if(el){el.classList.add('hurt');setTimeout(()=>el.classList.remove('hurt'),500)}}
    else if(f[0]==='miss'||f[0]==='pass')floatNum(g.id,f[0]==='miss'?tr('miss'):'✓','miss')});
  if(a.who!==me&&a.dice&&a.dice.length)diceFx(a.dice.map(d=>({v:d[0],s:d[1]})),a.total,`${a.an} · ${a.wn}`);
  if(isHost&&a.conds&&a.conds.length)(a.res||[]).forEach(x=>{if(x.out==='fail')a.conds.forEach(c=>setTimeout(()=>addFx(x.id,{c,r:0,n:CONDS[c]?CONDS[c][1]:c,src:a.aid}),20))});
}
const _apply2=apply;
apply=function(a){if(a.k==='atk'){atkApply(a);if(isHost)save();if(K)stRender()}else _apply2(a)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&K)strikeClose()});
/* wejście w tryb wyboru celu przy kliknięciu żetonu */
addI18n({chooseAttack:'choose attack',customAtk:'Custom attack…',customHit:'Attack bonus:',customDmg:'Damage (e.g. 1d8+3):',pickOne:'Click the target on the map.',pickMulti:'Click the targets on the map (click again to deselect).',outOfRangeS:'out of range',longRange:'long range (Disadvantage)',outOfRangeQ:'Out of range: {0}. Attack anyway?',usesL:'Uses',usesAction:'Attack action',usesBonus:'Bonus Action',usesReaction:'Reaction',usesFree:'No cost',usedThisTurn:'already used this turn',rageBonus:'Rage: +{0} damage',rollAttack:'Roll attack',rollSavesDmg:'Roll saves & damage',again:'Again',twoHanded:'two-handed',thrown:'thrown'},
  {chooseAttack:'wybierz atak',customAtk:'Własny atak…',customHit:'Bonus do trafienia:',customDmg:'Obrażenia (np. 1d8+3):',pickOne:'Kliknij cel na mapie.',pickMulti:'Klikaj cele na mapie (ponowne kliknięcie odznacza).',outOfRangeS:'poza zasięgiem',longRange:'daleki zasięg (Utrudnienie)',outOfRangeQ:'Poza zasięgiem: {0}. Atakować mimo to?',usesL:'Zużywa',usesAction:'Akcja Attack',usesBonus:'Akcja bonusowa',usesReaction:'Reakcja',usesFree:'Bez kosztu',usedThisTurn:'już użyty w tej turze',rageBonus:'Szał: +{0} do obrażeń',rollAttack:'Rzuć atak',rollSavesDmg:'Rzuć obronne i obrażenia',again:'Jeszcze raz',twoHanded:'oburącz',thrown:'rzucona'});
