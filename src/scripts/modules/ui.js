import { qs, qsa, reducedMotion, finePointer, scroller, trapFocus, svgIcon, layoutChanged, scrollToEl } from '../util.js';

// ---------- header: hide on scroll down, mega menu, mobile menu ----------
export function initHeader() {
  const hdr = qs('[data-header]');
  if (!hdr) return;
  const mbar = qs('.mbar');
  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const down = y > lastY + 4;
    const up = y < lastY - 4;
    if (!document.body.classList.contains('menu-open') && !hdr.matches(':focus-within')) {
      if (down && y > 160) { hdr.classList.add('is-hidden'); closeMega(); }
      else if (up || y < 160) hdr.classList.remove('is-hidden');
    }
    if (down || up) lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  // Mega menu
  const toggle = qs('[data-mega-toggle]');
  const mega = qs('[data-mega]');
  let closeTimer;
  function openMega() {
    if (!mega || !mega.hidden) return;
    mega.hidden = false;
    requestAnimationFrame(() => mega.classList.add('is-open'));
    toggle.setAttribute('aria-expanded', 'true');
  }
  function closeMega() {
    if (!mega || mega.hidden) return;
    mega.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!mega.classList.contains('is-open')) mega.hidden = true; }, 350);
  }
  if (toggle && mega) {
    toggle.addEventListener('click', () => (mega.hidden ? openMega() : closeMega()));
    if (finePointer()) {
      const item = toggle.closest('.nav__item');
      [item, mega].forEach((el) => {
        el.addEventListener('pointerenter', () => { clearTimeout(closeTimer); openMega(); });
        el.addEventListener('pointerleave', () => { closeTimer = setTimeout(closeMega, 220); });
      });
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mega.hidden) { closeMega(); toggle.focus(); } });
    document.addEventListener('click', (e) => { if (!mega.hidden && !e.target.closest('.hdr')) closeMega(); });
    mega.addEventListener('focusout', (e) => { if (!hdr.contains(e.relatedTarget)) closeMega(); });
  }

  // Mobile menu
  const menuBtn = qs('[data-menu-toggle]');
  const menu = qs('[data-menu]');
  if (menuBtn && menu) {
    const links = qsa('.menu__list a', menu);
    links.forEach((a, i) => { a.style.transitionDelay = `${Math.min(120 + i * 60, 420)}ms`; });
    const setMenu = (open) => {
      document.body.classList.toggle('menu-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) {
        menu.hidden = false;
        hdr.classList.remove('is-hidden');
        requestAnimationFrame(() => menu.classList.add('is-open'));
        scroller.stop();
        document.documentElement.style.overflow = 'hidden';
        setTimeout(() => links[0]?.focus(), 300);
      } else {
        menu.classList.remove('is-open');
        scroller.start();
        document.documentElement.style.overflow = '';
        setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 800);
      }
    };
    menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setMenu(false); menuBtn.focus(); }
      else trapFocus([menuBtn, menu], e);
    });
    window.matchMedia('(min-width: 1100px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
  }

  // Quick action bar hides over the footer so it never covers footer links.
  const ftr = qs('.ftr');
  if (mbar && ftr && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => mbar.classList.toggle('is-hidden', en.isIntersecting), { rootMargin: '0px 0px -40% 0px' }).observe(ftr);
  }
}

// ---------- hero video: loads after the page, respects data saver ----------
export function initHeroVideo() {
  const v = qs('[data-hero-video]');
  if (!v) return;
  const btn = qs('[data-video-toggle]');
  const conn = navigator.connection || {};
  const slow = conn.saveData || /(^|-)2g/.test(conn.effectiveType || '');
  const src = window.innerWidth < 900 || /3g/.test(conn.effectiveType || '') ? v.dataset.sd : v.dataset.hd;
  let userPaused = false;
  const sync = () => {
    if (!btn) return;
    btn.hidden = false;
    btn.replaceChildren(svgIcon(v.paused ? 'play' : 'pause'));
    btn.setAttribute('aria-label', v.paused ? 'Play background video' : 'Pause background video');
  };
  const start = () => {
    if (!v.getAttribute('src')) { v.src = src; v.load(); }
    const p = v.play();
    if (p && p.catch) p.catch(() => sync());
  };
  v.addEventListener('playing', () => { v.classList.add('is-playing'); sync(); });
  v.addEventListener('pause', sync);
  v.addEventListener('error', () => { v.remove(); btn?.remove(); });
  btn?.addEventListener('click', () => {
    if (v.paused) { userPaused = false; start(); } else { userPaused = true; v.pause(); }
  });
  if (reducedMotion() || slow) { sync(); return; }
  const go = () => setTimeout(start, 250);
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => {
      if (userPaused || !v.getAttribute('src')) return;
      if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
    }, { threshold: 0.05 }).observe(v);
  }
}

// ---------- lightbox for photo galleries ----------
export function initLightbox() {
  const lb = qs('[data-lightbox]');
  const groups = qsa('[data-gallery]');
  if (!lb || !groups.length) return;
  const imgEl = qs('[data-lb-img]', lb);
  const cap = qs('[data-lb-cap]', lb);
  let items = [];
  let index = 0;
  let lastFocus = null;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const it = items[index];
    imgEl.src = it.dataset.full;
    imgEl.alt = it.dataset.caption || '';
    cap.textContent = `${it.dataset.caption || ''}  ·  ${index + 1} of ${items.length}`;
    [1, -1].forEach((d) => { const n = items[(index + d + items.length) % items.length]; const pre = new Image(); pre.src = n.dataset.full; });
  };
  const open = (group, i) => {
    items = qsa('[data-gallery-item]', group);
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('is-open'));
    scroller.stop();
    document.documentElement.style.overflow = 'hidden';
    qs('[data-lb-close]', lb).focus();
  };
  const close = () => {
    lb.classList.remove('is-open');
    scroller.start();
    document.documentElement.style.overflow = '';
    setTimeout(() => { lb.hidden = true; imgEl.removeAttribute('src'); }, 350);
    lastFocus?.focus();
  };
  groups.forEach((g) => g.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gallery-item]');
    if (!b) return;
    open(g, qsa('[data-gallery-item]', g).indexOf(b));
  }));
  qs('[data-lb-close]', lb).addEventListener('click', close);
  qs('[data-lb-prev]', lb).addEventListener('click', () => show(index - 1));
  qs('[data-lb-next]', lb).addEventListener('click', () => show(index + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
    else trapFocus(lb, e);
  });
  let sx = null;
  lb.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  lb.addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx;
    sx = null;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
  });
}

// ---------- reviews: accessible tabs with autoplay ----------
export function initReviews() {
  const root = qs('[data-reviews]');
  if (!root) return;
  const section = root.closest('.rv');
  const tabs = qsa('[role="tab"]', root);
  const panels = qsa('[role="tabpanel"]', root);
  const btn = qs('[data-rv-toggle]', root);
  let i = 0;
  let timer = null;
  let playing = !reducedMotion();
  let visible = false;
  let hovering = false;

  const select = (n, focus = false) => {
    i = (n + tabs.length) % tabs.length;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    panels.forEach((p, k) => {
      p.hidden = k !== i;
      if (k === i) { p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering'); }
    });
    if (focus) tabs[i].focus();
    restart();
  };
  const restart = () => {
    clearInterval(timer);
    section.classList.remove('is-playing');
    const active = playing && visible && !hovering;
    if (!active) return;
    void section.offsetWidth;
    section.classList.add('is-playing');
    timer = setInterval(() => select(i + 1), 7000);
  };
  const sync = () => {
    btn.replaceChildren(svgIcon(playing ? 'pause' : 'play'));
    btn.setAttribute('aria-label', playing ? 'Pause reviews' : 'Play reviews');
  };
  tabs.forEach((t, k) => t.addEventListener('click', () => select(k)));
  root.addEventListener('keydown', (e) => {
    if (!e.target.matches('[role="tab"]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); select(i + 1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); select(i - 1, true); }
    if (e.key === 'Home') { e.preventDefault(); select(0, true); }
    if (e.key === 'End') { e.preventDefault(); select(tabs.length - 1, true); }
  });
  btn.addEventListener('click', () => { playing = !playing; sync(); restart(); });
  root.addEventListener('pointerenter', () => { hovering = true; restart(); });
  root.addEventListener('pointerleave', () => { hovering = false; restart(); });
  root.addEventListener('focusin', () => { hovering = true; restart(); });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { hovering = false; restart(); } });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; restart(); }, { threshold: 0.3 }).observe(section);
  }
  sync();
}

// ---------- FAQ: smooth accordion, search and topic filter ----------
export function initFaq() {
  qsa('.faq').forEach((d) => {
    const summary = qs('summary', d);
    const body = qs('.faq__a', d);
    summary.addEventListener('click', (e) => {
      if (reducedMotion() || !body.animate) { setTimeout(layoutChanged, 50); return; }
      e.preventDefault();
      if (d.open) {
        const anim = body.animate([{ height: `${body.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
        anim.onfinish = () => { d.open = false; layoutChanged(); };
      } else {
        d.open = true;
        const h = body.offsetHeight;
        body.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = layoutChanged;
      }
    });
  });

  const search = qs('[data-faq-search]');
  const cats = qsa('[data-faq-cat]');
  if (!search && !cats.length) return;
  const items = qsa('.faq');
  const empty = qs('[data-faq-empty]');
  let cat = 'all';
  const apply = () => {
    const q = (search?.value || '').trim().toLowerCase();
    let shown = 0;
    items.forEach((d) => {
      const okCat = cat === 'all' || d.dataset.cat === cat;
      const okText = !q || d.textContent.toLowerCase().includes(q);
      d.hidden = !(okCat && okText);
      if (!d.hidden) shown++;
    });
    if (empty) empty.hidden = shown > 0;
    layoutChanged();
  };
  search?.addEventListener('input', apply);
  cats.forEach((b) => b.addEventListener('click', () => {
    cat = b.dataset.faqCat;
    cats.forEach((x) => { const on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', String(on)); });
    apply();
  }));
}

// ---------- treatment finder ----------
export function initFinder() {
  qsa('[data-finder]').forEach((root) => {
    const empty = qs('[data-finder-empty]', root);
    const panels = qsa('[data-finder-panel]', root);
    const result = qs('.finder__result', root);
    root.addEventListener('change', (e) => {
      if (e.target.name !== 'finder') return;
      empty.hidden = true;
      panels.forEach((p) => {
        const on = p.dataset.finderPanel === e.target.value;
        p.hidden = !on;
        if (on) { p.classList.remove('is-entering'); void p.offsetWidth; p.classList.add('is-entering'); }
      });
      layoutChanged();
      const r = result.getBoundingClientRect();
      if (window.innerWidth < 1024 && (r.top > window.innerHeight * 0.7 || r.top < 0)) scrollToEl(result, -110);
    });
  });
}
