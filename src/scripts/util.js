// Small shared helpers. No inline styles are ever written as attributes, so the
// strict Content Security Policy (style-src 'self') is never violated.

export const qs = (sel, root = document) => root.querySelector(sel);
export const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// Element builder that only uses safe DOM APIs (textContent, setAttribute).
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// SVG icons used by scripts, generated from Phosphor at build time.
import { ICONS } from './icons.generated.js';
export function svgIcon(name, cls = 'icon') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', cls);
  svg.setAttribute('viewBox', '0 0 256 256');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = ICONS[name] || '';
  return svg;
}

// Shared event to tell ScrollTrigger the layout changed (accordions, steps).
export const layoutChanged = () => window.dispatchEvent(new CustomEvent('layout:change'));

export const storage = {
  get(key) { try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { return null; } },
  set(key, val) { try { sessionStorage.setItem(key, JSON.stringify(val)); } catch { /* storage unavailable */ } },
  del(key) { try { sessionStorage.removeItem(key); } catch { /* storage unavailable */ } }
};

// Lenis instance is shared so menus and dialogs can pause scrolling.
export const scroller = { lenis: null, stop() { this.lenis?.stop(); }, start() { this.lenis?.start(); } };

export function scrollToEl(el, offset = -96) {
  if (!el) return;
  if (scroller.lenis) scroller.lenis.scrollTo(el, { offset, duration: 1.2 });
  else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
}

// Focus trap for dialogs and the mobile menu. Accepts one container or a list
// of containers/elements, so the menu toggle can stay inside the loop.
export function trapFocus(scope, e) {
  if (e.key !== 'Tab') return;
  const sel = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const roots = Array.isArray(scope) ? scope : [scope];
  const items = roots.flatMap((r) => (r.matches(sel) ? [r] : qsa(sel, r)))
    .filter((el) => el.getClientRects().length > 0 && !el.closest('[hidden], [inert]'));
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (!items.includes(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
  if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
}
