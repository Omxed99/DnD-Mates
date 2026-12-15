/* ---------- Kości ---------- */
function rollDice(expr){
  const m=/^\s*(\d*)d(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(expr);
  if(!m||+m[1]>50||+m[2]<2)return null;
  const n=+m[1]||1,rolls=Array.from({length:n},()=>1+Math.floor(Math.random()*+m[2]));
  const mod=m[3]?parseInt(m[3].replace(/\s/g,'')):0;
  return{rolls,total:rolls.reduce((a,b)=>a+b,0)+mod};
}
function roll(expr){
  const m=/^\s*(\d*)d(\d+)\s*([+-]\s*\d+)?\s*$/i.exec(expr);
  if(!m||+m[1]>50||+m[2]<2)return say(tr('badRoll'),'sys');
  const n=+m[1]||1,s=+m[2],mod=m[3]?parseInt(m[3].replace(/\s/g,'')):0;
  diceFx(Array.from({length:n},()=>({s})),vals=>vals.reduce((a,b)=>a+b,0)+mod,me,
    vals=>send({k:'roll',who:me,expr:expr.trim(),rolls:vals,total:vals.reduce((a,b)=>a+b,0)+mod}));
}
['d4','d6','d8','d10','d12','d20','d100'].forEach(d=>{const b=document.createElement('button');b.textContent=d;b.onclick=()=>roll('1'+d);$('#dice').append(b)});
$('#bRoll').onclick=()=>{roll($('#expr').value||'1d20')};
$('#expr').onkeydown=e=>{if(e.key==='Enter')$('#bRoll').click()};
let sendChat=()=>{const v=$('#chat').value.trim();if(v){send({k:'chat',who:me,text:v});$('#chat').value=''}};
$('#bChat').onclick=sendChat;$('#chat').onkeydown=e=>{if(e.key==='Enter')sendChat()};

