// Generates favicons, app icons and Open Graph share images with Playwright.
// Run once after changing branding: node tools/make-images.mjs
// Outputs go to src/static so the normal build needs no browser.
import { createRequire as _cr } from 'node:module';
const { chromium } = _cr(import.meta.url)('playwright');
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { TREATMENTS } from '../src/data/treatments.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const font = readFileSync(path.join(path.dirname(require.resolve('@fontsource-variable/plus-jakarta-sans/package.json')), 'files/plus-jakarta-sans-latin-wght-normal.woff2')).toString('base64');
const tooth = '<svg viewBox="0 0 64 64"><path fill="currentColor" d="M22 9c-7.4 0-12.5 6.2-12.5 13.6 0 6.1 2.1 9.4 3.2 14.3 1.3 6 3.1 18.1 8.6 18.1 4.4 0 4.6-8.3 6.4-12.6 1.1-2.6 2.2-3.8 4.3-3.8s3.2 1.2 4.3 3.8c1.8 4.3 2 12.6 6.4 12.6 5.5 0 7.3-12.1 8.6-18.1 1.1-4.9 3.2-8.2 3.2-14.3C54.5 15.2 49.4 9 42 9c-4.6 0-6.5 2.4-10 2.4S26.6 9 22 9Z"/></svg>';
const base = `@font-face{font-family:J;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:200 800}*{margin:0;box-sizing:border-box}body{font-family:J,sans-serif}`;

const og = (title, kicker, bg, fg, accent) => `<html><head><style>${base}
body{width:1200px;height:630px;background:${bg};color:${fg};padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden}
.top{display:flex;align-items:center;gap:18px;font-size:26px;font-weight:700;letter-spacing:-.03em}
.mark{width:64px;height:64px;border-radius:50%;background:${accent};color:${bg};display:grid;place-items:center}.mark svg{width:32px;height:32px}
.k{font-size:24px;font-weight:600;opacity:.75;margin-bottom:18px}
h1{font-size:${title.length > 30 ? 76 : 96}px;line-height:.95;letter-spacing:-.05em;font-weight:700;max-width:980px}
.foot{display:flex;justify-content:space-between;align-items:center;font-size:24px;font-weight:600}
.pill{background:${accent};color:${bg};padding:12px 22px;border-radius:999px}
.ghost{position:absolute;right:-60px;top:-40px;width:420px;height:420px;color:${accent};opacity:.14}.ghost svg{width:100%;height:100%}
</style></head><body><div class="ghost">${tooth}</div>
<div class="top"><span class="mark">${tooth}</span>Mahajan's Advanced Dental Clinic</div>
<div><p class="k">${kicker}</p><h1>${title}</h1></div>
<div class="foot"><span>CIDCO, Nashik · +91 70666 14321</span><span class="pill">Book a visit</span></div></body></html>`;

const icon = (size, pad, round) => `<html><head><style>${base}body{width:${size}px;height:${size}px;background:${round ? 'transparent' : '#244BFE'};display:grid;place-items:center}
.c{width:${size}px;height:${size}px;border-radius:${round ? '50%' : '0'};background:#244BFE;color:#D8F36A;display:grid;place-items:center}.c svg{width:${Math.round(size * pad)}px;height:${Math.round(size * pad)}px}</style></head><body><div class="c">${tooth}</div></body></html>`;

const b = await chromium.launch();
const page = await b.newPage({ deviceScaleFactor: 1 });
const shot = async (html, w, h, file, type = 'png') => {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file, type, quality: type === 'jpeg' ? 86 : undefined, omitBackground: type === 'png' });
};
const S = (p) => path.join(ROOT, 'src/static', p);
await shot(icon(180, 0.5, false), 180, 180, S('apple-touch-icon.png'));
await shot(icon(192, 0.5, true), 192, 192, S('assets/icons/icon-192.png'));
await shot(icon(512, 0.5, true), 512, 512, S('assets/icons/icon-512.png'));
await shot(icon(512, 0.42, false), 512, 512, S('assets/icons/icon-maskable-512.png'));
await shot(icon(32, 0.56, true), 32, 32, path.join(ROOT, 'tools/.f32.png'));
await shot(icon(48, 0.56, true), 48, 48, path.join(ROOT, 'tools/.f48.png'));
execFileSync('convert', [path.join(ROOT, 'tools/.f32.png'), path.join(ROOT, 'tools/.f48.png'), S('favicon.ico')]);

const cards = [
  ['default', 'Gentle. Honest.<br>Built to last.', 'Dentist in CIDCO, Nashik', '#191919', '#F5F0E7', '#D8F36A'],
  ['about', 'One doctor.<br>One calm clinic.', 'About Dr. Mandar Mahajan', '#F5F0E7', '#191919', '#244BFE'],
  ['treatments', 'Treatments,<br>explained.', `${TREATMENTS.length} treatments`, '#244BFE', '#F5F0E7', '#D8F36A'],
  ['faq', 'Everything you<br>wanted to ask.', 'Questions and answers', '#F16C50', '#191919', '#191919'],
  ['contact', 'Visit the<br>clinic.', 'Janta Bazar, CIDCO, Nashik', '#D8F36A', '#191919', '#191919'],
  ['book', 'Book a visit<br>online.', 'Online booking', '#244BFE', '#F5F0E7', '#D8F36A'],
  ...TREATMENTS.map((t, i) => [t.slug, t.name, 'Treatment', ['#191919', '#244BFE', '#F5F0E7', '#F16C50', '#D8F36A'][i % 5], ['#F5F0E7', '#F5F0E7', '#191919', '#191919', '#191919'][i % 5], ['#D8F36A', '#D8F36A', '#244BFE', '#191919', '#191919'][i % 5]])
];
for (const [name, title, kicker, bg, fg, ac] of cards) await shot(og(title, kicker, bg, fg, ac), 1200, 630, S(`assets/og/${name}.jpg`), 'jpeg');
await b.close();
console.log(`Made icons and ${cards.length} share images.`);
