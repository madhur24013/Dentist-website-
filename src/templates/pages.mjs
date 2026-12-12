import { SITE, FAQS, COMMUNITY } from '../data/site.mjs';
import { TREATMENTS, CHAPTERS, bySlug } from '../data/treatments.mjs';
import { VIDEO, MEDIA } from '../data/media.mjs';
import { esc, icon, toothMark, img, sources, mediaUrl, ext, wa, hasApi, hasLocalMedia } from '../lib/html.mjs';
const retentionText = () => { const d = SITE.booking.retentionDays; return d % 365 === 0 ? (d === 365 ? '12 months' : `${d / 365} years`) : `${d} days`; };
import { hoursTable } from './layout.mjs';
import {
  pageHero, breadcrumbSchema, marquee, glance, doctor, treatmentStory, finder, collage, gallery,
  processSection, reviews, faqList, bookSection, booking, treatmentCards, facilities
} from './components.mjs';

const arrow = () => icon('arrow-right');
const abs = (p) => `${SITE.url}/${p}`;

// ---------- shared structured data ----------
function clinicSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dentist',
    '@id': `${SITE.url}/#clinic`,
    name: SITE.name,
    url: `${SITE.url}/`,
    image: [abs('assets/og/default.jpg')],
    logo: abs('assets/icons/icon-512.png'),
    telephone: SITE.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${SITE.address.line1}, ${SITE.address.landmark}, ${SITE.address.area}`,
      addressLocality: SITE.address.city,
      addressRegion: SITE.address.region,
      postalCode: SITE.address.postal,
      addressCountry: SITE.address.country
    },
    geo: { '@type': 'GeoCoordinates', latitude: SITE.geo.lat, longitude: SITE.geo.lng },
    hasMap: SITE.mapsUrl,
    areaServed: { '@type': 'City', name: 'Nashik' },
    openingHoursSpecification: SITE.hours.sessions.map(([o, c]) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: o, closes: c
    })),
    sameAs: [SITE.instagram, SITE.mapsUrl],
    medicalSpecialty: 'Dentistry',
    employee: { '@type': 'Person', name: SITE.doctor.name, jobTitle: 'Dentist', honorificSuffix: SITE.doctor.qualification },
    availableService: TREATMENTS.map((t) => ({ '@type': 'MedicalProcedure', name: t.name, url: abs(`treatments/${t.slug}.html`) }))
  };
}
const websiteSchema = () => ({ '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITE.url}/#website`, url: `${SITE.url}/`, name: SITE.name, inLanguage: SITE.lang, publisher: { '@id': `${SITE.url}/#clinic` } });

// ---------- HOME ----------
export function home(r) {
  const poster = sources(VIDEO.hero.poster, { ratio: 16 / 9, widths: [800, 1280, 1920] });
  const posterSrcset = poster.list.map((x) => `${x.url} ${x.w}w`).join(', ');
  const posterSrc = poster.list[poster.list.length - 1].url;
  const content = `
<section class="hero" id="top" aria-labelledby="hero-h">
  <div class="hero__media" aria-hidden="true">
    <img class="hero__poster" src="${esc(posterSrc)}" srcset="${esc(posterSrcset)}" sizes="100vw" width="${poster.w}" height="${poster.h}" alt="" fetchpriority="high" decoding="async">
    <video class="hero__video" muted loop playsinline preload="none" disablepictureinpicture data-hero-video data-sd="${esc(VIDEO.hero.sd)}" data-hd="${esc(VIDEO.hero.hd)}"></video>
  </div>
  <div class="hero__shade" aria-hidden="true"></div>
  <div class="wrap hero__inner">
    <h1 id="hero-h" class="hero__kicker hero-in">Dr. Mahajan's Advanced Dental Clinic <span class="hero__dot" aria-hidden="true"></span> Dentist in CIDCO, Nashik</h1>
    <p class="hero__title"><span class="ln"><span class="hero-line">Gentle. Honest.</span></span> <span class="ln"><span class="hero-line hero-line--2">Built to last.</span></span></p>
    <p class="hero__lead hero-in hero-in--3">Dr. Mandar Mahajan explains every step and every cost before your treatment begins.</p>
    <div class="hero__actions hero-in hero-in--4">
      <a class="btn btn--lime" href="${r}book.html" data-magnetic>Book a visit ${arrow()}</a>
      <a class="btn btn--ghost-light" href="tel:${SITE.phone}">${icon('phone')} ${SITE.phoneDisplay}</a>
    </div>
  </div>
  <a class="hero__scroll hero-in hero-in--4" href="#intro"><span aria-hidden="true"></span>Scroll</a>
  <button class="hero__toggle" type="button" aria-label="Pause background video" hidden data-video-toggle>${icon('pause', { weight: 'fill' })}</button>
</section>
${marquee()}
<div id="intro">${glance(r)}</div>
${doctor(r)}
${treatmentStory(r)}
${finder(r)}
${collage(r)}
${processSection()}
${reviews()}
<section class="hfaq" aria-labelledby="hfaq-h">
  <div class="wrap hfaq__grid">
    <div class="hfaq__head">
      <h2 id="hfaq-h" class="h2" data-split>Good<br>questions.</h2>
      <p class="lead" data-reveal>Anything else? Message the clinic on WhatsApp at ${SITE.phoneDisplay}.</p>
      <a class="link-arrow" href="${r}faq.html" data-reveal>All questions ${arrow()}</a>
    </div>
    ${faqList(FAQS.filter((f, i) => [0, 4, 5, 7, 10, 12].includes(i)), { id: 'home-faq' })}
  </div>
</section>
${bookSection(r)}`;
  return {
    path: 'index.html', key: 'home', nav: 'home', og: 'default',
    title: "Dentist in CIDCO, Nashik | Dr. Mahajan's Advanced Dental Clinic",
    ogTitle: "Dr. Mahajan's Advanced Dental Clinic, CIDCO Nashik",
    description: 'Gentle, honest dentistry in CIDCO, Nashik. Dr. Mandar Mahajan offers checkups, root canals, implants, braces and aligners, whitening and children\'s dentistry. Book online.',
    bodyClass: 'is-home',
    preload: [`<link rel="preload" as="image" href="${esc(posterSrc)}" imagesrcset="${esc(posterSrcset)}" imagesizes="100vw" fetchpriority="high">`],
    schema: [clinicSchema(), websiteSchema()],
    content
  };
}

// ---------- ABOUT ----------
export function about(r) {
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: 'About', href: 'about.html' }];
  const content = `
${pageHero({ r, crumbs, eyebrow: 'About the clinic', title: 'One doctor.<br>One calm clinic.', lead: 'A modern dental clinic on Janta Bazar, CIDCO, led by Dr. Mandar Mahajan. Bright rooms, careful hygiene and plans that are explained before they begin.', actions: `<a class="btn btn--primary" href="${r}book.html" data-magnetic>Book a visit ${arrow()}</a><a class="btn btn--ghost" href="#gallery">See the clinic</a>`, media: `<div class="arch">${img('storefront', { ratio: 4 / 5, sizes: '(min-width: 1024px) 40vw, 90vw', eager: true, priority: true })}</div>` })}
${doctor(r, { long: true })}
<section class="approach" aria-labelledby="approach-h">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow" data-reveal>How we work</p><h2 id="approach-h" class="h2" data-split>Three words<br>we hold on to.</h2></div>
    <ol class="approach__list">
      <li data-reveal><span class="approach__n">01</span><h3>Gentle</h3><p>Modern anaesthesia, a calm manner and time to ask questions. Nervous patients and children are never rushed.</p></li>
      <li data-reveal data-reveal-delay="0.08"><span class="approach__n">02</span><h3>Honest</h3><p>You see your X‑ray, hear every option and know the fee before treatment begins.</p></li>
      <li data-reveal data-reveal-delay="0.16"><span class="approach__n">03</span><h3>Built to last</h3><p>Careful technique and follow up visits, so treatment keeps doing its job for years.</p></li>
    </ol>
  </div>
</section>
<section class="facilities" aria-labelledby="fac-h">
  <div class="wrap">
    <div class="sec-head"><p class="eyebrow" data-reveal>Facilities</p><h2 id="fac-h" class="h2" data-split>Technology and hygiene<br>you can see.</h2></div>
    ${facilities()}
  </div>
</section>
<section class="gal" id="gallery" aria-labelledby="gal-h">
  <div class="wrap">
    <div class="sec-head sec-head--split"><div><p class="eyebrow" data-reveal>Clinic photos</p><h2 id="gal-h" class="h2" data-split>Inside the clinic.</h2></div><p class="lead" data-reveal>Every photograph here was taken at the clinic. Tap a photo to see it full size.</p></div>
    ${gallery()}
  </div>
</section>
<section class="community" aria-labelledby="com-h">
  <div class="wrap community__grid">
    <div><p class="eyebrow" data-reveal>Community</p><h2 id="com-h" class="h2" data-split>Care beyond<br>the clinic.</h2><p class="lead" data-reveal>The clinic runs dental health camps that spread oral health awareness across the community.</p></div>
    <ul class="community__list">${COMMUNITY.map((c, i) => `<li data-reveal data-reveal-delay="${i * 0.08}">${icon(['users-three', 'graduation-cap', 'hand-heart'][i])}<h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></li>`).join('')}</ul>
  </div>
</section>`;
  return {
    path: 'about.html', key: 'about', nav: 'about', og: 'about',
    title: "About Dr. Mandar Mahajan and the Clinic | Dr. Mahajan's Advanced Dental Clinic",
    ogTitle: 'About the clinic and Dr. Mandar Mahajan',
    description: 'Meet Dr. Mandar Mahajan (BDS) and see inside his dental clinic on Janta Bazar, CIDCO, Nashik: digital RVG X‑ray, strict sterilisation and modern chairs.',
    schema: [breadcrumbSchema(crumbs), clinicSchema()],
    content
  };
}

// ---------- TREATMENTS OVERVIEW ----------
export function treatmentsIndex(r) {
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: 'Treatments', href: 'treatments.html' }];
  const chapters = CHAPTERS.map((c, i) => {
    const list = TREATMENTS.filter((t) => t.chapter === i);
    return `
    <section class="chap chap--${c.tone}" aria-labelledby="chap-${i}">
      <div class="chap__head"><span class="chap__n">${c.n}</span><h2 id="chap-${i}" class="chap__title" data-split>${esc(c.title)}</h2><p>${esc(c.text)}</p></div>
      <ul class="chap__list" data-hover-list>${list.map((t) => `<li data-hover-img="${esc(mediaUrl(t.image, { ratio: 10 / 7, width: 800 }))}"><a href="${r}treatments/${t.slug}.html"><span class="chap__icon">${icon(t.icon)}</span><span class="chap__name">${esc(t.name)}</span><span class="chap__short">${esc(t.short)}</span><span class="chap__go">${arrow()}</span></a></li>`).join('')}</ul>
    </section>`;
  }).join('');
  const content = `
${pageHero({ r, crumbs, eyebrow: `${TREATMENTS.length} treatments`, title: 'Treatments,<br>explained.', lead: 'From routine checkups to implants and aligners. Every treatment starts with an examination, and every plan is explained before it begins.', actions: `<a class="btn btn--primary" href="${r}book.html?t=dental-checkup-and-cleaning" data-magnetic>Book a checkup ${arrow()}</a><a class="btn btn--ghost" href="#finder">Find the right treatment</a>` })}
<div class="wrap chaps">${chapters}</div>
<div class="hover-img" aria-hidden="true" data-hover-float><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt=""></div>
${finder(r, { tone: 'cobalt' })}`;
  return {
    path: 'treatments.html', key: 'treatments', nav: 'treatments', og: 'treatments',
    title: "Dental Treatments in CIDCO, Nashik | Dr. Mahajan's Advanced Dental Clinic",
    ogTitle: 'Dental treatments, explained',
    description: 'Checkups, fillings, root canal treatment, gum care, extractions, implants, crowns, dentures, braces, aligners, whitening and children\'s dentistry in CIDCO, Nashik.',
    schema: [breadcrumbSchema(crumbs)],
    content
  };
}

// ---------- TREATMENT DETAIL ----------
export function treatmentPage(t, r) {
  const chapter = CHAPTERS[t.chapter];
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: 'Treatments', href: 'treatments.html' }, { name: t.name, href: `treatments/${t.slug}.html` }];
  const toc = [['overview', 'Overview'], ['signs', t.signsTitle], ['steps', 'What happens'], ['aftercare', 'Aftercare'], ['questions', 'Questions']];
  const content = `
${pageHero({ r, crumbs, eyebrow: `${chapter.n} · ${chapter.title}`, title: esc(t.name), lead: esc(t.short), actions: `<a class="btn btn--primary" href="${r}book.html?t=${t.slug}" data-magnetic>Book this treatment ${arrow()}</a><a class="btn btn--ghost" href="tel:${SITE.phone}">${icon('phone')} Call the clinic</a>`, media: `<div class="arch">${img(t.image, { ratio: 4 / 5, sizes: '(min-width: 1024px) 40vw, 90vw', eager: true, priority: true })}</div>` })}
<section class="tx">
  <div class="wrap tx__grid">
    <article class="tx__main">
      <section class="tx__sec" id="overview" aria-labelledby="ov-h">
        <h2 id="ov-h" class="tx__h">Overview</h2>
        <p class="tx__lead" data-reveal>${esc(t.intro[0])}</p>
        ${t.intro.slice(1).map((p) => `<p data-reveal>${esc(p)}</p>`).join('')}
        <ul class="tags">${t.includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </section>
      <section class="tx__sec" id="signs" aria-labelledby="sg-h">
        <h2 id="sg-h" class="tx__h">${esc(t.signsTitle)}</h2>
        <ul class="checks">${t.signs.map((s) => `<li data-reveal>${icon('check-circle', { weight: 'fill' })}<span>${esc(s)}</span></li>`).join('')}</ul>
      </section>
      <section class="tx__sec" id="steps" aria-labelledby="st-h">
        <h2 id="st-h" class="tx__h">What happens</h2>
        <ol class="timeline">${t.steps.map((s, i) => `<li data-reveal><span class="timeline__n">${i + 1}</span><div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p></div></li>`).join('')}</ol>
      </section>
      <section class="tx__sec" id="aftercare" aria-labelledby="ac-h">
        <h2 id="ac-h" class="tx__h">Aftercare</h2>
        <ul class="care">${t.aftercare.map((s) => `<li data-reveal>${icon('first-aid')}<span>${esc(s)}</span></li>`).join('')}</ul>
      </section>
      <section class="tx__sec" id="questions" aria-labelledby="fq-h">
        <h2 id="fq-h" class="tx__h">Questions</h2>
        ${faqList(t.faqs.map(([q, a]) => ({ q, a })), { id: `faq-${t.slug}` })}
      </section>
      <p class="tx__note">${icon('info')} This page is general information about ${esc(t.name.toLowerCase())}. It does not replace an examination. Your own plan, timeline and fee are explained at your consultation.</p>
    </article>
    <aside class="tx__aside">
      <div class="tx__card">
        <p class="eyebrow">Book a visit</p>
        <h2 class="tx__card-title">${esc(t.name)}</h2>
        <p>Request a time online in about a minute. The clinic confirms by phone or WhatsApp.</p>
        <a class="btn btn--primary btn--block" href="${r}book.html?t=${t.slug}">Choose a time ${arrow()}</a>
        <a class="btn btn--ghost btn--block" href="tel:${SITE.phone}">${icon('phone')} ${SITE.phoneDisplay}</a>
        ${ext(wa(SITE.whatsapp, `Hello Dr. Mahajan's Advanced Dental Clinic, I have a question about ${t.name.toLowerCase()}.`), `${icon('whatsapp-logo')} Ask on WhatsApp`, 'btn btn--ghost btn--block')}
        <p class="tx__hours">${icon('clock')} ${esc(SITE.hours.label)}</p>
      </div>
      <nav class="tx__toc" aria-label="On this page"><p class="eyebrow">On this page</p><ol>${toc.map(([id, label]) => `<li><a href="#${id}">${esc(label)}</a></li>`).join('')}</ol></nav>
    </aside>
  </div>
</section>
<section class="related" aria-labelledby="rel-h">
  <div class="wrap">
    <div class="sec-head sec-head--split"><h2 id="rel-h" class="h2" data-split>Related<br>treatments.</h2><a class="link-arrow" href="${r}treatments.html" data-reveal>All treatments ${arrow()}</a></div>
    ${treatmentCards(t.related, r)}
  </div>
</section>`;
  const procedure = {
    '@context': 'https://schema.org',
    '@type': 'MedicalWebPage',
    url: abs(`treatments/${t.slug}.html`),
    name: t.metaTitle,
    description: t.metaDesc,
    inLanguage: SITE.lang,
    audience: { '@type': 'Patient' },
    about: {
      '@type': 'MedicalProcedure',
      name: t.name,
      description: t.short,
      howPerformed: t.steps.map((s) => `${s.t}: ${s.d}`).join(' '),
      followup: t.aftercare.join('. ')
    },
    provider: { '@id': `${SITE.url}/#clinic` }
  };
  return {
    path: `treatments/${t.slug}.html`, key: 'treatment', nav: 'treatments', og: t.slug, preselect: t.slug,
    title: `${t.metaTitle} | Dr. Mahajan's`,
    ogTitle: t.name,
    description: t.metaDesc,
    schema: [breadcrumbSchema(crumbs), procedure],
    content
  };
}

// ---------- FAQ ----------
export function faqPage(r) {
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: 'Questions', href: 'faq.html' }];
  const content = `
${pageHero({ r, crumbs, eyebrow: 'Questions', title: 'Everything you<br>wanted to ask.', lead: 'Visits, timings, treatments, children and aftercare. Search below, or call the clinic if your question is not here.' })}
<section class="faqpage">
  <div class="wrap faqpage__grid">
    ${faqList(FAQS, { id: 'faq', search: true })}
    <aside class="faqpage__aside"><div class="tx__card"><p class="eyebrow">Still unsure?</p><h2 class="tx__card-title">Ask the clinic</h2><p>Call or message during opening hours. ${esc(SITE.hours.label)}.</p><a class="btn btn--primary btn--block" href="tel:${SITE.phone}">${icon('phone')} ${SITE.phoneDisplay}</a>${ext(wa(SITE.whatsapp, "Hello Dr. Mahajan's Advanced Dental Clinic, I have a question."), `${icon('whatsapp-logo')} WhatsApp`, 'btn btn--ghost btn--block')}</div></aside>
  </div>
</section>`;
  return {
    path: 'faq.html', key: 'faq', nav: 'faq', og: 'faq',
    title: "Dental Questions and Answers | Dr. Mahajan's Advanced Dental Clinic, Nashik",
    ogTitle: 'Questions and answers',
    description: 'Answers about clinic timings, booking, costs, root canals, implants, braces, whitening, children\'s visits and aftercare at Dr. Mahajan\'s Advanced Dental Clinic, Nashik.',
    schema: [breadcrumbSchema(crumbs), {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
    }],
    content
  };
}

// ---------- CONTACT ----------
export function contact(r) {
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: 'Contact', href: 'contact.html' }];
  const content = `
${pageHero({ r, crumbs, eyebrow: 'Contact', title: 'Visit the<br>clinic.', lead: `${esc(SITE.address.line1)}, ${esc(SITE.address.area)}, ${esc(SITE.address.city)} ${esc(SITE.address.postal)}. ${esc(SITE.address.landmark)}.`, actions: `<a class="btn btn--primary" href="${r}book.html" data-magnetic>Book a visit ${arrow()}</a>${ext(SITE.mapsUrl, `${icon('navigation-arrow')} Get directions`, 'btn btn--ghost')}` })}
<section class="contact">
  <div class="wrap contact__grid">
    <article class="ccard">
      <span class="ccard__icon">${icon('map-pin')}</span>
      <h2>Address</h2>
      <address>${esc(SITE.address.line1)},<br>${esc(SITE.address.area)}, ${esc(SITE.address.city)} ${esc(SITE.address.postal)}, ${esc(SITE.address.region)}</address>
      <p class="muted">${esc(SITE.address.landmark)}</p>
      ${ext(SITE.mapsUrl, `Open in Google Maps ${icon('arrow-up-right')}`, 'link-arrow')}
    </article>
    <article class="ccard">
      <span class="ccard__icon">${icon('phone')}</span>
      <h2>Call or WhatsApp</h2>
      <p class="ccard__big"><a href="tel:${SITE.phone}">${SITE.phoneDisplay}</a></p>
      <p class="muted">Calls and messages are answered during opening hours.</p>
      ${ext(wa(SITE.whatsapp, "Hello Dr. Mahajan's Advanced Dental Clinic, I'd like to book a visit."), `Message on WhatsApp ${icon('arrow-up-right')}`, 'link-arrow')}
    </article>
    <article class="ccard">
      <span class="ccard__icon">${icon('clock')}</span>
      <h2>Opening hours</h2>
      ${hoursTable('hours')}
    </article>
  </div>
  <div class="wrap mapwrap">
    <div class="map" data-map data-src="${esc(SITE.mapsEmbed)}">
      <div class="map__cover">
        ${img('storefront', { ratio: 16 / 9, sizes: '(min-width: 1024px) 70vw, 100vw', alt: '' })}
        <div class="map__cta">
          <p><b>The clinic is on Janta Bazar, CIDCO.</b><br>Opposite Bombay Tailor, near Laxmi Sweets.</p>
          <button class="btn btn--lime" type="button" data-map-load>${icon('map-trifold')} Show the map</button>
          <p class="map__note">The map is loaded from Google only when you ask for it.</p>
        </div>
      </div>
    </div>
    <aside class="tips">
      <h2 class="tips__title">Before your visit</h2>
      <ul>
        <li>${icon('file-text')}<span>Bring any previous dental X‑rays or reports.</span></li>
        <li>${icon('pill')}<span>Bring a list of the medicines you take.</span></li>
        <li>${icon('heartbeat')}<span>Tell the doctor about diabetes, heart conditions, allergies or pregnancy.</span></li>
        <li>${icon('clock-countdown')}<span>Arrive a few minutes early for your first visit.</span></li>
      </ul>
    </aside>
  </div>
</section>`;
  return {
    path: 'contact.html', key: 'contact', nav: 'contact', og: 'contact',
    title: "Contact and Directions | Dr. Mahajan's Advanced Dental Clinic, CIDCO Nashik",
    ogTitle: 'Visit the clinic in CIDCO, Nashik',
    description: `Find Dr. Mahajan's Advanced Dental Clinic at ${SITE.address.line1}, CIDCO, Nashik 422008. Open ${SITE.hours.label}. Call ${SITE.phoneDisplay}.`,
    schema: [breadcrumbSchema(crumbs), clinicSchema()],
    content
  };
}

// ---------- CANCEL (PHP hosting only) ----------
export function cancelPage(r) {
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: 'Cancel a booking', href: 'cancel.html' }];
  const content = `
${pageHero({ r, crumbs, eyebrow: 'Your booking', title: 'Cancel a booking.', lead: 'Enter the reference from your booking and the mobile number you used. To change the time, cancel and book again, or call the clinic.', tone: 'compact' })}
<section class="bookpage">
  <div class="wrap bookpage__grid">
    <div class="bk cancelbox" data-cancel>
      <form class="cancel__form" novalidate data-cancel-form>
        <h2 class="bk__title">Find your booking</h2>
        <div class="bk__fields">
          <div class="field">
            <label for="cx-ref">Booking reference</label>
            <input id="cx-ref" name="ref" type="text" autocomplete="off" autocapitalize="characters" maxlength="12" placeholder="MDC-7UM8N5" required aria-describedby="cx-ref-err cx-ref-help">
            <p class="field__help" id="cx-ref-help">It is on your confirmation screen, email and calendar entry.</p>
            <p class="field__err" id="cx-ref-err" hidden></p>
          </div>
          <div class="field">
            <label for="cx-phone">Mobile number</label>
            <div class="field__prefix"><span>+91</span><input id="cx-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="18" required aria-describedby="cx-phone-err"></div>
            <p class="field__err" id="cx-phone-err" hidden></p>
          </div>
        </div>
        <p class="bk__error" data-cancel-error role="alert" hidden></p>
        <div class="bk__foot"><p class="bk__status" data-cancel-status aria-live="polite"></p><button class="btn btn--primary" type="submit">Cancel my appointment ${arrow()}</button></div>
      </form>
      <div class="bk__done" data-cancel-done hidden tabindex="-1">
        <span class="bk__done-icon">${icon('check', { weight: 'bold' })}</span>
        <h2 class="bk__done-title">Appointment cancelled</h2>
        <p class="bk__done-text" data-cancel-text></p>
        <div class="bk__done-actions"><a class="btn btn--primary" href="${r}book.html">Book another time ${arrow()}</a><a class="btn btn--ghost" href="${r}index.html">Back to home</a></div>
      </div>
    </div>
    <aside class="bookpage__aside">
      <div class="tx__card">
        <p class="eyebrow">Prefer to talk?</p>
        <p class="tx__card-title">${SITE.phoneDisplay}</p>
        <a class="btn btn--ghost btn--block" href="tel:${SITE.phone}">${icon('phone')} Call the clinic</a>
        ${ext(wa(SITE.whatsapp, "Hello Dr. Mahajan's Advanced Dental Clinic, I need to change my appointment."), `${icon('whatsapp-logo')} WhatsApp`, 'btn btn--ghost btn--block')}
      </div>
    </aside>
  </div>
</section>`;
  return {
    path: 'cancel.html', key: 'cancel', nav: '', og: 'book', noindex: true,
    title: "Cancel a Booking | Dr. Mahajan's Advanced Dental Clinic",
    description: "Cancel your appointment at Dr. Mahajan's Advanced Dental Clinic with your booking reference and mobile number.",
    schema: [breadcrumbSchema(crumbs)],
    content
  };
}

// ---------- BOOK ----------
export function bookPage(r) {
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: 'Book a visit', href: 'book.html' }];
  const content = `
${pageHero({ r, crumbs, eyebrow: 'Online booking', title: 'Book a visit.', lead: 'Choose a reason, a day and a time. The clinic confirms every request by phone or WhatsApp.', tone: 'compact' })}
<section class="bookpage">
  <div class="wrap bookpage__grid">
    <div class="bookpage__widget">${booking(r, { heading: 'h2' })}</div>
    <aside class="bookpage__aside">
      <div class="next">
        <h2 class="next__title">What happens next</h2>
        <ol>
          <li><span>1</span><div><b>You send a request</b><p>Pick a reason, day and time, and add your details.</p></div></li>
          <li><span>2</span><div><b>The clinic confirms</b><p>You get a call or WhatsApp message to confirm the time.</p></div></li>
          <li><span>3</span><div><b>Your visit</b><p>Examination first, then your options and fees explained.</p></div></li>
        </ol>
      </div>
      <div class="tx__card">
        <p class="eyebrow">Prefer to talk?</p>
        <p class="tx__card-title">${SITE.phoneDisplay}</p>
        <a class="btn btn--ghost btn--block" href="tel:${SITE.phone}">${icon('phone')} Call the clinic</a>
        ${ext(wa(SITE.whatsapp, "Hello Dr. Mahajan's Advanced Dental Clinic, I'd like to book a visit."), `${icon('whatsapp-logo')} WhatsApp`, 'btn btn--ghost btn--block')}
        ${hoursTable('hours hours--compact')}
      </div>
    </aside>
  </div>
</section>`;
  return {
    path: 'book.html', key: 'book', nav: 'book', og: 'book',
    title: "Book a Dental Appointment Online | Dr. Mahajan's Advanced Dental Clinic, Nashik",
    ogTitle: 'Book a visit online',
    description: 'Request a dental appointment online at Dr. Mahajan\'s Advanced Dental Clinic, CIDCO, Nashik. Choose a reason, day and time. Open Monday to Saturday.',
    schema: [breadcrumbSchema(crumbs)],
    bodyClass: 'is-book',
    content
  };
}

// ---------- LEGAL ----------
function legal(r, { path, key, title, heading, lead, body }) {
  const crumbs = [{ name: 'Home', href: 'index.html' }, { name: heading, href: path }];
  return {
    path, key, nav: '', og: 'default', title, description: lead,
    schema: [breadcrumbSchema(crumbs)],
    content: `${pageHero({ r, crumbs, eyebrow: 'Legal', title: heading, lead, tone: 'compact' })}
<section class="prose-wrap"><div class="wrap"><div class="prose">${body}<p class="prose__updated">Last updated: 9 December 2026</p></div></div></section>`
  };
}

export function privacy(r) {
  return legal(r, {
    path: 'privacy.html', key: 'privacy', heading: 'Privacy policy',
    title: "Privacy Policy | Dr. Mahajan's Advanced Dental Clinic",
    lead: 'How this website handles the information you share when you request an appointment.',
    body: `
<h2>Who we are</h2>
<p>This website belongs to ${esc(SITE.name)}, ${esc(SITE.address.line1)}, ${esc(SITE.address.area)}, ${esc(SITE.address.city)} ${esc(SITE.address.postal)}, ${esc(SITE.address.region)}, India. You can contact the clinic on <a href="tel:${SITE.phone}">${SITE.phoneDisplay}</a>.</p>
<h2>What we collect</h2>
<p>When you request an appointment, we collect your name, mobile number, the reason for your visit, your preferred day and time, who the appointment is for and any note you choose to add${hasApi() ? '. You can also give an email address to receive a confirmation and a reminder' : ''}. We ask only for what we need to arrange your visit.</p>
<p>Please do not share detailed medical records through the website. The doctor will take your history in person.</p>
<h2>How we use it</h2>
<ul><li>To contact you by phone or WhatsApp to confirm, change or remind you of your appointment.</li><li>To prepare for your visit.</li></ul>
<p>We do not sell your information and we do not use it for advertising.</p>
<h2>WhatsApp</h2>
<p>If you choose to send your request on WhatsApp, the message is delivered through WhatsApp and is also subject to WhatsApp's own privacy policy.</p>
<h2>Where your request is stored</h2>
${hasApi()
  ? `<p>Requests sent through the website form are stored on the clinic's web server and are visible only to the clinic's staff. They are deleted automatically ${retentionText()} after the appointment date. You can cancel an upcoming appointment yourself on the <a href="cancel.html">cancel page</a>. If the booking server cannot be reached, the form offers to send your request on WhatsApp instead.</p>`
  : `<p>When you finish the booking form, a copy of your request is sent to the clinic through the website's form service (Netlify Forms), and your request opens in WhatsApp so you can send it there too. The clinic keeps requests with its appointment records for as long as needed and then deletes them.</p>`}
<h2>Cookies and analytics</h2>
<p>This website does not use advertising or analytics cookies. Your browser may store a short draft of the booking form on your own device so that you do not lose it if you leave the page. It is removed when you close the tab.</p>
<h2>Content from other services</h2>
<p>${hasLocalMedia() ? 'Every photograph and the background video are served from this website.' : 'Some photographs and the background video are delivered by external image and video services.'} The map on the contact page is provided by Google and loads only when you choose to show it. ${hasLocalMedia() ? 'Google' : 'These services'} may receive your IP address when ${hasLocalMedia() ? 'it delivers' : 'they deliver'} the content.</p>
<h2>Your choices</h2>
<p>You can ask the clinic to see, correct or delete the information you shared by calling ${SITE.phoneDisplay}. We handle personal data in line with the Digital Personal Data Protection Act, 2023.</p>`
  });
}

export function terms(r) {
  return legal(r, {
    path: 'terms.html', key: 'terms', heading: 'Terms of use',
    title: "Terms of Use | Dr. Mahajan's Advanced Dental Clinic",
    lead: 'The terms that apply when you use this website and request an appointment.',
    body: `
<h2>General information only</h2>
<p>The information on this website is general and is meant to help you understand dental treatment. It is not medical advice and it does not replace an examination by a dentist. Treatment plans, timelines and fees depend on your own examination.</p>
<h2>Appointment requests</h2>
<p>A request sent through this website is not a confirmed appointment. The clinic confirms every appointment by phone or WhatsApp. If the time you chose is not available, the clinic will offer another.</p>
<h2>Emergencies</h2>
<p>This website is not monitored around the clock. If you have facial swelling, fever, heavy bleeding, or difficulty swallowing or breathing, seek urgent medical care straight away.</p>
<h2>Photographs</h2>
<p>Photographs of the clinic and its team belong to ${esc(SITE.name)}. Some illustrative photographs and the background video are licensed stock media and do not show the clinic's patients.</p>
<h2>Changes</h2>
<p>We may update this website and these terms from time to time. The date below shows when they were last changed.</p>
<h2>Contact</h2>
<p>${esc(SITE.name)}, ${esc(SITE.address.line1)}, ${esc(SITE.address.area)}, ${esc(SITE.address.city)} ${esc(SITE.address.postal)}. Phone <a href="tel:${SITE.phone}">${SITE.phoneDisplay}</a>.</p>`
  });
}

// ---------- 404 ----------
export function notFound(r) {
  return {
    path: '404.html', key: 'notfound', nav: '', og: 'default', noindex: true,
    title: "Page not found | Dr. Mahajan's Advanced Dental Clinic",
    description: 'This page could not be found.',
    bodyClass: 'is-404',
    content: `
<section class="nf">
  <div class="wrap nf__inner">
    <p class="nf__code" aria-hidden="true">4${toothMark('nf__tooth')}4</p>
    <h1 class="nf__title hero-in">This page has gone<br>missing, like a tooth.</h1>
    <p class="nf__lead hero-in hero-in--3">The link may be old or mistyped. Here are some places to start instead.</p>
    <div class="nf__actions hero-in hero-in--4">
      <a class="btn btn--primary" href="${r}index.html">Back to home ${arrow()}</a>
      <a class="btn btn--ghost" href="${r}treatments.html">Treatments</a>
      <a class="btn btn--ghost" href="${r}book.html">Book a visit</a>
    </div>
  </div>
</section>`
  };
}
