import { MEDIA_HOSTS } from './media.mjs';

// Content Security Policy shared by the meta tag, the Apache .htaccess, the
// Netlify/Cloudflare _headers file, vercel.json and the local dev server.
// The site uses no inline scripts and no inline styles, so the policy stays strict.
export function csp({ meta = false, localMedia = false } = {}) {
  const img = ["'self'", 'data:', ...(localMedia ? [] : MEDIA_HOSTS.img)];
  const media = ["'self'", ...(localMedia ? [] : MEDIA_HOSTS.media)];
  const rules = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    `img-src ${img.join(' ')}`,
    `media-src ${media.join(' ')}`,
    "font-src 'self'",
    "connect-src 'self'",
    'frame-src https://www.google.com https://maps.google.com',
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "manifest-src 'self'",
    "worker-src 'self'"
  ];
  // frame-ancestors and upgrade-insecure-requests only work as HTTP headers.
  if (!meta) rules.push("frame-ancestors 'self'", 'upgrade-insecure-requests');
  return rules.join('; ');
}

export const SECURITY_HEADERS = (opts = {}) => ({
  'Content-Security-Policy': csp(opts),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'X-Frame-Options': 'SAMEORIGIN',
  'Cross-Origin-Opener-Policy': 'same-origin'
});
