# Dr. Mahajan's Advanced Dental Clinic: website

Website and appointment booking system for Dr. Mahajan's Advanced Dental Clinic, Janta Bazar, CIDCO, Nashik.
Designed and built by ScaleUP Digital.

**Live demo:** https://smart-mediumvioletred-lark-58.hostingersite.com (a design concept on a temporary Hostinger address, hidden from search engines)

The site has 20 pages, written as plain HTML, CSS and JavaScript, plus a small PHP booking server with an admin panel. There is no framework to keep up to date. The PHP part is optional: without it the site still works and sends bookings through WhatsApp.

## Branches

| Branch | What it holds |
|---|---|
| `source` (default) | The full project: source code, build script, PHP booking server, docs. Edit here. |
| `main` | The built website only (the contents of `dist/php`). Hostinger serves this branch. Do not edit it by hand. |

## Screenshots

| Booking confirmation | Patient cancel page |
|---|---|
| ![Booking confirmation](docs/booking-done.png) | ![Cancel a booking](docs/cancel-page.png) |

| Admin panel (appointments, block time, insights, staff) | Admin on a phone |
|---|---|
| ![Admin panel](docs/admin.png) | ![Admin on a phone](docs/admin-mobile.png) |

The screenshots come from a local test run with sample bookings and names.

| Page | File |
|---|---|
| Home | `index.html` |
| About the clinic | `about.html` |
| All treatments | `treatments.html` |
| 10 treatment pages | `treatments/*.html` |
| Questions | `faq.html` |
| Contact and directions | `contact.html` |
| Book a visit | `book.html` |
| Privacy, terms, 404 | `privacy.html`, `terms.html`, `404.html` |
| Cancel a booking (PHP hosting only) | `cancel.html` |

## What is included

- **Booking system.** Four steps: reason, day and time, details, review. It uses the clinic's real hours in Indian Standard Time, skips Sundays and past times, keeps a 60 minute lead time for same-day visits, validates Indian mobile numbers and keeps a draft if the patient leaves the page. Patients can add the visit to their calendar with an .ics file.
  - **Static hosting:** the finished request opens in WhatsApp with every detail filled in. On Netlify a copy is also saved in Netlify Forms, so the clinic gets it even if the patient never presses send.
  - **PHP hosting:** live availability that respects holidays, blocked times, visit lengths and other bookings; double-booking protection; a reference number (for example `MDC-7UM8N5`); emails to the clinic; optional confirmation, reminder and cancellation emails to the patient; and a page where patients cancel their own booking. If the server cannot be reached, the form falls back to WhatsApp on its own.
- **Admin panel** (`/admin/`, PHP hosting only):
  - Separate accounts for the owner and staff, "Forgot password" by email, and an emergency recovery link.
  - Appointments: search, filters, a day view, confirm / complete / cancel / reopen, edit or move a booking, delete on request, CSV export.
  - New booking: add phone, WhatsApp and walk-in patients so the website never offers that time again. Staff can choose the visit length and override when needed.
  - Block time: holidays, leave or a busy afternoon. Blocked times vanish from the website calendar at once.
  - Reminders: tomorrow's list with one-tap WhatsApp reminders. Patients who gave an email get one automatically.
  - Insights: requests in the last 30 days by reason, source, day and time, plus an activity log of who changed what.
  - Old bookings are deleted automatically after 12 months (`retentionDays` in `src/data/site.mjs`).
- **SEO.**
  - Every page has its own title, description and canonical URL.
  - Every page has Open Graph and Twitter cards with a social image made for that page.
  - Structured data: `Dentist` (hours, address, map, doctor), `MedicalWebPage` for each treatment, `FAQPage`, and breadcrumbs.
  - `sitemap.xml`, `robots.txt`, `site.webmanifest`, `humans.txt` and `.well-known/security.txt` are included.
- **Security.**
  - A strict Content Security Policy with no inline scripts or styles.
  - HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` and COOP.
  - These headers are set for Apache (`.htaccess`), Netlify (`_headers` and `netlify.toml`) and Vercel (`vercel.json`).
  - The PHP side uses prepared statements, CSRF tokens, rate limits, a honeypot, Origin and Fetch-Metadata checks, hashed IPs, hardened sessions, login throttling and a one-time setup token.
- **Speed and accessibility.** The font is self-hosted, and the CSS and JS are minified with content hashes. Images load at responsive sizes and lazy-load. The video loads after the page and is skipped when Data Saver is on.
  - Lighthouse (desktop) scored 100 for performance, accessibility, best practices and SEO on the pages tested. The home page lost a few best-practice points only because the test machine could not reach the video host.
  - Lighthouse (mobile, slow 4G simulation) scored 91 to 100 for performance, with 100 for accessibility and SEO.
  - The axe accessibility checker found no WCAG 2.1 AA issues on any page.
  - All tests ran on a local build with self-hosted test photos.
  - Keyboard navigation, focus traps, skip link and reduced-motion support were tested.
- **Motion.** GSAP and ScrollTrigger, Lenis smooth scrolling, a pinned horizontal treatment story on large screens, masked headline reveals, parallax and page transitions. Under "reduce motion" settings, without JavaScript, or on phones and tablets, everything is laid out normally and still readable.

## Requirements

- Node.js 18 or newer (only on your computer, to build the site)
- For the booking database: PHP 8.0 or newer with PDO SQLite (standard on Hostinger and cPanel)

## Build

```bash
npm install
npm run build      # writes dist/static and dist/php
npm run dev        # build, then preview dist/static at http://localhost:5173
```

## Before launch: do these first

1. **Self-host the photos and the video.** This step is required.
   ```bash
   npm run localize
   ```
   - **Why it matters:** several photos currently load from the clinic's old website, Google and Unsplash, and the hero video loads from Mixkit.
   - **The risk:** once this site replaces the old one on the same domain, the old site's photo files disappear. If you skip this step, those photos break.
   - **What the command does:** it downloads everything once into `media-cache/`. Every later build serves the files from your own domain. It also removes the outside image and video hosts from the Content Security Policy and updates the privacy policy text.
   - **Keep the folder:** keep `media-cache/` (commit it if you use Git).
2. **Confirm the facts with the clinic.** Everything on the site comes from the clinic's current website, Google listing and signboard. Ask the doctor to confirm:
   - The qualification "BDS" and the "Hands on clinical workshop in clear aligners, Nashik, March 2024" line.
   - The hours: Monday to Saturday, 10 AM to 2 PM and 5 PM to 9 PM.
   - The phone and WhatsApp number (+91 70666 14321), address and map pin.
   - That the four Google review extracts may be quoted.
3. **Read the privacy policy and terms with the clinic.** They are written for India's Digital Personal Data Protection Act, 2023. They are not legal advice.
4. **Optional: use the clinic's own photos.** Swapping stock photos for the clinic's own makes the site even more personal (see Media below).

All facts live in `src/data/site.mjs`, `src/data/treatments.mjs` and `src/data/media.mjs`. Change them there and run `npm run build` again.

## Deploy option A: static hosting (Netlify, Vercel, Cloudflare Pages)

Upload the **contents** of `dist/static`.

- **Netlify:** drag the `dist/static` folder onto app.netlify.com/drop, or connect the repo with publish directory `dist/static`. Headers come from `_headers` and `netlify.toml`.
- **Vercel:** deploy `dist/static` as the project root. Headers come from `vercel.json`.
- **Cloudflare Pages:** set the output directory to `dist/static`. Headers come from `_headers`.

Bookings go to the clinic on WhatsApp.

## Deploy option B: Hostinger or cPanel, with the booking database

1. Upload the **contents** of `dist/php` into `public_html`. Include the hidden `.htaccess` files.
2. In `public_html/api/`, copy `config.sample.php` to `config.php` and fill in:
   - `notify_email`: where new requests are emailed (the doctor's or reception's email).
   - `from_email`: a mailbox on the clinic's own domain, such as `bookings@advancedentalclinicnashik.com`. Create this mailbox in Hostinger first so the emails are not marked as spam.
   - `smtp`: the mailbox login (Hostinger: `smtp.hostinger.com`, port 465). Strongly recommended, so emails don't land in spam. Without it the server's basic `mail()` is used.
   - `setup_token`: a long random string of 16 characters or more.
   - `cron_key`: another long random string, if your cron job calls a URL.
3. Open `https://advancedentalclinicnashik.com/admin/?setup=YOUR_TOKEN` once and create the owner account (add an email so "Forgot password" works). Then remove `setup_token` from `config.php`. Add staff from the Staff page.
   - Owner locked out? Put a long random `reset_token` in `config.php`, open `/admin/?recover=YOUR_TOKEN`, set a new password, then remove the token.
4. Make a test booking, check that the email arrives, and confirm the booking in `/admin/`.
5. Add an hourly cron job in hPanel (Advanced → Cron Jobs): `php /home/USER/public_html/api/cron.php`. It sends reminder emails on time and deletes old bookings. It also runs by itself while the site is used.
6. Optional, for extra safety: set `data_dir` in `config.php` to a folder outside `public_html`, such as `dirname(__DIR__, 2) . '/mahajan-private'`.

The opening hours, holidays (`closedDates`), visit lengths (`durations`) and retention period are written to `api/schedule.php` by the build, so the form, the server and the website always agree. Change them in `src/data/site.mjs` and rebuild. Every visit is one 30-minute slot until the doctor confirms longer lengths, for example `durations: { 'root-canal-treatment': 60 }`.

**Netlify version:** in the Netlify dashboard, open Forms, enable form detection, and add an email notification to the clinic. Netlify can't stop two patients choosing the same time; only the Hostinger version does that.

The admin panel signs out after 30 minutes of inactivity. After 5 wrong passwords it locks for 15 minutes.

## Updating the live demo on Hostinger

The demo site pulls the `main` branch from this repository.

```bash
npm run build                                 # writes dist/php
git worktree add ../site-main main            # one time: check out the main branch next to this one
# copy everything inside dist/php into ../site-main, replacing the old files
# (keep its .git folder and the demo's robots.txt), then:
cd ../site-main && git add -A && git commit -m "Update site" && git push
```

Then pull it into the website: in hPanel open **Websites → the site → Advanced → GIT** and click **Deploy**. You can also turn on **Auto deployment** there, so every push updates the site.

`api/config.php` (the booking settings and secrets) lives only on the server and is never committed. The demo keeps a `robots.txt` that blocks search engines. Remove it when the site moves to the clinic's own domain.

## After launch

1. Add the site to **Google Search Console** and **Bing Webmaster Tools**, and submit `https://advancedentalclinicnashik.com/sitemap.xml`.
2. Put the website link on the clinic's **Google Business Profile** and **Instagram bio**. Search engines find new sites mostly through links like these.
3. Ask happy patients for Google reviews. The site links to the clinic's Google listing ("Read all reviews").

## Editing content

| What | Where |
|---|---|
| Phone, address, hours, doctor, reviews, FAQs, finder | `src/data/site.mjs` |
| Treatment pages (text, steps, aftercare, questions) | `src/data/treatments.mjs` |
| Photos and the hero video | `src/data/media.mjs` |
| Page layouts | `src/templates/` |
| Styles | `src/styles/main.css` |
| Scripts | `src/scripts/` |
| Booking API and admin | `src/php/` |

Run `npm run build` after every change, then upload `dist/static` or `dist/php` again. Run `npm run localize` again if you add new photos.

## Media

- **Clinic photos** (owned by the clinic): the storefront, the doctor's portraits, the treatment room, waiting area, reception, staircase, sterile storage, glass partition, chair screen and the aligner workshop certificate. They are used for the doctor section, the "Step inside" gallery, the clinic page and the blurred section backgrounds.
- **Stock photos:** [Unsplash](https://unsplash.com), free under the Unsplash License. They illustrate treatments (checkups, X-rays, implants, aligners, braces, smiles, children's visits) and do not show the clinic's patients. The terms of use say so.
- **Hero video:** [Mixkit](https://mixkit.co), free under the Mixkit License.
- **Icons:** Phosphor Icons (MIT). **Font:** Plus Jakarta Sans (OFL), self-hosted.
- **Motion:** GSAP (free standard license) and Lenis (MIT).

## Security notes for anyone using this repository

- Never commit `api/config.php`, the `api/data/` folder or any `.sqlite` file. `.gitignore` already excludes them.
- After creating the owner account, empty `setup_token` in `config.php`.
- Every admin action is protected by a CSRF token. Sign-in, password reset, booking and cancelling are rate limited. Visitor IPs are stored only as keyed hashes.
- Report a security problem privately to the clinic on +91 70666 14321, not in a public issue.

## Using this as a template

The design, the booking system and the build are general. To reuse them for another clinic or business:

1. Replace the facts in `src/data/site.mjs`, `src/data/treatments.mjs` and `src/data/media.mjs`.
2. Replace the photos, the social images (`tools/make-images.mjs`) and the favicon.
3. Run `npm run build`, then follow the deploy steps above.

The clinic's name, text, photographs and reviews belong to Dr. Mahajan's Advanced Dental Clinic and may not be reused. Stock media keep their own licences (see Media).

## Project structure

```
build.mjs                 builds every page, bundles CSS and JS, writes hosting configs
src/data/                 every fact on the site (edit here)
src/templates/            page layouts and sections
src/styles/main.css       design system and all styles
src/scripts/              motion, interactions and the booking widget
src/php/                  booking API (api/) and admin panel (admin/)
src/static/               favicon, app icons, social images
docs/                     screenshots for this README
tools/serve.mjs           local preview server with production headers
tools/localize-media.mjs  downloads photos and video for self-hosting
tools/make-images.mjs     regenerates favicons and social images
```
