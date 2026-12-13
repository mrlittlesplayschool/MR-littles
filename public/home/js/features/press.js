import { haptic } from '../core/haptics.js';

export default function init() {
  addEventListener('pointerdown', e => { const t = e.target.closest('.btn,.qs button,.prompts button,.pills span,.seg button,.cline,.dock a,.dock .plus,.menu-btn,.sheet a.big,.g-steps button'); if (t) { t.classList.add('press'); const up = () => { t.classList.remove('press'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); } }, {passive:true});
  addEventListener('click', e => { if (e.target.closest('a.btn,.dock a,.cline,.sheet a.big,.fc .links a')) haptic(6); });
}
