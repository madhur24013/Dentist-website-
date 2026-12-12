import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { qs, qsa, reducedMotion, finePointer } from '../util.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const belowFold = (el) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

export function initMotion() {
  // Keep ScrollTrigger in sync with layout changes from accordions and steps.
  let t;
  window.addEventListener('layout:change', () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 180); });
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  if (reducedMotion()) return;
  document.documentElement.classList.add('motion');

  reveals();
  splitHeadings();
  lineHeadings();
  heroDepth();
  marquee();
  doctor();
  story();
  processRows();
  parallaxBackgrounds();
  wordmark();
  magnetic();
}

// Fade and rise for content blocks, once, as they enter.
function reveals() {
  qsa('[data-reveal]').forEach((el) => {
    if (!belowFold(el)) return;
    gsap.from(el, {
      y: 36, opacity: 0, duration: 1.05, ease: 'power3.out',
      delay: Number(el.dataset.revealDelay || 0),
      scrollTrigger: { trigger: el, start: 'top 90%', once: true }
    });
  });
  qsa('[data-reveal-img]').forEach((el) => {
    if (!belowFold(el)) return;
    const img = qs('img', el);
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', clearProps: 'clipPath' });
    if (img) tl.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: 'expo.out', clearProps: 'transform' }, 0.1);
  });
}

// Headings split into masked lines that rise one after another.
function splitHeadings() {
  const run = () => qsa('[data-split]').forEach((el) => {
    if (!belowFold(el)) return;
    const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line', aria: 'none' });
    gsap.from(split.lines, {
      yPercent: 108, duration: 1.15, ease: 'expo.out', stagger: 0.09,
      scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      onComplete: () => split.revert()
    });
  });
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(run);
  else run();
}

// Headings already built from masked .ln lines.
function lineHeadings() {
  qsa('.doc__name, .clinic__title').forEach((h) => {
    gsap.from(qsa('.ln > span', h), {
      yPercent: 112, duration: 1.25, ease: 'expo.out', stagger: 0.1,
      scrollTrigger: { trigger: h, start: 'top 85%', once: true }
    });
  });
}

function heroDepth() {
  const hero = qs('.hero');
  if (!hero) return;
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.hero__media', { scale: 1.12, yPercent: 8, ease: 'none', scrollTrigger: st });
  gsap.to('.hero__inner', { yPercent: -18, opacity: 0, ease: 'none', scrollTrigger: st });
  gsap.to('.hero__shade', { opacity: 0.85, ease: 'none', scrollTrigger: st });
}

// Marquee rows speed up and change direction with scroll velocity.
function marquee() {
  const rows = qsa('[data-mq]');
  if (!rows.length) return;
  const tweens = rows.map((r) => (r.hasAttribute('data-mq-reverse')
    ? gsap.fromTo(r, { xPercent: -50 }, { xPercent: 0, duration: 46, ease: 'none', repeat: -1 })
    : gsap.to(r, { xPercent: -50, duration: 42, ease: 'none', repeat: -1 })));
  let dir = 1;
  ScrollTrigger.create({
    trigger: rows[0].parentElement, start: 'top bottom', end: 'bottom top',
    onToggle: (s) => tweens.forEach((tw) => (s.isActive ? tw.play() : tw.pause())),
    onUpdate: (s) => {
      const v = s.getVelocity();
      if (v) dir = v > 0 ? 1 : -1;
      const boost = 1 + Math.min(Math.abs(v) / 320, 5);
      gsap.to(tweens, { timeScale: dir * boost, duration: 0.2, overwrite: true });
      gsap.to(tweens, { timeScale: dir, duration: 1.2, delay: 0.25, ease: 'power2.out' });
    }
  });
}

function doctor() {
  const sec = qs('.doc');
  if (!sec) return;
  const st = { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true };
  gsap.fromTo('.doc__name .ln:nth-child(1) > span', { xPercent: 2 }, { xPercent: -6, ease: 'none', scrollTrigger: st });
  gsap.fromTo('.doc__name .ln:nth-child(2) > span', { xPercent: -4 }, { xPercent: 5, ease: 'none', scrollTrigger: st });
  const img = qs('.doc__photo img');
  if (img) gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.doc__photo', start: 'top bottom', end: 'bottom top', scrub: true } });
}

// Horizontal treatment story, pinned, on large screens only.
function story() {
  const track = qs('[data-story-track]');
  if (!track) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 1024px)', () => {
    // Layout switches to the horizontal track only while this runs (see .hstory in main.css).
    document.documentElement.classList.add('hstory');
    const section = track.parentElement;
    const distance = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    qsa('.panel:not(.panel--intro)', track).forEach((p) => {
      gsap.from(qs('.panel__num', p), { xPercent: 70, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'left left', scrub: true } });
      gsap.from(qs('.panel__media', p), { clipPath: 'inset(100% 0 0 0)', duration: 1.3, ease: 'expo.inOut', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left 72%' } });
      gsap.from(qs('.panel__media img', p), { scale: 1.3, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
      gsap.from(qsa('.panel__title, .panel__text, .panel__list li', p), { y: 40, opacity: 0, stagger: 0.06, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: p, containerAnimation: tween, start: 'left 66%' } });
    });
    return () => document.documentElement.classList.remove('hstory');
  });
  mm.add('(max-width: 1023px)', () => {
    qsa('.panel', track).forEach((p) => {
      gsap.from(qsa('.panel__title, .story__title, .panel__list li, .panel__media', p), { y: 40, opacity: 0, stagger: 0.06, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 75%', once: true } });
    });
  });
}

function processRows() {
  qsa('.prow').forEach((row, i) => {
    gsap.from(qs('.prow__title', row), { xPercent: i % 2 ? 10 : -10, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 88%', once: true } });
    gsap.from(qsa('.prow__n, .prow__text', row), { y: 16, opacity: 0, duration: 0.8, delay: 0.15, ease: 'power3.out', scrollTrigger: { trigger: row, start: 'top 88%', once: true } });
  });
}

function parallaxBackgrounds() {
  qsa('.proc__bg img, .rv__bg img').forEach((img) => {
    const sec = img.closest('section');
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  qsa('.arch img, .facil__img img').forEach((img) => {
    gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function wordmark() {
  const wm = qs('[data-wordmark]');
  if (!wm) return;
  const text = wm.textContent;
  wm.textContent = '';
  [...text].forEach((ch) => { const s = document.createElement('span'); s.textContent = ch; wm.append(s); });
  gsap.from(wm.children, { yPercent: 100, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: wm, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });
}

function magnetic() {
  if (!finePointer()) return;
  qsa('[data-magnetic]').forEach((btn) => {
    const x = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    const y = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.25);
      y((e.clientY - r.top - r.height / 2) * 0.35);
    });
    btn.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}
