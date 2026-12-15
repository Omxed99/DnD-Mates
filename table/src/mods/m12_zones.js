/* ================= v7: trwałe strefy czarów ================= */
const ZONES={
  'web':{trig:['start','enter'],save:'dex',fx:{c:'restrained',n:'Web',esc:{ab:['str']}},col:'#e8e8e8',dt:1},
  'entangle':{trig:[],col:'#5fbf7a',dt:1},
  'spirit-guardians':{follow:1,hostile:1,trig:['enter','end'],save:'wis',half:1,dmg:1,noCast:1,col:'#f2c14e'},
  'moonbeam':{trig:['enter','end'],save:'con',half:1,dmg:1,col:'#cfe3ff'},
  'stinking-cloud':{trig:['start'],save:'con',fx:{c:'poisoned',n:'Stinking Cloud',r:1,u:'end'},col:'#b5c95a'},
  'sleet-storm':{trig:['start','enter'],save:'dex',fx:{c:'prone'},col:'#9fd0ff',dt:1},
  'grease':{trig:['enter','end'],save:'dex',fx:{c:'prone'},col:'#c8a24a',dt:1},
  'spike-growth':{trig:['move'],per5:'2d4',dt:'piercing',col:'#7a9a4a',noCast:1},
  'cloudkill':{trig:['enter','end'],save:'con',half:1,dmg:1,col:'#a6c94a'},
  'insect-plague':{trig:['enter','end'],save:'con',half:1,dmg:1,col:'#8a7a4a'},
  'incendiary-cloud':{trig:['enter','end'],save:'dex',half:1,dmg:1,col:'#ff7a3a'},
  'black-tentacles':{trig:['enter','start'],save:'str',dmg:1,fx:{c:'restrained',n:'Black Tentacles',esc:{ab:['str','dex']}},col:'#6a4a8a'},
  'fog-cloud':{trig:[],col:'#b8c0d0',note:'Heavily Obscured'},
  'darkness':{trig:[],col:'#000000',note:'Magical Darkness'},
  'silence':{trig:[],col:'#8aa0ff',note:'Silence'}
};
function augZone(s){const z=ZONES[s.id];if(!z||s.__augz)return s;s.__augz=1;if(!SHAPES.includes(s.shape))s.shape='circle',s.size=s.size||20;
  if(z.noCast){s.noDmg=1;s.save=null;s.fxOnly=1}if(!s.dice&&!(SPELL_RIDERS[s.id]&&(SPELL_RIDERS[s.id].fx||[]).length)){s.fxOnly=1;if(!z.save||!z.fx)s.save=null}return s}
function augAll3(){(CAT.spells||[]).forEach(augZone)}augAll3();
const _lc3=loadCatalog;loadCatalog=async function(){const r=await _lc3();augAll3();setTimeout(refreshSpellLists,0);return r};
const zones=()=>S.zones||(S.zones=[]);
function zoneDice(def,slot){if(!def.dice)return[];const p=[def.dice];if(def.dice2)p.push(def.dice2);const m=def.scaling&&/^(\d+)d(\d+)$/i.exec(def.scaling.dice||'');if(m&&slot>def.level)p.push((+m[1]*(slot-def.level))+'d'+m[2]);return p}
function rollExprs(list){return list.map(e=>{const m=/^(\d*)d(\d+)\s*([+-]\s*\d+)?$/i.exec(String(e).replace(/\s/g,''));if(!m)return+e||0;let s=m[3]?parseInt(m[3]):0;for(let i=0;i<(+m[1]||1);i++)s+=rnd(+m[2]);return s}).reduce((a,b)=>a+b,0)}
function zoneCenter(z){if(z.follow){const c=tokById(z.src);if(c)return tokenCenter(c)}return z.sh==='cube'?{x:z.x+z.s/2,y:z.y+z.s/2}:{x:z.x,y:z.y}}
function inZone(z,t){const c=tokenCenter(t);if(z.sh==='cube'){return c.x>=z.x&&c.x<=z.x+z.s&&c.y>=z.y&&c.y<=z.y+z.s}const o=zoneCenter(z);return Math.hypot(c.x-o.x,c.y-o.y)<=z.r+S.grid*.25}
/* tworzenie strefy po rzuceniu czaru (host) */
const _apply12=apply;
apply=function(a){
  if(a.k==='zone'){const zs=zones();if(a.op==='add')zs.push(a.z);else if(a.op==='del')S.zones=zs.filter(z=>z.id!==a.id);else if(a.op==='upd'){const z=zs.find(z=>z.id===a.id);if(z)Object.assign(z,a.p)}if(isHost)save();zoneDraw();return}
  let prev=null;if(a.k==='move'){const t=tokById(a.id);if(t)prev={x:t.x,y:t.y}}
  _apply12(a);
  if(!isHost)return;
  if(a.k==='cast'&&ZONES[a.sid])setTimeout(()=>zoneFromCast(a),50);
  if(a.k==='move'&&prev)setTimeout(()=>zoneMove(a.id,prev),40);
};
function zoneFromCast(a){
  const Z=ZONES[a.sid],def=getSpell(a.sid)||{},caster=tokById(a.cid);if(!caster)return;const g=a.geo,info=caster.sheet&&caster.sheet.info;
  const z={id:uid(),sid:a.sid,n:def.name||a.sid,src:a.cid,srcName:caster.name,conc:!!a.conc,r:durRounds(def.duration)||10,col:Z.col,slot:a.slot||def.level,dc:a.dc||(info&&info.spellDc)||13,hit:{}};
  if(Z.follow){z.follow=1;z.sh='circle';z.r=0;z.rad=(def.size||15)*S.grid/5}
  else if(g&&g.sh==='cube'){z.sh='cube';z.x=g.x;z.y=g.y;z.s=g.s}
  else if(g&&g.sh==='circle'){z.sh='circle';z.x=g.x;z.y=g.y;z.rad=g.r}
  else{const c=tokenCenter(caster);z.sh='circle';z.x=c.x;z.y=c.y;z.rad=(def.size||20)*S.grid/5}
  z.r=z.rad||0;z.rounds=durRounds(def.duration)||10;
  zones().filter(o=>o.sid===a.sid&&o.src===a.cid).forEach(o=>send({k:'zone',op:'del',id:o.id}));
  send({k:'zone',op:'add',z});send({k:'sys',text:tr('zoneLog',caster.name,z.n)});
}
function turnKey(){const c=S.combat;return c&&c.started?c.r+':'+c.t:'free:'+Math.floor(Date.now()/6000)}
function zoneTrigger(z,t,why){
  const Z=ZONES[z.sid];if(!Z||!t.sheet||t.id===z.src)return;const caster=tokById(z.src);if(Z.hostile&&caster&&!hostile(caster,t))return;
  if(t.sheet.dead||(t.sheet.death&&t.sheet.death.dead))return;
  const key=turnKey();z.hit=z.hit||{};if(z.hit[t.id]===key&&why!=='move')return;z.hit[t.id]=key;send({k:'zone',op:'upd',id:z.id,p:{hit:z.hit}});
  const def=getSpell(z.sid)||{},an=caster?caster.name:z.srcName;
  if(Z.per5)return;
  let res;
  if(Z.save){const r=rollSaveFor(t,Z.save,z.dc,mrOpt(t));let parts=[];
    if(Z.dmg){const tot=rollExprs(zoneDice(def,z.slot));const amt=r.pass?(Z.half?Math.floor(tot/2):0):tot;if(amt)parts=[[amt,def.type]]}
    res={id:t.id,t:'s',r:r.r,alt:null,m:r.m,mode:r.mode,dc:z.dc,pass:r.pass,af:r.af,out:r.pass?'pass':'fail',parts};
    send({k:'atk',aid:z.src,an,wn:z.n+' ('+tr('zoneL')+')',res:[res],dice:[],total:parts.reduce((a,p)=>a+p[0],0),dc:z.dc,ab:Z.save,who:'zone'});
    if(!r.pass&&Z.fx){const f=Object.assign({},Z.fx,{src:z.src,zone:z.id});if(f.esc)f.esc=Object.assign({dc:z.dc},f.esc);if(z.conc)f.conc=1;if(!(f.c==='prone'&&hasC(t,'prone'))&&!(fxOf(t).some(x=>x.zone===z.id&&x.c===f.c)))addFx(t.id,f)}}
}
function zoneMove(id,prev){
  const t=tokById(id);if(!t)return;const was=Object.assign({},t,prev);
  zones().forEach(z=>{const Z=ZONES[z.sid];if(!Z)return;
    if(z.follow&&z.src===id){S.tokens.forEach(o=>{if(o.id===id)return;const c=tokenCenter(o),p0=tokenCenter(was),p1=tokenCenter(t),r=z.r+S.grid*.25;
      if(Math.hypot(c.x-p1.x,c.y-p1.y)<=r&&Math.hypot(c.x-p0.x,c.y-p0.y)>r&&Z.trig.includes('enter'))zoneTrigger(z,o,'enter')});return}
    const now=inZone(z,t),before=inZone(z,was);
    if(Z.per5&&(now||before)&&t.id!==z.src){const d=Math.round(tokDist(was,t)/5);if(d>0){let tot=0;for(let i=0;i<d;i++)tot+=rollExprs([Z.per5]);
      send({k:'atk',aid:z.src,an:z.srcName,wn:z.n,res:[{id:t.id,t:'z',parts:[[tot,Z.dt]]}],dice:[],total:tot,who:'zone'})}}
    else if(now&&!before&&Z.trig.includes('enter'))zoneTrigger(z,t,'enter')});
}
function zonesFor(id,when){const t=tokById(id);if(!t)return;zones().forEach(z=>{const Z=ZONES[z.sid];if(Z&&Z.trig.includes(when)&&inZone(z,t))zoneTrigger(z,t,when)})}
const _ts12=turnStart;turnStart=function(id){_ts12(id);if(isHost)setTimeout(()=>zonesFor(id,'start'),300)};
const _te12=turnEnd;turnEnd=function(id){if(isHost)zonesFor(id,'end');_te12(id)};
const _tick12=tickRound;tickRound=function(){_tick12();if(!isHost)return;zones().forEach(z=>{z.rounds=(z.rounds||0)-1;if(z.rounds<=0){send({k:'zone',op:'del',id:z.id});send({k:'sys',text:tr('fxExpired',z.n,tr('zoneL'))})}else send({k:'zone',op:'upd',id:z.id,p:{rounds:z.rounds}})})};
const _ec12=endConc;endConc=function(cid,o){const c=tokById(cid),had=c&&c.sheet&&c.sheet.conc;_ec12(cid,o);if(had)zones().filter(z=>z.src===cid&&z.conc).forEach(z=>send({k:'zone',op:'del',id:z.id}))};
/* rysowanie stref */
function zoneDraw(){
  const m=$('#map');if(!m)return;let svg=$('#zoneSvg');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='zoneSvg';m.prepend(svg)}
  svg.setAttribute('width',S.w);svg.setAttribute('height',S.h);svg.style.cssText=`position:absolute;left:0;top:0;width:${S.w}px;height:${S.h}px;pointer-events:none;z-index:1`;
  m.querySelectorAll('.zLbl').forEach(e=>e.remove());let html='';
  zones().forEach(z=>{const c=zoneCenter(z),col=z.col||'#ff7a7a',dark=col==='#000000';
    const fill=dark?'rgba(0,0,0,.72)':col+'38',st=dark?'#555':col;
    html+=z.sh==='cube'?`<rect x="${z.x}" y="${z.y}" width="${z.s}" height="${z.s}" fill="${fill}" stroke="${st}" stroke-width="2" stroke-dasharray="8 4" rx="4"/>`:`<circle cx="${c.x}" cy="${c.y}" r="${z.r}" fill="${fill}" stroke="${st}" stroke-width="2" stroke-dasharray="8 4"/>`;
    const own=isHost||(tokById(z.src)&&canCtl(tokById(z.src)));
    const l=document.createElement('div');l.className='zLbl';l.style.left=c.x+'px';l.style.top=(z.sh==='cube'?z.y:c.y-z.r)+'px';
    l.innerHTML=`<span>${esc(z.n)}${ZONES[z.sid]&&ZONES[z.sid].note?' · '+esc(ZONES[z.sid].note):''} <small>${z.rounds||''}${z.rounds?' rd':''}</small></span>`;
    if(own){if(!z.follow){const h=document.createElement('b');h.textContent='✥';h.title=tr('zoneMove');h.onpointerdown=ev=>zoneDrag(ev,z);l.prepend(h)}
      const x=document.createElement('button');x.textContent='×';x.title=tr('zoneDel');x.onclick=()=>send({k:'zone',op:'del',id:z.id});l.append(x)}
    m.append(l)});
  svg.innerHTML=html;
}
function zoneDrag(ev,z){ev.preventDefault();ev.stopPropagation();const r=$('#map').getBoundingClientRect(),g=S.grid,sx=ev.clientX,sy=ev.clientY,x0=z.x,y0=z.y;
  const mv=e=>{const dx=(e.clientX-sx)/V.z,dy=(e.clientY-sy)/V.z;z.x=z.sh==='cube'?Math.round((x0+dx)/g)*g:x0+dx;z.y=z.sh==='cube'?Math.round((y0+dy)/g)*g:y0+dy;zoneDraw()};
  const up=()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);send({k:'zone',op:'upd',id:z.id,p:{x:z.x,y:z.y}});
    if(isHost)S.tokens.forEach(t=>{if(inZone(z,t)&&ZONES[z.sid].trig.includes('enter'))zoneTrigger(z,t,'enter')})};
  window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);}
const _r12=render;render=function(){_r12();try{zoneDraw()}catch(e){console.error(e)}};
addI18n({zoneLog:'{0} creates {1} on the map.',zoneL:'zone',zoneMove:'Drag to move the area',zoneDel:'Remove the area'},{zoneLog:'{0} tworzy na mapie: {1}.',zoneL:'strefa',zoneMove:'Przeciągnij, by przesunąć obszar',zoneDel:'Usuń obszar'});
