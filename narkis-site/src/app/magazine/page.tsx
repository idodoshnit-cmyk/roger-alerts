import type { Metadata } from 'next';
import { Arrow } from '@/components/icons';
import { PageHead, Prose } from '@/components/ui';
import { getPage, getSite } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const metadata: Metadata = {
  title: 'המגזין לענייני משפחה, ירושה ועזבון',
  description: 'המגזין לענייני משפחה, ירושה ועזבון, בעריכת עו"ד שלומי נרקיס, סוקר פסקי-דין חשובים בתחום.',
  alternates: { canonical: '/magazine' },
};
export default function Magazine() {
  const about = getPage('magazine'); const issue = getPage('magazine-issue-1'); const site = getSite();
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'המגזין' }]} title="המגזין לענייני משפחה, ירושה ועזבון" lede='בעריכת עו"ד שלומי נרקיס. סקירה של פסקי-דין חשובים בענייני משפחה, ירושה ועיזבון.' />
      <section className="rule-top" style={{ paddingBlock: 'var(--section)' }}>
        <div className="wrap hub">
          <div className="hub__main">
            {about && <Prose html={renderMarkdown(about.body.replace(/\[\]\([^)]*\)/g, '')).html} />}
            {issue && (<><h2 style={{ marginBlock: 'var(--s-8) var(--s-5)' }}>{issue.title.replace(/ - עו"ד שלומי נרקיס$/, '')}</h2><Prose html={renderMarkdown(issue.body, { headingOffset: 1 }).html} /></>)}
          </div>
          <aside className="hub__side">
            <p className="label" style={{ marginBlockEnd: 'var(--s-3)' }}>הרשמה למגזין</p>
            <p style={{ color: 'var(--c-ink-2)', fontSize: 'var(--fs-small)' }}>המגזין נשלח מעת לעת בדואר אלקטרוני. ההרשמה נעשית בטופס חיצוני של שירות הדיוור, ובהסכמתכם בלבד. ניתן להסיר את הכתובת מרשימת התפוצה בכל עת.</p>
            {site.magazineSignupUrl && <p style={{ marginBlockStart: 'var(--s-4)' }}><a className="btn btn--ghost" href={site.magazineSignupUrl} target="_blank" rel="noopener noreferrer">לטופס ההרשמה<Arrow /><span className="sr-only"> (אתר חיצוני, נפתח בלשונית חדשה)</span></a></p>}
          </aside>
        </div>
      </section>
    </>
  );
}
