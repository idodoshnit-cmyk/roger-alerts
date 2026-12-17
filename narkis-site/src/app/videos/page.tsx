import type { Metadata } from 'next';
import VideoCard from '@/components/VideoCard';
import { ContactBand, PageHead, Prose } from '@/components/ui';
import { formatDate, getLectures, getSite, getVideos } from '@/lib/content';
import { renderMarkdown } from '@/lib/markdown';

export const metadata: Metadata = {
  title: 'סרטונים והרצאות',
  description: 'סרטוני הסבר קצרים בענייני צוואות וירושה מאת עו"ד שלומי נרקיס, ורשימת הרצאות.',
  alternates: { canonical: '/videos' },
};
export default function Videos() {
  const v = getVideos(); const lectures = [...getLectures()].sort((a, b) => (a.date < b.date ? 1 : -1));
  const yt = getSite().social.find((s) => s.label === 'YouTube');
  return (
    <>
      <PageHead crumbs={[{ label: 'מרכז הידע', href: '/knowledge' }, { label: 'סרטונים והרצאות' }]} title="סרטונים והרצאות"
        lede="הסברים קצרים של עו״ד שלומי נרקיס בענייני צוואות וירושה, ורשימת ההרצאות שהעביר." />
      <section style={{ paddingBlockEnd: 'var(--section)' }}>
        <div className="wrap">
          <div className="videos">{v.items.map((x, i) => <VideoCard key={x.src} title={x.title} src={x.src} n={i + 1} />)}</div>
          <p className="notice" style={{ marginBlockStart: 'var(--s-7)', maxInlineSize: '46rem' }}>
            חלק מן הסרטונים אינם מלווים בכתוביות.{yt && <> סרטונים נוספים בערוץ ה-<a href={yt.url} target="_blank" rel="noopener noreferrer"><span className="ltr">YouTube</span> של המשרד<span className="sr-only"> (נפתח בלשונית חדשה)</span></a>.</>}
          </p>
        </div>
      </section>
      {v.intro && (
        <section className="section section--surface">
          <div className="wrap split">
            <p className="label split__label">רקע</p>
            <div className="split__main"><Prose html={renderMarkdown(v.intro).html} page /></div>
          </div>
        </section>
      )}
      <section className="section" id="lectures" aria-labelledby="lec-h">
        <div className="wrap">
          <div className="sec-head"><p className="label">הרצאות</p><h2 id="lec-h">הרצאות בענייני ירושה ועיזבון</h2></div>
          <ul className="rows">
            {lectures.map((l, i) => (
              <li key={i} className="row">
                <span className="row__meta meta"><time dateTime={l.date}>{formatDate(l.date, 'short')}</time> · {l.venue}</span>
                <span className="row__main"><span className="row__title">{l.title}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ContactBand />
    </>
  );
}
