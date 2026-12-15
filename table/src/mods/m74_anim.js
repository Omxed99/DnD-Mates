
/* ================= m74: animacje czarów wielopociskowych — każdy promień/pocisk osobno, po kolei; łańcuchy ================= */
const MULTI_STYLE=sp=>{const n=(sp&&sp.name)||'';if(/eldritch blast/i.test(n))return'beam';if(/magic missile/i.test(n))return'dart';if(/scorching ray/i.test(n))return'ray';
  if(/ray|beam|blast/i.test(n))return'beam';return'bolt'};
function vNum(p,txt,col,k){vText({x:p.x+R(-10,10),y:p.y-S.grid*.35-k*16},txt,col,k?18:22)}
function animMulti(a,def,ty){const C=ctr2(a.cid);if(!C)return false;const style=MULTI_STYLE(def),T=vt(ty);
  const gap={beam:300,ray:230,dart:150,bolt:240}[style],cnt={};
  vRing(C,S.grid*.8,T.e,.55,3);emit(C.x,C.y,ty,16,70);
  a.atk.forEach((x,i)=>{const id=x[0],out=x[4],dmg=x[5]||0,p=ctr2(id);if(!p)return;const miss=out==='miss',crit=out==='crit',k=cnt[id]=(cnt[id]||0)+1;
    const ang=Math.atan2(p.y-C.y,p.x-C.x),past={x:p.x+Math.cos(ang+R(-.35,.35))*S.grid*1.4,y:p.y+Math.sin(ang+R(-.35,.35))*S.grid*1.4};
    const impact=()=>{if(miss){dodge(id,C);vRing(p,S.grid*.45,'#c9cfe4',.3,2);sfx('miss');return}
      vFlash(p,S.grid*(crit?.8:.55),T.e,.3);emit(p.x,p.y,ty,crit?26:14,crit?200:140);knock(id,C,crit?16:9);sfx(crit?'crit':typeSfx(ty));
      if(dmg)vNum(p,'-'+dmg,crit?'#ffd24a':'#fff',k-1);if(crit){vText(p,tr('critBig'),'#ffd24a',30);aShake()}};
    setTimeout(()=>{const off=(k-1)*S.grid*.08;const from={x:C.x+R(-6,6),y:C.y+R(-6,6)};
      if(style==='beam'){if(ty==='lightning')vLightning(from,miss?past:p,T.e,.3);else vBeam(from,miss?past:{x:p.x+off,y:p.y-off},ty,.38);setTimeout(impact,110)}
      else if(style==='dart')vBolt(from,p,ty,{curl:R(-70,70),dur:.42,size:6,hit:impact});
      else vBolt(from,miss?past:p,ty,{dur:style==='ray'?.22:.3,size:style==='ray'?7:9,trail:style==='ray'?4:2,hit:impact})},i*gap)});
  return true}
function animChain(a,def,ty){const C=ctr2(a.cid),ids=(a.ids||[]).filter(id=>ctr2(id));if(!C||ids.length<2)return false;const T=vt(ty),sv={};(a.sv||[]).forEach(x=>sv[x[0]]=x[3]);
  const dmg={};(a.per||[]).forEach(x=>dmg[x.id]=x.dmg);const hitFx=(id,from,i)=>{const p=ctr2(id);if(!p)return;const pass=!!sv[id];vFlash(p,S.grid*(pass?.4:.6),T.e,.3);emit(p.x,p.y,ty,pass?8:16,140);knock(id,from,pass?4:10);sfx(typeSfx(ty));
    const d=typeof dmg[id]==='number'?dmg[id]:null;if(d)vNum(p,'-'+(pass?Math.floor(d/2):d),'#fff',0)};
  vRing(C,S.grid*.8,T.e,.5,3);const p0=ctr2(ids[0]);
  const bolt=(a_,b_)=>ty==='lightning'?vLightning(a_,b_,T.e,.4):vBeam(a_,b_,ty,.45);
  bolt(C,p0);setTimeout(()=>hitFx(ids[0],C,0),120);
  ids.slice(1).forEach((id,i)=>setTimeout(()=>{const prev=ctr2(ids[0])||C,p=ctr2(id);if(!p)return;bolt(prev,p);setTimeout(()=>hitFx(id,prev,i+1),110)},320+i*260));
  return true}
const CHAIN_SP=/chain lightning|chromatic orb/i;
{const _ac=animCast;animCast=function(a){try{if(!reduceMo){const def=getSpell(a.sid)||{},ty=a.type||def.type||'force';
  if(a.type!=='healing'&&a.type!=='temphp'){
    if(CHAIN_SP.test(def.name||'')&&!a.atk&&animChain(a,def,ty))return;
    if(a.atk&&(a.atk.length>1||def.rays)&&animMulti(a,def,ty))return}}}catch(e){console.error('anim',e)}return _ac(a)}}
