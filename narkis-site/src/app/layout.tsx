import type { Metadata, Viewport } from 'next';
import { Frank_Ruhl_Libre, Assistant } from 'next/font/google';
import './globals.css';
import Header, { type NavGroup } from '@/components/Header';
import Footer from '@/components/Footer';
import { JsonLd } from '@/components/ui';
import { getPractices, getSite, tel } from '@/lib/content';

const display = Frank_Ruhl_Libre({ subsets: ['hebrew', 'latin'], weight: ['400', '500'], variable: '--font-display', display: 'swap' });
const text = Assistant({ subsets: ['hebrew', 'latin'], weight: ['400', '500', '600'], variable: '--font-text', display: 'swap' });

const site = getSite();
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}`, template: `%s — נרקיס, מרקוס` },
  description: 'משרד עורכי-דין ונוטריון ברמת-גן העוסק בדיני ירושה ועיזבון, צוואות, דיני משפחה וייפוי-כוח מתמשך. מרכז ידע משפטי: מאמרים, פסקי-דין, ספרים וחקיקה.',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', locale: 'he_IL', siteName: site.name, url: site.url },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: '#f7f6f2', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const practices = getPractices();
  const groups: NavGroup[] = [
    { label: 'המשרד', href: '/about', match: ['/about', '/press'] },
    {
      label: 'תחומי עיסוק', href: '/practice', match: ['/practice'],
      children: [{ label: 'כל תחומי העיסוק', href: '/practice' }, ...practices.map((p) => ({ label: p.title, href: `/practice/${p.slug}` }))],
    },
    {
      label: 'מרכז הידע', href: '/knowledge', match: ['/knowledge', '/articles', '/judgments', '/books', '/legislation', '/videos', '/magazine'],
      children: [
        { label: 'מרכז הידע', href: '/knowledge', note: 'כל התכנים במקום אחד' },
        { label: 'מאמרים', href: '/articles', note: 'ירושה ועיזבון, משפחה, ייפוי-כוח מתמשך' },
        { label: 'פסקי-דין', href: '/judgments', note: 'פסיקה בענייני ירושה ומשפחה' },
        { label: 'ספרים ופרסומים', href: '/books' },
        { label: 'חקיקה', href: '/legislation', note: 'חוק הירושה, תקנות הירושה ועוד' },
        { label: 'סרטונים והרצאות', href: '/videos' },
      ],
    },
    { label: 'שאלות ותשובות', href: '/faq', match: ['/faq'] },
    { label: 'צור קשר', href: '/contact', match: ['/contact'] },
  ];
  const [a, b] = site.shortName.split(' · ');
  return (
    <html lang="he" dir="rtl" className={`${display.variable} ${text.variable}`}>
      <body>
        <a href="#main" className="skip">דילוג לתוכן</a>
        <Header groups={groups} phone={site.phone} phoneHref={tel(site.phone)} brand={[a, b]} descriptor={site.descriptor} />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
        <JsonLd data={{
          '@context': 'https://schema.org', '@type': 'LegalService', '@id': site.url + '/#firm', name: site.name, url: site.url,
          telephone: '+972' + site.phone.replace(/\D/g, '').replace(/^0/, ''), faxNumber: '+972' + site.fax.replace(/\D/g, '').replace(/^0/, ''),
          address: { '@type': 'PostalAddress', streetAddress: `${site.address.street}, ${site.address.building}`, addressLocality: site.address.city, addressCountry: 'IL' },
          areaServed: 'IL', knowsLanguage: 'he', sameAs: site.social.map((s) => s.url),
        }} />
      </body>
    </html>
  );
}
