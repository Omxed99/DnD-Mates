/* ---------- Przeciąganie żetonów ---------- */
function drag(ev,t,e){
  if(typeof K!=='undefined'&&K&&K.att&&t!==K.att&&!K.busy){ev.preventDefault();ev.stopPropagation();strikePick(t);return}
  if(tool==='spell'&&castSpell&&castSpell.shape==='single'){ev.preventDefault();ev.stopPropagation();addTarget(t);return}
  ev.preventDefault();e.setPointerCapture(ev.pointerId);e.classList.add('drag');
  const sx=ev.clientX,sy=ev.clientY;
  const r=$('#map').getBoundingClientRect(),z=V.z,g=S.grid,ox=(ev.clientX-r.left)/z-t.x,oy=(ev.clientY-r.top)/z-t.y;
  e.onpointermove=p=>{e.style.left=((p.clientX-r.left)/z-ox+3)+'px';e.style.top=((p.clientY-r.top)/z-oy+3)+'px'};
  e.onpointerup=p=>{
    e.onpointermove=e.onpointerup=null;e.classList.remove('drag');
    if(Math.hypot(p.clientX-sx,p.clientY-sy)<6){place(t);selectToken(t);return}
    const x=Math.max(0,Math.min(S.w-g,Math.round(((p.clientX-r.left)/z-ox)/g)*g));
    const y=Math.max(0,Math.min(S.h-g,Math.round(((p.clientY-r.top)/z-oy)/g)*g));
    send({k:'move',id:t.id,x,y});
  };
}

