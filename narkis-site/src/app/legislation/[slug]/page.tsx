import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageActions, Toc } from '@/components/ArticleTools';
import { PageHead, Prose } from '@/components/ui';
import { getLegislation } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const dynamicParams = false;
export const generateStaticParams = () => getLegislation().map((l) => ({ slug: l.slug }));
type P = { params: Promise<{ slug: string }> };
const find = async (params: P['params']) => { const s = decodeURIComponent((await params).slug).normalize('NFC'); return getLegislation().find((l) => l.slug === s); };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const l = await find(params);
  return l ? { title: l.title, description: `נוסח ${l.title}, לנוחות הקורא.`, alternates: { canonical: `/legislation/${l.slug}` } } : {};
}
export default async function Law({ params }: P) {
  const l = await find(params);
  if (!l) notFound();
  const { html, toc } = renderMarkdown(l.body, { references: false });
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'חקיקה', href: '/legislation' }, { label: l.title }]} title={l.title} />
      <div className="wrap article">
        <aside className="article__side"><div className="article__sticky"><Toc items={toc.filter((t) => t.depth <= 2)} /><PageActions /></div></aside>
        <div className="article__body">
          <p className="note" role="note"><strong>נוסח לא רשמי.</strong> הנוסח מובא לנוחות הקורא וייתכן שאינו כולל תיקונים מאוחרים. הנוסח המחייב הוא זה שפורסם ברשומות.</p>
          <Prose html={html} />
        </div>
      </div>
    </>
  );
}
