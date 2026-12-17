import Link from 'next/link';
import { ArticleRows } from './ui';
import { CATEGORIES, getArticles, type Article, type CategoryKey } from '@/lib/content';

/** Archive grouped by year, with category chips. Used by /articles and /articles/category/[cat]. */
export default function ArticleArchive({ category }: { category?: CategoryKey }) {
  const all = getArticles();
  const items = category ? all.filter((a) => a.category === category) : all;
  const years = new Map<string, Article[]>();
  for (const a of items) { const y = a.date.slice(0, 4) || 'ללא תאריך'; years.set(y, [...(years.get(y) ?? []), a]); }
  const count = (c: CategoryKey) => all.filter((a) => a.category === c).length;
  return (
    <section style={{ paddingBlockEnd: 'var(--section)' }}>
      <div className="wrap">
        <nav className="toolbar" aria-label="סינון לפי נושא">
          <ul className="chips">
            <li><Link href="/articles" className="chip" aria-current={!category ? 'page' : undefined}>הכול<span className="num">{all.length}</span></Link></li>
            {(Object.keys(CATEGORIES) as CategoryKey[]).filter((c) => count(c)).map((c) => (
              <li key={c}><Link href={`/articles/category/${c}`} className="chip" aria-current={category === c ? 'page' : undefined}>{CATEGORIES[c].label}<span className="num">{count(c)}</span></Link></li>
            ))}
          </ul>
          <nav aria-label="קפיצה לשנה" className="meta" style={{ display: 'flex', flexWrap: 'wrap', gap: '0 0.25rem' }}>
            {[...years.keys()].map((y) => <a key={y} href={`#y-${y}`} className="num" style={{ display: 'inline-grid', placeItems: 'center', minBlockSize: '2.75rem', paddingInline: '0.45rem', textDecoration: 'none' }}>{y}</a>)}
          </nav>
        </nav>
        {[...years.entries()].map(([y, list]) => (
          <section key={y} aria-labelledby={`y-${y}`}>
            <h2 id={`y-${y}`} className="year-head">{y} <span className="meta" style={{ fontFamily: 'var(--f-text)', marginInlineStart: '0.5rem' }}>{list.length} מאמרים</span></h2>
            <ArticleRows items={list} showExcerpt={false} compact />
          </section>
        ))}
      </div>
    </section>
  );
}
