// Downloads every remote photo and the hero video once into media-cache/ so the
// live website depends on no third party servers. Every later `npm run build`
// serves them from the site's own domain and tightens the Content Security Policy.
//
//   npm run localize      (builds, downloads, then builds again)
//
// Run it on a computer with internet access. Files already in the cache are skipped,
// so running it again only fetches what changed.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist/static');
const CACHE = path.join(ROOT, 'media-cache');
const FILES = path.join(CACHE, 'files');
const MANIFEST = path.join(CACHE, 'manifest.json');
const HOSTS = /https:\/\/(?:images\.unsplash\.com|lh3\.googleusercontent\.com|advancedentalclinicnashik\.com|assets\.mixkit\.co)\/[^\s"'<>),]+/g;

if (!existsSync(DIST)) { console.error('Run npm run build first.'); process.exit(1); }

const html = [];
const walk = (d) => readdirSync(d).forEach((n) => { const p = path.join(d, n); statSync(p).isDirectory() ? walk(p) : n.endsWith('.html') && html.push(p); });
walk(DIST);

const urls = new Set();
html.forEach((f) => (readFileSync(f, 'utf8').replace(/&amp;/g, '&').match(HOSTS) || []).forEach((u) => urls.add(u)));
console.log(`Found ${urls.size} remote files.`);

const old = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')).files || {} : {};
const files = {};
let fetched = 0, kept = 0, failed = 0;
mkdirSync(FILES, { recursive: true });

for (const url of urls) {
  if (old[url] && existsSync(path.join(FILES, old[url]))) { files[url] = old[url]; kept++; continue; }
  try {
    // WebP is smaller than JPEG and works in every current browser.
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (website build)', Accept: 'image/webp,image/*;q=0.8,video/mp4,*/*;q=0.5' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    const type = r.headers.get('content-type') || '';
    if (!/^(image|video)\//.test(type)) throw new Error(`unexpected type ${type}`);
    const ext = type.includes('webp') ? '.webp' : type.includes('avif') ? '.avif' : type.includes('png') ? '.png' : type.includes('mp4') ? '.mp4' : '.jpg';
    const name = `${createHash('sha1').update(url).digest('hex').slice(0, 16)}${ext}`;
    writeFileSync(path.join(FILES, name), buf);
    files[url] = name;
    fetched++;
    console.log(`  ${String(fetched).padStart(3)}  ${(buf.length / 1024).toFixed(0).padStart(5)} KB  ${name}`);
  } catch (e) {
    failed++;
    console.warn(`  skipped ${url.slice(0, 80)}… (${e.message})`);
  }
}

writeFileSync(MANIFEST, JSON.stringify({ complete: failed === 0, updated: new Date().toISOString(), files }, null, 2));
console.log(`Done. ${fetched} downloaded, ${kept} already cached, ${failed} failed.`);
if (failed) console.log('Some files failed. Run npm run localize again; until then those files stay remote.');
