export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;

// 0 at the top of a pinned section, 1 when its sticky stage is about to leave
export const pinP = el => {
  const r = el.getBoundingClientRect(), span = r.height - innerHeight;
  return Math.min(1, Math.max(0, -r.top / span));
};

// One scroll listener and one frame for every scroll-driven feature
const subs = new Set();
let queued = false;
const flush = () => { queued = false; subs.forEach(fn => fn()); };
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(flush); } }, { passive: true });
export const onScroll = fn => subs.add(fn);
