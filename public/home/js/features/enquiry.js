import { $, $$ } from '../core/dom.js';
import { haptic } from '../core/haptics.js';
import { API_URL, WHATSAPP, ENQUIRY_TIMEOUT_MS, PROGRAMS } from '../core/config.js';
import { track } from '../core/analytics.js';

// Saves the enquiry to the school dashboard. If the API fails, the thanks panel hands off to WhatsApp instead.
async function save(body) {
  let reason = 'network';
  try {
    const r = await fetch(`${API_URL}/enquiries/public`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout ? AbortSignal.timeout(ENQUIRY_TIMEOUT_MS) : undefined,
    });
    if (r.ok) return { ok: true };
    reason = `http_${r.status}`;
  } catch (e) {
    if (e.name === 'TimeoutError') reason = 'timeout';
  }
  return { ok: false, reason };
}

export default function init() {
  const form = $('#form'), err = $('#ferr'), send = form.querySelector('button[type=submit]');
  const parentIn = $('#f1'), phoneIn = $('#f2'), sendText = send.firstChild;
  const sendLabel = sendText.nodeValue;
  $$('.pills input').forEach(i => i.addEventListener('change', () => haptic(8)));
  [parentIn, phoneIn].forEach(i => i.addEventListener('input', () => i.removeAttribute('aria-invalid')));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.classList.contains('busy')) return;
    const v = el => el.value.trim();
    const parent = v(parentIn), phone = v(phoneIn), digits = phone.replace(/\D/g, '');
    const badName = !parent, badPhone = digits.length < 10;
    parentIn.toggleAttribute('aria-invalid', badName); phoneIn.toggleAttribute('aria-invalid', badPhone);
    if (badName || badPhone) {
      track('enquiry_invalid', { field: badName ? 'name' : 'phone' });
      err.textContent = 'Please add your name and a 10-digit phone number.';
      haptic([20, 40, 20]);
      (badName ? parentIn : phoneIn).focus();
      return;
    }
    err.textContent = '';
    if (v($('#f-web'))) return;

    const child = v($('#f3')), age = $('#f5').value, message = v($('#f4'));
    const picked = form.querySelector('input[name=p]:checked');
    const label = picked.nextElementSibling.textContent;
    const text = ['Hello MR.Littles! I would like to enquire about admission.', 'Parent: ' + parent, 'Phone: ' + phone,
      child && 'Child: ' + child, age && 'Age: ' + age, 'Program: ' + label, message && 'Message: ' + message].filter(Boolean).join('\n');
    $('#tWa').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

    form.classList.add('busy'); send.disabled = true; sendText.nodeValue = 'Sending... ';
    track('enquiry_submit', { program: PROGRAMS[+picked.value], age: age || 'not_given' });
    const result = await save({ parent_name: parent, phone: digits.slice(-10), child_name: child || null,
      child_age: age || null, program: PROGRAMS[+picked.value], message: message || null });
    form.classList.remove('busy'); send.disabled = false; sendText.nodeValue = sendLabel;
    const saved = result.ok;
    track(saved ? 'enquiry_saved' : 'enquiry_failed', saved ? {} : { reason: result.reason });

    if (saved) {
      $('#tH').textContent = `Thank you, ${parent.split(' ')[0]}! We have your enquiry.`;
      $('#tP').textContent = 'Our team will call you soon to fix a school visit. Want a faster reply? Message us on WhatsApp too.';
      $$('#form input:not([type=radio]), #form textarea, #form select').forEach(x => { x.value = ''; });
      $('#tAgain').textContent = 'Send another enquiry';
    } else {
      $('#tH').textContent = 'Thank you!';
      $('#tP').textContent = 'One last step. Send your enquiry to us on WhatsApp, and we call you back.';
      $('#tAgain').textContent = 'Go back and edit';
    }
    haptic([10, 50, 20]);
    form.classList.add('sent');
    form.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });

  // The thanks panel covers the form: this brings it back to fix a typo or enquire for a second child
  $('#tAgain').addEventListener('click', () => {
    haptic(8);
    form.classList.remove('sent');
    parentIn.focus({ preventScroll: true });
  });
}
