/* ================= v14: porządek w HUD — rzadziej używane opcje pod „Więcej” ================= */
const HUD_MORE=['#hudOwner','#hudLight','#hudImg','#hudSum','#hudHide','#hudNote'];
let hudMoreOpen=false;
const _hx19=hudExtra;
hudExtra=function(){_hx19();try{const h=$('#hud');let d=$('#hudMore');if(!d){d=document.createElement('details');d.id='hudMore';d.innerHTML=`<summary></summary><div class="hmBody"></div>`;d.ontoggle=()=>hudMoreOpen=d.open;h.insertBefore(d,$('#hudEdit'))}
  d.open=hudMoreOpen;d.querySelector('summary').textContent='⋯ '+tr('hudMore');const body=d.querySelector('.hmBody');
  HUD_MORE.forEach(s=>{const e=h.querySelector(s);if(e&&e.parentNode!==body)body.append(e)});
  d.hidden=![...body.children].some(e=>!e.hidden)}catch(e){console.error(e)}};
addI18n({hudMore:'More'},{hudMore:'Więcej'});
