import { $, $$ } from '../core/dom.js';
import { haptic } from '../core/haptics.js';
import { t } from '../core/i18n.js';

// The open sheet adds one history entry, so the phone's Back button closes it instead of leaving the page.
// Everything behind the sheet is inert while it is open, which keeps keyboard and screen-reader focus inside.
export default function init() {
  const nav = $('#nav'), btn = $('#menuBtn'), sheet = $('#sheet');
  const behind = () => $$('body > *').filter(el => el !== nav && el !== sheet && el.tagName !== 'SCRIPT');
  const isOpen = () => document.body.classList.contains('menu-open');

  function apply(open) {
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', t(open ? 'Close menu' : 'Open menu'));
    document.body.style.overflow = open ? 'hidden' : '';
    nav.classList.remove('hide');
    behind().forEach(el => { el.inert = open; });
    nav.querySelectorAll('.brand').forEach(el => { el.inert = open; });
    if (open) sheet.querySelector('a')?.focus({ preventScroll: true });
  }
  function open() {
    history.pushState({ menu: true }, '');
    apply(true);
  }
  // Closing goes through history.back() so the entry added on open is used up; popstate does the rest
  function close(then) {
    if (!isOpen()) return;
    if (history.state?.menu) {
      addEventListener('popstate', () => then?.(), { once: true });
      history.back();
    } else { apply(false); then?.(); }
  }
  addEventListener('popstate', () => { if (isOpen()) { apply(false); btn.focus({ preventScroll: true }); } });

  btn.addEventListener('click', () => { haptic(10); isOpen() ? close() : open(); });
  $$('#sheet a').forEach(a => a.addEventListener('click', e => {
    const hash = a.getAttribute('href');
    if (!hash.startsWith('#')) return close();
    e.preventDefault();
    // Wait a frame: the browser restores the old scroll position right after popstate
    close(() => requestAnimationFrame(() => {
      document.querySelector(hash)?.scrollIntoView();
      history.replaceState(null, '', hash);
    }));
  }));
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}
