import type { Metadata } from 'next';
import Judgments from '@/components/Judgments';
import { ContactBand, PageHead } from '@/components/ui';
import { formatDate, getJudgments } from '@/lib/content';

export const metadata: Metadata = {
  title: 'פסקי-דין',
  description: 'פסקי-דין בענייני ירושה, עיזבון ומשפחה שנאספו במרכז הידע של המשרד.',
  alternates: { canonical: '/judgments' },
};
export default function Page() {
  const items = getJudgments().map((j) => ({ ...j, dateLabel: j.date ? formatDate(j.date, 'short') : '' }));
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'פסקי-דין' }]} title="פסקי-דין"
        lede="פסיקה בענייני ירושה, עיזבון ומשפחה. הכותרת מתארת את השאלה שנדונה; פסק-הדין המלא נפתח כקובץ PDF." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          <Judgments items={items} />
          <p className="notice" style={{ marginBlockStart: 'var(--s-7)', maxInlineSize: '46rem' }}>
            פסקי-הדין מובאים כפי שפורסמו, לנוחות הקורא, ואין בהם משום ייעוץ משפטי. חלק מן הקבצים הם מסמכים סרוקים שאינם נגישים לקוראי-מסך; ניתן לפנות למשרד ולקבל את המידע בדרך חלופית.
          </p>
        </div>
      </section>
      <ContactBand />
    </>
  );
}
