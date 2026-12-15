/* ================= m63: pełna karta do druku — opisy, fluff, cechy, czary, przedmioty ================= */
/* fluff dla wbudowanych (SRD) pochodzeń/przeszłości dostarczany przez paczki w polu "fluffs" — trzymany osobno, nie zmienia danych bazowych */
const FLX={species:{},backgrounds:{}};
const _cp63=cleanPack;cleanPack=function(raw){const out=_cp63(raw);try{const f=raw&&raw.fluffs;if(f&&typeof f==='object'){const o={species:{},backgrounds:{}};
  ['species','backgrounds'].forEach(k=>{const m=f[k];if(m&&typeof m==='object')Object.keys(m).slice(0,200).forEach(id=>{if(typeof m[id]==='string'&&/^[\w-]{1,60}$/.test(id))o[k][id]=m[id].slice(0,4000)})});
  if(Object.keys(o.species).length||Object.keys(o.backgrounds).length)out.fluffs=o}}catch(e){}return out};
const _lc63=loadCatalog;loadCatalog=async function(){const r=await _lc63.apply(this,arguments);try{FLX.species={};FLX.backgrounds={};(r||[]).forEach(p=>{if(p&&p.fluffs){Object.assign(FLX.species,p.fluffs.species||{});Object.assign(FLX.backgrounds,p.fluffs.backgrounds||{})}})}catch(e){}return r};
const fluffOf=(k,x)=>x?(x.fluff||FLX[k][x.id]||''):'';

let PDF_MODE='full';
const pTxt=s=>{s=String(s||'').trim();if(!s)return'';return'<p>'+esc(s).replace(/\n+/g,'</p><p>')+'</p>'};
const pCap=s=>s?String(s).charAt(0).toUpperCase()+String(s).slice(1):'';
function printExtra(t){if(PDF_MODE!=='full'||!t||!t.sheet)return'';const i=t.sheet.info||{},out=[];
  const sec=(h,body)=>{if(body&&body.trim())out.push(`<section class="dsec"><h2>${h}</h2><div class="dcols">${body}</div></section>`)};
  const blk=(name,meta,text,extra)=>`<div class="ent${String(text||'').length>700?' long':''}"><h3>${esc(name)}${meta?` <small>${meta}</small>`:''}</h3>${extra||''}${pTxt(text)}</div>`;
  /* pochodzenie */
  try{if(i.species){const sp=(CAT.species||[]).find(x=>x.id===i.species.id);if(sp){const fl=fluffOf('species',sp);
    const meta=[sp.size,sp.speed?sp.speed+' ft':'',sp.darkvision?tr('pdfDv',sp.darkvision):''].filter(Boolean).join(' · ');
    sec(tr('pdfSpecies')+': '+esc(sp.name),(meta?`<p class="meta">${esc(meta)}</p>`:'')+(fl?`<div class="fluff">${pTxt(fl)}</div>`:'')+(sp.desc?pTxt(sp.desc):'')+(sp.traits||[]).map(x=>blk(x.name,'',x.text)).join(''))}}}catch(e){}
  /* przeszłość */
  try{const bg=bgById(i.background);if(bg){const fl=fluffOf('backgrounds',bg);let feat='';try{const f=(CAT.feats||[]).find(x=>x.id===bg.feat);if(f||bg.feat)feat=f?f.name:bg.feat}catch(e){}
    const meta=[(bg.abilities||[]).map(k=>ABIL_PL[k]||k).join(', '),(bg.skills||[]).map(k=>{const s=SKILLS.find(x=>x[0]===k);return s?s[1]:k}).join(', '),bg.tool||'',feat?tr('pdfOrigin',feat):''].filter(Boolean);
    sec(tr('pdfBg')+': '+esc(bg.name),(fl?`<div class="fluff">${pTxt(fl)}</div>`:'')+pTxt(bg.desc)+(meta.length?`<ul class="meta">${meta.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:''))}}catch(e){}
  /* cechy klas i podklas */
  try{(i.classes||[]).forEach(c=>{const L=c.level||1;const fs=(clsFeats(c.name)||[]).filter(f=>(f.level||1)<=L&&f.text);
    let body=fs.map(f=>blk(f.name,tr('pdfLvl',f.level||1),f.text)).join('');
    const sb=typeof subFor==='function'?subFor(i,c.name):null;
    if(sb){body+=`<h3 class="subh">${esc(sb.name)}</h3>`+(sb.desc?`<div class="fluff">${pTxt(sb.desc)}</div>`:'')+(sb.features||[]).filter(f=>(f.level||3)<=L).map(f=>blk(f.name,tr('pdfLvl',f.level),f.text)).join('')}
    sec(tr('pdfClassF',clsLabel(c.name),L),body)})}catch(e){}
  /* atuty */
  try{const fe=(i.feats||[]).map(id=>(CAT.feats||[]).find(x=>x.id===id)||(typeof EXTRA_FEATS!=='undefined'&&EXTRA_FEATS.find?EXTRA_FEATS.find(x=>x.id===id):null)).filter(Boolean);
    sec(tr('feats'),fe.map(f=>blk(f.name,f.prereq?esc(tr('pdfPre',f.prereq)):'',f.desc)).join(''))}catch(e){}
  /* czary */
  try{const ids=new Set(t.sheet.spells||[]);Object.values(i.book||{}).forEach(b=>[...(b.c||[]),...(b.p||[])].forEach(x=>ids.add(x)));
    const l=[...ids].map(getSpell).filter(Boolean).sort((a,b)=>(a.level||0)-(b.level||0)||a.name.localeCompare(b.name));
    sec(tr('tSpellsT'),l.map(x=>{const lv=x.level?tr('slotL',x.level):tr('cantrips');const meta=esc(lv+' · '+pCap(x.school||''))+(x.concentration?' · ©':'')+(x.ritual?' · ®':'');
      const comp=(x.components||[]).join(', ')+(x.material?` (${x.material})`:'');
      const rows=[[tr('pdfCast'),x.castingTime],[tr('pdfRange'),x.rangeText||(x.range?x.range+' ft':'')],[tr('pdfComp'),comp],[tr('pdfDur'),x.duration]].filter(r=>r[1]);
      return blk(x.name,meta,x.desc,rows.length?`<p class="stat">${rows.map(r=>`<b>${esc(r[0])}:</b> ${esc(r[1])}`).join(' · ')}</p>`:'')+(x.higher?`<div class="hi"><p><b>${tr('pdfHigher')}:</b></p>${pTxt(x.higher)}</div>`:'')}).join(''))}catch(e){}
  /* przedmioty z opisem: najpierw zestrojone/założone/magiczne */
  try{const cat=itemCatalog(),by=n=>cat.find(x=>x.name&&x.name.toLowerCase()===String(n||'').toLowerCase());
    const rank=x=>(x.attuned?0:x.equipped?1:2)*2+(x.kind==='magic'||x.rarity?0:1);
    const its=(i.items||[]).map(x=>{const c=by(x.name)||{};return{x,desc:x.desc||c.desc||'',fluff:x.fluff||c.fluff||'',rarity:x.rarity||c.rarity||'',att:x.attune||c.attune}}).filter(o=>o.desc||o.fluff).filter((o,k,a)=>a.findIndex(q=>q.x.name.toLowerCase()===o.x.name.toLowerCase())===k).sort((a,b)=>rank(a.x)-rank(b.x));
    sec(tr('tItems'),its.map(o=>{const meta=[o.rarity&&pCap(o.rarity),o.att?tr('pdfAtt'):'',o.x.attuned?'✦':'',o.x.equipped?'■':''].filter(Boolean).join(' · ');
      return blk(o.x.name+(o.x.qty>1?' ×'+o.x.qty:''),esc(meta),o.desc,o.fluff?`<div class="fluff">${pTxt(o.fluff)}</div>`:'')}).join(''))}catch(e){}
  if(!out.length)return'';
  return`<style>.p1f{display:none}ul.cols{font-size:9.5pt}.dpage{page-break-before:always;break-before:page}.dsec{margin-bottom:6px}.ent{break-inside:avoid;margin:5px 0 7px}.ent.long{break-inside:auto}.ent h3{break-after:avoid;font-size:11pt;margin:0 0 1px}.ent h3 small{font-weight:normal;font-style:italic}
  .ent p,.dsec>p{margin:0 0 3px;font-size:9.5pt;line-height:1.35;text-align:justify}.fluff p{font-style:italic;color:#333}.fluff{border-left:3px solid #c9a96e;padding-left:8px;margin:3px 0 6px}
  .stat{font-size:9pt!important;color:#333}.hi p{font-size:9pt!important;text-align:left}.meta{font-size:9.5pt;color:#444}ul.meta{padding-left:0}.subh{color:#7a1f1f;margin:10px 0 2px;font-size:12pt}
  .dcols{columns:2;column-gap:18px;column-rule:1px solid #ddd}.dsec h2{break-after:avoid}h2{break-after:avoid}</style><div class="dpage">${out.join('')}</div>`}

/* wybór: pełna / skrócona przed drukiem (przycisk może być w osobnym oknie karty) */
function printPick(b){const d=b.ownerDocument;let m=d.getElementById('pdfMenu');if(m){m.remove();return}
  m=d.createElement('div');m.id='pdfMenu';const r=b.getBoundingClientRect();m.style.cssText=`position:fixed;z-index:9999;top:${r.bottom+4}px;left:${Math.max(4,r.right-240)}px;width:240px;background:#1c2234;border:1px solid #3a4562;border-radius:8px;padding:6px;display:flex;flex-direction:column;gap:4px;box-shadow:0 6px 20px #0008`;
  [['full','📖 '+tr('pdfFull'),tr('pdfFullT')],['short','📄 '+tr('pdfShort'),tr('pdfShortT')]].forEach(([mode,l,h])=>{const x=d.createElement('button');x.className='pdfOpt';x.dataset.mode=mode;x.style.cssText='text-align:left;padding:6px 8px;white-space:normal';x.innerHTML=`<b>${esc(l)}</b><br><small style="opacity:.75">${esc(h)}</small>`;
    x.onclick=()=>{m.remove();PDF_MODE=mode;b._go=true;try{b.onclick()}finally{b._go=false}};m.append(x)});
  d.body.append(m);setTimeout(()=>d.addEventListener('mousedown',function f(e){if(!m.contains(e.target)){m.remove();d.removeEventListener('mousedown',f)}}),0)}

addI18n({pdfFull:'Full sheet',pdfFullT:'with descriptions: species, background, features, feats, spells, items',pdfShort:'Short sheet',pdfShortT:'one page, names only',
  pdfSpecies:'Species',pdfBg:'Background',pdfClassF:'{0} {1} — features',pdfLvl:'level {0}',pdfDv:'darkvision {0} ft',pdfOrigin:'origin feat: {0}',pdfPre:'requires: {0}',
  pdfCast:'Casting time',pdfRange:'Range',pdfComp:'Components',pdfDur:'Duration',pdfHigher:'At higher levels',pdfAtt:'requires attunement'},
 {pdfFull:'Pełna karta',pdfFullT:'z opisami: pochodzenie, przeszłość, cechy, atuty, czary, przedmioty',pdfShort:'Skrócona karta',pdfShortT:'jedna strona, same nazwy',
  pdfSpecies:'Pochodzenie',pdfBg:'Przeszłość',pdfClassF:'{0} {1} — cechy',pdfLvl:'poziom {0}',pdfDv:'widzenie w ciemności {0} ft',pdfOrigin:'atut pochodzenia: {0}',pdfPre:'wymaga: {0}',
  pdfCast:'Czas rzucania',pdfRange:'Zasięg',pdfComp:'Komponenty',pdfDur:'Czas trwania',pdfHigher:'Na wyższych poziomach',pdfAtt:'wymaga zestrojenia'});
