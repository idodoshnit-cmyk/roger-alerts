import Link from 'next/link';
import { Arrow } from '@/components/icons';
import SearchBox from '@/components/SearchBox';

export default function NotFound() {
  return (
    <section className="page-head" style={{ paddingBlockEnd: 'var(--section)' }}>
      <div className="wrap">
        <p className="label"><span className="label__n">404</span>העמוד לא נמצא</p>
        <h1 style={{ marginBlockStart: 'var(--s-5)' }}>העמוד שביקשתם אינו קיים בכתובת זו.</h1>
        <p className="lede" style={{ marginBlock: 'var(--s-5) var(--s-7)' }}>ייתכן שהכתובת השתנתה עם חידוש האתר. אפשר לחפש את התוכן, או להמשיך מאחד הקישורים.</p>
        <SearchBox />
        <p style={{ marginBlockStart: 'var(--s-7)', display: 'flex', flexWrap: 'wrap', gap: '0.5rem 2rem' }}>
          <Link href="/" className="link">לדף הבית<Arrow /></Link>
          <Link href="/knowledge" className="link">למרכז הידע<Arrow /></Link>
          <Link href="/contact" className="link">צור קשר<Arrow /></Link>
        </p>
      </div>
    </section>
  );
}
