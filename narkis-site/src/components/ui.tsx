import Link from 'next/link';
import type { ReactNode } from 'react';
import { CATEGORIES, formatDate, getSite, type Article } from '@/lib/content';
import { Arrow } from './icons';

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}

export interface Crumb { label: string; href?: string }
export function Crumbs({ items }: { items: Crumb[] }) {
  const site = getSite();
  const all: Crumb[] = [{ label: 'דף הבית', href: '/' }, ...items];
  return (
    <>
      <nav aria-label="מיקומך באתר">
        <ol className="crumbs">
          {all.map((c, i) => (
            <li key={i}>{c.href && i < all.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>
          ))}
        </ol>
      </nav>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.label, ...(c.href ? { item: site.url + encodeURI(c.href) } : {}) })),
      }} />
    </>
  );
}

export function PageHead({ crumbs, title, lede, aside, children }: { crumbs: Crumb[]; title: ReactNode; lede?: ReactNode; aside?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="wrap">
        <Crumbs items={crumbs} />
        <div className="grid enter" style={{ marginBlockStart: 0 }}>
          <div className="page-head__main">
            <h1>{title}</h1>
            {lede && <p className="lede">{lede}</p>}
            {children}
          </div>
          {aside && <div className="page-head__aside">{aside}</div>}
        </div>
      </div>
    </div>
  );
}

export function ArticleRows({ items, compact = false, showExcerpt = true, className = '' }: { items: Article[]; compact?: boolean; showExcerpt?: boolean; className?: string }) {
  return (
    <ul className={`rows${compact ? ' rows--compact' : ''} ${className}`}>
      {items.map((a) => (
        <li key={a.slug}>
          <Link href={`/articles/${a.slug}`} className="row">
            <span className="row__meta meta"><time dateTime={a.date}>{formatDate(a.date, 'short')}</time> · {CATEGORIES[a.category].label}</span>
            <span className="row__main">
              <span className="row__title">{a.title}</span>
              {showExcerpt && a.excerpt && <span className="row__text">{a.excerpt}</span>}
            </span>
            <span className="row__end"><Arrow /></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Prose({ html, page = false }: { html: string; page?: boolean }) {
  return <div className={`prose${page ? ' prose--page' : ''}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ContactBand() {
  const site = getSite();
  const t = (n: string) => 'tel:+972' + n.replace(/\D/g, '').replace(/^0/, '');
  return (
    <section className="section section--dark on-dark" aria-labelledby="band-h">
      <div className="wrap closing">
        <div className="closing__main">
          <span className="label">יצירת קשר</span>
          <h2 id="band-h">שיחה ראשונה, <em>בדיסקרטיות.</em></h2>
          <p>ניתן לפנות בטלפון או להשאיר פרטים, ונחזור אליכם.</p>
          <Link href="/contact" className="btn btn--light">תיאום פגישה<Arrow /></Link>
        </div>
        <dl className="closing__facts">
          <div className="fact"><dt>טלפון</dt><dd><a href={t(site.phone)}><span className="ltr num">{site.phone}</span></a></dd></div>
          <div className="fact"><dt>נייד</dt><dd><a href={t(site.mobile)}><span className="ltr num">{site.mobile}</span></a></dd></div>
          <div className="fact"><dt>כתובת</dt><dd>{site.address.street}, {site.address.building}, {site.address.city}</dd></div>
        </dl>
      </div>
    </section>
  );
}
