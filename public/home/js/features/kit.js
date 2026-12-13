import { $ } from '../core/dom.js';
import { haptic } from '../core/haptics.js';

export default function init() {
  const kit = $('#kit'), bag = $('#bag');
  const openBag = () => { haptic(16); kit.classList.toggle('open'); };
  bag.addEventListener('click', openBag); bag.addEventListener('keydown', e => { if (e.key==='Enter'||e.key===' ') { e.preventDefault(); openBag(); } });
  new IntersectionObserver((es,o) => es.forEach(e => { if (e.isIntersecting) { setTimeout(() => kit.classList.add('open'), 700); o.disconnect(); } }), {threshold:.5}).observe($('.bagzone'));
}
