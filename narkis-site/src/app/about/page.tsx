import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import { ContactBand, PageHead, Prose } from '@/components/ui';
import { getArticles, getAttorneys, getBooks, getPage } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const metadata: Metadata = {
  title: 'המשרד',
  description: 'נרקיס, מרקוס — משרד עורכי-דין ונוטריון ברמת-גן. עורכי-הדין שלומי נרקיס ואיריס מרקוס עוסקים בדיני ירושה, עיזבון ומשפחה ומחבריהם של ספרים רבים בתחום.',
  alternates: { canonical: '/about' },
};

export default function About() {
  const page = getPage('about')!;
  const attorneys = getAttorneys();
  const books = getBooks();
  return (
    <>
      <PageHead crumbs={[{ label: 'המשרד' }]} title="המשרד" lede={page.lede as string} />
      <section className="section rule-top">
        <div className="wrap split">
          <p className="label split__label"><span className="label__n">01</span>על המשרד</p>
          <div className="split__main"><Prose html={renderMarkdown(page.body, { references: false }).html} page /></div>
        </div>
      </section>
      <section className="section section--surface" id="attorneys" aria-labelledby="att-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="label"><span className="label__n">02</span>עורכי-הדין</p>
            <h2 id="att-h">עורכי-הדין</h2>
          </div>
          {attorneys.map((a) => {
            const n = books.filter((b) => b.author === a.slug).length;
            const m = getArticles().filter((x) => x.author === a.slug).length;
            return (
              <article key={a.slug} id={a.slug} className="people" style={{ paddingBlock: 'var(--s-7)', borderBlockStart: '1px solid var(--c-ink)' }}>
                {a.photo && (
                  <figure className="people__photo">
                    <div className="portrait"><Image src={a.photo} alt={a.photoAlt ?? a.name} width={1365} height={2048} sizes="(max-width: 60rem) 60vw, 30vw" /></div>
                  </figure>
                )}
                <div className="people__list">
                  <h3 className="person__name">{a.name}</h3>
                  <p className="meta person__role">{a.role}</p>
                  <Prose html={renderMarkdown(a.body, { references: false }).html} page />
                  <p className="meta" style={{ marginBlockStart: 'var(--s-5)', display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                    {n > 0 && <Link href="/books" className="link">{n} ספרים באתר<Arrow /></Link>}
                    {m > 0 && <Link href="/articles" className="link">{m} מאמרים<Arrow /></Link>}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="section">
        <div className="wrap split">
          <p className="label split__label"><span className="label__n">03</span>עוד על המשרד</p>
          <div className="split__main">
            <ul className="sidelist">
              <li><Link href="/practice"><span>תחומי העיסוק</span><Arrow /></Link></li>
              <li><Link href="/press"><span>המשרד בתקשורת ובפסיקה</span><Arrow /></Link></li>
              <li><Link href="/books/forewords"><span>דברי פתיחה של שופטים לספרי המשרד</span><Arrow /></Link></li>
              <li><Link href="/magazine"><span>המגזין לענייני משפחה, ירושה ועזבון</span><Arrow /></Link></li>
            </ul>
          </div>
        </div>
      </section>
      <ContactBand />
    </>
  );
}
