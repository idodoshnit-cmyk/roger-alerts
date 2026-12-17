import type { Metadata } from 'next';
import { PageHead, Prose } from '@/components/ui';
import { getForewords } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const metadata: Metadata = {
  title: 'דברי פתיחה לספרי המשרד',
  description: 'דברי פתיחה שכתבו שופטים לספריו של עו"ד שלומי נרקיס.',
  alternates: { canonical: '/books/forewords' },
};
export default function Forewords() {
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'ספרים', href: '/books' }, { label: 'דברי פתיחה' }]} title="דברי פתיחה"
        lede="דברים שכתבו שופטים בפתח ספרי המשרד." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          {getForewords().map((f) => (
            <article key={f.slug} id={String(f.legacyId)} className="split" style={{ paddingBlock: 'var(--s-8)', borderBlockStart: '1px solid var(--c-line)' }}>
              <h2 className="split__label" style={{ fontSize: 'var(--fs-h3)', gridColumn: '1 / span 4' }}>{f.title}</h2>
              <div className="split__main" style={{ gridColumn: '6 / -1' }}><Prose html={renderMarkdown(f.body, { references: false, headingOffset: 1 }).html} page /></div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
