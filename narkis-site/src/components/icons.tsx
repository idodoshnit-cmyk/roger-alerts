import type { SVGProps } from 'react';
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, 'aria-hidden': true, focusable: false } as const;
/** Forward arrow. In RTL "forward" points to the left, so the glyph is drawn pointing left. */
export const Arrow = (p: SVGProps<SVGSVGElement>) => (
  <svg className="arrow" viewBox="0 0 20 12" {...base} {...p}><path d="M20 6H1M6 1 1 6l5 5" /></svg>
);
export const Search = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 20 20" {...base} {...p}><circle cx="8.5" cy="8.5" r="6" /><path d="m13 13 5.5 5.5" /></svg>
);
export const Menu = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 20 20" {...base} {...p}><path d="M2 6.5h16M2 13.5h16" /></svg>
);
export const Close = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 20 20" {...base} {...p}><path d="m4 4 12 12M16 4 4 16" /></svg>
);
export const Chevron = (p: SVGProps<SVGSVGElement>) => (
  <svg className="nav__chev" viewBox="0 0 10 10" {...base} {...p}><path d="m1 3 4 4 4-4" /></svg>
);
export const Print = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 20 20" {...base} {...p}><path d="M5 7V2h10v5M5 14H2V7h16v7h-3M5 11h10v7H5z" /></svg>
);
export const Play = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 12 14" aria-hidden focusable={false} fill="currentColor" {...p}><path d="M0 0v14l12-7z" /></svg>
);
export const Copy = (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 20 20" {...base} {...p}><path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1M11.5 8.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1" /></svg>
);
