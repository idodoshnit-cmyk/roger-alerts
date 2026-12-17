import type { Metadata } from 'next';
import ContactForm from '@/components/ContactForm';
import { PageHead } from '@/components/ui';
import { getSite, tel } from '@/lib/content';

export const metadata: Metadata = {
  title: 'צור קשר',
  description: 'יצירת קשר עם נרקיס, מרקוס — משרד עורכי-דין ונוטריון: דרך דוד בן-גוריון 34, בית הלפיד, רמת-גן. טלפון 03-5753430.',
  alternates: { canonical: '/contact' },
};
export default function Contact() {
  const s = getSite();
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.address.street} ${s.address.city}`)}`;
  return (
    <>
      <PageHead crumbs={[{ label: 'צור קשר' }]} title="צור קשר"
        lede="לעריכת צוואה, להתנגדות לצו ירושה או לצו קיום צוואה, או להתייעצות בכל עניין של ירושה ומשפחה, ניתן לפנות בטלפון או בטופס שבעמוד זה." />
      <div className="wrap contact">
        <section className="contact__facts" aria-labelledby="facts-h">
          <h2 id="facts-h" className="label" style={{ fontFamily: 'var(--f-text)', marginBlockEnd: 'var(--s-3)' }}>פרטי המשרד</h2>
          <dl className="facts">
            <div><dt>טלפון</dt><dd><a href={tel(s.phone)}><span className="ltr num">{s.phone}</span></a></dd></div>
            <div><dt>נייד</dt><dd><a href={tel(s.mobile)}><span className="ltr num">{s.mobile}</span></a></dd></div>
            <div><dt>פקס</dt><dd><span className="ltr num">{s.fax}</span></dd></div>
            {s.email && <div><dt>דוא"ל</dt><dd><a href={`mailto:${s.email}`}><span className="ltr">{s.email}</span></a></dd></div>}
            <div><dt>כתובת</dt><dd>{s.address.street}<br />{s.address.building}, {s.address.city}<br />
              <a className="meta" href={map} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>הצגה במפה<span className="sr-only"> (נפתח בלשונית חדשה)</span></a></dd></div>
          </dl>
        </section>
        <section className="contact__form" aria-labelledby="form-h">
          <h2 id="form-h" style={{ marginBlockEnd: 'var(--s-6)' }}>השאירו פרטים ונחזור אליכם</h2>
          <ContactForm phone={s.phone} phoneHref={tel(s.phone)} />
        </section>
      </div>
    </>
  );
}
