/* ---------- Akcje: jedyne miejsce, które zmienia stan ---------- */
function apply(a){
  if(a.defs&&typeof a.defs==='object'){ensureSettings();Object.assign(S.defs,a.defs)}
  if(a.k==='move'){const t=S.tokens.find(t=>t.id===a.id);if(t){t.x=a.x;t.y=a.y;place(t)}}
  else if(a.k==='add'){S.tokens.push(a.t);render()}
  else if(a.k==='del'){S.tokens=S.tokens.filter(t=>t.id!==a.id);render()}
  else if(a.k==='map'){S.map=a.map;S.w=a.w;S.h=a.h;render()}
  else if(a.k==='grid'){S.grid=a.grid;render()}
  else if(a.k==='sheet'){const t=S.tokens.find(t=>t.id===a.id);if(t){t.sheet=a.sheet;render()}}
  else if(a.k==='cast'){
    (a.per||a.ids.map(id=>({id,dmg:a.total}))).forEach(x=>{const t=S.tokens.find(t=>t.id===x.id);if(!t)return;ensureSheet(t);
      if(a.type==='healing'||a.type==='temphp')healApply(t,x.dmg,a.type);else{dealDmg(t,x.dmg,a.type,{crit:(a.atk||[]).some(y=>y[0]===x.id&&y[4]==='crit')});if(x.dmg>0)floatNum(t.id,'\u2212'+x.dmg,'dmg')}});
    render();
    say(a.type==='healing'||a.type==='temphp'?tr('healCastLog',esc(a.caster),esc(a.spell),a.total,a.ids.length):a.type&&a.total?tr('castLog',esc(a.caster),esc(a.spell),a.total,esc(dmgName(a.type)),a.ids.length):tr('fxCastLog',esc(a.caster),esc(a.spell),a.ids.length)+(a.pick?' — '+esc(a.pick):''),'roll');
    if(a.atk&&a.atk.length)say(tr('atkLog',a.atk.map(x=>{const t=S.tokens.find(t=>t.id===x[0]);return `${esc(t?t.name:'?')} ${x[4]==='auto'?tr('autoHit'):(x[6]&&x[6]!=='n'?'['+modeLbl(x[6])+'] ':'')+x[1]+(x[2]>=0?'+':'')+x[2]+' vs AC '+x[3]+' '+tr(x[4])}${x[4]==='miss'?'':' ('+x[5]+')'}`}).join(', ')),'sys');
    if(a.sv&&a.sv.length)say(tr('saveLog',a.dc,a.sv.map(x=>{const t=S.tokens.find(t=>t.id===x[0]);return `${esc(t?t.name:'?')} ${x[4]&&x[4]!=='n'?'['+modeLbl(x[4])+'] ':''}${x[1]}${x[2]>=0?'+':''}${x[2]} ${x[3]?'✓':'✗'}`}).join(', ')),'sys');
  }
  else if(a.k==='chat')say(`<b>${esc(a.who)}:</b> ${esc(a.text)}`);
  else if(a.k==='roll')say(tr('rollLog',esc(a.who),esc(a.expr),a.rolls.join(', '),a.total),'roll');
  else if(a.k==='music'){S.music=a.m||null;musicSync()}
  else if(a.k==='amb'){S.amb=a.amb&&typeof a.amb==='object'?Object.fromEntries(AMB_LAYERS.map(k=>[k,Math.max(0,Math.min(100,+a.amb[k]||0))])):{};ambMaybe()}
  else if(a.k==='sys')say(esc(a.key?tr(a.key):a.text),'sys');
  if(FX[a.k])FX[a.k](a);
  if(isHost&&['move','add','del','map','grid','sheet','cast'].includes(a.k))save();
}
function send(a){
  if(isHost){apply(a);if(!(a.k==='ruler'&&S.settings.rulerVisible!=='all'))bc({t:'act',a})}
  else if(hostConn&&hostConn.open)hostConn.send({t:'act',a});
}
const bc=(m,exclude)=>conns.forEach(c=>c!==exclude&&c.open&&c.send(m));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function say(h,cls=''){const d=document.createElement('div');d.className='m '+cls;d.innerHTML=h;const l=$('#log');l.append(d);l.scrollTop=l.scrollHeight}

