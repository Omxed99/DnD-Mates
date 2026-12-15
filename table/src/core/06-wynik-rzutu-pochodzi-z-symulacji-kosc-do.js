/* ---------- Wynik rzutu pochodzi z symulacji: kość dostaje losową orientację i obroty, a po zatrzymaniu
   odczytujemy ścianę leżącą na wierzchu. Obrót końcowy jest niezależny od startowego, więc wyniki są uczciwe
   (równe szanse ścian). Inni gracze odtwarzają ten sam rzut z narzuconym wynikiem. ---------- */
const M3I=()=>[[1,0,0],[0,1,0],[0,0,1]],M3T=A=>[[A[0][0],A[1][0],A[2][0]],[A[0][1],A[1][1],A[2][1]],[A[0][2],A[1][2],A[2][2]]];
function randRot(){
  const u1=Math.random(),u2=Math.random(),u3=Math.random(),a=Math.sqrt(1-u1),b=Math.sqrt(u1),
    x=a*Math.sin(2*Math.PI*u2),y=a*Math.cos(2*Math.PI*u2),z=b*Math.sin(2*Math.PI*u3),w=b*Math.cos(2*Math.PI*u3);
  return[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];
}
function rotVec(w,dt){const m=Math.hypot(w[0],w[1],w[2]);return m*dt<1e-9?M3I():rotAxis([w[0]/m,w[1]/m,w[2]/m],m*dt)}
function relAxisAngle(Rm){
  const tr=Rm[0][0]+Rm[1][1]+Rm[2][2],ang=Math.acos(Math.max(-1,Math.min(1,(tr-1)/2)));
  if(ang<1e-6)return{ax:[0,0,1],ang:0};
  if(Math.PI-ang<1e-4)return{ax:V3.norm([Math.sqrt(Math.max(0,(Rm[0][0]+1)/2)),Math.sqrt(Math.max(0,(Rm[1][1]+1)/2)),Math.sqrt(Math.max(0,(Rm[2][2]+1)/2))]),ang};
  const s=2*Math.sin(ang);return{ax:[(Rm[2][1]-Rm[1][2])/s,(Rm[0][2]-Rm[2][0])/s,(Rm[1][0]-Rm[0][1])/s],ang};
}
/* orientacja, w której ściana f leży płasko do widza, a jej „góra” wskazuje górę ekranu */
function flatTarget(M,f){
  const n=mulV(M,f.n),c=V3.cross(n,[0,0,1]),sn=V3.len(c);
  const Rz=sn<1e-6?(n[2]>0?M3I():rotAxis([1,0,0],Math.PI)):rotAxis(V3.mul(c,1/sn),Math.atan2(sn,n[2]));
  const M1=mulM(Rz,M),e=mulV(M1,f.e1);return mulM(rotAxis([0,0,1],Math.PI/2-Math.atan2(e[1],e[0])),M1);
}
let dicePending=null;
const DIE_OK=[4,6,8,10,12,20,100];
function diceFx(dice,total,label,onDone){
  if(dicePending){const pf=dicePending;dicePending=null;pf()}
  const box=$('#diceFx');box.innerHTML='';clearTimeout(diceT);cancelAnimationFrame(diceRaf);
  let cv=$('#diceCv');
  if(!cv){cv=document.createElement('canvas');cv.id='diceCv';cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;z-index:39;pointer-events:none';document.body.append(cv)}
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr=Math.min(2,window.devicePixelRatio||1),W=innerWidth,H=innerHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.display='block';
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
  /* k100 = dwie k10 (jedności 0–9, dziesiątki 00–90): 00+0=100, 00+1=1.  Rozwijamy specyfikację kości. */
  const ex=[],map=[];
  dice.forEach((d,si)=>{
    const forced=d.v!=null||!DIE_OK.includes(d.s),v=d.v!=null?d.v:1+Math.floor(Math.random()*d.s);
    if(d.s===100){const vv=forced?(v===100?0:v):0,t=Math.floor(vv/10)*10,u=vv%10;
      map.push([ex.length,ex.length+1]);ex.push({s:10,kind:'u',forced,lab:String(u)},{s:10,kind:'t',forced,lab:t===0?'00':String(t)})}
    else{map.push([ex.length]);ex.push({s:d.s,forced,v})}});
  const shown=ex.slice(0,24),n=shown.length;
  const R=Math.max(130,Math.min(W*.3,H*.3-10)),Ro=R+Math.round(R*.3),cx=W/2,cy=H*.42;
  const sz=Math.min(n>16?44:n>8?56:n>4?70:84,R*.46),tray=makeTray(R,dpr),AP=R*Math.sqrt(3)/2;
  const NRM=[0,1,2,3,4,5].map(i=>[Math.cos((i*60+30)*Math.PI/180),Math.sin((i*60+30)*Math.PI/180)]);
  const list=shown.map((d,i)=>{
    const g=dieGeom(d.s),ang=Math.random()*Math.PI*2,tx=cx+(Math.random()-.5)*R*.7,ty=cy+(Math.random()-.5)*R*.5;
    const sx=cx+Math.cos(ang)*(Ro+90),sy=cy+Math.sin(ang)*(Ro+90),sp=430+Math.random()*320,dd=Math.hypot(tx-sx,ty-sy)||1;
    let pool,desired=null;
    if(d.kind==='t')pool=['00','10','20','30','40','50','60','70','80','90'];
    else if(d.kind==='u'||d.s===10)pool=['0','1','2','3','4','5','6','7','8','9'];
    else{pool=[];for(let k=1;k<=Math.max(d.s,g.F.length);k++)pool.push(String(k))}
    if(d.forced)desired=d.kind?d.lab:d.s===10?String(d.v===10?0:d.v):String(d.v);
    const labels=pool.slice().sort(()=>Math.random()-.5).slice(0,g.F.length);
    if(desired!=null){const at=labels.indexOf(desired);const fi=Math.floor(Math.random()*g.F.length);
      if(at>=0)[labels[at],labels[fi]]=[labels[fi],labels[at]];else labels[fi]=desired;d.fi=fi}
    return{d,g,labels,x:sx,y:sy,vx:(tx-sx)/dd*sp+(Math.random()-.5)*160,vy:(ty-sy)/dd*sp+(Math.random()-.5)*160,
      z:50+Math.random()*60,vz:80+Math.random()*180,w:V3.mul(V3.norm([Math.random()-.5,Math.random()-.5,Math.random()-.5]),10+Math.random()*14),
      sz,delay:i*.06,traj:[],Q:[],ks:-1,settledAt:0,mats:[],res:null}});
  const events=[],DT=1/60,STEPS=240,TIP=14;
  {const st=list.map(o=>({o,x:o.x,y:o.y,z:o.z,vx:o.vx,vy:o.vy,vz:o.vz,w:o.w.slice(),Q:M3I(),in:false,done:false}));
    for(let k=0;k<STEPS;k++){const t=k*DT;
      st.forEach(q=>{const o=q.o;
        if(t<o.delay){o.traj.push([q.x,q.y,q.z,0]);o.Q.push(q.Q);return}
        if(!q.done){
          q.vz-=1700*DT;q.z+=q.vz*DT;let gr=false;
          if(q.z<=0){q.z=0;if(q.vz<-150){const it=Math.min(1,-q.vz/900);events.push([k,it,'d']);q.vz=-q.vz*.42;
              const kick=V3.mul(V3.norm([Math.random()-.5,Math.random()-.5,Math.random()-.5]),it*16);q.w=[q.w[0]+kick[0],q.w[1]+kick[1],q.w[2]+kick[2]]}else{q.vz=0;gr=true}}
          const late=t>2?14:0,fr=gr?4.2+late:.25+late/3,kk=Math.exp(-fr*DT);q.vx*=kk;q.vy*=kk;q.x+=q.vx*DT;q.y+=q.vy*DT;
          /* ruch po tacce: toczenie kości (obrót zgodny z ruchem), tłumienie obrotu w locie */
          const rr=o.sz/2;
          if(gr){const a=1-Math.exp(-5*DT),wx=q.vy/rr,wy=q.vx/rr;q.w=[q.w[0]+(wx-q.w[0])*a,q.w[1]+(wy-q.w[1])*a,q.w[2]*Math.exp(-3*DT)]}
          else{const m=Math.exp(-.2*DT);q.w=[q.w[0]*m,q.w[1]*m,q.w[2]*m]}
          /* ściany sześciokąta */
          const half=o.sz*.46,rx=q.x-cx,ry=q.y-cy;
          if(!q.in){q.in=NRM.every(nn=>rx*nn[0]+ry*nn[1]<AP-half)}
          else NRM.forEach(nn=>{const dd=q.x-cx,ee=q.y-cy,pen=dd*nn[0]+ee*nn[1]-(AP-half);
            if(pen>0){q.x-=nn[0]*pen;q.y-=nn[1]*pen;const vn=q.vx*nn[0]+q.vy*nn[1];
              if(vn>0){if(vn>60)events.push([k,Math.min(1,vn/700),'w']);q.vx-=1.6*vn*nn[0];q.vy-=1.6*vn*nn[1];
                const kick=V3.mul(V3.norm([Math.random()-.5,Math.random()-.5,Math.random()-.5]),Math.min(1,vn/600)*9);q.w=[q.w[0]+kick[0],q.w[1]+kick[1],q.w[2]+kick[2]]}}});
          q.Q=mulM(rotVec(q.w,DT),q.Q);
          if(gr&&Math.hypot(q.vx,q.vy)<20||t>3.2&&gr){q.done=true;o.ks=k;q.vx=q.vy=0}
        }
        o.traj.push([q.x,q.y,q.z,1]);o.Q.push(q.Q)});
      for(let a=0;a<st.length;a++)for(let b=a+1;b<st.length;b++){const p=st[a],q=st[b];
        if(t<p.o.delay||t<q.o.delay||p.z>sz*.8||q.z>sz*.8)continue;
        const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||.01,min=(p.o.sz+q.o.sz)*.42;
        if(d<min){const nx=dx/d,ny=dy/d,ov=(min-d)/2;p.x-=nx*ov;p.y-=ny*ov;q.x+=nx*ov;q.y+=ny*ov;
          if(!p.done&&!q.done){const rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;if(rv<0){events.push([k,Math.min(1,-rv/600),'c']);
            p.vx+=nx*rv*.8;p.vy+=ny*rv*.8;q.vx-=nx*rv*.8;q.vy-=ny*rv*.8;
            [p,q].forEach(s=>{const kick=V3.mul(V3.norm([Math.random()-.5,Math.random()-.5,Math.random()-.5]),Math.min(1,-rv/500)*10);s.w=[s.w[0]+kick[0],s.w[1]+kick[1],s.w[2]+kick[2]]})}}}}
    }
    list.forEach(o=>{if(o.ks<0)o.ks=STEPS-TIP-2})}
  /* orientacje: M(k)=Q(k)·R0; potem „dociśnięcie” do najbliższej płaskiej ściany; wynik = etykieta ściany na wierzchu */
  list.forEach(o=>{
    const ks=o.ks,Qks=o.Q[ks];let R0,face;
    if(o.d.forced){face=o.g.F[o.d.fi];const tilt=rotAxis([Math.cos(Math.random()*6.28),Math.sin(Math.random()*6.28),0],.08+Math.random()*.22);
      const des=mulM(tilt,[face.e2,face.e1,face.n]);R0=mulM(M3T(Qks),des)}
    else{R0=randRot()}
    const Mks=mulM(Qks,R0);
    if(!o.d.forced){let best=-2,bi=0;o.g.F.forEach((f,i)=>{const z=mulV(Mks,f.n)[2];if(z>best){best=z;bi=i}});face=o.g.F[bi];o.fi=bi}else o.fi=o.d.fi;
    const Mt=flatTarget(Mks,face),rel=relAxisAngle(mulM(Mt,M3T(Mks)));
    for(let k=0;k<STEPS;k++){
      if(k<=ks)o.mats.push(mulM(o.Q[k],R0));
      else{const f=Math.min(1,(k-ks)/TIP),e=f*f*(3-2*f);o.mats.push(mulM(rotAxis(rel.ax,rel.ang*e),Mks))}}
    o.settledAt=ks+TIP;
    const lab=o.labels[o.fi],d=o.d;o.res=d.kind?+lab:d.s===10?(lab==='0'?10:+lab):+lab;
  });
  /* wyniki w kolejności oryginalnych kości (k100 = dziesiątki + jedności; 00+0 = 100) */
  const results=dice.map((d,si)=>{const m=map[si];
    if(d.s===100){const u=list[m[0]]?list[m[0]].res:0,t=list[m[1]]?list[m[1]].res:0,s=t+u;return s===0?100:s}
    return list[m[0]]?list[m[0]].res:(d.v!=null?d.v:1+Math.floor(Math.random()*d.s))});
  const tot=document.createElement('div');tot.className='dfTot';tot.style.visibility='hidden';
  const tv=typeof total==='function'?total(results):total;tot.textContent=tv==null?'':tv;
  box.style.top=(cy+Ro*.866+14)+'px';
  if(label){const l=document.createElement('div');l.className='dfLbl';l.textContent=label;box.append(l)}
  if(tv!=null)box.append(tot);
  box.hidden=false;
  const LIGHT=V3.norm([-.4,.55,.75]);
  const draw=(o,k)=>{
    const tr=o.traj[Math.min(k,o.traj.length-1)],x=tr[0],y=tr[1],z=tr[2],M=o.mats[Math.min(k,o.mats.length-1)],settled=k>=o.settledAt;
    const r=o.sz/2,sc=1+z/240,{V,F}=o.g;
    const pv=V.map(v=>{const w=mulV(M,v),per=1+w[2]*.12;return{x:x+w[0]*r*sc*per,y:y-z*.55-w[1]*r*sc*per}});
    ctx.save();ctx.globalAlpha=Math.max(.12,.38/(1+z/70));ctx.fillStyle='#000';
    ctx.beginPath();ctx.ellipse(x+z*.25,y+r*.75+z*.15,r*.95*sc,r*.4*sc,0,0,7);ctx.fill();ctx.restore();
    const big=settled&&!o.d.kind&&o.d.s>2&&o.res===o.d.s,small=settled&&!o.d.kind&&o.d.s>2&&o.res===1;
    const base=big?[90,205,125]:small?[215,95,95]:o.d.kind==='t'?[150,178,222]:[235,198,108];
    F.map((f,i)=>({f,i,n:mulV(M,f.n),c:mulV(M,f.cen)})).filter(q=>q.n[2]>0).sort((a,b)=>a.c[2]-b.c[2]).forEach(q=>{
      const sh=.42+.58*Math.max(0,V3.dot(q.n,LIGHT));
      ctx.beginPath();q.f.idx.forEach((vi,j)=>{const P=pv[vi];j?ctx.lineTo(P.x,P.y):ctx.moveTo(P.x,P.y)});ctx.closePath();
      ctx.fillStyle=`rgb(${base[0]*sh|0},${base[1]*sh|0},${base[2]*sh|0})`;ctx.fill();
      ctx.lineWidth=1.6;ctx.lineJoin='round';ctx.strokeStyle='rgba(45,30,5,.8)';ctx.stroke();
      if(q.n[2]>.25){
        const e1=mulV(M,q.f.e1),e2=mulV(M,q.f.e2),c=q.c,per=1+c[2]*.12,u=r*sc*per,lab=o.labels[q.i],fs=q.f.rad*(lab.length>2?.5:lab.length>1?.7:.95);
        ctx.save();ctx.translate(x+c[0]*u,y-z*.55-c[1]*u);ctx.transform(e2[0]*u,-e2[1]*u,-e1[0]*u,e1[1]*u,0,0);
        ctx.fillStyle=`rgba(26,20,5,${Math.min(1,(q.n[2]-.25)*3)})`;ctx.font=`700 ${fs.toFixed(3)}px Georgia,serif`;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillText(lab,0,0);ctx.restore()}
    });
  };
  let evI=0;events.sort((a,b)=>a[0]-b[0]);
  const place=(k,al)=>{ctx.clearRect(0,0,W,H);ctx.globalAlpha=al;ctx.drawImage(tray,cx-tray.cw/2,cy-tray.ch/2,tray.cw,tray.ch);
    list.forEach(o=>{if(k>=o.delay*60)draw(o,k)});ctx.globalAlpha=1};
  const last=Math.max(...list.map(o=>o.settledAt));
  const finish=()=>{if(!dicePending)return;dicePending=null;onDone&&onDone(results)};
  dicePending=()=>{tot.style.visibility='visible';onDone&&onDone(results)};
  if(reduce){place(STEPS-1,1);tot.style.visibility='visible';dicePending=null;onDone&&onDone(results);
    diceT=setTimeout(()=>{cv.style.display='none';box.hidden=true},2600);return}
  const t0=performance.now();let doneAt=0;
  const frame=(now)=>{
    const k=Math.floor((now-t0)/1000*60),al=Math.min(1,(now-t0)/160)*(doneAt?Math.max(0,1-(now-doneAt-1200)/300):1);
    place(Math.min(k,STEPS-1),al);
    let cnt=0;while(evI<events.length&&events[evI][0]<=k){if(cnt++<3)clack(events[evI][1],events[evI][2]);evI++}
    if(k>=last&&!doneAt){doneAt=now;tot.style.visibility='visible';finish()}
    if(doneAt&&now-doneAt>1500){cv.style.display='none';box.hidden=true;return}
    diceRaf=requestAnimationFrame(frame);
  };
  diceRaf=requestAnimationFrame(frame);
}
const FX={
  roll(a){if(a.who===me)return;const s=+((/d(\d+)/i.exec(a.expr||'')||[])[1])||6;diceFx((a.rolls||[]).map(v=>({v,s})),a.total,a.who)},
  move(a){},
  ping(a){const d=document.createElement('div');d.className='ping';d.style.left=a.x+'px';d.style.top=a.y+'px';
    d.innerHTML='<i></i><i></i><i></i><b></b>';$('#map').append(d);setTimeout(()=>d.remove(),3000)},
  ruler(a){showRulerAt(a.x1,a.y1,a.x2,a.y2);clearTimeout(window.__rhide);window.__rhide=setTimeout(hideRuler,3000)},
  cast(a){if(a.caster!==me)diceFx((a.dice||[]).map(d=>({v:d[0],s:d[1]})),a.total,a.caster+' · '+a.spell)}
};

