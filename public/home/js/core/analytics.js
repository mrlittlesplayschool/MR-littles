import { ANALYTICS_ID } from './config.js';

// Events go to window.dataLayer, and to Google Analytics 4 when ANALYTICS_ID is set in config.js.
// With no ID, nothing leaves the page.
window.dataLayer = window.dataLayer || [];
if (ANALYTICS_ID) {
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ANALYTICS_ID, { anonymize_ip: true });
  const s = document.createElement('script');
  s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${ANALYTICS_ID}`;
  document.head.append(s);
}

export function track(name, props = {}) {
  if (window.gtag) window.gtag('event', name, props);
  else window.dataLayer.push({ event: name, ...props });
}
