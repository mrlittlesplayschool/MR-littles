import { $, $$, RM } from '../core/dom.js';
import { haptic } from '../core/haptics.js';

export default function init() {
  const A = [
    'Children from 1.5 to 6 years. Little Explorer is for 1.5 to 2.5 years, Little Junior for 2.5 to 4 years and Little Senior for 4 to 6 years.',
    'Playschool runs from 9:00 am to 12:30 pm. Daycare continues from 12:30 pm to 5:00 pm, Monday to Friday.',
    'Classes for the January to April 2027 term start on 6 January 2027. Admissions are open now.',
    'We share the fee details personally when you enquire or visit the school.',
    '3 sets of uniforms, a school bag, an ID card and learning materials.',
    'Our classrooms and play areas are CCTV-monitored and childproofed, and our teachers are trained in early childhood education.'
  ];
  const log = $('#log'); let busy = false;
  $$('#qs button').forEach(b => b.addEventListener('click', () => {
    if (busy) return; busy = true; haptic(8); b.classList.add('used');
    log.insertAdjacentHTML('beforeend', `<div class="msg me">${b.textContent}</div>`);
    const ty = document.createElement('div'); ty.className = 'msg them typing'; ty.innerHTML = '<i></i><i></i><i></i>';
    setTimeout(() => { log.append(ty); log.scrollTop = log.scrollHeight; }, 250);
    setTimeout(() => { ty.remove(); haptic(6); log.insertAdjacentHTML('beforeend', `<div class="msg them">${A[b.dataset.q]}</div>`); log.scrollTop = log.scrollHeight; busy = false; }, RM ? 300 : 1100);
    log.scrollTop = log.scrollHeight;
  }));
}
