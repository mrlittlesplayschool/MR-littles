import { $$ } from './dom.js';
import { haptic } from './haptics.js';
import { TA, RULES } from '../i18n/ta.js';

// Translates visible text nodes in place, and keeps translating the text that scenes swap in later.
const tr = t => {
  const k = t.trim().replace(/\s+/g, ' ');
  if (k in TA) return TA[k];
  for (const [re, out] of RULES) if (re.test(k)) return k.replace(re, out);
  return null;
};
const orig = new Map();
const EN = Object.fromEntries(Object.entries(TA).map(([en, ta]) => [ta, en]));
const ATTRS = ['aria-label', 'alt'];
let on = false;
const skip = n => { const p = n.parentElement; return !p || p.closest('script,style,svg,.seg'); };

function swap(n) {
  if (skip(n)) return;
  const v = n.nodeValue;
  if (!v.trim()) return;
  const t = n.parentElement.getAttribute('data-ta') || tr(v);
  if (t === null) return;
  const lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0];
  n.nodeValue = lead + t + trail;
  orig.set(n, [v, n.nodeValue]);
}
function walk(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), a = [];
  let n; while ((n = w.nextNode())) a.push(n);
  a.forEach(swap);
}
const mo = new MutationObserver(ms => {
  if (!on) return;
  mo.disconnect();
  ms.forEach(m => m.type === 'characterData' ? swap(m.target) : m.addedNodes.forEach(x => x.nodeType === 3 ? swap(x) : x.nodeType === 1 && walk(x)));
  watch();
});
const watch = () => mo.observe(document.body, { subtree: true, childList: true, characterData: true });

// Screen-reader labels and image descriptions follow the language too
function swapAttrs(v) {
  const dict = v ? TA : EN;
  ATTRS.forEach(a => $$(`[${a}]`).forEach(el => {
    const next = dict[el.getAttribute(a).trim()];
    if (next) el.setAttribute(a, next);
  }));
}

// For labels that code sets after the switch, such as the menu button
export const t = en => (on && TA[en]) || en;

function set(v) {
  on = v;
  document.documentElement.lang = v ? 'ta' : 'en';
  $$('.seg button').forEach(b => b.setAttribute('aria-pressed', String((b.lang === 'ta') === v)));
  mo.disconnect();
  swapAttrs(v);
  if (v) { walk(document.body); watch(); }
  else { orig.forEach(([en, ta], n) => { if (n.nodeValue === ta) n.nodeValue = en; }); orig.clear(); }
  try { localStorage.setItem('mrl-lang', v ? 'ta' : 'en'); } catch {}
}

export default function init() {
  $$('.seg').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || (b.lang === 'ta') === on) return;
    haptic(8); set(b.lang === 'ta');
  }));
  try { if (localStorage.getItem('mrl-lang') === 'ta') set(true); } catch {}
}
