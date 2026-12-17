import type { Metadata } from 'next';
import { Suspense } from 'react';
import SearchBox from '@/components/SearchBox';
import SearchResults from '@/components/SearchResults';
import { PageHead } from '@/components/ui';
import { TYPE_LABELS, type SearchType } from '@/lib/search';

export const metadata: Metadata = { title: 'חיפוש', robots: { index: false, follow: true }, alternates: { canonical: '/search' } };
type P = { searchParams: Promise<{ q?: string; type?: string }> };

export default async function SearchPage({ searchParams }: P) {
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 120);
  const type = sp.type && sp.type in TYPE_LABELS ? (sp.type as SearchType) : undefined;
  return (
    <>
      <PageHead crumbs={[{ label: 'חיפוש' }]} title="חיפוש" />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          <SearchBox initial={q} suggestions={false} key={q} />
          <div style={{ marginBlockStart: 'var(--s-7)' }}>
            {q.length >= 2 ? (
              <Suspense fallback={<p className="meta" role="status">מחפש…</p>}><SearchResults q={q} type={type} /></Suspense>
            ) : (
              <div className="empty"><h2>מה תרצו למצוא?</h2><p>החיפוש עובר על המאמרים, פסקי-הדין, הספרים, נוסחי החקיקה, הסרטונים והשאלות והתשובות שבאתר.</p></div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
