import { initSmooth, initAnchors, initImages, initHours, initMap, initToc, initCursor, initHoverImages } from './modules/core.js';
import { initMotion } from './modules/motion.js';
import { initHeader, initHeroVideo, initLightbox, initReviews, initFaq, initFinder } from './modules/ui.js';
import { initBooking } from './modules/booking.js';
import { initCancel } from './modules/cancel.js';

document.documentElement.classList.add('js');

// Each feature starts on its own so one failure never breaks the rest of the page.
const features = [initImages, initSmooth, initAnchors, initHeader, initHours, initHeroVideo, initBooking, initCancel, initFinder, initFaq, initReviews, initLightbox, initMap, initToc, initMotion, initCursor, initHoverImages];
for (const start of features) {
  try { start(); } catch (err) { console.error(`[site] ${start.name} failed`, err); }
}
