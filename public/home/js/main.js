import i18n from './core/i18n.js';
import press from './features/press.js';
import nav from './features/nav.js';
import menu from './features/menu.js';
import reveal from './features/reveal.js';
import programs from './features/programs.js';
import day from './features/day.js';
import doodle from './features/doodle.js';
import kit from './features/kit.js';
import admission from './features/admission.js';
import faq from './features/faq.js';
import enquiry from './features/enquiry.js';
import footer from './features/footer.js';
import countdown from './features/countdown.js';
import analytics from './features/analytics.js';

// Each feature boots on its own, so one broken section never takes the rest of the page down.
// i18n runs last: a Tamil reader's saved choice then translates the text the scenes wrote first.
const features = { analytics, press, nav, menu, reveal, countdown, programs, day, doodle, kit, admission, faq, enquiry, footer, i18n };
for (const [name, init] of Object.entries(features)) {
  try { init(); } catch (e) { console.error(`[home] ${name} failed to start`, e); }
}
