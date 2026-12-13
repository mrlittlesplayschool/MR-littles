import { $, $$ } from '../core/dom.js';

export default function init() {
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { e.target.classList.add('in'); o.disconnect(); } }, {threshold:.4}).observe($('#lines'));
  $$('#h1 .w').forEach((w,i) => w.style.animationDelay = (.08*i+.15)+'s');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold:.14});
  $$('.rv,.stone').forEach((el,i) => { el.style.transitionDelay = (i%3)*90+'ms'; io.observe(el); });
}
