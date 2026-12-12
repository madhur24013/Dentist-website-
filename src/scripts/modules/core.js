import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { qs, qsa, reducedMotion, finePointer, scroller, scrollToEl } from '../util.js';

gsap.registerPlugin(ScrollTrigger);

// ---------- smooth scrolling ----------
export function initSmooth() {
  if (reducedMotion()) return;
  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: false });
  scroller.lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

// In page anchors scroll smoothly and move focus for keyboard users.
export function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href, location.href);
    if (url.pathname !== location.pathname || !url.hash || url.hash === '#') return;
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    scrollToEl(target, target.id === 'top' ? 0 : -96);
    history.pushState(null, '', url.hash);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
  // Arriving with a hash: let the browser jump, then correct for the fixed header.
  if (location.hash) {
    const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t) window.addEventListener('load', () => setTimeout(() => scrollToEl(t, -96), 60), { once: true });
  }
}

// ---------- image fallbacks ----------
export function initImages() {
  const fail = (img) => {
    if (img.dataset.fallback && !img.dataset.fellBack) {
      img.dataset.fellBack = '1';
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.src = img.dataset.fallback;
      return;
    }
    img.classList.add('is-broken');
    img.parentElement?.classList.add('media-failed');
  };
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG') fail(t);
  }, true);
  qsa('img').forEach((img) => {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail(img);
  });
}

// ---------- opening hours and live status (always in Nashik time) ----------
export function nashikNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short'
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
    day: days[get('weekday')]
  };
}

export function initHours() {
  const now = nashikNow();
  qsa(`.hours tr[data-day="${now.day}"]`).forEach((tr) => tr.classList.add('is-today'));
}

// ---------- click to load map (privacy and speed) ----------
export function initMap() {
  qsa('[data-map]').forEach((box) => {
    const btn = qs('[data-map-load]', box);
    btn?.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.src = box.dataset.src;
      frame.title = "Map showing Dr. Mahajan's Advanced Dental Clinic in CIDCO, Nashik";
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      frame.setAttribute('allowfullscreen', '');
      box.append(frame);
      frame.addEventListener('load', () => qs('.map__cover', box)?.remove(), { once: true });
      btn.disabled = true;
      btn.textContent = 'Loading map…';
    });
  });
}

// ---------- table of contents highlight on treatment pages ----------
export function initToc() {
  const links = qsa('.tx__toc a');
  if (!links.length || !('IntersectionObserver' in window)) return;
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        links.forEach((a) => a.classList.remove('is-active'));
        map.get(en.target.id)?.classList.add('is-active');
      }
    });
  }, { rootMargin: '-35% 0px -60% 0px' });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

// ---------- custom cursor (desktop only) ----------
export function initCursor() {
  const el = qs('[data-cursor-el]');
  if (!el || !finePointer() || reducedMotion()) return;
  const label = qs('[data-cursor-label]', el);
  const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
  const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
  const dark = '.hero, .doc, .ftr, .book, .panel--ink, .panel--cobalt, .finder--cobalt, .tx__card, .tips, .menu, .chap--ink, .chap--cobalt, .lb';
  window.addEventListener('pointermove', (e) => { el.style.opacity = '1'; x(e.clientX); y(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor]');
    el.classList.toggle('is-big', !!t);
    if (t) label.textContent = t.dataset.cursor;
    el.classList.toggle('is-on-dark', !!e.target.closest(dark));
  });
  document.documentElement.addEventListener('pointerleave', () => { el.style.opacity = '0'; });
}

// ---------- floating image that follows the pointer over lists ----------
export function initHoverImages() {
  if (!finePointer() || reducedMotion()) return;
  qsa('[data-hover-list]').forEach((list) => {
    const scope = list.closest('section, main') || document;
    const float = qs('[data-hover-float]', scope.parentElement || document) || qs('[data-hover-float]');
    if (!float) return;
    const img = qs('img', float);
    const x = gsap.quickTo(float, 'x', { duration: 0.6, ease: 'power3' });
    const y = gsap.quickTo(float, 'y', { duration: 0.6, ease: 'power3' });
    list.addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); });
    qsa('[data-hover-img]', list).forEach((item) => {
      item.addEventListener('pointerenter', () => {
        if (img.getAttribute('src') !== item.dataset.hoverImg) img.src = item.dataset.hoverImg;
        gsap.to(float, { opacity: 1, scale: 1, rotate: -4, duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
      });
    });
    list.addEventListener('pointerleave', () => gsap.to(float, { opacity: 0, scale: 0.6, rotate: 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto' }));
  });
}
