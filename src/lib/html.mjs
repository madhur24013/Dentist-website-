import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { MEDIA } from '../data/media.mjs';

const PHOSPHOR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../node_modules/@phosphor-icons/core/assets');

// ---------- escaping ----------
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ESC[c]);
export const attrs = (o) => Object.entries(o)
  .filter(([, v]) => v !== false && v !== null && v !== undefined)
  .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');

// ---------- icons (Phosphor, inlined so they need no extra requests) ----------
const iconCache = new Map();
export function icon(name, { weight = 'regular', cls = '', label = '' } = {}) {
  const key = `${weight}/${name}`;
  if (!iconCache.has(key)) {
    const file = weight === 'regular' ? `${name}.svg` : `${name}-${weight}.svg`;
    const raw = readFileSync(path.join(PHOSPHOR, weight, file), 'utf8');
    iconCache.set(key, raw.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, ''));
  }
  const a11y = label ? ` role="img" aria-label="${esc(label)}"` : ' aria-hidden="true" focusable="false"';
  return `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 256 256" fill="currentColor"${a11y}>${iconCache.get(key)}</svg>`;
}

// Brand mark: a simple tooth outline, drawn for this site.
export const toothMark = (cls = '') => `<svg class="tooth-mark${cls ? ' ' + cls : ''}" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path fill="currentColor" d="M22 9c-7.4 0-12.5 6.2-12.5 13.6 0 6.1 2.1 9.4 3.2 14.3 1.3 6 3.1 18.1 8.6 18.1 4.4 0 4.6-8.3 6.4-12.6 1.1-2.6 2.2-3.8 4.3-3.8s3.2 1.2 4.3 3.8c1.8 4.3 2 12.6 6.4 12.6 5.5 0 7.3-12.1 8.6-18.1 1.1-4.9 3.2-8.2 3.2-14.3C54.5 15.2 49.4 9 42 9c-4.6 0-6.5 2.4-10 2.4S26.6 9 22 9Z"/></svg>`;

// ---------- media ----------
let MODE = 'remote'; // 'remote' | 'qa'
let ROOT = '';
export function setMediaMode(mode) { MODE = mode; }
export function setRoot(root) { ROOT = root; }
// Hosting target: 'static' (WhatsApp hand-off) or 'php' (booking API on the server).
let TARGET = 'static';
export function setTarget(t) { TARGET = t; }
export const hasApi = () => TARGET === 'php';
// True once every photo and the video are served from the site's own domain.
let LOCAL = false;
export function setLocalMedia(v) { LOCAL = v; }
export const hasLocalMedia = () => LOCAL;

function unsplashUrl(id, w, h, q = 72) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=${q}`;
}

// Returns [{w, url}] plus intrinsic width/height for the given display ratio.
export function sources(key, { ratio, widths = [480, 800, 1200, 1600] } = {}) {
  const m = MEDIA[key];
  if (!m) throw new Error(`Unknown media key: ${key}`);
  if (MODE === 'qa') {
    const r = ratio || (m.w && m.h ? m.w / m.h : 4 / 3);
    return { list: [{ w: 1600, url: `${ROOT}assets/qa/${key}.jpg` }], w: 1600, h: Math.round(1600 / r) };
  }
  if (m.type === 'unsplash') {
    const r = ratio || 4 / 3;
    const list = widths.map((w) => ({ w, url: unsplashUrl(m.id, w, Math.round(w / r)) }));
    const top = widths[widths.length - 1];
    return { list, w: top, h: Math.round(top / r) };
  }
  if (m.type === 'lh3') {
    const native = m.w / m.h;
    const ws = widths.filter((w) => w < m.w).concat([m.w]);
    const list = [...new Set(ws)].map((w) => {
      const longSide = native >= 1 ? w : Math.round(w / native);
      return { w, url: `${m.base}=s${longSide}-rw` };
    });
    return { list, w: m.w, h: m.h };
  }
  return { list: [{ w: m.w, url: m.src }], w: m.w, h: m.h };
}

export function mediaUrl(key, opts = {}) {
  const s = sources(key, opts);
  const want = opts.width || 1200;
  const pick = s.list.find((x) => x.w >= want) || s.list[s.list.length - 1];
  return pick.url;
}

export function img(key, { ratio, sizes = '100vw', widths, cls = '', eager = false, priority = false, alt } = {}) {
  const m = MEDIA[key];
  const s = sources(key, { ratio, widths });
  const src = (s.list.find((x) => x.w >= 1200) || s.list[s.list.length - 1]).url;
  const srcset = s.list.length > 1 ? s.list.map((x) => `${x.url} ${x.w}w`).join(', ') : false;
  const fb = m.fallback && MODE !== 'qa' ? mediaUrl(m.fallback, { ratio: ratio || (m.w ? m.w / m.h : 4 / 3), width: 1200 }) : false;
  return `<img${attrs({
    class: cls || false,
    src,
    srcset,
    sizes: srcset ? sizes : false,
    width: s.w,
    height: s.h,
    alt: alt ?? m.alt,
    loading: eager ? 'eager' : 'lazy',
    decoding: eager ? 'auto' : 'async',
    fetchpriority: priority ? 'high' : false,
    'data-fallback': fb
  })}>`;
}

// ---------- structured data ----------
export const jsonld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

// ---------- small helpers ----------
export const tel = (p) => `tel:${p}`;
export const wa = (num, text) => `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const ext = (href, label, cls = '') => `<a${attrs({ class: cls || false, href, target: '_blank', rel: 'noopener noreferrer' })}>${label}</a>`;
