import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ArticleArchive from '@/components/ArticleArchive';
import { PageHead } from '@/components/ui';
import { CATEGORIES, getArticles, type CategoryKey } from '@/lib/content';

export const dynamicParams = false;
export const generateStaticParams = () => (Object.keys(CATEGORIES) as CategoryKey[]).filter((c) => getArticles().some((a) => a.category === c)).map((cat) => ({ cat }));
type P = { params: Promise<{ cat: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { cat } = await params; const c = CATEGORIES[cat as CategoryKey];
  return c ? { title: `מאמרים: ${c.label}`, description: `מאמרים בנושא ${c.label}. ${c.description}`, alternates: { canonical: `/articles/category/${cat}` } } : {};
}
export default async function Category({ params }: P) {
  const { cat } = await params; const c = CATEGORIES[cat as CategoryKey];
  if (!c) notFound();
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'מאמרים', href: '/articles' }, { label: c.label }]} title={c.label} lede={c.description} />
      <ArticleArchive category={cat as CategoryKey} />
    </>
  );
}
