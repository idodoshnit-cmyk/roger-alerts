import type { NextConfig } from 'next';
import fs from 'node:fs';
import path from 'node:path';

type Redirect = { source: string; destination: string; statusCode: 301 };

/** Editor-managed redirects (CMS: "הפניות"). Legacy index2.php?id=N URLs are handled in src/proxy.ts. */
function cmsRedirects(): Redirect[] {
  const extra: { items: { from: string; to: string }[] } = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'content/data/redirects.json'), 'utf8'),
  );
  return extra.items.map((r) => ({ source: r.from, destination: r.to, statusCode: 301 as const }));
}

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' https://narkis.advlaw.net https://www.advlaw.net",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: { formats: ['image/avif', 'image/webp'] },
  async rewrites() {
    return [{ source: '/admin', destination: '/admin/index.html' }];
  },
  async redirects() {
    return cmsRedirects();
  },
  async headers() {
    const base = [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    ];
    return [
      { source: '/((?!admin).*)', headers: base },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'X-Content-Type-Options', value: 'nosniff' }] },
    ];
  },
};

export default config;
