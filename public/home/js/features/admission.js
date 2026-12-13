import { $, $$, onScroll, pinP } from '../core/dom.js';
import { haptic } from '../core/haptics.js';

export default function init() {
  const walk = $('#admission'), wPin = walk.querySelector('.pin'), walker = $('#walker'), wStops = $$('.wstop');
  const WS = [
    {c:'var(--blue)',h:'Enquire',p:'Fill the short form, call us or message us on WhatsApp.'},
    {c:'var(--red)',h:'Visit and meet us',p:'We call you back to fix a visit. See the classrooms and meet the teachers.'},
    {c:'var(--green)',h:'Join the crew',p:"We finish the admission with you. Your child's kit is ready for day one."}
  ];
  let wi = -1, wStill = 0;
  function walkTick(){
    const p = pinP(walk), x = 6 + p * 80;
    walker.style.left = x + '%'; wPin.style.setProperty('--wx', (x + 2) + '%');
    wPin.style.setProperty('--walking', 'running'); clearTimeout(wStill); wStill = setTimeout(() => wPin.style.setProperty('--walking', 'paused'), 140);
    const reached = [18,50,82].map(sx => x >= sx - 2);
    wStops.forEach((s,j) => { if (reached[j] && !s.classList.contains('on')) haptic(12); s.classList.toggle('on', reached[j]); });
    const i = reached[2] ? 2 : reached[1] ? 1 : 0;
    $('#wDone').classList.toggle('on', p > .97);
    if (i !== wi) { wi = i; const d = WS[i], c = $('#wCard'); c.classList.add('out');
      setTimeout(() => { $('#wNum').textContent = i + 1; $('#wNum').style.setProperty('--wc', d.c); $('#wH').textContent = d.h; $('#wP').textContent = d.p; c.classList.remove('out'); }, 160); }
  }
  $('#wNum').style.setProperty('--wc', 'var(--blue)');
  onScroll(walkTick); walkTick();
}
