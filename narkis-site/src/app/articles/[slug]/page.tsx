import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageActions, Toc } from '@/components/ArticleTools';
import { Arrow } from '@/components/icons';
import { ArticleRows, Crumbs, JsonLd, Prose } from '@/components/ui';
import { authorName, CATEGORIES, formatDate, getArticle, getArticles, getJudgments, getSite, isDated, type Article } from '@/lib/content';
import { readingMinutes, renderMarkdown } from '@/lib/markdown';
import { normalize } from '@/lib/search';

export const dynamicParams = false;
export const generateStaticParams = () => getArticles().map((a) => ({ slug: a.slug }));
type P = { params: Promise<{ slug: string }> };
const find = async (params: P['params']) => getArticle(decodeURIComponent((await params).slug).normalize('NFC'));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const a = await find(params);
  if (!a) return {};
  const url = `/articles/${a.slug}`;
  return {
    title: a.seoTitle ?? a.title, description: a.seoDescription ?? a.excerpt, alternates: { canonical: url },
    openGraph: { type: 'article', title: a.title, description: a.excerpt, url, publishedTime: a.date || undefined, modifiedTime: a.updated, authors: [authorName(a.author)] },
  };
}

const stem = (w: string) => w.replace(/^[והבלכמש]/, '');
const STOP = new Set(['האם', 'מהו', 'מהי', 'מהם', 'כיצד', 'ניתן', 'דין', 'דינו', 'דינה', 'אשר', 'כאשר', 'בין', 'לפי', 'מדריך', 'חוק', 'סעיף'].map(stem));
function words(s: string) { return new Set(normalize(s).split(' ').filter((w) => w.length > 2).map(stem).filter((w) => !STOP.has(w))); }
function related(a: Article): Article[] {
  const w = words(a.title);
  return getArticles().filter((x) => x.slug !== a.slug)
    .map((x) => ({ x, s: [...words(x.title)].filter((t) => w.has(t)).length * 3 + (x.category === a.category ? 1 : 0) }))
    .sort((p, q) => q.s - p.s || (p.x.date < q.x.date ? 1 : -1)).slice(0, 4).map((p) => p.x);
}
function relatedJudgments(a: Article) {
  const w = words(a.title);
  return getJudgments().map((j) => ({ j, s: [...words(j.title)].filter((t) => w.has(t)).length }))
    .filter((p) => p.s > 0).sort((p, q) => q.s - p.s).slice(0, 3).map((p) => p.j);
}

export default async function ArticlePage({ params }: P) {
  const a = await find(params);
  if (!a) notFound();
  const site = getSite();
  const all = getArticles();
  const i = all.findIndex((x) => x.slug === a.slug);
  const newer = all[i - 1]; const older = all[i + 1];
  const { html, toc } = renderMarkdown(a.body);
  const cat = CATEGORIES[a.category];
  const judgments = relatedJudgments(a);
  const empty = a.body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').trim().length < 40;
  return (
    <article>
      <header className="page-head">
        <div className="wrap">
          <Crumbs items={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'מאמרים', href: '/articles' }, { label: cat.label, href: `/articles/category/${a.category}` }, { label: a.title }]} />
          <div className="grid enter">
            <div className="page-head__main" style={{ gridColumn: '1 / span 10' }}>
              <h1>{a.title}</h1>
              <div className="byline meta">
                <span>מאת <Link href={`/about#${a.author}`}>{authorName(a.author)}</Link></span>
                {a.date && <span>פורסם: <time dateTime={a.date}>{formatDate(a.date)}</time></span>}
                {a.updated && <span>עודכן: <time dateTime={a.updated}>{formatDate(a.updated)}</time></span>}
                {!empty && <span>זמן קריאה: כ-<span className="num">{readingMinutes(a.body)}</span> דקות</span>}
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className="wrap article">
        <aside className="article__side">
          <div className="article__sticky">
            <Toc items={toc.filter((t) => t.depth <= 3)} />
            <PageActions />
          </div>
        </aside>
        <div className="article__body">
          {a.date && isDated(a.date) && (
            <p className="note" role="note">
              <strong>מאמר זה פורסם ב{formatDate(a.date, 'month')}.</strong> ייתכן שחלו מאז שינויים בחקיקה או בפסיקה. מומלץ לבדוק את עדכניות הדברים לפני הסתמכות עליהם.
            </p>
          )}
          <Prose html={html} />
          <p className="notice" style={{ marginBlockStart: 'var(--s-7)', maxInlineSize: 'var(--measure)' }}>
            האמור במאמר הוא מידע כללי בלבד, ואינו ייעוץ משפטי או תחליף לו. © כל הזכויות שמורות ל{authorName(a.author) === 'שלומי נרקיס' ? 'עו"ד שלומי נרקיס' : authorName(a.author)}. אין להעתיק או להפיץ את המאמר או קטעים ממנו ללא אישור מראש ובכתב.
          </p>
          <p className="print-footer">{site.name} · {site.address.street}, {site.address.city} · {site.phone} · {site.url}/articles/{a.slug}</p>
        </div>
      </div>
      <aside className="section section--surface related no-print" aria-labelledby="rel-h">
        <div className="wrap">
          <div className="sec-head">
            <p className="label">להמשך קריאה</p>
            <h2 id="rel-h">מאמרים קשורים</h2>
            <Link href={`/articles/category/${a.category}`} className="link sec-head__aside">עוד ב{cat.label}<Arrow /></Link>
          </div>
          <ArticleRows items={related(a)} showExcerpt={false} />
          {judgments.length > 0 && (
            <>
              <h3 style={{ marginBlock: 'var(--s-8) var(--s-4)' }}>פסקי-דין קשורים</h3>
              <ul className="rows">
                {judgments.map((j) => (
                  <li key={j.file}>
                    <a className="row" href={j.file} target="_blank" rel="noopener noreferrer">
                      <span className="row__meta meta">{j.date ? formatDate(j.date, 'short') : ''} · PDF</span>
                      <span className="row__main"><span className="row__title" style={{ fontSize: '1.2rem' }}>{j.title}</span><span className="sr-only"> (קובץ PDF, נפתח בלשונית חדשה)</span></span>
                      <span className="row__end"><Arrow /></span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </aside>
      <nav className="wrap pager no-print" aria-label="מאמר קודם והבא" style={{ marginBlock: 'var(--s-8)' }}>
        {older ? <Link href={`/articles/${older.slug}`} rel="prev"><span className="meta">המאמר הקודם</span><span className="t">{older.title}</span></Link> : <span />}
        {newer ? <Link href={`/articles/${newer.slug}`} rel="next"><span className="meta">המאמר הבא</span><span className="t">{newer.title}</span></Link> : <span />}
      </nav>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'Article', headline: a.title, inLanguage: 'he', description: a.excerpt,
        ...(a.date ? { datePublished: a.date } : {}), ...(a.updated ? { dateModified: a.updated } : {}),
        author: { '@type': 'Person', name: authorName(a.author), url: `${site.url}/about#${a.author}` },
        publisher: { '@type': 'LegalService', name: site.name, '@id': site.url + '/#firm' },
        mainEntityOfPage: site.url + encodeURI(`/articles/${a.slug}`), articleSection: cat.label,
      }} />
    </article>
  );
}
