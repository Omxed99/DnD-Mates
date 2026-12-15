/* ================= v15: czytelny czat — „Postać (gracz) rzuca…”, jedna karta na czar, wyróżnione naturalne 20/1 ================= */
function whoHtml(tokId,player,fallback){const t=tokId&&tokById(tokId),nm=t?t.name:(fallback||player||'?');const showP=player&&player!==nm&&t&&t.owner;return `<b>${esc(nm)}</b>${showP?` <small class="lgP">(${esc(player)})</small>`:''}`}
function capture(fn){const out=[],s0=say;say=(h,c)=>out.push([h,c]);try{fn()}finally{say=s0}return out}
/* każdy rzut kośćmi zapamiętuje, kto go wykonał */
const _send20=send;send=function(a){if(a&&a.k==='roll'&&!a.by)a=Object.assign({},a,{by:me});if(a&&a.k==='atk'&&!a.by)a=Object.assign({},a,{by:me});_send20(a)};
const nat=(expr,rolls)=>{if(!/1d20/.test(expr||'')||!rolls||!rolls.length)return'';const adv=/\((?:adv|przew|Advantage)/i.test(expr),dis=/\((?:dis|utrud|Disadvantage)/i.test(expr);const v=rolls.length>1&&/d20/.test(expr)&&(adv||dis)?(adv?Math.max(...rolls):Math.min(...rolls)):rolls[0];return v===20?'n20':v===1?'n1':''};
const _ap20=apply;
apply=function(a){
  if(a.k==='roll'&&!a.hid){const t=S.tokens.find(x=>x.name===a.who),n=nat(a.expr,a.rolls),cap=capture(()=>_ap20(a));
    const lbl=String(a.expr||'').replace(/\s*(\d*d\d+[^\s]*)$/,''),ex=(/(\d*d\d+[+-]?\d*)\s*$/.exec(a.expr||'')||[])[1]||'';
    say(`🎲 ${whoHtml(t&&t.id,a.by,a.who)}${lbl?` — ${esc(lbl)}`:''}: <span class="lgEx">${esc(ex)}</span> → [${a.rolls.join(', ')}] = <b class="lgTot">${a.total}</b>${n==='n20'?` <span class="lgN20">✨ ${esc(tr('nat20'))}</span>`:n==='n1'?` <span class="lgN1">💀 ${esc(tr('nat1'))}</span>`:''}`,'roll'+(n?' '+n:''));
    cap.filter(([h])=>!/rolls|rzuca/.test(String(h).slice(0,80))).forEach(([h,c])=>say(h,c));return}
  if(a.k==='cast'){const cap=capture(()=>_ap20(a));castCard(a,cap);return}
  _ap20(a);
};
function castCard(a,cap){
  const def=getSpell(a.sid)||{},heal=a.type==='healing'||a.type==='temphp',lv=a.slot&&def.level>0&&a.slot>def.level?a.slot:def.level;
  const hdr=`${heal?'💚':'✨'} ${whoHtml(a.cid,a.caster)} ${esc(tr('castsW'))} <b>${esc(a.spell.replace(/\s*\((?:level|poziom)[^)]*\)/i,''))}</b>${lv?` <small>· ${esc(tr('lvlW',lv))}</small>`:` <small>· ${esc(tr('cantripW'))}</small>`}${a.conc?' <small>🔮</small>':''}${a.pick?` <small>— ${esc(a.pick)}</small>`:''}`;
  const per={};(a.per||a.ids.map(id=>({id,dmg:a.total}))).forEach(x=>per[x.id]=x.dmg);const atk={};(a.atk||[]).forEach(x=>(atk[x[0]]=atk[x[0]]||[]).push(x));
  const sv={};(a.sv||[]).forEach(x=>sv[x[0]]=x);
  const lines=[...new Set(a.ids)].map(id=>{const t=tokById(id),nm=t?t.name:'?';let r='';
    if(atk[id])r=atk[id].map(x=>x[4]==='auto'?tr('autoHit'):`${x[6]&&x[6]!=='n'?'['+modeLbl(x[6])+'] ':''}${x[1]}${sg(x[2])}=${x[1]+x[2]} vs ${tr('acW')} ${x[3]} <b class="lg_${x[4]}">${esc(tr(x[4]))}</b>`).join(' · ');
    else if(sv[id]){const x=sv[id];r=`${esc(ABIL_PL[def.save]||'')} ${x[4]&&x[4]!=='n'?'['+modeLbl(x[4])+'] ':''}${x[1]}${sg(x[2])}=${x[1]+x[2]} vs ${tr('dcW')} ${a.dc} <b class="${x[3]?'lg_pass':'lg_fail'}">${x[3]?'✓ '+esc(tr('saveOk')):'✗ '+esc(tr('saveFail'))}</b>`}
    const d=per[id];const dm=d>0?(heal?` → <b class="lgHeal">+${d} ${a.type==='temphp'?esc(tr('tempW')):'HP'}</b>`:` → <b class="lgDmg">${d} ${esc(dmgName(a.type))}</b>`):'';
    return `<div class="lgRow">• <b>${esc(nm)}</b>${r?': '+r:''}${dm}</div>`}).join('');
  const rest=cap.filter(([h])=>!/casts|rzuca|Saves vs|Rzuty obronne|Attacks:|Ataki:/.test(String(h))).map(([h,c])=>[h,c]);
  say(`<div class="lgHdr">${hdr}</div>${lines||`<div class="lgRow">• ${esc(tr('areaW'))}</div>`}`,'roll card');rest.forEach(([h,c])=>say(h,c));
}
/* ataki: „Postać (gracz) atakuje: broń” */
const _aa20=atkApply;
atkApply=function(a){const cap=capture(()=>_aa20(a));cap.forEach(([h,c],i)=>{if(i===0&&typeof h==='string'){const old=`<b>${esc(a.an)}</b> · ${esc(a.wn)}`;if(h.startsWith(old)){const zone=a.who==='zone';
    h=`<div class="lgHdr">${zone?'🌀':'⚔'} ${whoHtml(a.aid,zone?null:a.by||a.who,a.an)} ${esc(zone?tr('zoneW'):tr('attacksW'))} <b>${esc(a.wn)}</b></div>`+h.slice(old.length).replace(/^\s*(<small>🙈<\/small>)?\s*<br>/,(m,p)=>p?`<small>🙈</small>`:'');c=(c||'')+' card'}}say(h,c)})};
addI18n({nat20:'natural 20!',nat1:'natural 1',castsW:'casts',lvlW:'level {0}',cantripW:'cantrip',acW:'AC',dcW:'DC',saveOk:'saved',saveFail:'failed',tempW:'temp HP',areaW:'the spell takes effect on the map',attacksW:'attacks:',zoneW:'is caught in'},
 {nat20:'naturalna 20!',nat1:'naturalna 1',castsW:'rzuca',lvlW:'{0}. poziom',cantripW:'sztuczka',acW:'KP',dcW:'ST',saveOk:'zdany',saveFail:'oblany',tempW:'tymcz. HP',areaW:'czar działa na mapie',attacksW:'atakuje:',zoneW:'— obszar:'});
