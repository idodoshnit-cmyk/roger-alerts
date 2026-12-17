import type { Metadata } from 'next';
import ArticleArchive from '@/components/ArticleArchive';
import { PageHead } from '@/components/ui';
import { getArticles } from '@/lib/content';

export const metadata: Metadata = {
  title: 'מאמרים',
  description: 'ארכיון המאמרים של המשרד בדיני ירושה ועיזבון, דיני משפחה וייפוי-כוח מתמשך, מאת עו"ד שלומי נרקיס.',
  alternates: { canonical: '/articles' },
};
export default function Articles() {
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'מאמרים' }]} title="מאמרים"
        lede={`${getArticles().length} מאמרים בדיני ירושה, עיזבון ומשפחה, מסודרים לפי שנת הפרסום.`} />
      <ArticleArchive />
    </>
  );
}
