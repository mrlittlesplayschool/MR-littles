import { $, $$ } from '../core/dom.js';
import { haptic } from '../core/haptics.js';

export default function init() {
  const pad = $('#pad'), g = pad.getContext('2d'); let col = '#1f6fe0', down = false, last = null, ink = 0, cheered = false;
  function pt(e){ const r = pad.getBoundingClientRect(); return {x:(e.clientX-r.left)*pad.width/r.width, y:(e.clientY-r.top)*pad.height/r.height}; }
  function seg(a,b){
    const d = Math.hypot(b.x-a.x,b.y-a.y), n = Math.max(1, d/2);
    g.fillStyle = col;
    for (let i=0;i<n;i++){ const x=a.x+(b.x-a.x)*i/n, y=a.y+(b.y-a.y)*i/n;
      for (let k=0;k<6;k++){ g.globalAlpha=.25+Math.random()*.5; const ox=(Math.random()-.5)*16, oy=(Math.random()-.5)*16; g.fillRect(x+ox,y+oy,2.4,2.4); } }
    g.globalAlpha = 1; ink += d;
    if (!cheered && ink > 2500) { cheered = true; haptic([12,60,12,60,24]); $('#cheer').classList.add('on'); setTimeout(() => $('#cheer').classList.remove('on'), 1800); }
  }
  pad.addEventListener('pointerdown', e => { down = true; last = pt(e); pad.setPointerCapture(e.pointerId); $('#ghost').style.opacity = 0; });
  pad.addEventListener('pointermove', e => { if (!down) return; const p = pt(e); seg(last,p); last = p; });
  addEventListener('pointerup', () => down = false);
  $$('.tool').forEach(t => t.addEventListener('click', () => { haptic(8); $$('.tool').forEach(x => x.classList.remove('on')); t.classList.add('on'); col = t.dataset.c; }));
  function guide(kind){
    g.clearRect(0,0,pad.width,pad.height); ink = 0; cheered = false; $('#ghost').style.opacity = 0;
    g.save(); g.setLineDash([4,18]); g.lineCap='round'; g.lineWidth=8; g.strokeStyle='rgba(20,26,58,.22)'; g.beginPath();
    if (kind==='sun'){ g.arc(600,450,150,0,Math.PI*2); for(let i=0;i<10;i++){const a=i*Math.PI/5; g.moveTo(600+Math.cos(a)*200,450+Math.sin(a)*200); g.lineTo(600+Math.cos(a)*270,450+Math.sin(a)*270);} }
    if (kind==='A'){ g.moveTo(420,740); g.lineTo(600,160); g.lineTo(780,740); g.moveTo(490,520); g.lineTo(710,520); }
    if (kind==='house'){ g.moveTo(380,420); g.lineTo(600,220); g.lineTo(820,420); g.rect(420,420,360,300); g.rect(560,560,80,160); }
    g.stroke(); g.restore();
    if (kind==='free') $('#ghost').style.opacity = 1;
  }
  $$('#prompts button').forEach(b => b.addEventListener('click', () => { haptic(8); guide(b.dataset.p); }));
  $('#clear').addEventListener('click', () => guide('free'));
}
