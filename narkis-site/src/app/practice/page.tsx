import type { Metadata } from 'next';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import { ContactBand, PageHead } from '@/components/ui';
import { getPractices } from '@/lib/content';

export const metadata: Metadata = {
  title: 'תחומי עיסוק',
  description: 'תחומי העיסוק של המשרד: דיני ירושה ועיזבון, צוואות, צו ירושה וצו קיום צוואה, סכסוכי ירושה, ניהול עיזבון, דיני משפחה, ייפוי-כוח מתמשך ושירותי נוטריון.',
  alternates: { canonical: '/practice' },
};

export default function PracticeIndex() {
  return (
    <>
      <PageHead crumbs={[{ label: 'תחומי עיסוק' }]} title="תחומי עיסוק"
        lede="עיקר עיסוקו של המשרד בדיני ירושה ועיזבון, ולצידם דיני משפחה, ייפוי-כוח מתמשך ושירותי נוטריון." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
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
      <ContactBand />
    </>
  );
}
