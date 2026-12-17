import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHead, Prose } from '@/components/ui';
import { formatDate, getLegalPages } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const dynamicParams = false;
export const generateStaticParams = () => getLegalPages().map((p) => ({ legal: p.slug }));
type P = { params: Promise<{ legal: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { legal } = await params; const p = getLegalPages().find((x) => x.slug === legal);
  return p ? { title: p.title, description: p.summary as string, alternates: { canonical: `/${p.slug}` } } : {};
}
export default async function Legal({ params }: P) {
  const { legal } = await params; const p = getLegalPages().find((x) => x.slug === legal);
  if (!p) notFound();
  const updated = typeof p.updated === 'string' ? p.updated : '';
  return (
    <>
      {p.status === 'draft' && <div className="draft-banner"><div className="wrap">טיוטה: נוסח זה ממתין לעיון ולאישור של עורך-הדין האחראי במשרד, וטרם אושר לפרסום.</div></div>}
      <PageHead crumbs={[{ label: p.title }]} title={p.title} lede={p.summary as string}>
        {updated && <p className="meta" style={{ marginBlockStart: 'var(--s-4)' }}>עודכן לאחרונה: <time dateTime={updated}>{formatDate(updated)}</time></p>}
      </PageHead>
      <section className="rule-top" style={{ paddingBlock: 'var(--section)' }}>
        <div className="wrap split"><div className="split__main" style={{ gridColumn: '4 / span 7' }}><Prose html={renderMarkdown(p.body, { references: false }).html} page /></div></div>
      </section>
    </>
  );
}
