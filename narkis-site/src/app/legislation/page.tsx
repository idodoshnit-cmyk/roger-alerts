import type { Metadata } from 'next';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import { PageHead } from '@/components/ui';
import { getLegislation } from '@/lib/content';

export const metadata: Metadata = {
  title: 'חקיקה',
  description: 'נוסחי חקיקה בענייני ירושה, משפחה וייפוי-כוח מתמשך: חוק הירושה, תקנות הירושה, חוק בית-המשפט לענייני משפחה ועוד.',
  alternates: { canonical: '/legislation' },
};
export default function Legislation() {
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'חקיקה' }]} title="חקיקה"
        lede="נוסחי חוקים ותקנות בתחומי עיסוקו של המשרד, לנוחות הקורא. הנוסח המחייב הוא זה שפורסם ברשומות." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          <ul className="rows">
            {getLegislation().map((l) => (
              <li key={l.slug}><Link href={`/legislation/${l.slug}`} className="row">
                <span className="row__meta meta">נוסח חקיקה</span>
                <span className="row__main"><span className="row__title">{l.title}</span></span>
                <span className="row__end"><Arrow /></span>
              </Link></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
