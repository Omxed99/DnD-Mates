/* ---------- Linijka: pomiar odległości (1 kratka = 5 ft) ---------- */
function rulerEls(){
  let svg=$('#map').querySelector('#rsvg');
  if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='rsvg';
    svg.style.cssText='position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:7';
    const line=document.createElementNS(svg.namespaceURI,'line');
    line.setAttribute('stroke','#f2c14e');line.setAttribute('stroke-width','3');line.setAttribute('stroke-dasharray','6 4');
    svg.append(line);$('#map').append(svg);
  }
  let lbl=$('#map').querySelector('#rlbl');
  if(!lbl){lbl=document.createElement('div');lbl.id='rlbl';lbl.className='rulerlbl';$('#map').append(lbl)}
  return{svg,line:svg.querySelector('line'),lbl};
}
function hideRuler(){const svg=$('#map').querySelector('#rsvg'),lbl=$('#map').querySelector('#rlbl');if(svg)svg.style.display='none';if(lbl)lbl.style.display='none'}

