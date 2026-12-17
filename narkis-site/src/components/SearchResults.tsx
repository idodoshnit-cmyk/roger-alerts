import Link from 'next/link';
import { Arrow } from './icons';
import { normalize, search, TYPE_LABELS, type SearchType } from '@/lib/search';

function highlight(text: string, q: string) {
  const toks = normalize(q).split(' ').filter((t) => t.length > 1).map((t) => (t.length > 3 ? t.replace(/^[והבלכמש](?=.{3,})/, '') : t));
  if (!toks.length) return text;
  return text.split(/(\s+)/).map((w, i) => {
    const n = normalize(w);
    return n && toks.some((t) => n.replace(/^[והבלכמש]{0,2}(?=.{2,})/, '').startsWith(t) || n.startsWith(t)) ? <mark key={i}>{w}</mark> : w;
  });
}

export default function SearchResults({ q, type }: { q: string; type?: SearchType }) {
  const res = search(q, type, 60);
  const href = (t?: string) => `/search?q=${encodeURIComponent(q)}${t ? `&type=${t}` : ''}`;
  if (!res.total) {
    return (
      <div className="empty" role="status">
        <h2>לא נמצאו תוצאות עבור “{q}”</h2>
        <p>נסו מילה אחת או שתיים, בלא אותיות שימוש (למשל “צוואה” במקום “לצוואה”), או עיינו ב<Link href="/articles" className="u" style={{ fontWeight: 600 }}>ארכיון המאמרים</Link> וב<Link href="/faq" className="u" style={{ fontWeight: 600 }}>שאלות ותשובות</Link>.</p>
      </div>
    );
  }
  return (
    <>
      <p className="meta" role="status" style={{ marginBlockEnd: 'var(--s-4)' }}>נמצאו {res.total} תוצאות עבור “{q}”</p>
      <nav aria-label="סינון לפי סוג תוכן" style={{ marginBlockEnd: 'var(--s-6)' }}>
        <ul className="chips">
          <li><Link href={href()} className="chip" aria-current={!type ? 'true' : undefined} scroll={false}>הכול<span className="num">{res.total}</span></Link></li>
          {(Object.keys(TYPE_LABELS) as SearchType[]).filter((t) => res.counts[t]).map((t) => (
            <li key={t}><Link href={href(t)} className="chip" aria-current={type === t ? 'true' : undefined} scroll={false}>{TYPE_LABELS[t]}<span className="num">{res.counts[t]}</span></Link></li>
          ))}
        </ul>
      </nav>
      <ol className="rows">
        {res.hits.map((h, i) => {
          const inner = (<>
            <span className="row__meta meta">{h.typeLabel}<br />{h.meta.replace(/^[^·]*·\s*/, '') !== h.meta ? h.meta.replace(/^[^·]*·\s*/, '') : ''}</span>
            <span className="row__main"><span className="row__title" style={{ fontSize: '1.3rem' }}>{highlight(h.title, q)}</span>{h.snippet && <span className="row__text">{highlight(h.snippet, q)}</span>}</span>
            <span className="row__end"><Arrow /></span>
          </>);
          return <li key={h.url + i}>{h.external ? <a className="row" href={h.url} target="_blank" rel="noopener noreferrer">{inner}</a> : <Link className="row" href={h.url}>{inner}</Link>}</li>;
        })}
      </ol>
      {res.hits.length < (type ? res.counts[type] : res.total) && <p className="meta" style={{ marginBlockStart: 'var(--s-4)' }}>מוצגות {res.hits.length} התוצאות המתאימות ביותר. ניתן לדייק את החיפוש או לסנן לפי סוג.</p>}
    </>
  );
}
