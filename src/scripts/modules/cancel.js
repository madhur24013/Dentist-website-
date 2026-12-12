// Patient self-cancel (PHP hosting): reference + mobile number → api/cancel.php.
import { qs, layoutChanged } from '../util.js';

export function initCancel() {
  const root = qs('[data-cancel]');
  if (!root) return;
  const form = qs('[data-cancel-form]', root);
  const apiMeta = document.querySelector('meta[name="booking-api"]');
  const api = apiMeta ? apiMeta.content : 'api/';
  const ref = qs('#cx-ref', form);
  const phone = qs('#cx-phone', form);
  const err = qs('[data-cancel-error]', form);
  const status = qs('[data-cancel-status]', form);
  const btn = qs('button[type="submit"]', form);
  const pre = new URLSearchParams(location.search).get('ref');
  if (pre && /^[A-Za-z0-9-]{6,12}$/.test(pre)) ref.value = pre.toUpperCase();

  const fieldErr = (input, msg) => {
    const el = document.getElementById(input.getAttribute('aria-describedby').split(' ')[0]);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    el.textContent = msg; el.hidden = !msg;
  };
  const normRef = (v) => { const r = v.toUpperCase().replace(/\s+/g, ''); return /^[A-Z0-9]{6}$/.test(r) ? `MDC-${r}` : r; };
  const normPhone = (v) => {
    let d = v.replace(/\D/g, '');
    if (d.length === 14 && d.startsWith('0091')) d = d.slice(4);
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d;
  };
  [ref, phone].forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') fieldErr(i, ''); err.hidden = true; }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    const r = normRef(ref.value);
    const p = normPhone(phone.value);
    const refOk = /^MDC-[A-Z0-9]{6}$/.test(r);
    const phoneOk = /^[6-9]\d{9}$/.test(p);
    fieldErr(ref, refOk ? '' : 'Enter the reference, for example MDC-7UM8N5.');
    fieldErr(phone, phoneOk ? '' : 'Enter the 10 digit mobile number you booked with.');
    if (!refOk) { ref.focus(); return; }
    if (!phoneOk) { phone.focus(); return; }
    btn.disabled = true;
    status.textContent = 'Checking your booking…';
    try {
      const res = await fetch(`${api}cancel.php`, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ref: r, phone: p })
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.ok) {
        const when = new Date(`${j.date}T12:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
        const [hh, mm] = j.time.split(':').map(Number);
        const t = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
        qs('[data-cancel-text]', root).textContent = j.already
          ? `Booking ${r} for ${when} at ${t} was already cancelled. Nothing else to do.`
          : `Booking ${r} for ${when} at ${t} is cancelled and the clinic has been told. The time is free for someone else.`;
        form.hidden = true;
        const done = qs('[data-cancel-done]', root);
        done.hidden = false;
        done.focus();
      } else {
        err.textContent = res.status === 429 ? 'Too many attempts from this connection. Please wait a while or call the clinic.' : (j.message || 'Something went wrong. Please call the clinic.');
        err.hidden = false;
      }
    } catch {
      err.textContent = 'The clinic could not be reached. Check your connection, or call the clinic.';
      err.hidden = false;
    } finally {
      btn.disabled = false;
      status.textContent = '';
      layoutChanged();
    }
  });
}
