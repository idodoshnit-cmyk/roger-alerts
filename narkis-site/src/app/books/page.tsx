import type { Metadata } from 'next';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import { ContactBand, PageHead } from '@/components/ui';
import { authorName, getBooks, getForewords } from '@/lib/content';

export const metadata: Metadata = {
  title: 'ספרים ופרסומים',
  description: 'ספרים בדיני ירושה, עיזבון ומשפחה מאת עו"ד שלומי נרקיס ועו"ד איריס מרקוס.',
  alternates: { canonical: '/books' },
};
export default function Books() {
  const books = getBooks();
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'ספרים ופרסומים' }]} title="ספרים ופרסומים"
        lede="ספרים פרי עטם של עורכי-הדין של המשרד, בדיני ירושה, עיזבון ומשפחה ובתחומים נוספים." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          <ul className="rows">
            {books.map((b) => (
              <li key={b.slug}>
                <Link href={`/books/${b.slug}`} className="row">
                  <span className="row__meta meta">{b.published ?? 'ספר'} · {authorName(b.author)}</span>
                  <span className="row__main"><span className="row__title">{b.title}</span>{b.excerpt && <span className="row__text">{b.excerpt}</span>}</span>
                  <span className="row__end"><Arrow /></span>
                </Link>
              </li>
            ))}
          </ul>
          {getForewords().length > 0 && (
            <p style={{ marginBlockStart: 'var(--s-7)' }}><Link href="/books/forewords" className="link">דברי פתיחה של שופטים לספרי המשרד<Arrow /></Link></p>
          )}
        </div>
      </section>
      <ContactBand />
    </>
  );
}
