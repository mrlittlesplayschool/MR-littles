import { $, $$, onScroll } from '../core/dom.js';
import { haptic } from '../core/haptics.js';

// Glass nav after scroll, hidden on scroll down. The phone pill shows between the hero and the form.
export default function init() {
  const nav = $('#nav'), hero = $('#top'), dock = $('#dockB'), plus = dock.querySelector('.plus');
  let lastY = scrollY, formSeen = false;

  const closeFan = () => {
    if (!dock.classList.contains('open')) return;
    dock.classList.remove('open'); plus.setAttribute('aria-expanded', 'false');
  };
  function tick() {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 30);
    if (!document.body.classList.contains('menu-open')) nav.classList.toggle('hide', y > lastY + 4 && y > 400);
    if (y < lastY - 4) nav.classList.remove('hide');
    const show = y > hero.offsetHeight * .6 && !formSeen && y + innerHeight < document.body.scrollHeight - 300;
    dock.classList.toggle('on', show);
    if (!show || Math.abs(y - lastY) > 2) closeFan();
    dock.style.setProperty('--sp', (y / (document.documentElement.scrollHeight - innerHeight)).toFixed(3));
    lastY = y;
  }
  plus.addEventListener('click', () => {
    haptic(10);
    plus.setAttribute('aria-expanded', String(dock.classList.toggle('open')));
  });
  addEventListener('pointerdown', e => { if (!dock.contains(e.target)) closeFan(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && dock.classList.contains('open')) { closeFan(); plus.focus(); }
  });
  new IntersectionObserver(([e]) => { formSeen = e.isIntersecting; tick(); }, { threshold: .2 }).observe($('#form'));
  onScroll(tick); tick();

  const links = $$('#navlinks a');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['programs', 'day', 'doodle', 'trust', 'faq'].forEach(id => io.observe(document.getElementById(id)));
}
