// Android has navigator.vibrate. iOS 18+ has none, but Safari ticks when a tap toggles a switch checkbox.
const lbl = document.createElement('label'), inp = document.createElement('input');
inp.type = 'checkbox'; inp.setAttribute('switch', ''); lbl.append(inp);
lbl.style.cssText = 'position:fixed;left:-99px;width:1px;height:1px;opacity:0;pointer-events:none';
lbl.setAttribute('aria-hidden', 'true');
document.body.append(lbl);

// Chrome refuses vibrate before the first tap and logs an error, so scroll scenes stay quiet until then
export const haptic = (ms = 8) => {
  try {
    if (!navigator.vibrate) lbl.click();
    else if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(ms);
  } catch {}
};
