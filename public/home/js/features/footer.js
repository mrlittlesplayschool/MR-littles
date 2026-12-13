import { $, $$ } from '../core/dom.js';
import { haptic } from '../core/haptics.js';

export default function init() {
  $$('.peek img').forEach(im => im.addEventListener('click', () => haptic(12)||im.animate([{transform:'translateY(-64%)'},{transform:'translateY(-95%) rotate(-8deg)'},{transform:'translateY(-64%)'}],{duration:600,easing:'cubic-bezier(.34,1.56,.64,1)'})));
}
