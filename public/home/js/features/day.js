import { $, $$, onScroll } from '../core/dom.js';

export default function init() {
  const STOPS = [
    {t:'9:00',a:'am',h:'Playschool begins',p:"Welcome circle, rhymes and the day's play-based learning.",sky:[255,230,214]},
    {t:'12:30',a:'pm',h:'School ends, daycare begins',p:'Freshen up and quiet rest time.',sky:[219,232,255]},
    {t:'Afternoon',a:'',h:'Play and activities',p:'Stories, art, music and free play in small groups.',sky:[232,225,255]},
    {t:'5:00',a:'pm',h:'Home time',p:'Pick-up from extended care.',sky:[255,214,200]}
  ];
  const day = $('#day'), pin = $('#day .pin'), sun = $('#sun'), mom = $('#moment');
  let stop = 0;
  function dayTick(){
    const r = day.getBoundingClientRect(), span = r.height - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / span));
    const W = pin.clientWidth, H = pin.clientHeight;
    const x = .06*W + p*.88*W, y = H*.86 - Math.sin(p*Math.PI)*H*.66;
    sun.style.transform = `translate(${x-60}px,${y-60}px)`;
    const f = p*3, i = Math.min(2, Math.floor(f)), t = f - i, A = STOPS[i].sky, B = STOPS[i+1].sky;
    pin.style.setProperty('--sky', `rgb(${A.map((v,j)=>Math.round(v+(B[j]-v)*t)).join(',')})`);
    const s = Math.min(3, Math.round(p*3));
    if (s !== stop) {
      stop = s; const d = STOPS[s]; mom.classList.add('out');
      setTimeout(() => { $('#clock').firstChild.textContent = d.t; $('#ampm').textContent = d.a; mom.innerHTML = `<h3>${d.h}</h3><p>${d.p}</p>`; mom.classList.remove('out'); }, 180);
      $$('#dots i').forEach((e,j) => e.classList.toggle('on', j===s));
      $('#sp1').classList.toggle('on', s===0); $('#sp2').classList.toggle('on', s>0);
    }
  }
  onScroll(dayTick); addEventListener('resize', dayTick); dayTick();
}
