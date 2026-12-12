import { SITE, REVIEWS, PROCESS, BOOKING_REASONS, FINDER, FACILITIES } from '../data/site.mjs';
import { TREATMENTS, CHAPTERS, bySlug } from '../data/treatments.mjs';
import { MEDIA } from '../data/media.mjs';
import { esc, attrs, icon, toothMark, img, mediaUrl, ext, wa, hasApi } from '../lib/html.mjs';

const arrow = () => icon('arrow-right');

// ---------- breadcrumbs ----------
export function breadcrumbs(crumbs, r) {
  const items = crumbs.map((c, i) => {
    const last = i === crumbs.length - 1;
    return `<li>${last ? `<span aria-current="page">${esc(c.name)}</span>` : `<a href="${r}${c.href}">${esc(c.name)}</a>`}</li>`;
  }).join('');
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items}</ol></nav>`;
}
export function breadcrumbSchema(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name,
      item: `${SITE.url}/${c.href === 'index.html' ? '' : c.href}`
    }))
  };
}

// ---------- page hero for inner pages ----------
export function pageHero({ r, crumbs, eyebrow, title, lead, actions = '', media = '', tone = '' }) {
  return `
<section class="phero${tone ? ' phero--' + tone : ''}${media ? ' phero--media' : ''}">
  <div class="wrap phero__grid">
    <div class="phero__copy">
      ${crumbs ? breadcrumbs(crumbs, r) : ''}
      ${eyebrow ? `<p class="eyebrow hero-in">${esc(eyebrow)}</p>` : ''}
      <h1 class="phero__title hero-in hero-in--2">${title}</h1>
      ${lead ? `<p class="phero__lead hero-in hero-in--3">${lead}</p>` : ''}
      ${actions ? `<div class="phero__actions hero-in hero-in--4">${actions}</div>` : ''}
    </div>
    ${media ? `<div class="phero__media hero-in hero-in--media">${media}</div>` : ''}
  </div>
</section>`;
}

// ---------- marquee ----------
export function marquee() {
  const a = ['Implants', 'Root canals', 'Aligners', 'Crowns', 'Whitening', "Kids' dentistry"];
  const b = ['Checkups', 'Digital X‑ray', 'Dentures', 'Gum care', 'Fillings', 'Wisdom teeth'];
  const row = (list) => list.map((t) => `<span>${esc(t)}${toothMark()}</span>`).join('');
  return `<div class="mq" aria-hidden="true"><div class="mq__row" data-mq>${row(a)}${row(a)}</div><div class="mq__row mq__row--outline" data-mq data-mq-reverse>${row(b)}${row(b)}</div></div>`;
}

// ---------- clinic at a glance ----------
export function glance(r) {
  const facts = [
    ['scan', 'Digital RVG X‑ray', 'Low radiation imaging you can see on screen, right in the chair.'],
    ['shield-check', 'Sterilised every time', 'Instruments are autoclaved for every single patient.'],
    ['clock', 'Morning and evening', 'Open 10 to 2 and 5 to 9, Monday to Saturday.'],
    ['chat-circle-dots', 'Plans explained first', 'Every option, step and fee, before treatment begins.']
  ];
  return `
<section class="glance" aria-labelledby="glance-h">
  <div class="wrap glance__grid">
    <div class="glance__copy">
      <p class="eyebrow" data-reveal>The clinic</p>
      <h2 id="glance-h" class="h2" data-split>A calm, modern clinic in the heart of CIDCO.</h2>
      <p class="lead" data-reveal>Dr. Mahajan's Advanced Dental Clinic sits on Janta Bazar, opposite Bombay Tailor. Bright rooms, careful hygiene and a doctor who takes the time to explain.</p>
      <a class="link-arrow" href="${r}about.html" data-reveal>About the clinic ${arrow()}</a>
    </div>
    <ul class="glance__facts">${facts.map(([i, t, d], k) => `<li class="fact" data-reveal data-reveal-delay="${k * 0.08}"><span class="fact__icon">${icon(i)}</span><h3 class="fact__title">${t}</h3><p>${d}</p></li>`).join('')}</ul>
  </div>
</section>`;
}

// ---------- doctor ----------
export function doctor(r, { long = false } = {}) {
  const extra = long ? `
        <p data-reveal>He leads a small team that combines modern equipment with personal care, so that patients of every age leave with healthier teeth and a confident smile. Patients come to him for implants, painless root canal treatment, braces and aligners, smile makeovers and family dentistry.</p>` : '';
  return `
<section class="doc" id="doctor" aria-labelledby="doc-h">
  <div class="wrap">
    <h2 id="doc-h" class="doc__name"><span class="ln"><span>Dr. Mandar</span></span> <span class="ln ln--outline"><span>Mahajan</span></span></h2>
    <div class="doc__grid">
      <div class="doc__photo" data-reveal-img>${img('doctorDesk', { ratio: 3 / 4, sizes: '(min-width: 1024px) 38vw, 90vw' })}</div>
      <div class="doc__copy">
        <p class="eyebrow eyebrow--lime" data-reveal>The doctor</p>
        <p class="doc__lead" data-reveal>Dr. Mandar Mahajan leads the clinic with a simple belief: good dentistry should be gentle, honest and built to last.</p>
        <p data-reveal>Every treatment plan is explained clearly before it begins, with the options, the number of sittings and the fee laid out so you can decide calmly.</p>${extra}
        <dl class="doc__facts" data-reveal>
          <div><dt>Qualification</dt><dd>${esc(SITE.doctor.qualification)}, dental surgeon</dd></div>
          <div><dt>Role</dt><dd>Director, ${esc(SITE.name)}</dd></div>
          <div><dt>Training</dt><dd>${esc(SITE.doctor.training)}</dd></div>
          <div><dt>Focus</dt><dd>Implants, root canals, aligners, smile design and family care</dd></div>
        </dl>
        <div class="doc__actions" data-reveal>
          <a class="btn btn--lime" href="${r}book.html" data-magnetic>Book with Dr. Mahajan ${arrow()}</a>
          ${long ? '' : `<a class="link-arrow link-arrow--light" href="${r}about.html">More about the clinic ${arrow()}</a>`}
        </div>
      </div>
    </div>
  </div>
</section>`;
}

// ---------- horizontal treatment story (home) ----------
export function treatmentStory(r) {
  const panels = CHAPTERS.map((c, i) => {
    const list = TREATMENTS.filter((t) => t.chapter === i);
    return `
    <article class="panel panel--${c.tone}${i % 2 ? ' panel--flip' : ''}">
      <span class="panel__num" aria-hidden="true">${c.n}</span>
      <div class="panel__copy">
        <h3 class="panel__title">${esc(c.title)}</h3>
        <p class="panel__text">${esc(c.text)}</p>
        <ul class="panel__list">${list.map((t) => `<li><a href="${r}treatments/${t.slug}.html"><b>${esc(t.name)}</b><span>${esc(t.short)}</span>${arrow()}</a></li>`).join('')}</ul>
      </div>
      <div class="panel__media">${img(c.image, { ratio: 4 / 5, sizes: '(min-width: 1024px) 34vw, 90vw', widths: [480, 800, 1100] })}</div>
    </article>`;
  }).join('');
  return `
<section class="story" id="treatments" aria-labelledby="story-h">
  <div class="story__track" data-story-track>
    <div class="panel panel--intro">
      <p class="eyebrow">${TREATMENTS.length} treatments, ${CHAPTERS.length} chapters</p>
      <h2 id="story-h" class="story__title">What we<br>treat.</h2>
      <p class="lead">Every treatment begins with an examination and, where needed, a digital X‑ray. Not sure what you need? Start with a checkup.</p>
      <div class="story__hint" aria-hidden="true"><svg viewBox="0 0 48 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M0 9h44M36 2l8 7-8 7"/></svg><span>Keep scrolling</span></div>
      <a class="link-arrow story__all" href="${r}treatments.html">See all treatments ${arrow()}</a>
    </div>
    ${panels}
  </div>
</section>`;
}

// ---------- treatment finder ----------
export function finder(r, { title = 'What is bothering you?', lead = 'Pick what you are noticing and we will point you to the treatments that usually help.', id = 'finder', tone = 'lime' } = {}) {
  const chips = FINDER.map((f) => `<label class="chip"><input type="radio" name="finder" value="${f.id}"><span>${icon(f.icon)}${esc(f.label)}</span></label>`).join('');
  const panels = FINDER.map((f) => `
      <div class="finder__panel" data-finder-panel="${f.id}" hidden>
        <p class="finder__note">${esc(f.note)}</p>
        <ul class="finder__links">${f.treatments.map((s) => { const t = bySlug[s]; return `<li><a href="${r}treatments/${t.slug}.html"><span class="finder__thumb">${img(t.image, { ratio: 1, sizes: '64px', widths: [128] })}</span><span><b>${esc(t.name)}</b><small>${esc(t.short)}</small></span>${arrow()}</a></li>`; }).join('')}</ul>
        <a class="btn btn--ink" href="${r}book.html?t=${f.reason}">Book a visit for this ${arrow()}</a>
      </div>`).join('');
  return `
<section class="finder finder--${tone}" id="${id}" aria-labelledby="${id}-h" data-finder>
  <div class="wrap finder__grid">
    <div class="finder__head">
      <p class="eyebrow" data-reveal>Treatment finder</p>
      <h2 id="${id}-h" class="h2" data-split>${esc(title)}</h2>
      <p class="lead" data-reveal>${esc(lead)}</p>
    </div>
    <fieldset class="finder__chips" data-reveal>
      <legend class="sr-only">Choose what you are noticing</legend>
      ${chips}
    </fieldset>
    <div class="finder__result" aria-live="polite">
      <div class="finder__empty" data-finder-empty>${icon('hand-pointing')}<p>Choose an option to see the treatments that usually help.</p></div>
      ${panels}
    </div>
    <p class="finder__disclaimer">A guide, not a diagnosis. Only an examination can confirm what you need.</p>
  </div>
</section>`;
}

// ---------- clinic collage (home) ----------
export function collage(r) {
  const layout = [
    ['storefront', 'c-a'], ['treating', 'c-b'], ['room', 'c-c'], ['waiting', 'c-d'],
    ['reception', 'c-e'], ['chair', 'c-f'], ['glass', 'c-g']
  ];
  const figs = layout.map(([k, area], i) => `
      <figure class="shot ${area}" data-reveal-img>
        <button type="button" data-gallery-item data-full="${esc(mediaUrl(k, { width: 1600 }))}" data-caption="${esc(MEDIA[k].alt)}" data-cursor="View" aria-label="View larger photo: ${esc(MEDIA[k].alt)}">${img(k, { sizes: '(min-width: 1024px) 40vw, 90vw', widths: [480, 800, 1200] })}</button>
        <figcaption><b>${String(i + 1).padStart(2, '0')}</b>${esc(shortCap(k))}</figcaption>
      </figure>`).join('');
  return `
<section class="clinic" id="clinic" aria-labelledby="clinic-h" data-gallery>
  <div class="wrap clinic__grid">
    <h2 id="clinic-h" class="clinic__title"><span class="ln"><span>Step</span></span><span class="ln"><span>inside.</span></span></h2>
    <p class="clinic__intro" data-reveal>Real photographs of the reception, the treatment room and the people who work in them, at Janta Bazar, CIDCO.</p>
    ${figs}
    <div class="clinic__more"><a class="btn btn--ghost" href="${r}about.html#gallery">See every photo ${arrow()}</a></div>
  </div>
</section>`;
}
const CAPS = { storefront: 'Entrance and signboard', treating: 'Dr. Mahajan with a patient', room: 'Treatment room', waiting: 'Waiting area', reception: 'Reception', chair: 'Chair and patient screen', glass: 'Glass partition', storage: 'Sterile storage', stairs: 'Staircase', cert: 'Aligner workshop certificate', doctorDesk: 'Consultation desk', doctorSmile: 'Dr. Mandar Mahajan' };
export const shortCap = (k) => CAPS[k] || MEDIA[k].alt;

// ---------- full gallery (about) ----------
export function gallery() {
  const keys = ['storefront', 'treating', 'room', 'waiting', 'chair', 'reception', 'glass', 'storage', 'stairs', 'doctorSmile', 'cert'];
  return `
<div class="masonry" data-gallery>
  ${keys.map((k, i) => `<figure class="masonry__item" data-reveal-img><button type="button" data-gallery-item data-full="${esc(mediaUrl(k, { width: 1600 }))}" data-caption="${esc(MEDIA[k].alt)}" data-cursor="View" aria-label="View larger photo: ${esc(MEDIA[k].alt)}">${img(k, { sizes: '(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw', widths: [480, 800, 1200] })}</button><figcaption><b>${String(i + 1).padStart(2, '0')}</b>${esc(shortCap(k))}</figcaption></figure>`).join('')}
</div>`;
}

// ---------- process ----------
export function processSection() {
  const rows = PROCESS.map((p, i) => `
    <li class="prow" data-hover-img="${esc(mediaUrl(p.photo, { ratio: 10 / 7, width: 800 }))}">
      <span class="prow__n">0${i + 1}</span>
      <h3 class="prow__title">${esc(p.title)}</h3>
      <p class="prow__text">${esc(p.text)}</p>
      <span class="prow__thumb">${img(p.photo, { ratio: 16 / 9, sizes: '90vw', widths: [480, 800] })}</span>
    </li>`).join('');
  return `
<section class="proc" aria-labelledby="proc-h">
  <div class="proc__bg" aria-hidden="true">${img('room', { sizes: '100vw', widths: [800, 1200], alt: '' })}</div>
  <div class="wrap">
    <div class="proc__head">
      <h2 id="proc-h" class="h2" data-split>Four steps,<br>no surprises.</h2>
      <p class="lead" data-reveal>What happens from the moment you walk in at Janta Bazar to the day your treatment is done.</p>
    </div>
    <ol class="proc__list" data-hover-list>${rows}</ol>
  </div>
  <div class="hover-img" aria-hidden="true" data-hover-float><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt=""></div>
</section>`;
}

// ---------- reviews ----------
export function reviews() {
  const tabs = REVIEWS.map((v, i) => `<button class="rv__tab" type="button" role="tab" id="rv-tab-${i}" aria-controls="rv-panel-${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(v.name)}</button>`).join('');
  const panels = REVIEWS.map((v, i) => `
        <div class="rv__panel" role="tabpanel" id="rv-panel-${i}" aria-labelledby="rv-tab-${i}"${i ? ' hidden' : ''}>
          <figure class="rv__fig">
            <blockquote class="rv__quote"><p>${esc(v.text)}</p></blockquote>
            <figcaption class="rv__who"><span class="rv__avatar" aria-hidden="true">${esc(v.name[0])}</span><span><b>${esc(v.name)}</b><small>${esc(v.meta)}</small></span></figcaption>
          </figure>
        </div>`).join('');
  return `
<section class="rv" id="reviews" aria-labelledby="rv-h">
  <div class="rv__bg" aria-hidden="true">${img('treating', { sizes: '100vw', widths: [800, 1200], alt: '' })}</div>
  <div class="wrap rv__grid">
    <div class="rv__side">
      <p class="eyebrow">Google reviews</p>
      <h2 id="rv-h" class="rv__title" data-split>In their<br>own words.</h2>
      <p class="rv__note">Short extracts from public reviews of the clinic on Google, quoted as written.</p>
      ${ext(SITE.mapsUrl, `Read all reviews ${icon('arrow-up-right')}`, 'btn btn--ink')}
    </div>
    <div class="rv__main" data-reviews>
      <div class="rv__card">
        <svg class="rv__mark" viewBox="0 0 48 36" aria-hidden="true"><path fill="currentColor" d="M0 36V22C0 9 7 2 19 0l2 5c-7 2-10 6-10 12h9v19H0zm27 0V22C27 9 34 2 46 0l2 5c-7 2-10 6-10 12h9v19H27z"/></svg>
        ${panels}
      </div>
      <div class="rv__nav">
        <div class="rv__tabs" role="tablist" aria-label="Choose a review">${tabs}</div>
        <button class="rv__play" type="button" aria-label="Pause reviews" data-rv-toggle>${icon('pause', { weight: 'fill' })}</button>
      </div>
    </div>
  </div>
</section>`;
}

// ---------- FAQ accordion ----------
export function faqList(items, { id = 'faq-list', search = false } = {}) {
  const cats = [...new Set(items.map((f) => f.cat).filter(Boolean))];
  const filters = search ? `
  <div class="faqs__tools">
    <label class="faqs__search"><span class="sr-only">Search questions</span>${icon('magnifying-glass')}<input type="search" placeholder="Search questions" autocomplete="off" data-faq-search></label>
    <div class="faqs__cats" role="group" aria-label="Filter by topic"><button type="button" class="pill is-active" data-faq-cat="all" aria-pressed="true">All</button>${cats.map((c) => `<button type="button" class="pill" data-faq-cat="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('')}</div>
  </div>` : '';
  const list = items.map((f, i) => `
    <details class="faq" data-cat="${esc(f.cat || '')}"${i === 0 && !search ? ' open' : ''}>
      <summary><span class="faq__q">${esc(f.q)}</span><span class="faq__icon" aria-hidden="true">${icon('plus', { weight: 'bold' })}</span></summary>
      <div class="faq__a"><p>${esc(f.a)}</p></div>
    </details>`).join('');
  return `<div class="faqs" id="${id}" data-faqs>${filters}<div class="faqs__list">${list}</div>${search ? '<p class="faqs__empty" hidden data-faq-empty>No questions match your search. Call the clinic and ask directly.</p>' : ''}</div>`;
}

// ---------- booking widget ----------
export function booking(r, { preselect = '', heading = 'h2' } = {}) {
  const reasons = BOOKING_REASONS.map((b) => `<label class="bk-reason"><input type="radio" name="reason" value="${b.value}"${b.value === preselect ? ' checked' : ''}><span class="bk-reason__box">${icon(b.icon)}<b>${esc(b.label)}</b></span></label>`).join('');
  const steps = ['Reason', 'Day and time', 'Your details', 'Review'];
  return `
<div class="bk" data-booking data-preselect="${esc(preselect)}">
  <noscript><p class="bk__noscript">Online booking needs JavaScript. Call <a href="tel:${SITE.phone}">${SITE.phoneDisplay}</a> or message the clinic on WhatsApp.</p></noscript>
  <div class="bk__head">
    <${heading} class="bk__title">Request an appointment</${heading}>
    <ol class="bk__progress">${steps.map((s, i) => `<li data-progress="${i + 1}"${i === 0 ? ' aria-current="step"' : ''}><span>${i + 1}</span>${s}</li>`).join('')}</ol>
  </div>
  <form class="bk__form" novalidate data-booking-form>
    <fieldset class="bk__step is-active" data-step="1">
      <legend class="bk__legend" tabindex="-1">What would you like to book?</legend>
      <div class="bk__reasons">${reasons}</div>
      <p class="bk__error" data-error="reason" hidden>Choose a reason to continue.</p>
    </fieldset>
    <fieldset class="bk__step" data-step="2" hidden>
      <legend class="bk__legend" tabindex="-1">Pick a day and time</legend>
      <div class="bk__dates">
        <button class="bk__scroll" type="button" aria-label="Earlier days" data-dates-prev>${icon('caret-left')}</button>
        <div class="bk__dates-track" role="radiogroup" aria-label="Day" data-dates></div>
        <button class="bk__scroll" type="button" aria-label="Later days" data-dates-next>${icon('caret-right')}</button>
      </div>
      <div class="bk__slots" data-slots aria-live="polite"></div>
      <p class="bk__hint">${icon('info')} Times are in Indian Standard Time. The clinic is closed on Sundays.</p>
      <p class="bk__error" data-error="slot" hidden>Choose a time to continue.</p>
    </fieldset>
    <fieldset class="bk__step" data-step="3" hidden>
      <legend class="bk__legend" tabindex="-1">Your details</legend>
      <div class="bk__fields">
        <div class="field">
          <label for="bk-name">Full name</label>
          <input id="bk-name" name="name" type="text" autocomplete="name" maxlength="60" required aria-describedby="bk-name-err">
          <p class="field__err" id="bk-name-err" hidden></p>
        </div>
        <div class="field">
          <label for="bk-phone">Mobile number</label>
          <div class="field__prefix"><span>+91</span><input id="bk-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="18" required aria-describedby="bk-phone-err bk-phone-help"></div>
          <p class="field__help" id="bk-phone-help">The clinic confirms on this number by call or WhatsApp.</p>
          <p class="field__err" id="bk-phone-err" hidden></p>
        </div>
        <div class="field field--full" data-server-only hidden>
          <label for="bk-email">Email <span class="opt">Optional, for a confirmation and a reminder</span></label>
          <input id="bk-email" name="email" type="email" autocomplete="email" maxlength="120" aria-describedby="bk-email-err">
          <p class="field__err" id="bk-email-err" hidden></p>
        </div>
        <div class="field field--full">
          <span class="field__label" id="bk-for-label">Who is the appointment for?</span>
          <div class="seg" role="radiogroup" aria-labelledby="bk-for-label">
            <label><input type="radio" name="patient" value="Myself" checked><span>Myself</span></label>
            <label><input type="radio" name="patient" value="Family member"><span>Family member</span></label>
            <label><input type="radio" name="patient" value="Child"><span>Child</span></label>
          </div>
        </div>
        <div class="field field--full">
          <label for="bk-notes">Anything the doctor should know? <span class="opt">Optional</span></label>
          <textarea id="bk-notes" name="notes" rows="3" maxlength="500" aria-describedby="bk-notes-count"></textarea>
          <p class="field__help" id="bk-notes-count" data-count>0 of 500 characters</p>
        </div>
        <div class="field field--full field--check">
          <label class="check"><input type="checkbox" name="consent" required aria-describedby="bk-consent-err"><span class="check__box" aria-hidden="true">${icon('check', { weight: 'bold' })}</span><span>I agree that the clinic may contact me by phone, WhatsApp or email about this appointment. Read the <a href="${r}privacy.html">privacy policy</a>.</span></label>
          <p class="field__err" id="bk-consent-err" hidden></p>
        </div>
        <div class="hp" aria-hidden="true"><label for="bk-website">Leave this field empty</label><input id="bk-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
      </div>
    </fieldset>
    <fieldset class="bk__step" data-step="4" hidden>
      <legend class="bk__legend" tabindex="-1">Check your request</legend>
      <dl class="bk__review" data-review></dl>
      <p class="bk__small">This is an appointment request. The clinic confirms every appointment by phone or WhatsApp, usually within opening hours.</p>
      <p class="bk__error" data-error="submit" role="alert" hidden></p>
    </fieldset>
    <div class="bk__foot">
      <button class="btn btn--ghost btn--sm" type="button" data-back hidden>${icon('arrow-left')} Back</button>
      <p class="bk__status" data-status aria-live="polite"></p>
      <button class="btn btn--primary" type="submit" data-next>Continue ${arrow()}</button>
    </div>
  </form>
  ${hasApi() ? '' : `<form name="booking" data-netlify="true" netlify-honeypot="website" hidden aria-hidden="true"><input type="text" name="reason"><input type="text" name="date"><input type="text" name="time"><input type="text" name="name"><input type="text" name="phone"><input type="text" name="patient"><textarea name="notes"></textarea><input type="text" name="website"><button type="submit" tabindex="-1">Send</button></form>`}
  <div class="bk__done" data-done hidden tabindex="-1">
    <span class="bk__done-icon">${icon('check', { weight: 'bold' })}</span>
    <h3 class="bk__done-title" data-done-title>Request received</h3>
    <p class="bk__done-text" data-done-text></p>
    <p class="bk__done-text" data-done-extra hidden></p>
    <dl class="bk__review bk__review--done" data-done-summary></dl>
    <div class="bk__done-actions">
      <a class="btn btn--primary" href="${wa(SITE.whatsapp)}" data-wa target="_blank" rel="noopener noreferrer">${icon('whatsapp-logo')} Send on WhatsApp</a>
      <button class="btn btn--ghost" type="button" data-ics>${icon('calendar-blank')} Add to calendar</button>
      <button class="btn btn--ghost" type="button" data-again>${icon('arrow-counter-clockwise')} Book another</button>
    </div>
  </div>
</div>`;
}

// ---------- booking section (home, treatments) ----------
export function bookSection(r, { preselect = '', title = 'Book a<br>visit.' } = {}) {
  return `
<section class="book" id="book" aria-labelledby="book-h">
  <div class="wrap book__grid">
    <div class="book__side">
      <h2 id="book-h" class="book__title" data-split>${title}</h2>
      <p class="book__lead" data-reveal>Choose a reason, a day and a time. It takes about a minute, and the clinic confirms by phone or WhatsApp.</p>
      <div class="book__info" data-reveal>
        <div><h3>Address</h3><p>${esc(SITE.address.line1)}, ${esc(SITE.address.area)}, ${esc(SITE.address.city)} ${esc(SITE.address.postal)}</p><p class="muted">${esc(SITE.address.landmark)}</p></div>
        <div><h3>Hours</h3><p>Monday to Saturday<br>10 AM to 2 PM, 5 PM to 9 PM</p></div>
        <div><h3>Call or WhatsApp</h3><p><a class="u" href="tel:${SITE.phone}">${SITE.phoneDisplay}</a></p></div>
      </div>
    </div>
    <div class="book__widget">${booking(r, { preselect, heading: 'h3' })}</div>
  </div>
</section>`;
}

// ---------- treatment cards ----------
export function treatmentCards(slugs, r, { cls = '' } = {}) {
  return `<ul class="tcards ${cls}">${slugs.map((s, i) => {
    const t = bySlug[s];
    return `<li class="tcard" data-reveal data-reveal-delay="${i * 0.06}"><a href="${r}treatments/${t.slug}.html"><span class="tcard__img">${img(t.image, { ratio: 4 / 3, sizes: '(min-width: 1024px) 30vw, 90vw', widths: [480, 800] })}</span><span class="tcard__body"><span class="tcard__icon">${icon(t.icon)}</span><b>${esc(t.name)}</b><span>${esc(t.short)}</span><span class="tcard__more">Read more ${arrow()}</span></span></a></li>`;
  }).join('')}</ul>`;
}

// ---------- facilities rows (about) ----------
export function facilities() {
  return `<div class="facil">${FACILITIES.map((f, i) => `
    <article class="facil__row${i % 2 ? ' facil__row--flip' : ''}">
      <div class="facil__img" data-reveal-img>${img(f.photo, { ratio: 4 / 3, sizes: '(min-width: 1024px) 45vw, 90vw', widths: [480, 800, 1200] })}</div>
      <div class="facil__copy"><span class="facil__n">0${i + 1}</span><span class="facil__icon">${icon(f.icon)}</span><h3 data-reveal>${esc(f.title)}</h3><p data-reveal>${esc(f.text)}</p></div>
    </article>`).join('')}</div>`;
}
