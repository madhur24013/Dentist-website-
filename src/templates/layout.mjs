import { SITE, NAV } from '../data/site.mjs';
import { TREATMENTS } from '../data/treatments.mjs';
import { csp } from '../data/security.mjs';
import { esc, attrs, icon, toothMark, img, jsonld, ext, wa, hasApi } from '../lib/html.mjs';

const year = new Date(SITE.updated).getFullYear();
const DAYS = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 0]];

export function hoursTable(cls = 'hours') {
  const rows = DAYS.map(([d, n]) => {
    const open = SITE.hours.days.includes(n);
    return `<tr data-day="${n}"><th scope="row">${d}</th><td>${open ? '10 AM to 2 PM<span class="sep">·</span>5 PM to 9 PM' : 'Closed'}</td></tr>`;
  }).join('');
  return `<table class="${cls}"><caption class="sr-only">Clinic opening hours</caption><tbody>${rows}</tbody></table>`;
}

function header(r, navKey) {
  const links = NAV.map((n) => {
    const current = navKey === n.label.toLowerCase();
    if (n.mega) {
      return `<li class="nav__item nav__item--mega"><button class="nav__link" type="button" aria-expanded="false" aria-controls="mega" data-mega-toggle${current ? ' aria-current="page"' : ''}>Treatments${icon('caret-down', { cls: 'nav__caret' })}</button></li>`;
    }
    return `<li class="nav__item"><a class="nav__link" href="${r}${n.href}"${current ? ' aria-current="page"' : ''}>${n.label}</a></li>`;
  }).join('');
  const megaLinks = TREATMENTS.map((t) => `<li><a class="mega__link" href="${r}treatments/${t.slug}.html"><span class="mega__icon">${icon(t.icon)}</span><span><b>${esc(t.name)}</b><small>${esc(t.short)}</small></span></a></li>`).join('');
  return `
<header class="hdr" data-header>
  <div class="hdr__bar">
    <a class="brand" href="${r}index.html">
      <span class="brand__mark">${toothMark()}</span>
      <span class="brand__text"><b>Mahajan's</b> <small>Advanced Dental Clinic</small></span>
    </a>
    <nav class="nav" aria-label="Main"><ul class="nav__list">${links}</ul></nav>
    <div class="hdr__actions">
      <a class="hdr__phone" href="tel:${SITE.phone}">${icon('phone')}<span>${SITE.phoneDisplay}</span></a>
      <a class="btn btn--primary btn--sm" href="${r}book.html" data-magnetic>Book a visit</a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu" data-menu-toggle><span></span><span></span></button>
    </div>
  </div>
  <div class="mega" id="mega" hidden data-mega>
    <div class="mega__inner">
      <div class="mega__head"><p class="eyebrow">Treatments</p><a class="link-arrow" href="${r}treatments.html">All treatments ${icon('arrow-right')}</a></div>
      <ul class="mega__list">${megaLinks}</ul>
      <a class="mega__promo" href="${r}treatments.html#finder">
        <span class="mega__promo-img">${img('consult', { ratio: 4 / 3, sizes: '320px', widths: [400, 640] })}</span>
        <span class="mega__promo-text"><b>Not sure what you need?</b><span>Tell us what is bothering you and we will point you to the right treatment.</span><span class="link-arrow">Try the finder ${icon('arrow-right')}</span></span>
      </a>
    </div>
  </div>
</header>
<div class="menu" id="menu" hidden data-menu>
  <div class="menu__inner">
    <nav aria-label="Mobile"><ul class="menu__list">
      <li><a href="${r}index.html">Home</a></li>
      <li><a href="${r}treatments.html">Treatments</a></li>
      <li><a href="${r}about.html">About</a></li>
      <li><a href="${r}about.html#gallery">Clinic</a></li>
      <li><a href="${r}faq.html">FAQ</a></li>
      <li><a href="${r}contact.html">Contact</a></li>
    </ul></nav>
    <details class="menu__sub"><summary>All treatments ${icon('plus')}</summary><ul>${TREATMENTS.map((t) => `<li><a href="${r}treatments/${t.slug}.html">${esc(t.name)}</a></li>`).join('')}</ul></details>
    <div class="menu__foot">
      <a class="btn btn--lime" href="${r}book.html">Book a visit ${icon('arrow-right')}</a>
      <p>${esc(SITE.hours.label)}</p>
      <p><a href="tel:${SITE.phone}">${SITE.phoneDisplay}</a></p>
    </div>
  </div>
</div>`;
}

function footer(r, page) {
  const tl = TREATMENTS.map((t) => `<li><a href="${r}treatments/${t.slug}.html">${esc(t.name)}</a></li>`).join('');
  const hasBooking = page.key === 'home' || page.key === 'book';
  const waLink = ext(wa(SITE.whatsapp, "Hello Dr. Mahajan's Advanced Dental Clinic, I have a question."), `${icon('whatsapp-logo')} WhatsApp`, 'btn btn--ghost-light');
  const cta = hasBooking
    ? `<p class="ftr__cta-title" data-split>Questions before<br>you book?</p>
    <div class="ftr__cta-actions">
      <a class="btn btn--lime" href="tel:${SITE.phone}" data-magnetic>${icon('phone')} Call ${SITE.phoneDisplay}</a>
      ${waLink}
    </div>`
    : `<div class="ftr__cta-head">
      <p class="ftr__cta-title" data-split>Ready when<br>you are.</p>
      <p class="ftr__cta-text">Request a visit online in about a minute. The clinic confirms every request by phone or WhatsApp.</p>
    </div>
    <div class="ftr__cta-actions">
      <a class="btn btn--lime" href="${r}book.html${page.preselect ? `?t=${page.preselect}` : ''}" data-magnetic>Book a visit ${icon('arrow-right')}</a>
      <a class="btn btn--ghost-light" href="tel:${SITE.phone}">${icon('phone')} ${SITE.phoneDisplay}</a>
      ${waLink}
    </div>`;
  return `
<footer class="ftr">
  <div class="wrap ftr__cta">
    ${cta}
  </div>
  <div class="wrap ftr__grid">
    <div class="ftr__col ftr__col--brand">
      <a class="brand brand--light" href="${r}index.html"><span class="brand__mark">${toothMark()}</span><span class="brand__text"><b>Mahajan's</b> <small>Advanced Dental Clinic</small></span></a>
      <address>${esc(SITE.address.line1)},<br>${esc(SITE.address.area)}, ${esc(SITE.address.city)} ${esc(SITE.address.postal)}<br><span class="muted">${esc(SITE.address.landmark)}</span></address>
      ${ext(SITE.mapsUrl, `Get directions ${icon('arrow-up-right')}`, 'link-arrow')}
    </div>
    <div class="ftr__col">
      <h2 class="ftr__h">Hours</h2>
      ${hoursTable('hours hours--dark')}
    </div>
    <div class="ftr__col">
      <h2 class="ftr__h">Treatments</h2>
      <ul class="ftr__links">${tl}</ul>
    </div>
    <div class="ftr__col">
      <h2 class="ftr__h">Explore</h2>
      <ul class="ftr__links">
        <li><a href="${r}about.html">About the clinic</a></li>
        <li><a href="${r}about.html#gallery">Clinic photos</a></li>
        <li><a href="${r}faq.html">Questions</a></li>
        <li><a href="${r}contact.html">Contact and directions</a></li>
        <li><a href="${r}book.html">Book a visit</a></li>${hasApi() ? `\n        <li><a href="${r}cancel.html">Cancel a booking</a></li>` : ''}
        <li>${ext(SITE.instagram, 'Instagram')}</li>
      </ul>
    </div>
  </div>
  <div class="ftr__mark" aria-hidden="true" data-wordmark>Mahajan's</div>
  <div class="wrap ftr__legal">
    <p>© ${year} ${esc(SITE.name)}</p>
    <ul><li><a href="${r}privacy.html">Privacy</a></li><li><a href="${r}terms.html">Terms</a></li><li><a href="${r}sitemap.xml">Sitemap</a></li></ul>
    <p>Website by <b>${esc(SITE.credit)}</b></p>
  </div>
  <p class="wrap ftr__credits">Clinic photographs: ${esc(SITE.name)}. Stock photographs: Unsplash. Video: Mixkit. Information on this website is general and does not replace an examination.</p>
</footer>
<nav class="mbar" aria-label="Quick actions">
  <a href="tel:${SITE.phone}">${icon('phone')}<span>Call</span></a>
  ${ext(wa(SITE.whatsapp, "Hello Dr. Mahajan's Advanced Dental Clinic, I'd like to book a visit."), `${icon('whatsapp-logo')}<span>WhatsApp</span>`)}
  <a class="mbar__book" href="${r}book.html">${icon('calendar-check')}<span>Book</span></a>
</nav>
<div class="lb" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="Photo viewer" data-lightbox>
  <figure class="lb__fig"><img class="lb__img" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="" data-lb-img><figcaption class="lb__cap" data-lb-cap></figcaption></figure>
  <button class="lb__btn lb__close" type="button" aria-label="Close photo viewer" data-lb-close>${icon('x')}</button>
  <button class="lb__btn lb__prev" type="button" aria-label="Previous photo" data-lb-prev>${icon('arrow-left')}</button>
  <button class="lb__btn lb__next" type="button" aria-label="Next photo" data-lb-next>${icon('arrow-right')}</button>
</div>
<div class="cursor" aria-hidden="true" data-cursor-el><span data-cursor-label>View</span></div>`;
}

export function layout(page, ctx) {
  const r = ctx.root;
  const canonical = `${SITE.url}/${page.path === 'index.html' ? '' : page.path}`;
  const og = `${SITE.url}/assets/og/${page.og || 'default'}.jpg`;
  const title = page.title;
  return `<!doctype html>
<html lang="${SITE.lang}" data-page="${esc(page.key)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="${esc(csp({ meta: true, localMedia: ctx.localMedia }))}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="${page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
<meta name="theme-color" content="#F5F0E7">
<meta name="author" content="${esc(SITE.name)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(page.ogTitle || title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(page.ogTitle || title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.ogTitle || title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${esc(og)}">
<link rel="icon" href="${r}favicon.ico" sizes="32x32">
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${r}apple-touch-icon.png">
<link rel="manifest" href="${r}site.webmanifest">
<link rel="preload" href="${r}${ctx.font}" as="font" type="font/woff2" crossorigin>
${ctx.localMedia ? '' : '<link rel="preconnect" href="https://images.unsplash.com">\n<link rel="preconnect" href="https://lh3.googleusercontent.com">'}
${(page.preload || []).join('\n')}
<link rel="stylesheet" href="${r}${ctx.css}">
<script src="${r}${ctx.js}" defer></script>
${ctx.api ? `<meta name="booking-api" content="${r}api/">` : '<meta name="booking-record" content="netlify">'}
${(page.schema || []).map(jsonld).join('\n')}
</head>
<body class="${esc(page.bodyClass || '')}">
<a class="skip" href="#main">Skip to content</a>
${header(r, page.nav)}
<main id="main" tabindex="-1">
${page.content}
</main>
${footer(r, page)}
</body>
</html>
`;
}
