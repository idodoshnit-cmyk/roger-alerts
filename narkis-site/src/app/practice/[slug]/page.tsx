import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Arrow } from '@/components/icons';
import { ArticleRows, ContactBand, PageHead, Prose } from '@/components/ui';
import { CATEGORIES, getArticles, getFaq, getPractices } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';
import { normalize } from '@/lib/search';

export const dynamicParams = false;
export const generateStaticParams = () => getPractices().map((p) => ({ slug: p.slug }));
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const p = getPractices().find((x) => x.slug === slug);
  if (!p) return {};
  return { title: p.title, description: p.seoDescription ?? p.summary, alternates: { canonical: `/practice/${p.slug}` } };
}

/** Articles for a practice page: same category, ranked by how many title words they share with the practice. */
function relatedArticles(title: string, services: string[], cat?: string) {
  const words = new Set(normalize([title, ...services].join(' ')).split(' ').filter((w) => w.length > 3).map((w) => w.replace(/^[והבלכמש]/, '')));
  return getArticles().filter((a) => !cat || a.category === cat)
    .map((a) => ({ a, s: normalize(a.title).split(' ').filter((w) => words.has(w.replace(/^[והבלכמש]/, ''))).length }))
    .filter((x) => x.s > 0).sort((x, y) => y.s - x.s || (x.a.date < y.a.date ? 1 : -1)).slice(0, 5).map((x) => x.a);
}

export default async function PracticePage({ params }: P) {
  const { slug } = await params;
  const all = getPractices();
  const i = all.findIndex((x) => x.slug === slug);
  const p = all[i];
  if (!p) notFound();
  const { html } = renderMarkdown(p.body);
  const related = relatedArticles(p.title, p.services ?? [], p.related);
  const next = all[(i + 1) % all.length];
  const hasFaq = p.related === 'inheritance' && getFaq().length > 0;
  return (
    <>
      <PageHead crumbs={[{ label: 'תחומי עיסוק', href: '/practice' }, { label: p.title }]} title={p.title} lede={p.summary}
        aside={<span className="label"><span className="label__n">{String(i + 1).padStart(2, '0')}</span>מתוך {String(all.length).padStart(2, '0')}</span>} />
      <section className="rule-top" style={{ paddingBlock: 'var(--section)' }}>
        <div className="wrap hub">
          <div className="hub__main"><Prose html={html} /></div>
          <aside className="hub__side" aria-label="השירותים בתחום">
            {p.services && (
              <>
                <p className="label" style={{ marginBlockEnd: 'var(--s-3)' }}>בתחום זה</p>
                <ol className="services">{p.services.map((s) => <li key={s}>{s}</li>)}</ol>
              </>
            )}
            <Link href="/contact" className="btn" style={{ marginBlockStart: 'var(--s-6)', inlineSize: '100%' }}>תיאום פגישה<Arrow /></Link>
            {hasFaq && <p style={{ marginBlockStart: 'var(--s-4)' }}><Link href="/faq" className="link">שאלות ותשובות בענייני ירושה<Arrow /></Link></p>}
          </aside>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section section--surface" aria-labelledby="rel-h">
          <div className="wrap">
            <div className="sec-head">
              <p className="label">מרכז הידע</p>
              <h2 id="rel-h">מאמרים בנושא</h2>
              {p.related && <Link href={`/articles/category/${p.related}`} className="link sec-head__aside">כל המאמרים ב{CATEGORIES[p.related].label}<Arrow /></Link>}
            </div>
            <ArticleRows items={related} />
          </div>
        </section>
      )}
      <section className="section--tight">
        <div className="wrap">
          <Link href={`/practice/${next.slug}`} className="index__link next-link" style={{ borderBlock: '1px solid var(--c-line)' }}>
            <span className="index__title" style={{ gridColumn: '1 / span 5' }}><span className="label" style={{ display: 'block', marginBlockEnd: '0.5rem' }}>התחום הבא</span>{next.title}</span>
            <span className="index__text">{next.summary}</span>
            <span className="index__end"><Arrow /></span>
          </Link>
        </div>
      </section>
      <ContactBand />
    </>
  );
}
