import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/ui';
import { CATEGORIES, getArticles, getBooks, getLegalPages, getLegislation, getPractices, type CategoryKey } from '@/lib/content';

export const metadata: Metadata = { title: 'מפת האתר', alternates: { canonical: '/sitemap' } };
export default function SiteMap() {
  const groups: [string, [string, string][]][] = [
    ['המשרד', [['/', 'דף הבית'], ['/about', 'המשרד ועורכי-הדין'], ['/press', 'בתקשורת ובפסיקה'], ['/contact', 'צור קשר']]],
    ['תחומי עיסוק', [['/practice', 'כל תחומי העיסוק'], ...getPractices().map((p): [string, string] => [`/practice/${p.slug}`, p.title])]],
    ['מרכז הידע', [['/knowledge', 'מרכז הידע'], ['/articles', `מאמרים (${getArticles().length})`],
      ...(Object.keys(CATEGORIES) as CategoryKey[]).map((c): [string, string] => [`/articles/category/${c}`, `מאמרים: ${CATEGORIES[c].label}`]),
      ['/judgments', 'פסקי-דין'], ['/videos', 'סרטונים והרצאות'], ['/faq', 'שאלות ותשובות'], ['/magazine', 'המגזין'], ['/search', 'חיפוש']]],
    ['ספרים', [['/books', 'כל הספרים'], ['/books/forewords', 'דברי פתיחה'], ...getBooks().map((b): [string, string] => [`/books/${b.slug}`, b.title])]],
    ['חקיקה', [['/legislation', 'כל נוסחי החקיקה'], ...getLegislation().map((l): [string, string] => [`/legislation/${l.slug}`, l.title])]],
    ['מידע משפטי', getLegalPages().map((p): [string, string] => [`/${p.slug}`, p.title])],
  ];
  return (
    <>
      <PageHead crumbs={[{ label: 'מפת האתר' }]} title="מפת האתר" />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          {groups.map(([title, links]) => (
            <section key={title} className="split" style={{ paddingBlock: 'var(--s-6)', borderBlockStart: '1px solid var(--c-line)' }}>
              <h2 className="split__label" style={{ fontSize: 'var(--fs-h3)' }}>{title}</h2>
              <ul className="split__main" style={{ columns: '2 16rem', columnGap: 'var(--col-gap)' }}>
                {links.map(([href, label]) => <li key={href} style={{ breakInside: 'avoid' }}><Link href={href} className="u" style={{ display: 'inline-block', paddingBlock: '0.45rem', backgroundPositionY: 'calc(100% - 0.35rem)' }}>{label}</Link></li>)}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </>
  );
}
