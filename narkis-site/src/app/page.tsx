import Image from 'next/image';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import { ArticleRows, ContactBand } from '@/components/ui';
import { getArticles, getAttorneys, getBooks, getJudgments, getPractices, getSite } from '@/lib/content';

export default function Home() {
  const site = getSite();
  const articles = getArticles();
  const books = getBooks();
  const attorneys = getAttorneys();
  const lead = attorneys.find((a) => a.photo);
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="wrap hero__grid">
          <div className="hero__copy enter">
            <p className="label">{site.descriptor} · {site.address.city}</p>
            <h1 id="hero-h" className="display">ירושה, עיזבון ומשפחה. <em>בעיון, בדיוק ובאחריות אישית.</em></h1>
            <p className="lede">
              המשרד מלווה יחידים ומשפחות בעריכת צוואות, בהליכי ירושה ועיזבון ובענייני משפחה, ומייצג בכלל הערכאות.
              עורכי-הדין שלו הם גם מחבריהם של ספרים רבים בתחום.
            </p>
            <div className="hero__actions">
              <Link href="/contact" className="btn">תיאום פגישה<Arrow /></Link>
              <Link href="/knowledge" className="link">למרכז הידע המשפטי<Arrow /></Link>
            </div>
          </div>
          <aside className="hero__plate" aria-label="מרכז הידע במספרים">
            <Link href="/articles" className="plate__row"><span>מאמרים</span><span className="plate__n">{articles.length}</span></Link>
            <Link href="/books" className="plate__row"><span>ספרים ופרסומים</span><span className="plate__n">{books.length}</span></Link>
            <Link href="/judgments" className="plate__row"><span>פסקי-דין</span><span className="plate__n">{getJudgments().length}</span></Link>
            <p className="meta plate__cap">מרכז הידע של המשרד, פתוח לעיון הציבור.</p>
          </aside>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="about-h">
        <div className="wrap split">
          <p className="label split__label"><span className="label__n">01</span>המשרד</p>
          <div className="split__main split__main--wide reveal">
            <h2 id="about-h" className="statement">
              משרד שעיקר עיסוקו בדיני ירושה ועיזבון, <em>מן הצוואה ועד חלוקת העיזבון,</em> ולצידם דיני משפחה, ייפוי-כוח מתמשך ושירותי נוטריון.
            </h2>
            <div className="cols">
              <p>עורכי-הדין שלומי נרקיס ואיריס מרקוס מייצגים בכלל הערכאות, מבית-המשפט לענייני משפחה ועד לבית-המשפט העליון. השירות אישי ודיסקרטי, ומותאם לכל לקוח ולנסיבותיו.</p>
              <div>
                <p>לצד העבודה המשפטית כותבים עורכי-הדין של המשרד את הספרות המקצועית בתחום: ספרים, מאמרים ומגזין לענייני משפחה, ירושה ועיזבון.</p>
                <Link href="/about" className="link" style={{ marginBlockStart: '1rem' }}>על המשרד<Arrow /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--surface" aria-labelledby="practice-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="label"><span className="label__n">02</span>תחומי עיסוק</p>
            <h2 id="practice-h">במה אנו עוסקים</h2>
            <Link href="/practice" className="link sec-head__aside">כל התחומים<Arrow /></Link>
          </div>
          <ol className="index">
            {getPractices().map((p) => (
              <li key={p.slug} className="index__item">
                <Link href={`/practice/${p.slug}`} className="index__link">
                  <span className="index__title">{p.title}</span>
                  <span className="index__text">{p.summary}</span>
                  <span className="index__end"><Arrow /></span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="people-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="label"><span className="label__n">03</span>עורכי-הדין</p>
            <h2 id="people-h">האנשים שמאחורי המשרד</h2>
          </div>
          <div className="people">
            {lead?.photo && (
              <figure className="people__photo">
                <div className="portrait">
                  <Image src={lead.photo} alt={lead.photoAlt ?? lead.name} width={1365} height={2048} sizes="(max-width: 60rem) 60vw, 30vw" />
                </div>
                <figcaption className="meta">{lead.name}, {lead.role}</figcaption>
              </figure>
            )}
            <div className="people__list">
              {attorneys.map((a) => (
                <article key={a.slug} className="person">
                  <h3 className="person__name">{a.name}</h3>
                  <p className="meta person__role">{a.role}</p>
                  <p>{a.summary}</p>
                  <Link href={`/about#${a.slug}`} className="link">לפרופיל<span className="sr-only"> של {a.name}</span><Arrow /></Link>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section section--surface" aria-labelledby="knowledge-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="label"><span className="label__n">04</span>מרכז הידע</p>
            <h2 id="knowledge-h">מאמרים אחרונים</h2>
            <Link href="/articles" className="link sec-head__aside">לכל {articles.length} המאמרים<Arrow /></Link>
          </div>
          <ArticleRows items={articles.slice(0, 5)} className="home-latest" />
          <div className="shelf" style={{ marginBlockStart: 'var(--section)' }}>
            <div className="shelf__label">
              <p className="label"><span className="label__n">05</span>ספרים ופרסומים</p>
              <p style={{ marginBlockStart: '1rem', color: 'var(--c-ink-2)', maxInlineSize: '18em' }}>ספרים פרי עטם של עורכי-הדין של המשרד, בדיני ירושה, עיזבון ומשפחה.</p>
              <Link href="/books" className="link" style={{ marginBlockStart: '0.75rem' }}>לכל הספרים<Arrow /></Link>
            </div>
            <ul className="shelf__list">
              {books.slice(0, 10).map((b) => (
                <li key={b.slug}><Link href={`/books/${b.slug}`}><span className="meta">{b.published ?? 'ספר'}</span><span className="t">{b.title}</span></Link></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <ContactBand />
    </>
  );
}
