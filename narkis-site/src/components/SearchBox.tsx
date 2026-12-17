'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from './icons';

interface Hit { type: string; typeLabel: string; title: string; url: string; meta: string; external?: boolean }

/** Combobox with live suggestions from /api/search. Enter (or "all results") goes to the full results page. */
export default function SearchBox({ initial = '', autoFocus = false, onNavigate, suggestions = true }: {
  initial?: string; autoFocus?: boolean; onNavigate?: () => void; suggestions?: boolean;
}) {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState(initial);
  const [hits, setHits] = useState<Hit[]>([]);
  const [total, setTotal] = useState(0);
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (autoFocus) input.current?.focus(); }, [autoFocus]);
  useEffect(() => {
    if (!suggestions) return;
    const term = q.trim();
    if (term.length < 2) { setHits([]); setState('idle'); return; }
    const ctrl = new AbortController();
    setState('loading');
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(term)}&limit=6`, { signal: ctrl.signal });
        if (!r.ok) throw new Error(String(r.status));
        const d = await r.json();
        setHits(d.hits); setTotal(d.total); setState('done'); setActive(-1);
      } catch (e) { if ((e as Error).name !== 'AbortError') setState('error'); }
    }, 180);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, suggestions]);

  const go = (url: string, external?: boolean) => {
    setOpen(false); onNavigate?.();
    if (external) window.open(url, '_blank', 'noopener'); else router.push(url);
  };
  const submit = () => { const term = q.trim(); if (term) go(`/search?q=${encodeURIComponent(term)}`); };
  const showList = suggestions && open && q.trim().length >= 2;

  return (
    <div>
      <form role="search" action="/search" onSubmit={(e) => { e.preventDefault(); if (active >= 0 && hits[active]) go(hits[active].url, hits[active].external); else submit(); }}>
        <label htmlFor={id} className="sr-only">חיפוש באתר</label>
        <div className="searchbar">
          <Search />
          <input
            ref={input} id={id} name="q" type="search" value={q} autoComplete="off" enterKeyHint="search"
            placeholder="חיפוש במאמרים, בפסקי-דין ובחקיקה" role="combobox" aria-expanded={showList} aria-controls={`${id}-list`}
            aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(hits.length - 1, a + 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
              else if (e.key === 'Escape' && showList) { e.stopPropagation(); setOpen(false); }
            }}
          />
          <button type="submit" className="btn btn--ghost">חיפוש</button>
        </div>
      </form>
      <div className="suggest" aria-live="polite">
        {showList && state === 'loading' && !hits.length && <p className="meta" style={{ paddingBlock: '0.8rem' }}>מחפש…</p>}
        {showList && state === 'error' && <p className="meta" style={{ paddingBlock: '0.8rem' }}>החיפוש אינו זמין כרגע. נסו שוב בעוד רגע.</p>}
        {showList && state === 'done' && !hits.length && <p className="meta" style={{ paddingBlock: '0.8rem' }}>לא נמצאו תוצאות עבור “{q.trim()}”.</p>}
        <ul id={`${id}-list`} role="listbox" aria-label="הצעות חיפוש" hidden={!showList || !hits.length}>
          {hits.map((h, i) => (
            <li key={h.url + i} role="presentation">
              <a id={`${id}-o${i}`} role="option" aria-selected={i === active} href={h.url}
                {...(h.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                onClick={(e) => { if (!h.external) { e.preventDefault(); go(h.url); } }} onMouseEnter={() => setActive(i)}>
                <span className="meta">{h.typeLabel}</span>
                <span>{h.title}</span>
              </a>
            </li>
          ))}
        </ul>
        {showList && hits.length > 0 && total > hits.length && (
          <button type="button" className="link suggest__all" onClick={submit}>לכל {total} התוצאות</button>
        )}
      </div>
    </div>
  );
}
