// Appointment booking: reason → day and time → details → review → request.
//
// Static hosting: the request is handed to WhatsApp with every detail filled in. On
// Netlify a copy is also saved with Netlify Forms, so the clinic gets it even if the
// patient never presses send in WhatsApp.
// PHP hosting (api/ present): live availability that respects holidays, blocked times
// and other bookings, double booking protection, a reference number, an email to the
// clinic and an optional confirmation email to the patient, who can also cancel online.
// If the server cannot be reached the widget falls back to WhatsApp automatically.

import { qs, qsa, h, svgIcon, storage, layoutChanged, scrollToEl, reducedMotion } from '../util.js';
import { nashikNow } from './core.js';
import { CLINIC, SCHEDULE } from '../clinic.generated.js';

// Clinic facts and the booking schedule come from src/data/site.mjs (written by build.mjs).
const OPEN_DAYS = SCHEDULE.days;
const SESSIONS = SCHEDULE.sessions; // minutes from midnight, IST
const STEP = SCHEDULE.step;
const LEAD = SCHEDULE.lead;
const DAYS_AHEAD = SCHEDULE.daysAhead;
const HOLIDAYS = new Set(SCHEDULE.closed || []);
const DRAFT_KEY = 'mdc-booking-draft';

const pad = (n) => String(n).padStart(2, '0');
const toTime = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const toMinutes = (t) => { const [hh, mm] = t.split(':').map(Number); return hh * 60 + mm; };
const label12 = (t) => { const m = toMinutes(t); const hh = Math.floor(m / 60); return `${((hh + 11) % 12) + 1}:${pad(m % 60)} ${hh < 12 ? 'AM' : 'PM'}`; };
const nicePhone = (p) => `+91 ${p.slice(0, 5)} ${p.slice(5)}`;
const durationFor = (reason) => Number(SCHEDULE.durations?.[reason]) || STEP;
function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return { iso: `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`, day: dt.getUTCDay(), date: dt };
}
const fmtDay = (iso, opts) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', ...opts });
const longDate = (iso) => fmtDay(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// Start times on the grid that leave room for the whole visit before the session ends.
export function slotsFor(iso, now = nashikNow(), dur = STEP) {
  const out = [];
  SESSIONS.forEach(([s, e], k) => {
    for (let t = s; t + dur <= e; t += STEP) {
      out.push({ time: toTime(t), session: k === 0 ? 'morning' : 'evening', past: iso === now.date && t < now.minutes + LEAD });
    }
  });
  return out;
}

export function initBooking() {
  qsa('[data-booking]').forEach(setup);
}

function setup(root) {
  const form = qs('[data-booking-form]', root);
  const steps = qsa('.bk__step', root);
  const progress = qsa('[data-progress]', root);
  const backBtn = qs('[data-back]', root);
  const nextBtn = qs('[data-next]', root);
  const status = qs('[data-status]', root);
  const datesEl = qs('[data-dates]', root);
  const slotsEl = qs('[data-slots]', root);
  const reviewEl = qs('[data-review]', root);
  const done = qs('[data-done]', root);
  const apiMeta = document.querySelector('meta[name="booking-api"]');
  const api = apiMeta ? apiMeta.content : '';
  const record = document.querySelector('meta[name="booking-record"]')?.content || '';
  let serverOk = Boolean(api) && location.protocol.startsWith('http');
  const openedAt = Date.now();
  const cache = new Map();
  const dayCache = new Map();
  let step = 1;
  const F = (n) => form.querySelector(`[name="${n}"]`);
  const fName = F('name'), fPhone = F('phone'), fEmail = F('email'), fNotes = F('notes'), fConsent = F('consent'), fWebsite = F('website');
  const patientValue = () => form.querySelector('input[name="patient"]:checked')?.value || 'Myself';
  const reasonLabel = (v) => qs(`input[name="reason"][value="${CSS.escape(v)}"]`, form)?.closest('.bk-reason')?.textContent.trim() || v;

  // The email field only makes sense when the clinic's server can send email.
  qsa('[data-server-only]', root).forEach((el) => { el.hidden = !serverOk; });

  // ----- state -----
  const state = { reason: '', date: '', time: '', name: '', phone: '', email: '', patient: 'Myself', notes: '' };
  const draft = storage.get(DRAFT_KEY);
  const params = new URLSearchParams(location.search);
  const pre = params.get('t') || root.dataset.preselect || '';
  if (draft) Object.assign(state, draft);
  if (pre && qs(`input[name="reason"][value="${CSS.escape(pre)}"]`, form)) state.reason = pre;
  const save = () => storage.set(DRAFT_KEY, state);

  // restore fields
  if (state.reason) { const r = qs(`input[name="reason"][value="${CSS.escape(state.reason)}"]`, form); if (r) r.checked = true; }
  fName.value = state.name || '';
  fPhone.value = state.phone || '';
  if (fEmail) fEmail.value = state.email || '';
  fNotes.value = state.notes || '';
  qsa('input[name="patient"]', form).forEach((r) => { r.checked = r.value === state.patient; });
  updateCount();

  // ----- dates -----
  let days = [];
  function buildDays(server = null) {
    const now = nashikNow();
    const dur = durationFor(state.reason);
    days = [];
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const d = addDays(now.date, i);
      const s = server?.get(d.iso);
      const closed = !OPEN_DAYS.includes(d.day) || HOLIDAYS.has(d.iso) || (s ? !s.open : false);
      const anyLeft = s ? s.free > 0 : slotsFor(d.iso, now, dur).some((x) => !x.past);
      days.push({ ...d, open: !closed && anyLeft, closed, full: !closed && !anyLeft, i });
    }
    if (state.date && !days.find((d) => d.iso === state.date && d.open)) { state.date = ''; state.time = ''; }
  }
  buildDays();

  // Ask the server which days are closed or full (holidays, blocked days, other bookings).
  async function fetchDays() {
    if (!serverOk) return null;
    const key = state.reason;
    const hit = dayCache.get(key);
    if (hit && Date.now() - hit.at < 60000) return hit.data;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 6000);
    try {
      const r = await fetch(`${api}days.php?reason=${encodeURIComponent(key)}`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', signal: ctrl.signal });
      const ct = r.headers.get('content-type') || '';
      if (!r.ok || !ct.includes('application/json')) throw new Error('bad response');
      const j = await r.json();
      if (!j.ok || !Array.isArray(j.days)) throw new Error('bad data');
      const data = new Map(j.days.map((d) => [d.date, d]));
      dayCache.set(key, { at: Date.now(), data });
      return data;
    } catch {
      return null;
    } finally { clearTimeout(to); }
  }

  function renderDates() {
    datesEl.replaceChildren(...days.map((d) => {
      const top = d.i === 0 ? 'Today' : d.i === 1 ? 'Tomorrow' : fmtDay(d.iso, { weekday: 'short' });
      const sub = d.closed ? 'Closed' : d.full ? 'Full' : fmtDay(d.iso, { month: 'short' });
      return h('button', {
        type: 'button', class: 'bk-day', role: 'radio', 'data-date': d.iso,
        'aria-checked': String(state.date === d.iso), tabindex: state.date === d.iso || (!state.date && d === days.find((x) => x.open)) ? '0' : '-1',
        disabled: !d.open, 'aria-label': `${longDate(d.iso)}${d.closed ? ', clinic closed' : d.full ? ', no times left' : ''}`
      }, top, h('b', { text: fmtDay(d.iso, { day: 'numeric' }) }), h('small', { text: sub }));
    }));
  }
  function showDates() {
    renderDates();
    if (state.date) loadSlots(state.date);
    else { const first = days.find((d) => d.open); if (first) pickDate(first.iso); else slotsEl.replaceChildren(h('p', { class: 'bk-slots__empty', text: 'No times are free in the next few weeks. Please call the clinic.' })); }
    requestAnimationFrame(() => qs('.bk-day[aria-checked="true"]', datesEl)?.scrollIntoView({ block: 'nearest', inline: 'center' }));
  }
  datesEl.addEventListener('click', (e) => {
    const b = e.target.closest('.bk-day');
    if (!b || b.disabled) return;
    pickDate(b.dataset.date);
  });
  datesEl.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const open = qsa('.bk-day:not([disabled])', datesEl);
    const cur = open.indexOf(document.activeElement);
    let n = e.key === 'ArrowRight' ? cur + 1 : e.key === 'ArrowLeft' ? cur - 1 : e.key === 'Home' ? 0 : open.length - 1;
    n = Math.max(0, Math.min(open.length - 1, n));
    open[n].focus();
    pickDate(open[n].dataset.date);
  });
  qs('[data-dates-prev]', root)?.addEventListener('click', () => datesEl.scrollBy({ left: -datesEl.clientWidth * 0.8, behavior: 'smooth' }));
  qs('[data-dates-next]', root)?.addEventListener('click', () => datesEl.scrollBy({ left: datesEl.clientWidth * 0.8, behavior: 'smooth' }));

  function pickDate(iso) {
    if (state.date !== iso) state.time = '';
    state.date = iso;
    save();
    qsa('.bk-day', datesEl).forEach((b) => { const on = b.dataset.date === iso; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    hideError('slot');
    loadSlots(iso);
  }

  // ----- slots -----
  async function fetchBooked(iso) {
    if (!serverOk) return null;
    const key = `${iso}|${state.reason}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 60000) return hit.data;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 6000);
    try {
      const r = await fetch(`${api}slots.php?date=${encodeURIComponent(iso)}&reason=${encodeURIComponent(state.reason)}`, { headers: { Accept: 'application/json' }, credentials: 'same-origin', signal: ctrl.signal });
      const ct = r.headers.get('content-type') || '';
      if (!r.ok || !ct.includes('application/json')) throw new Error('bad response');
      const j = await r.json();
      if (!j.ok || !Array.isArray(j.slots)) throw new Error('bad data');
      const data = { taken: new Set(j.slots.filter((s) => !s.available).map((s) => s.time)), open: j.open !== false };
      cache.set(key, { at: Date.now(), data });
      return data;
    } catch {
      serverOk = false;
      return null;
    } finally { clearTimeout(to); }
  }

  async function loadSlots(iso) {
    slotsEl.replaceChildren(h('div', { class: 'bk-slots__grid' }, ...Array.from({ length: 8 }, () => h('span', { class: 'bk-skel' }))));
    slotsEl.setAttribute('aria-busy', 'true');
    const booked = await fetchBooked(iso);
    if (state.date !== iso) return; // user picked another day meanwhile
    slotsEl.removeAttribute('aria-busy');
    const list = slotsFor(iso, nashikNow(), durationFor(state.reason)).map((s) => ({ ...s, taken: booked ? booked.taken.has(s.time) : false }));
    if (state.time && !list.find((s) => s.time === state.time && !s.past && !s.taken)) state.time = '';
    const groups = [['morning', 'Morning', 'sun'], ['evening', 'Evening', 'moon']].map(([key, name, ic]) => {
      const items = list.filter((s) => s.session === key);
      const free = items.filter((s) => !s.past && !s.taken);
      if (!free.length) return null;
      return h('div', { class: 'bk-slots__group' },
        h('p', { class: 'bk-slots__label' }, svgIcon(ic), `${name}`),
        h('div', { class: 'bk-slots__grid', role: 'radiogroup', 'aria-label': `${name} times` }, ...items.map((s) => h('button', {
          type: 'button', class: 'bk-slot', role: 'radio', 'data-time': s.time,
          'aria-checked': String(state.time === s.time), disabled: s.past || s.taken,
          'aria-label': `${label12(s.time)}${s.taken ? ', not available' : s.past ? ', no longer available' : ''}`
        }, label12(s.time)))));
    }).filter(Boolean);
    if (!groups.length) slotsEl.replaceChildren(h('p', { class: 'bk-slots__empty', text: booked && !booked.open ? 'The clinic is closed on this day. Please choose another day.' : 'No times are left on this day. Please choose another day.' }));
    else slotsEl.replaceChildren(...groups);
    if (!booked && api) status.textContent = 'Live availability is not available right now. The clinic will confirm your time.';
    layoutChanged();
  }
  slotsEl.addEventListener('click', (e) => {
    const b = e.target.closest('.bk-slot');
    if (!b || b.disabled) return;
    state.time = b.dataset.time;
    save();
    qsa('.bk-slot', slotsEl).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    hideError('slot');
  });

  // ----- details -----
  const fieldErr = (input, msg) => {
    const err = document.getElementById(input.getAttribute('aria-describedby')?.split(' ')[0]);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) { err.textContent = msg || ''; err.hidden = !msg; }
  };
  const normPhone = (v) => {
    let d = String(v).replace(/\D/g, '');
    if (d.length === 14 && d.startsWith('0091')) d = d.slice(4);
    if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
    if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
    return d;
  };
  function validateDetails(show = true) {
    let ok = true;
    const name = fName.value.replace(/\s+/g, ' ').trim();
    const nameOk = /^\p{L}[\p{L}\p{M} .'-]{1,59}$/u.test(name);
    if (show) fieldErr(fName, nameOk ? '' : 'Enter your full name, using letters only.');
    ok = ok && nameOk;
    const phone = normPhone(fPhone.value);
    const phoneOk = /^[6-9]\d{9}$/.test(phone);
    if (show) fieldErr(fPhone, phoneOk ? '' : 'Enter a 10 digit Indian mobile number.');
    ok = ok && phoneOk;
    const email = fEmail && serverOk ? fEmail.value.trim().toLowerCase() : '';
    const emailOk = email === '' || (email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
    if (show && fEmail) fieldErr(fEmail, emailOk ? '' : 'Enter a valid email address, or leave it empty.');
    ok = ok && emailOk;
    const consentOk = fConsent.checked;
    if (show) fieldErr(fConsent, consentOk ? '' : 'Please agree so the clinic can contact you.');
    ok = ok && consentOk;
    if (ok) { state.name = name; state.phone = phone; state.email = email; state.notes = fNotes.value.trim().slice(0, 500); state.patient = patientValue(); save(); }
    return ok;
  }
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'reason') {
      // A different visit length can change which days and times fit.
      const changed = state.reason !== t.value;
      state.reason = t.value;
      hideError('reason');
      if (changed) { cache.clear(); state.time = ''; buildDays(); }
    }
    if (t.name === 'name') state.name = t.value;
    if (t.name === 'phone') state.phone = t.value;
    if (t.name === 'email') state.email = t.value;
    if (t.name === 'notes') { state.notes = t.value; updateCount(); }
    if (t.name === 'patient') state.patient = t.value;
    if (t.getAttribute('aria-invalid') === 'true') fieldErr(t, '');
    save();
  });
  function updateCount() { const c = qs('[data-count]', root); if (c) c.textContent = `${fNotes.value.length} of 500 characters`; }

  // ----- errors -----
  function showError(key, msg) { const el = qs(`[data-error="${key}"]`, root); if (el) { if (msg) el.textContent = msg; el.hidden = false; } }
  function hideError(key) { const el = qs(`[data-error="${key}"]`, root); if (el) el.hidden = true; }

  // ----- review -----
  function renderReview() {
    const rows = [
      ['Reason', reasonLabel(state.reason), 1],
      ['Day', longDate(state.date), 2],
      ['Time', label12(state.time), 2],
      ['Name', state.name, 3],
      ['Mobile', nicePhone(state.phone), 3]
    ];
    if (state.email && serverOk) rows.push(['Email', state.email, 3]);
    rows.push(['For', state.patient, 3]);
    if (state.notes) rows.push(['Note', state.notes, 3]);
    reviewEl.replaceChildren(...rows.map(([k, v, s]) => h('div', {}, h('dt', { text: k }), h('dd', { text: v }), h('button', { type: 'button', 'data-goto': s, 'aria-label': `Change ${k.toLowerCase()}` }, 'Change'))));
  }
  reviewEl.addEventListener('click', (e) => { const b = e.target.closest('[data-goto]'); if (b) go(Number(b.dataset.goto)); });

  // ----- navigation -----
  function go(n, focus = true) {
    step = n;
    steps.forEach((s) => {
      const on = Number(s.dataset.step) === n;
      s.hidden = !on;
      s.classList.toggle('is-active', on);
      if (on && !reducedMotion()) { s.classList.remove('is-entering'); void s.offsetWidth; s.classList.add('is-entering'); }
    });
    progress.forEach((p) => {
      const k = Number(p.dataset.progress);
      p.classList.toggle('is-done', k < n);
      if (k === n) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current');
    });
    backBtn.hidden = n === 1;
    nextBtn.replaceChildren(n === 4 ? (serverOk ? 'Send request' : 'Continue') : 'Continue', svgIcon('arrow'));
    status.textContent = n === 4 && !serverOk ? 'Next, you will send this request on WhatsApp.' : '';
    if (n === 2) {
      showDates();
      // Then refresh closed and full days from the server, without blocking the first paint.
      fetchDays().then((server) => {
        if (!server || step !== 2) return;
        const before = state.date;
        buildDays(server);
        if (before && state.date !== before) { slotsEl.replaceChildren(); showDates(); } else renderDates();
      });
    }
    if (n === 4) renderReview();
    if (focus) {
      qs('.bk__legend', steps[n - 1]).focus({ preventScroll: true });
      const top = root.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) scrollToEl(root, -100);
    }
    layoutChanged();
  }
  backBtn.addEventListener('click', () => go(Math.max(1, step - 1)));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (step === 1) { if (!state.reason) return showError('reason'); return go(2); }
    if (step === 2) { if (!state.date || !state.time) return showError('slot', state.date ? 'Choose a time to continue.' : 'Choose a day and a time to continue.'); return go(3); }
    if (step === 3) {
      if (!validateDetails()) { const bad = qs('[aria-invalid="true"]', form); bad?.focus(); return; }
      return go(4);
    }
    if (step === 4) submit();
  });

  async function submit() {
    hideError('submit');
    if (!serverOk) return finish({ mode: 'whatsapp' });
    nextBtn.disabled = true;
    status.textContent = 'Sending your request…';
    const payload = { ...state, consent: true, website: fWebsite.value, elapsed: Date.now() - openedAt };
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 10000);
    try {
      const r = await fetch(`${api}book.php`, {
        method: 'POST', credentials: 'same-origin', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409) {
        cache.clear();
        dayCache.clear();
        state.time = '';
        go(2);
        showError('slot', 'Sorry, that time was just taken. Please choose another time.');
        return;
      }
      if (r.status === 429) { showError('submit', 'Too many requests from this connection. Please wait a little or call the clinic.'); return; }
      if (r.status === 422) { showError('submit', j.message || 'Some details need checking. Please review them and try again.'); return; }
      if (!r.ok || !j.ok) throw new Error('server');
      finish({ mode: 'server', ref: j.ref });
    } catch {
      serverOk = false;
      finish({ mode: 'fallback' });
    } finally {
      clearTimeout(to);
      nextBtn.disabled = false;
      status.textContent = '';
    }
  }

  // ----- finish -----
  function waText(ref) {
    return [
      `Hello ${CLINIC.name}, I would like to request an appointment.`,
      '',
      ref ? `Reference: ${ref}` : null,
      `Reason: ${reasonLabel(state.reason)}`,
      `Day: ${longDate(state.date)}`,
      `Time: ${label12(state.time)}`,
      `Name: ${state.name}`,
      `Mobile: ${nicePhone(state.phone)}`,
      `For: ${state.patient}`,
      state.notes ? `Note: ${state.notes}` : null
    ].filter((x) => x !== null).join('\n');
  }

  // Static hosting on Netlify: keep a copy of the request in Netlify Forms (and the
  // clinic's inbox, when notifications are on) even if WhatsApp is never sent.
  function recordCopy() {
    if (record !== 'netlify' || !location.protocol.startsWith('http')) return;
    const body = new URLSearchParams({
      'form-name': 'booking', reason: reasonLabel(state.reason), date: state.date, time: label12(state.time),
      name: state.name, phone: nicePhone(state.phone), patient: state.patient, notes: state.notes, website: fWebsite.value
    });
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, keepalive: true }).catch(() => {});
  }

  function finish({ mode, ref = '' }) {
    const summary = { reason: reasonLabel(state.reason), date: state.date, time: state.time, name: state.name, phone: state.phone, duration: durationFor(state.reason) };
    if (mode !== 'server') recordCopy();
    form.hidden = true;
    qs('.bk__head', root).hidden = true;
    done.hidden = false;
    const title = qs('[data-done-title]', done);
    const text = qs('[data-done-text]', done);
    const extra = qs('[data-done-extra]', done);
    const wa = qs('[data-wa]', done);
    wa.href = `https://wa.me/${CLINIC.whatsapp}?text=${encodeURIComponent(waText(ref))}`;
    const when = `${longDate(summary.date)} at ${label12(summary.time)}`;
    extra.replaceChildren();
    extra.hidden = true;
    if (mode === 'server') {
      title.textContent = 'Request received';
      text.replaceChildren('Your reference is ', h('b', { text: ref }), `. The clinic will call or WhatsApp you on ${nicePhone(summary.phone)} to confirm `, h('b', { text: when }), '.');
      const cancelUrl = new URL(`../cancel.html?ref=${encodeURIComponent(ref)}`, new URL(api, location.href)).href;
      extra.replaceChildren(
        state.email ? `A copy is on its way to ${state.email}. ` : '',
        'Need to cancel? ', h('a', { href: cancelUrl, text: 'Cancel online' }), ' with your reference and mobile number.'
      );
      extra.hidden = false;
      summary.cancelUrl = cancelUrl;
      wa.classList.remove('btn--primary'); wa.classList.add('btn--ghost');
      wa.lastChild.textContent = ' Message the clinic';
    } else {
      title.textContent = mode === 'fallback' ? 'One last step' : 'Almost done';
      text.replaceChildren(mode === 'fallback' ? 'The booking server could not be reached, so ' : '', 'Send your request to the clinic on WhatsApp. Everything is already filled in. The clinic will reply to confirm ', h('b', { text: when }), '.');
      wa.classList.add('btn--primary'); wa.classList.remove('btn--ghost');
      wa.lastChild.textContent = ' Send on WhatsApp';
    }
    const dl = qs('[data-done-summary]', done);
    dl.replaceChildren(...[['Reason', summary.reason], ['When', when], ['Name', summary.name]].map(([k, v]) => h('div', {}, h('dt', { text: k }), h('dd', { text: v }))));
    qs('[data-ics]', done).onclick = () => downloadIcs(summary, ref);
    qs('[data-again]', done).onclick = () => reset();
    storage.del(DRAFT_KEY);
    done.focus({ preventScroll: true });
    const top = root.getBoundingClientRect().top;
    if (top < 0) scrollToEl(root, -100);
    layoutChanged();
  }

  function reset() {
    Object.assign(state, { reason: '', date: '', time: '', notes: '' });
    form.reset();
    fName.value = state.name;
    fPhone.value = state.phone;
    if (fEmail) fEmail.value = state.email;
    updateCount();
    cache.clear();
    dayCache.clear();
    buildDays();
    done.hidden = true;
    form.hidden = false;
    qs('.bk__head', root).hidden = false;
    go(1);
  }

  go(1, false);
}

// ---------- calendar file ----------
function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
function fold(line) {
  const out = [];
  let rest = line;
  while (rest.length > 73) { out.push(rest.slice(0, 73)); rest = ` ${rest.slice(73)}`; }
  out.push(rest);
  return out.join('\r\n');
}
function downloadIcs(s, ref) {
  const start = s.date.replace(/-/g, '') + 'T' + s.time.replace(':', '') + '00';
  const end = s.date.replace(/-/g, '') + 'T' + toTime(toMinutes(s.time) + (s.duration || STEP)).replace(':', '') + '00';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const uid = `${ref || Math.random().toString(36).slice(2)}-${Date.now()}@${CLINIC.host}`;
  const desc = `${s.reason}${ref ? `. Reference ${ref}` : ''}. This is a requested time. The clinic confirms by phone or WhatsApp. Call ${CLINIC.phone}.${s.cancelUrl ? ` To cancel: ${s.cancelUrl}` : ''}`;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dr Mahajans Advanced Dental Clinic//Booking//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Kolkata', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0530', 'TZOFFSETTO:+0530', 'TZNAME:IST', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Kolkata:${start}`, `DTEND;TZID=Asia/Kolkata:${end}`,
    `SUMMARY:${icsEscape(`Dental appointment (requested), ${CLINIC.name}`)}`,
    `LOCATION:${icsEscape(CLINIC.address)}`,
    `DESCRIPTION:${icsEscape(desc)}`,
    'STATUS:TENTATIVE', 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Dental appointment reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'
  ];
  const blob = new Blob([lines.map(fold).join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'dental-appointment.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
