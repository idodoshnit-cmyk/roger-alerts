import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

/**
 * Content layer. Everything editorial lives in /content as Markdown or JSON and is
 * edited through the CMS (/admin). Nothing here is hard-coded into components.
 */
const ROOT = path.join(process.cwd(), 'content');

export type CategoryKey = 'inheritance' | 'family' | 'poa' | 'general';
export const CATEGORIES: Record<CategoryKey, { label: string; description: string }> = {
  inheritance: { label: 'ירושה ועיזבון', description: 'צוואות, צווי ירושה וקיום צוואה, הסתלקות, ניהול עיזבון וסכסוכי ירושה.' },
  family: { label: 'דיני משפחה', description: 'מזונות, משמורת, יחסי ממון, ידועים בציבור והליכים בבית-המשפט לענייני משפחה.' },
  poa: { label: 'ייפוי-כוח מתמשך', description: 'עריכת ייפוי-כוח מתמשך, כניסתו לתוקף ופקיעתו.' },
  general: { label: 'כללי', description: 'סדרי דין, ראיות ונושאים משפטיים נוספים.' },
};

export interface Article {
  slug: string; title: string; date: string; updated?: string; author: string; category: CategoryKey;
  excerpt: string; legacyId?: number; body: string; draft?: boolean; seoTitle?: string; seoDescription?: string;
}
export interface Book {
  slug: string; title: string; author: string; published?: string; cover?: string; excerpt: string;
  legacyId?: number; body: string; purchaseUrl?: string;
}
export interface Doc { slug: string; title: string; body: string; legacyId?: number; [k: string]: unknown }
export interface Attorney {
  slug: string; name: string; role: string; order: number; photo?: string; photoAlt?: string; summary: string; body: string;
}
export interface Practice {
  slug: string; title: string; order: number; summary: string; body: string; related?: CategoryKey;
  services?: string[]; seoDescription?: string;
}
export interface Judgment { title: string; date: string; area: 'inheritance' | 'family' | ''; file: string }
export interface Faq { q: string; a: string; topic: string }
export interface Video { title: string; description: string; src: string }
export interface Lecture { title: string; date: string; venue: string }

const cache = new Map<string, unknown>();
function memo<T>(key: string, fn: () => T): T {
  if (process.env.NODE_ENV === 'development') return fn();
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key) as T;
}

function readDir<T>(dir: string, map: (slug: string, data: Record<string, unknown>, body: string) => T): T[] {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter((f) => f.endsWith('.md')).map((f) => {
    const { data, content } = matter(fs.readFileSync(path.join(full, f), 'utf8'));
    return map(f.replace(/\.md$/, '').normalize('NFC'), data, content.trim());
  });
}
function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'data', file), 'utf8')) as T;
}
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : v instanceof Date ? v.toISOString().slice(0, 10) : d);

export const getArticles = () => memo('articles', () =>
  readDir<Article>('articles', (slug, d, body) => ({
    slug, title: str(d.title), date: str(d.date), updated: str(d.updated) || undefined, author: str(d.author, 'shlomi-narkis'),
    category: (str(d.category, 'general') as CategoryKey), excerpt: str(d.excerpt), legacyId: d.legacyId as number | undefined,
    body, draft: d.draft === true, seoTitle: str(d.seoTitle) || undefined, seoDescription: str(d.seoDescription) || undefined,
  })).filter((a) => !a.draft).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.legacyId ?? 0) - (a.legacyId ?? 0))));

export const getArticle = (slug: string) => getArticles().find((a) => a.slug === slug);

export const getBooks = () => memo('books', () =>
  readDir<Book>('books', (slug, d, body) => ({
    slug, title: str(d.title), author: str(d.author, 'shlomi-narkis'), published: str(d.published) || undefined,
    cover: str(d.cover) || undefined, excerpt: str(d.excerpt), legacyId: d.legacyId as number | undefined, body,
    purchaseUrl: str(d.purchaseUrl) || undefined,
  })).sort((a, b) => (b.legacyId ?? 0) - (a.legacyId ?? 0)));

const docs = (dir: string) => memo(dir, () =>
  readDir<Doc>(dir, (slug, d, body) => ({ ...d, slug, title: str(d.title), body, legacyId: d.legacyId as number | undefined })));
export const getLegislation = () => docs('legislation').sort((a, b) => (a.legacyId ?? 0) - (b.legacyId ?? 0));
export const getForewords = () => docs('forewords').sort((a, b) => (a.legacyId ?? 0) - (b.legacyId ?? 0));
export const getPage = (slug: string) => docs('pages').find((p) => p.slug === slug);
export const getLegalPages = () => docs('legal');

export const getAttorneys = () => memo('attorneys', () =>
  readDir<Attorney>('attorneys', (slug, d, body) => ({
    slug, name: str(d.name), role: str(d.role), order: Number(d.order ?? 9), photo: str(d.photo) || undefined,
    photoAlt: str(d.photoAlt) || undefined, summary: str(d.summary), body,
  })).sort((a, b) => a.order - b.order));
export const authorName = (key: string) => getAttorneys().find((a) => a.slug === key)?.name ?? key;

export const getPractices = () => memo('practice', () =>
  readDir<Practice>('practice', (slug, d, body) => ({
    slug, title: str(d.title), order: Number(d.order ?? 99), summary: str(d.summary), body,
    related: (str(d.related) || undefined) as CategoryKey | undefined,
    services: Array.isArray(d.services) ? (d.services as string[]) : undefined, seoDescription: str(d.seoDescription) || undefined,
  })).sort((a, b) => a.order - b.order));

export const getJudgments = () => memo('judgments', () => readJson<{ items: Judgment[] }>('judgments.json').items);
export const getFaq = () => memo('faq', () => readJson<{ items: Faq[] }>('faq.json').items);
export const getVideos = () => memo('videos', () => readJson<{ intro: string; items: Video[] }>('videos.json'));
export const getLectures = () => memo('lectures', () => readJson<{ items: Lecture[] }>('lectures.json').items);

export interface Site {
  name: string; shortName: string; descriptor: string; url: string; phone: string; mobile: string; fax: string; email: string;
  address: { street: string; building: string; city: string; country: string }; social: { label: string; url: string }[];
  magazineSignupUrl: string;
}
export const getSite = () => memo('site', () => readJson<Site>('site.json'));

const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
export function formatDate(iso: string, style: 'long' | 'short' | 'month' = 'long'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return '';
  const [, y, mo, d] = m;
  if (style === 'short') return `${d}.${mo}.${y}`;
  if (style === 'month') return `${MONTHS[+mo - 1]} ${y}`;
  return `${+d} ב${MONTHS[+mo - 1]} ${y}`;
}
/** Articles older than this many years carry a visible "check for updates in the law" note. */
export const REVIEW_AFTER_YEARS = 5;
export function isDated(iso: string): boolean {
  const y = Number(iso.slice(0, 4));
  return !!y && new Date().getFullYear() - y >= REVIEW_AFTER_YEARS;
}
export const tel = (n: string) => 'tel:+972' + n.replace(/\D/g, '').replace(/^0/, '');
