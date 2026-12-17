import type { Metadata } from 'next';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import SearchBox from '@/components/SearchBox';
import { ArticleRows, ContactBand, PageHead } from '@/components/ui';
import { CATEGORIES, getArticles, getBooks, getFaq, getJudgments, getLegislation, getVideos, type CategoryKey } from '@/lib/content';

export const metadata: Metadata = {
  title: 'מרכז הידע המשפטי',
  description: 'מרכז הידע של המשרד: מאמרים בדיני ירושה, עיזבון ומשפחה, פסקי-דין, ספרים, נוסחי חקיקה, סרטונים ושאלות ותשובות.',
  alternates: { canonical: '/knowledge' },
};

export default function Knowledge() {
  const articles = getArticles();
  const count = (c: CategoryKey) => articles.filter((a) => a.category === c).length;
  const sections = [
    { href: '/articles', label: 'מאמרים', n: articles.length, note: 'ירושה ועיזבון, משפחה, ייפוי-כוח מתמשך' },
    { href: '/judgments', label: 'פסקי-דין', n: getJudgments().length, note: 'פסיקה בענייני ירושה ומשפחה' },
    { href: '/books', label: 'ספרים ופרסומים', n: getBooks().length, note: 'ספרי עורכי-הדין של המשרד' },
    { href: '/legislation', label: 'חקיקה', n: getLegislation().length, note: 'חוק הירושה, תקנות הירושה ועוד' },
    { href: '/videos', label: 'סרטונים והרצאות', n: getVideos().items.length, note: 'הסברים קצרים והרצאות' },
    { href: '/faq', label: 'שאלות ותשובות', n: getFaq().length, note: 'בענייני ירושה' },
  ];
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע' }]} title="מרכז הידע המשפטי"
        lede="מאמרים, פסיקה, ספרים וחקיקה בדיני ירושה, עיזבון ומשפחה, פרי עבודתם של עורכי-הדין של המשרד. פתוח לעיון הציבור." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          <SearchBox />
          <ol className="index" style={{ marginBlockStart: 'var(--s-8)' }}>
            {sections.map((s) => (
              <li key={s.href} className="index__item">
                <Link href={s.href} className="index__link">
                  <span className="index__title">{s.label}</span>
                  <span className="index__text">{s.note}</span>
                  <span className="index__end num" style={{ fontFamily: 'var(--f-display)', fontSize: '1.5rem', color: 'var(--c-ink)' }}>{s.n}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section section--surface" aria-labelledby="latest-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="label">מאמרים</p>
            <h2 id="latest-h">פורסמו לאחרונה</h2>
            <Link href="/articles" className="link sec-head__aside">לארכיון המאמרים<Arrow /></Link>
          </div>
          <ArticleRows items={articles.slice(0, 6)} />
          <div className="chips" style={{ marginBlockStart: 'var(--s-6)' }} role="list" aria-label="נושאים">
            {(Object.keys(CATEGORIES) as CategoryKey[]).filter((c) => count(c)).map((c) => (
              <Link role="listitem" key={c} href={`/articles/category/${c}`} className="chip">{CATEGORIES[c].label}<span className="num">{count(c)}</span></Link>
            ))}
          </div>
        </div>
      </section>
      <ContactBand />
    </>
  );
}
