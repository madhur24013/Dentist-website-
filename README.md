# Dr. Mahajan's Advanced Dental Clinic: website and booking system

A fast, animated website and online appointment system for **Dr. Mahajan's Advanced Dental Clinic**, Janta Bazar, CIDCO, Nashik, India.
Designed and built by **ScaleUP Digital**.

**Live demo:** https://smart-mediumvioletred-lark-58.hostingersite.com
(a design concept on a temporary Hostinger address, hidden from search engines)

![Booking confirmation](docs/booking-done.png)

---

## Contents

1. [What this is](#what-this-is)
2. [Features](#features)
3. [Screenshots](#screenshots)
4. [Branches in this repository](#branches-in-this-repository)
5. [Quick start](#quick-start)
6. [Project structure](#project-structure)
7. [Pages](#pages)
8. [How booking works](#how-booking-works)
9. [Configuration reference](#configuration-reference)
10. [Deploying](#deploying)
11. [Updating the live demo](#updating-the-live-demo)
12. [Before launch checklist](#before-launch-checklist)
13. [After launch](#after-launch)
14. [Editing content](#editing-content)
15. [Booking API reference](#booking-api-reference)
16. [Security](#security)
17. [SEO, speed and accessibility](#seo-speed-and-accessibility)
18. [Troubleshooting](#troubleshooting)
19. [FAQ](#faq)
20. [Using this as a template](#using-this-as-a-template)
21. [Media and credits](#media-and-credits)
22. [Ownership](#ownership)

---

## What this is

- **A 20-page website**, built as plain HTML, CSS and JavaScript by a small Node build script. There is no framework to keep up to date.
- **A PHP booking server and admin panel** that use one SQLite file, so there is no MySQL to set up.
- **Two hosting modes from one build:**
  - **Static** (Netlify, Vercel, Cloudflare Pages, GitHub Pages): booking requests go to the clinic on WhatsApp.
  - **PHP** (Hostinger, cPanel, any Apache host with PHP 8): live availability, a database, emails and the admin panel.

> **Admin guide for clinic staff:** [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md) explains every admin screen in plain language.

---

## Features

### For patients
- **Online booking in four steps:** reason, day and time, details, review.
  - Uses real opening hours in Indian Standard Time.
  - Greys out Sundays, holidays, blocked times and full days before they're tapped.
  - Keeps a 60-minute lead time for same-day visits.
  - Checks Indian mobile numbers and accepts names in any script, such as Marathi or Hindi.
  - Saves a draft if the patient leaves the page.
- **Optional email:** a confirmation when the request arrives and when the clinic confirms it, plus a reminder the day before.
- **Add to calendar** with an `.ics` file.
- **Cancel online** with the booking reference and mobile number.
- **Treatment finder:** "What is bothering you?" points to the treatments that usually help.
- **Ten treatment pages,** each with an overview, signs you need it, step-by-step process, aftercare and questions.
- **FAQ** with search and category filters.
- **Contact page** with a map that loads only when tapped, for privacy and speed.
- **Phone bar** with Call, WhatsApp and Book buttons on small screens.

### For the clinic (admin panel at `/admin/`)
- **Accounts:** an owner and any number of staff, each with their own password. Includes "Forgot password" by email and an emergency recovery link.
- **Appointments:** today, upcoming, to confirm, past, cancelled and all, with search and a day view.
- **Actions on a booking:** confirm, mark done, cancel, reopen, edit or move. Delete is for when a patient asks for their data to be removed.
- **New booking:** add phone, WhatsApp and walk-in patients so the website never offers that time again.
- **Block time:** holidays, leave or a busy afternoon. Blocked times disappear from the website calendar at once.
- **Reminders:** tomorrow's patients with one-tap WhatsApp reminders. Email reminders go out automatically.
- **Insights:** requests by reason, source, day and hour, plus an activity log of who changed what.
- **CSV export,** protected against spreadsheet formula injection.
- **Automatic cleanup:** bookings are deleted 12 months after the appointment date. You can change this.

### Under the hood
- **Motion:** GSAP, ScrollTrigger and SplitText, Lenis smooth scrolling, a pinned horizontal treatment story, masked reveals, parallax and page transitions. With "reduce motion" on, without JavaScript, or on phones and tablets, the layout stays fully readable.
- **Security:** a strict Content Security Policy (no inline scripts or styles), HSTS and other security headers on every host, plus a hardened PHP backend (see [Security](#security)).
- **SEO:** structured data (`Dentist`, `MedicalWebPage`, `FAQPage`, `BreadcrumbList`), a social image for each page, a sitemap and canonical URLs.

---

## Screenshots

| Booking confirmation | Patient cancel page |
|---|---|
| ![Booking confirmation](docs/booking-done.png) | ![Cancel a booking](docs/cancel-page.png) |

| Admin panel (appointments, block time, insights, staff) | Admin on a phone |
|---|---|
| ![Admin panel](docs/admin.png) | ![Admin on a phone](docs/admin-mobile.png) |

The screenshots come from a local test run with sample bookings and names. Open the [live demo](https://smart-mediumvioletred-lark-58.hostingersite.com) to see the full design with photos.

---

## Branches in this repository

| Branch | What it holds |
|---|---|
| `source` | The full project: source code, build script, PHP booking server, tools and docs. **Edit here.** |
| `main` | The built website only (the contents of `dist/php`). Hostinger serves this branch. **Don't edit it by hand.** |

---

## Quick start

**Requirements:**
- Node.js 18 or newer, to build.
- PHP 8.0 or newer with PDO SQLite, only if you want to run the booking server locally.

```bash
git clone -b source https://github.com/madhur24013/Dentist-website-.git
cd Dentist-website-
npm install
npm run build      # writes dist/static and dist/php
npm run dev        # build, then preview the static site at http://localhost:5173
```

To try the booking server and admin panel on your computer:

```bash
npm run build
cp dist/php/api/config.sample.php dist/php/api/config.php
# edit dist/php/api/config.php: set 'setup_token' to any 16+ character string
php -S localhost:8080 -t dist/php
# open http://localhost:8080/admin/?setup=YOUR_TOKEN and create the owner account
```

| Command | What it does |
|---|---|
| `npm run build` | Builds every page for both hosting modes into `dist/` |
| `npm run dev` | Builds, then serves `dist/static` with production security headers |
| `npm run serve` | Serves the last build without rebuilding |
| `npm run localize` | Downloads every remote photo and the video into `media-cache/` and rebuilds so they're served from your own domain (needs internet) |

---

## Project structure

```
build.mjs                   Builds pages, bundles CSS/JS with content hashes, writes hosting configs,
                            generates api/schedule.php and the booking schedule for the browser
package.json
src/
  data/
    site.mjs                Clinic facts: name, phone, address, hours, booking rules, reviews, FAQs
    treatments.mjs          The ten treatments and their page content
    media.mjs               Every photo and the hero video, with alt text
    security.mjs            Content Security Policy and security headers
  lib/html.mjs              HTML helpers: images, icons, escaping, hosting mode
  templates/
    layout.mjs              <head>, header, mega menu, footer, mobile bar, lightbox
    components.mjs          Page sections (hero, doctor, story, finder, booking widget...)
    pages.mjs               Every page, plus its SEO and structured data
  styles/main.css           Design system and all styles
  scripts/
    main.js                 Starts every feature on its own, so one failure never breaks the page
    modules/core.js         Smooth scroll, images, hours, map, cursor
    modules/motion.js       GSAP animations
    modules/ui.js           Header, menu, video, reviews, FAQ, finder, lightbox
    modules/booking.js      The booking widget
    modules/cancel.js       The patient cancel page
  php/
    api/                    Booking server: lib.php, mail.php, slots.php, days.php,
                            book.php, cancel.php, cron.php, config.sample.php
    admin/                  Admin panel: index.php, admin.css
  static/                   Favicon, app icons, social images
tools/
  serve.mjs                 Local preview server with production headers and gzip
  localize-media.mjs        Downloads photos and video for self-hosting
  make-images.mjs           Regenerates favicons and social share images
docs/                       Screenshots and the admin guide
```

The build writes two ready-to-upload folders:

| Folder | Upload to |
|---|---|
| `dist/static` | Netlify, Vercel, Cloudflare Pages, GitHub Pages or any static host |
| `dist/php` | Hostinger, cPanel or any Apache host with PHP 8 |

---

## Pages

| Page | File |
|---|---|
| Home | `index.html` |
| About the clinic | `about.html` |
| All treatments | `treatments.html` |
| 10 treatment pages | `treatments/*.html` |
| Questions | `faq.html` |
| Contact and directions | `contact.html` |
| Book a visit | `book.html` |
| Cancel a booking (PHP hosting only) | `cancel.html` |
| Privacy policy, terms, page not found | `privacy.html`, `terms.html`, `404.html` |

---

## How booking works

```
Patient                      Website (browser)                     Booking server (PHP)
-------                      -----------------                     --------------------
Picks a reason        --->   Works out times that fit the visit
Picks a day           --->   Asks which days are open or full ---> days.php
Picks a time          --->   Asks which times are free        ---> slots.php
Enters details        --->   Checks name, mobile, email
Sends the request     --->   Sends it                         ---> book.php: checks again inside a write
                                                                    lock, saves it, emails clinic and patient
Gets a reference      <---   Shows MDC-XXXXXX, calendar file,
                             cancel link
```

- **One source of truth.** Opening hours, holidays, visit lengths and the booking window live in `src/data/site.mjs`. The build copies them into the browser script and into `api/schedule.php`, so the website, the form and the server always agree.
- **No double booking.** Every new or moved booking is checked inside an SQLite write lock, against other bookings, visit lengths, blocked times and opening hours.
- **Fallback.** If the server can't be reached, the form switches to WhatsApp with every detail filled in.
- **Static hosting.** There's no server, so the request opens in WhatsApp. On Netlify a copy is also saved in Netlify Forms, so the clinic gets it even if the patient never presses send. Static hosting can't stop two patients picking the same time.

---

## Configuration reference

### Website settings: `src/data/site.mjs` (rebuild after changing)

| Setting | Meaning | Default |
|---|---|---|
| `url` | Canonical address of the live site | `https://advancedentalclinicnashik.com` |
| `phone`, `phoneDisplay`, `whatsapp` | Clinic phone in each format | +91 70666 14321 |
| `address`, `geo`, `mapsUrl`, `mapsEmbed` | Address and map | Janta Bazar, CIDCO |
| `hours.days` | Open days, 0 = Sunday ... 6 = Saturday | Monday to Saturday |
| `hours.sessions` | Opening sessions | `10:00–14:00`, `17:00–21:00` |
| `booking.slotMinutes` | Length of one time slot | `30` |
| `booking.leadMinutes` | Earliest bookable time today, from now | `60` |
| `booking.daysAhead` | How far ahead patients can book | `30` |
| `booking.closedDates` | Holidays, e.g. `['2026-12-25']` | `[]` |
| `booking.durations` | Visit length per reason, e.g. `{ 'root-canal-treatment': 60 }` | `{}` (one slot each) |
| `booking.retentionDays` | Days after the appointment before a booking is deleted | `365` |

### Server settings: `api/config.php` (on the server only, never committed)

Copy `api/config.sample.php` to `api/config.php`. Every key is optional unless marked.

| Key | Meaning |
|---|---|
| `notify_email` | Where new requests and patient cancellations are emailed |
| `from_email` | Sender address on your own domain, e.g. `bookings@your-domain.com` |
| `smtp` | Mailbox login: `host`, `port` (465 SSL or 587 STARTTLS), `user`, `pass`. Strongly recommended |
| `email_reminders` | `true` to email confirmed patients the day before |
| `slot_capacity` | Patients that can be booked at the same time (default `1`) |
| `closed_dates` | Extra holidays, added to the website's list |
| `allowed_origins` | Sites allowed to call the booking API (your own site is always allowed) |
| `data_dir` | Folder for the SQLite database. Best outside `public_html` |
| `setup_token` | **Required once.** Lets you create the owner account at `/admin/?setup=TOKEN`. Empty it afterwards |
| `reset_token` | Emergency only. Lets you reset a password at `/admin/?recover=TOKEN`. Empty it afterwards |
| `cron_key` | Lets a cron job call `/api/cron.php?key=KEY` |
| `site_url` | Address used in email links, if different from `url` in `site.mjs` |
| `rate_limit_per_hour` | Website booking requests allowed per hour from one connection (default `6`) |

You can also override any setting from `site.mjs` here, such as `durations` or `retention_days`.

---

## Deploying

### Option A: Hostinger or cPanel, with the booking database (recommended)

1. Run `npm run build` and upload the **contents** of `dist/php` into `public_html`, including the hidden `.htaccess` files. You can also connect this repository's `main` branch in hPanel → Advanced → GIT.
2. In `public_html/api/`, copy `config.sample.php` to `config.php` and fill in:
   - `notify_email`: where new requests go, such as the doctor's or reception's email.
   - `from_email` and `smtp`: create a mailbox in hPanel → Emails first. Use `smtp.hostinger.com`, port 465.
   - `setup_token`: a long random string.
3. Open `https://your-domain/admin/?setup=YOUR_TOKEN`, create the owner account (add an email so "Forgot password" works), then empty `setup_token`.
4. Add staff from the **Staff** page.
5. Add an hourly cron job (hPanel → Advanced → Cron Jobs): `php /home/USER/public_html/api/cron.php`. It sends reminder emails on time and deletes old bookings.
6. Make a test booking and check that the email arrives and the booking shows in `/admin/`.

### Option B: static hosting (Netlify, Vercel, Cloudflare Pages)

Upload the **contents** of `dist/static`.

| Host | How | Security headers come from |
|---|---|---|
| Netlify | Drag `dist/static` onto app.netlify.com/drop, or set the publish directory to `dist/static` | `_headers`, `netlify.toml` |
| Vercel | Deploy `dist/static` as the project root | `vercel.json` |
| Cloudflare Pages | Set the output directory to `dist/static` | `_headers` |

On Netlify, open **Forms**, turn on form detection and add an email notification to the clinic.

**Domain note:** deploy at the root of a domain or subdomain. The 404 page uses absolute paths and won't style correctly inside a sub-folder.

---

## Updating the live demo

The demo on Hostinger pulls the `main` branch.

```bash
npm run build                          # writes dist/php
git worktree add ../site-main main     # one time: check out main next to this folder
```

Then:

1. Copy everything inside `dist/php` into `../site-main`, replacing the old files. Keep its `.git` folder and the demo's `robots.txt`, which blocks search engines.
2. Commit and push:

```bash
cd ../site-main && git add -A && git commit -m "Update site" && git push
```

3. In hPanel, open **Websites → the site → Advanced → GIT** and click **Deploy**. Turn on **Auto deployment** there to update the site on every push.

`api/config.php` and `api/data/bookings.sqlite` live only on the server and survive every deploy.

---

## Before launch checklist

- [ ] **Self-host the media:** run `npm run localize` on a computer with internet *before* this site replaces the clinic's old one. Several photos load from the old website, so they would break once it's gone. Keep the `media-cache/` folder it creates.
- [ ] **Confirm the facts with the doctor:**
  - qualification (BDS) and the clear-aligner workshop line
  - opening hours
  - phone, address and map pin
  - permission to quote the four Google reviews
- [ ] **Confirm visit lengths** before adding any to `booking.durations`.
- [ ] **Read the privacy policy and terms with the clinic.** They follow India's Digital Personal Data Protection Act, 2023, but they aren't legal advice.
- [ ] **Remove the demo's `robots.txt` block** when moving to the real domain.
- [ ] **Run one real test booking** and check every email.

## After launch

1. Add the site to **Google Search Console** and **Bing Webmaster Tools**, and submit `/sitemap.xml`.
2. Link the website from the clinic's **Google Business Profile** and **Instagram bio**.
3. Ask happy patients for Google reviews. The site links to the clinic's Google listing.

---

## Editing content

| What | Where |
|---|---|
| Phone, address, hours, doctor, reviews, FAQs, treatment finder | `src/data/site.mjs` |
| Treatment pages (text, signs, steps, aftercare, questions) | `src/data/treatments.mjs` |
| Photos and the hero video | `src/data/media.mjs` |
| Page layouts and sections | `src/templates/` |
| Colours, type and spacing | `src/styles/main.css` (tokens at the top) |
| Animations and interactions | `src/scripts/` |
| Booking server and admin panel | `src/php/` |

Run `npm run build` after every change. Run `npm run localize` again after adding new photos.

**Writing rules used across the site:**
- No invented facts: no years of experience, patient counts, prices or star ratings unless the clinic confirms them.
- Stock photos never pretend to be the clinic's patients.

---

## Booking API reference

All endpoints return JSON. They reject cross-site requests and are rate limited.

| Endpoint | Method | Purpose |
|---|---|---|
| `api/days.php?reason=slug` | GET | Each day of the booking window: `{date, open, free}` |
| `api/slots.php?date=YYYY-MM-DD&reason=slug` | GET | Every start time of a day with `available` |
| `api/book.php` | POST JSON | Create a request: `reason, date, time, name, phone, email?, patient, notes?, consent` |
| `api/cancel.php` | POST JSON | Patient cancels: `ref, phone` |
| `api/cron.php` | CLI or GET `?key=` | Cleanup and reminder emails |

`book.php` returns these status codes:

| Code | Meaning |
|---|---|
| 201 | Created, with `ref` |
| 409 | Time just taken |
| 422 | Invalid, with a `message` for the patient |
| 429 | Too many requests |
| 503 | `config.php` missing |

---

## Security

**Website**
- Strict Content Security Policy with no inline scripts or styles.
- HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and COOP, set for Apache, Netlify and Vercel.

**Booking server**
- **Database access:** every query uses prepared statements.
- **Request checks:** origin and Fetch-Metadata checks; a JSON-only body with a size limit; input validation on both browser and server.
- **Spam protection:** a honeypot field and a minimum time to fill the form. Bots get a normal-looking reply and nothing is stored.
- **Rate limits** for bookings, availability, cancelling, sign-in, password reset and setup.
- **Privacy:** visitor IPs are stored only as keyed hashes; emails never include internal data; failed-email logs mask addresses.
- **Protected files:** `.htaccess` blocks `config.php`, `lib.php`, `mail.php`, `schedule.php` and the data folder, and each of those files also refuses to run on its own.

**Admin panel**
- **Passwords:** a separate bcrypt password for each person; changing a password signs that account out everywhere else.
- **Sessions:** `HttpOnly`, `SameSite=Strict`, strict-mode cookies, and a 30-minute idle timeout.
- **Changes:** every action carries a CSRF token.
- **Sign-in:** locks for 15 minutes after 5 wrong passwords.
- **Reset links:** single-use and valid for 30 minutes.
- **Browser protections:** its own strict CSP, `X-Frame-Options: DENY` and `noindex`.
- **Activity log:** records who did what.

**If you use this repository**
- Never commit `api/config.php`, `api/data/` or any `.sqlite` file. `.gitignore` already excludes them.
- Report security problems privately to the repository owner, not in a public issue.

---

## SEO, speed and accessibility

These results come from a local build with self-hosted test photos.

| Check | Result |
|---|---|
| Lighthouse, desktop | 100 for performance, accessibility, best practices and SEO on the pages tested |
| Lighthouse, mobile (slow 4G) | 91 to 100 performance; 100 accessibility and SEO |
| axe (WCAG 2.1 AA) | No issues on any page, including the admin panel and cancel page |
| HTML validation | Valid on every page |
| Links | No broken links or assets |

**Speed:**
- The font is self-hosted.
- CSS and JavaScript are minified with content hashes and cached for a year.
- Images use responsive sizes and lazy loading, with width and height set to prevent layout shift.
- The hero video loads after the page, and is skipped when Data Saver or "reduce motion" is on.

**Accessibility:**
- A skip link, visible focus, and focus traps in the menu and lightbox.
- Every control is keyboard accessible, with labelled fields and live regions for errors.
- Headings stay readable to screen readers during animations.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Booking form says "Live availability is not available" | `api/config.php` is missing or PHP can't write the data folder. Check `data_dir` permissions. |
| Emails don't arrive or go to spam | Set `smtp` with a real mailbox on the clinic's domain. Check the server error log for `[booking]` lines. |
| Reminders arrive late or not at all | Add the hourly cron job. Reminders go out between 8 AM and 9 PM clinic time. |
| `/admin/` asks for a setup token | No owner account exists yet. Set `setup_token` and open `/admin/?setup=TOKEN`. |
| Owner locked out and no email on the account | Set `reset_token` and open `/admin/?recover=TOKEN`. |
| Photos missing after replacing the old site | Run `npm run localize`, then rebuild and upload again. |
| Holiday still bookable | Add it in the admin panel (**Block time**) or in `closedDates`, then rebuild. |
| Pages look unstyled on a sub-folder address | Deploy at a domain or subdomain root. |

---

## FAQ

**Does it need a database server?**
No. The booking system uses one SQLite file created automatically.

**Can it run without PHP?**
Yes. Upload `dist/static`. Booking requests then go to WhatsApp, with no admin panel.

**How do I change opening hours?**
Edit `hours` in `src/data/site.mjs` and rebuild. The website, the booking form and the server all update together.

**Can two patients book the same time?**
Not on PHP hosting: every booking is checked inside a write lock. On static hosting, yes, because there's no server to check.

**Where are bookings stored and for how long?**
In `api/data/bookings.sqlite` (or your `data_dir`). They're deleted automatically after `retentionDays` (12 months by default).

**Can patients cancel?**
Yes, at `/cancel.html` with their reference and mobile number. The clinic gets an email.

---

## Using this as a template

The design system, booking engine and build are general. To reuse them for another clinic or local business:

1. Replace the facts in `src/data/site.mjs`, `src/data/treatments.mjs` and `src/data/media.mjs`.
2. Replace the photos and favicon, and run `node tools/make-images.mjs` for new social images.
3. Change the colour tokens at the top of `src/styles/main.css` if you want a new palette.
4. Run `npm run build` and follow [Deploying](#deploying).

Don't reuse the clinic's name, text, photographs or reviews (see [Ownership](#ownership)).

---

## Media and credits

| Item | Source | Licence |
|---|---|---|
| Clinic photos: storefront, doctor, treatment room, reception, waiting area, staircase, storage, certificate | Dr. Mahajan's Advanced Dental Clinic | Owned by the clinic |
| Treatment illustrations (checkups, X-rays, implants, aligners, braces, smiles, children) | [Unsplash](https://unsplash.com) | Unsplash License. They don't show the clinic's patients |
| Hero video | [Mixkit](https://mixkit.co) | Mixkit License |
| Icons | [Phosphor Icons](https://phosphoricons.com) | MIT |
| Font | Plus Jakarta Sans | SIL Open Font License |
| Animation | [GSAP](https://gsap.com) and [Lenis](https://lenis.darkroom.engineering) | GSAP standard licence; MIT |
| Build | [esbuild](https://esbuild.github.io) | MIT |

---

## Ownership

The code was written by ScaleUP Digital. The clinic's name, logo, text, photographs and reviews belong to **Dr. Mahajan's Advanced Dental Clinic** and may not be reused. No open-source licence is granted for this repository unless one is added later. Third-party media and libraries keep their own licences, listed above.
