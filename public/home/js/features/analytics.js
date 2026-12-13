import { track } from '../core/analytics.js';

// Every way a parent can reach the school, tagged with where on the page they tapped it.
const where = el => (el.closest('footer') ? 'footer' : el.closest('#nav,#sheet,#dockB,section')?.id) || 'page';

export default function init() {
  addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    if (href === '#enquire') track('visit_cta_tap', { where: where(a) });
    else if (href.startsWith('tel:')) track('call_tap', { where: where(a) });
    else if (href.includes('wa.me')) track('whatsapp_tap', { where: where(a), after_enquiry: a.id === 'tWa' });
  });
}
