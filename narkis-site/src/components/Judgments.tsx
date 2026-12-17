'use client';
import { useMemo, useState } from 'react';
import { Arrow } from './icons';

export interface J { title: string; date: string; dateLabel: string; area: string; file: string }
const AREAS: [string, string][] = [['', 'הכול'], ['inheritance', 'ירושה ועיזבון'], ['family', 'דיני משפחה']];

export default function Judgments({ items }: { items: J[] }) {
  const [area, setArea] = useState('');
  const [q, setQ] = useState('');
  const list = useMemo(() => items.filter((j) => (!area || j.area === area) && (!q.trim() || j.title.includes(q.trim()))), [items, area, q]);
  return (
    <>
      <div className="toolbar">
        <div className="chips" role="group" aria-label="סינון לפי תחום">
          {AREAS.map(([k, label]) => (
            <button key={k} type="button" className="chip" aria-pressed={area === k} onClick={() => setArea(k)}>
              {label}<span className="num">{k ? items.filter((j) => j.area === k).length : items.length}</span>
            </button>
          ))}
        </div>
        <div className="field" style={{ minInlineSize: 'min(100%, 20rem)' }}>
          <label htmlFor="j-q" className="sr-only">סינון לפי מילה בכותרת</label>
          <input id="j-q" type="search" placeholder="סינון לפי מילה בכותרת" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <p className="meta" role="status" style={{ marginBlockEnd: 'var(--s-3)' }}>מוצגים {list.length} פסקי-דין</p>
      {list.length ? (
        <ul className="rows rows--wide">
          {list.map((j) => (
            <li key={j.file}>
              <a className="row" href={j.file} target="_blank" rel="noopener noreferrer">
                <span className="row__meta meta">{j.dateLabel || '—'}</span>
                <span className="row__main">
                  <span className="row__title" style={{ fontSize: '1.2rem' }}>{j.title}</span>
                  <span className="meta" style={{ display: 'block', marginBlockStart: '0.3rem' }}>{j.area === 'family' ? 'דיני משפחה' : 'ירושה ועיזבון'} · PDF<span className="sr-only">, נפתח בלשונית חדשה</span></span>
                </span>
                <span className="row__end"><Arrow /></span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty"><h2>לא נמצאו פסקי-דין מתאימים</h2><p>נסו מילה אחרת, או <button type="button" className="u" style={{ fontWeight: 600 }} onClick={() => { setQ(''); setArea(''); }}>נקו את הסינון</button>.</p></div>
      )}
    </>
  );
}
