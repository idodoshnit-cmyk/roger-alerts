'use client';
import { useEffect, useState } from 'react';
import { Copy, Print } from './icons';
import type { TocItem } from '@/lib/markdown';

export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState('');
  useEffect(() => {
    const heads = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    if (!heads.length) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
    }, { rootMargin: '-15% 0px -70% 0px' });
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, [items]);
  if (items.length < 2) return null;
  const list = (
    <ol>
      {items.map((i) => (
        <li key={i.id} className={i.depth > 2 ? 'd3' : undefined}><a href={`#${i.id}`} aria-current={active === i.id ? 'true' : undefined}>{i.text}</a></li>
      ))}
    </ol>
  );
  return (
    <nav className="toc" aria-label="תוכן העניינים">
      <h2>תוכן העניינים</h2>
      <div className="toc__d">{list}</div>
      <details className="toc__m">
        <summary>תוכן העניינים</summary>
        {list}
      </details>
    </nav>
  );
}

export function PageActions() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="side-actions no-print">
      <button type="button" onClick={() => window.print()}><Print />הדפסה</button>
      <button type="button" onClick={async () => {
        try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* clipboard unavailable */ }
      }}><Copy />{copied ? 'הקישור הועתק' : 'העתקת קישור'}</button>
      <span className="sr-only" role="status">{copied ? 'הקישור הועתק ללוח' : ''}</span>
    </div>
  );
}
