import { $, $$, RM, onScroll, pinP } from '../core/dom.js';
import { haptic } from '../core/haptics.js';

export default function init() {
  const P = [
    {k:'blue',img:'benny',fr:'Mr. Benny',age:'1.5 to 2.5 years',name:'Little Explorer',hl:'First steps into school life',t:'A warm, gentle start. Sensory play, rhymes and lots of care help little ones feel safe and settled in a new place.',f:['Sensory play','Rhymes and songs','Motor skills','Social play']},
    {k:'red',img:'ruddy',fr:'Mr. Ruddy',age:'2.5 to 4 years',name:'Little Junior',hl:'Words, colours and big imaginations',t:'Children build confidence through language, creative arts and pretend play, and start to explore numbers.',f:['Language','Art and craft','Early numbers','Play time']},
    {k:'green',img:'greenz',fr:'Mr. Greenz',age:'4 to 6 years',name:'Little Senior',hl:'Ready for big school',t:'Kindergarten preparation with reading and writing readiness, problem solving and independence.',f:['Literacy','Critical thinking','Leadership','Projects']},
    {k:'yellow',img:'sunny',fr:'Sunny',age:'1.5 to 6 years',name:'Daycare',hl:'Stay and play till 5',t:'After playschool at 12:30 pm, children stay on for rest, play and calm activities until 5:00 pm, Monday to Friday.',f:['Till 5 pm','Rest time','Activities','Mon to Fri']}
  ];
  const GC = {blue:'#1f6fe0',red:'#e0262b',green:'#2a9d2a',yellow:'#9c7200'};
  const GBG = [[238,244,255],[255,240,238],[237,249,232],[255,248,222]];
  const GP = {blue:'var(--blue-p)',red:'var(--red-p)',green:'var(--green-p)',yellow:'var(--yellow-p)'};
  const grow = $('#programs'), gPin = grow.querySelector('.pin'), gKid = $('#gKid'), gCard = $('#gCard'), gSteps = $$('#gSteps button');
  let gi = -1;
  function gShow(i){
    if (i === gi) return; const first = gi === -1; gi = i; const d = P[i];
    if (!first) haptic(10);
    gPin.style.setProperty('--gc', GC[d.k]); gPin.style.setProperty('--gp', GP[d.k]);
    gSteps.forEach((b,j) => b.classList.toggle('on', j === i));
    gCard.classList.add('out');
    setTimeout(() => {
      $('#gRange').textContent = d.age; $('#gName').textContent = d.name; $('#gHl').textContent = d.hl; $('#gTxt').textContent = d.t;
      $('#gChips').innerHTML = d.f.map(x => `<span>${x}</span>`).join(''); gCard.classList.remove('out');
    }, first ? 0 : 160);
    gKid.src = `../public/site/${d.img}.webp`; gKid.alt = `${d.fr}, the crayon friend for ${d.name}`;
    gKid.classList.remove('pop'); void gKid.offsetWidth; gKid.classList.add('pop');
    $('#gTag').textContent = i === 3 ? 'Stay and play till 5!' : `Hi! I'm ${d.fr}`;
  }
  function growTick(){
    const p = pinP(grow), a = Math.min(1, p / .75);
    const i = p < .75 ? Math.min(2, Math.floor(p / .25)) : 3;
    const f = Math.min(2.999, p * 4), k = Math.floor(f), t = f - k, A = GBG[k], B = GBG[k + 1];
    gPin.style.setProperty('--gbg', `rgb(${A.map((v,j) => Math.round(v + (B[j] - v) * t)).join(',')})`);
    const age = Math.round((1.5 + a * 4.5) * 2) / 2;
    $('#gAge').textContent = i === 3 ? '9–5' : String(age).replace('.5', '½');
    $('#gUnit').textContent = i === 3 ? 'school, then daycare' : 'years old';
    $('#gFill').style.setProperty('--rf', (i === 3 ? 100 : 4 + a * 92) + '%');
    gKid.style.setProperty('--ks', (.78 + a * .22).toFixed(3));
    gSteps.forEach((b,j) => b.style.setProperty('--f', Math.min(1, Math.max(0, (p - j * .25) / .25)).toFixed(3)));
    gShow(i);
  }
  gSteps.forEach((b,j) => b.addEventListener('click', () => { haptic(8); const span = grow.offsetHeight - innerHeight; scrollTo({top: grow.offsetTop + span * (j * .25 + .12), behavior: RM ? 'auto' : 'smooth'}); }));
  onScroll(growTick); addEventListener('resize', growTick); growTick();
}
