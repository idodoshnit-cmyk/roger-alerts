import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Arrow } from '@/components/icons';
import { JsonLd, PageHead, Prose } from '@/components/ui';
import { authorName, getBooks, getSite } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const dynamicParams = false;
export const generateStaticParams = () => getBooks().map((b) => ({ slug: b.slug }));
type P = { params: Promise<{ slug: string }> };
const find = async (params: P['params']) => { const s = decodeURIComponent((await params).slug).normalize('NFC'); return getBooks().find((b) => b.slug === s); };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = await find(params);
  return b ? { title: b.title, description: b.excerpt, alternates: { canonical: `/books/${b.slug}` } } : {};
}
export default async function BookPage({ params }: P) {
  const b = await find(params);
  if (!b) notFound();
  const { html } = renderMarkdown(b.body, { references: false });
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'ספרים', href: '/books' }, { label: b.title }]} title={b.title}>
        <div className="byline meta"><span>מאת <Link href={`/about#${b.author}`}>{authorName(b.author)}</Link></span>{b.published && <span>ראה אור: {b.published}</span>}</div>
      </PageHead>
      <section className="rule-top" style={{ paddingBlock: 'var(--section)' }}>
        <div className="wrap hub">
          <div className="hub__main">{html.trim() ? <Prose html={html} /> : <p className="lede">פרטים על הספר יימסרו בפנייה למשרד.</p>}</div>
          <aside className="hub__side">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {b.cover && <img className="cover" src={b.cover} alt={`כריכת הספר ${b.title}`} loading="lazy" />}
            <p style={{ marginBlockStart: 'var(--s-5)', color: 'var(--c-ink-2)', fontSize: 'var(--fs-small)' }}>לפרטים על הספר ולרכישה ניתן לפנות למשרד.</p>
            {b.purchaseUrl && <p><a className="link" href={b.purchaseUrl} target="_blank" rel="noopener noreferrer">לרכישת הספר<Arrow /></a></p>}
            <p><Link href="/contact" className="link">יצירת קשר<Arrow /></Link></p>
            <p><Link href="/books" className="link">לכל הספרים<Arrow /></Link></p>
          </aside>
        </div>
      </section>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Book', name: b.title, inLanguage: 'he', author: { '@type': 'Person', name: authorName(b.author) }, url: getSite().url + encodeURI(`/books/${b.slug}`) }} />
    </>
  );
}
