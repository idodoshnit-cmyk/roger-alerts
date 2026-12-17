import type { Metadata } from 'next';
import { PageHead, Prose } from '@/components/ui';
import { getPage } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const metadata: Metadata = {
  title: 'בתקשורת ובפסיקה',
  description: 'פרסומים על המשרד בעיתונות, וציטוטים מספרי המשרד בפסקי-דין.',
  alternates: { canonical: '/press' },
};
export default function Press() {
  const press = getPage('press'); const cited = getPage('cited');
  return (
    <>
      <PageHead crumbs={[{ label: 'המשרד', href: '/about' }, { label: 'בתקשורת ובפסיקה' }]} title="בתקשורת ובפסיקה" lede="פרסומים על המשרד בעיתונות, ומקרים שבהם צוטטו ספרי המשרד בפסקי-דין." />
      {press && (
        <section className="section--tight rule-top"><div className="wrap split" style={{ paddingBlock: 'var(--s-8)' }}>
          <h2 className="split__label" style={{ fontSize: 'var(--fs-h3)' }}>כתבו עלינו</h2>
          <div className="split__main">
            <Prose html={renderMarkdown(press.body, { references: false }).html} page />
            <figure style={{ margin: 'var(--s-6) 0 0' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/legacy/mizva05072013.png" alt='עמוד מתוך עיתון "עורך הדין", יוני 2013, ובו טבלת משרדים שבה מופיע שמו של עו"ד שלומי נרקיס' loading="lazy" width={652} height={755} style={{ border: '1px solid var(--c-line)' }} />
              <figcaption className="meta">עיתון "עורך הדין", יוני 2013</figcaption>
            </figure>
          </div>
        </div></section>
      )}
      {cited && (
        <section className="section section--surface" id="cited"><div className="wrap split">
          <h2 className="split__label" style={{ fontSize: 'var(--fs-h3)' }}>ציטטו אותנו בפסקי-דין</h2>
          <div className="split__main"><Prose html={renderMarkdown(cited.body, { headingOffset: 1 }).html} page /></div>
        </div></section>
      )}
    </>
  );
}
