import { $$ } from '../core/dom.js';
import { CLASSES_START } from '../core/config.js';

// Fills every [data-countdown] span with "· N days to go" until the first day of class, then hides it.
export default function init() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.round((CLASSES_START - today) / 864e5);
  $$('[data-countdown]').forEach(el => {
    el.hidden = days <= 0;
    if (days > 0) el.textContent = days === 1 ? ' · 1 day to go' : ` · ${days} days to go`;
  });
}
