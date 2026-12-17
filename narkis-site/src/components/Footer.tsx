import Link from 'next/link';
import { getPractices, getSite, tel } from '@/lib/content';

export default function Footer() {
  const site = getSite();
  const [a, b] = site.shortName.split(' · ');
  return (
    <footer className="footer on-dark">
      <div className="wrap">
        <div className="footer__top">
          <div className="footer__brand">
            <span className="brand__name">{a}<span className="brand__dot" aria-hidden>·</span>{b}</span>
            <p>{site.descriptor}. דיני ירושה ועיזבון, דיני משפחה, ייפוי-כוח מתמשך ושירותי נוטריון.</p>
          </div>
          <nav className="footer__col" aria-label="תחומי עיסוק">
            <h2>תחומי עיסוק</h2>
            <ul>{getPractices().map((p) => <li key={p.slug}><Link href={`/practice/${p.slug}`}>{p.title}</Link></li>)}</ul>
          </nav>
          <nav className="footer__col" aria-label="מרכז הידע">
            <h2>מרכז הידע</h2>
            <ul>
              <li><Link href="/articles">מאמרים</Link></li>
              <li><Link href="/judgments">פסקי-דין</Link></li>
              <li><Link href="/books">ספרים</Link></li>
              <li><Link href="/legislation">חקיקה</Link></li>
              <li><Link href="/videos">סרטונים והרצאות</Link></li>
              <li><Link href="/faq">שאלות ותשובות</Link></li>
              <li><Link href="/magazine">המגזין</Link></li>
            </ul>
          </nav>
          <div className="footer__col footer__col--wide">
            <h2>המשרד</h2>
            <address>
              <span>{site.address.street}, {site.address.building}</span>
              <span>{site.address.city}</span>
              <a href={tel(site.phone)}><span className="ltr num">{site.phone}</span></a><br />
              <a href={tel(site.mobile)}><span className="ltr num">{site.mobile}</span></a>
              <span className="fax">פקס <span className="ltr num">{site.fax}</span></span>
            </address>
            <ul style={{ marginBlockStart: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '0 1.25rem' }}>
              <li><Link href="/about">אודות</Link></li>
              <li><Link href="/press">בתקשורת ובפסיקה</Link></li>
              {site.social.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer"><span className="ltr">{s.label}</span><span className="sr-only"> (נפתח בלשונית חדשה)</span></a></li>
              ))}
            </ul>
          </div>
        </div>
        <p className="footer__disclaimer">
          המידע באתר הוא מידע כללי בלבד, אינו ייעוץ משפטי ואינו תחליף לייעוץ פרטני. פנייה באמצעות האתר אינה יוצרת יחסי עורך-דין–לקוח.
        </p>
        <div className="footer__bottom">
          <span>© <span className="num">{new Date().getFullYear()}</span> כל הזכויות שמורות לעו"ד שלומי נרקיס</span>
          <ul>
            <li><Link href="/privacy">מדיניות פרטיות</Link></li>
            <li><Link href="/accessibility">הצהרת נגישות</Link></li>
            <li><Link href="/terms">תנאי שימוש</Link></li>
            <li><Link href="/copyright">זכויות יוצרים</Link></li>
            <li><Link href="/disclaimer">הבהרה משפטית</Link></li>
            <li><Link href="/sitemap">מפת האתר</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
