import type { Metadata } from 'next';
import Link from 'next/link';
import { Arrow } from '@/components/icons';
import { ContactBand, JsonLd, PageHead } from '@/components/ui';
import { getFaq } from '@/lib/content';

export const metadata: Metadata = {
  title: 'שאלות ותשובות בענייני ירושה',
  description: 'תשובות לשאלות נפוצות בענייני ירושה וצוואות: התנגדות לצוואה, יתרונות עריכת צוואה, צו ירושה, הסתלקות ועוד.',
  alternates: { canonical: '/faq' },
};
export default function FaqPage() {
  const faq = getFaq();
  return (
    <>
      <PageHead crumbs={[{ label: 'שאלות ותשובות' }]} title="שאלות ותשובות" lede="תשובות קצרות לשאלות שכיחות בענייני ירושה וצוואות. התשובות הן מידע כללי ואינן תחליף לייעוץ פרטני." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          <div className="faq">
            {faq.map((f, i) => (
              <details key={i} id={`q-${i + 1}`}>
                <summary><span className="meta num">{String(i + 1).padStart(2, '0')}</span><span className="q">{f.q}</span><span className="plus" aria-hidden /></summary>
                <div className="a">{f.a.split(/\n\n+/).map((p, k) => <p key={k}>{p}</p>)}</div>
              </details>
            ))}
          </div>
          <p style={{ marginBlockStart: 'var(--s-7)' }}><Link href="/articles" className="link">להרחבה: מאמרי המשרד<Arrow /></Link></p>
        </div>
      </section>
      <ContactBand />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'he', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }} />
    </>
  );
}
