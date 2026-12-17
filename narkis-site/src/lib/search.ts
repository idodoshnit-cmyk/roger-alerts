import {
  getArticles, getBooks, getFaq, getJudgments, getLegislation, getPractices, getVideos, CATEGORIES, formatDate,
} from './content';
import { plainText } from './markdown';

export type SearchType = 'article' | 'judgment' | 'practice' | 'faq' | 'book' | 'video' | 'legislation';
export const TYPE_LABELS: Record<SearchType, string> = {
  article: 'מאמרים', judgment: 'פסקי-דין', practice: 'תחומי עיסוק', faq: 'שאלות ותשובות', book: 'ספרים', video: 'סרטונים', legislation: 'חקיקה',
};
interface Entry { type: SearchType; title: string; url: string; meta: string; text: string; nTitle: string; nText: string; external?: boolean }
export interface SearchHit { type: SearchType; typeLabel: string; title: string; url: string; meta: string; snippet: string; external?: boolean }

const FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
/** Lower-case, strip niqqud/punctuation, fold final letters. Same length is NOT guaranteed, so snippets use tokens. */
export function normalize(s: string): string {
  return s.toLowerCase().replace(/[\u0591-\u05c7]/g, '').replace(/[ךםןףץ]/g, (c) => FINALS[c])
    .replace(/["'״׳`.,;:!?()\[\]{}<>\/\\|–—־\-_*#]/g, ' ').replace(/\s+/g, ' ').trim();
}
/** Hebrew one-letter prefixes (ו/ה/ב/ל/כ/מ/ש) are optional when matching: "לצוואה" is found by "צוואה". */
const PREFIX = '(?:[והבלכמש]{0,2})';
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function tokenRegex(tok: string): RegExp {
  const stem = tok.length > 3 ? tok.replace(/^[והבלכמש](?=.{3,})/, '') : tok;
  return new RegExp(`(?<![\\u05d0-\\u05eaa-z0-9])${PREFIX}${escRe(stem)}`, 'g');
}

let INDEX: Entry[] | null = null;
function index(): Entry[] {
  if (INDEX && process.env.NODE_ENV !== 'development') return INDEX;
  const e: Omit<Entry, 'nTitle' | 'nText'>[] = [];
  for (const a of getArticles()) e.push({ type: 'article', title: a.title, url: `/articles/${a.slug}`, meta: `${CATEGORIES[a.category].label} · ${formatDate(a.date, 'short')}`, text: plainText(a.body) });
  for (const j of getJudgments()) e.push({ type: 'judgment', title: j.title, url: j.file, external: true, meta: `${j.area === 'family' ? 'דיני משפחה' : 'ירושה ועיזבון'}${j.date ? ' · ' + formatDate(j.date, 'short') : ''} · PDF`, text: '' });
  for (const p of getPractices()) e.push({ type: 'practice', title: p.title, url: `/practice/${p.slug}`, meta: 'תחום עיסוק', text: p.summary + ' ' + plainText(p.body) });
  getFaq().forEach((f, i) => e.push({ type: 'faq', title: f.q, url: `/faq#q-${i + 1}`, meta: 'שאלות ותשובות', text: f.a }));
  for (const b of getBooks()) e.push({ type: 'book', title: b.title, url: `/books/${b.slug}`, meta: 'ספר' + (b.published ? ` · ${b.published}` : ''), text: plainText(b.body) });
  for (const v of getVideos().items) e.push({ type: 'video', title: v.title, url: '/videos', meta: 'סרטון', text: v.description });
  for (const l of getLegislation()) e.push({ type: 'legislation', title: l.title, url: `/legislation/${l.slug}`, meta: 'חקיקה', text: plainText(l.body) });
  INDEX = e.map((x) => ({ ...x, nTitle: normalize(x.title), nText: normalize(x.text) }));
  return INDEX;
}

function snippet(text: string, tokens: string[]): string {
  if (!text) return '';
  const words = text.split(' ');
  const res = tokens.map(tokenRegex);
  let at = words.findIndex((w) => { const n = normalize(w); return res.some((r) => { r.lastIndex = 0; return r.test(n); }); });
  if (at < 0) at = 0;
  const start = Math.max(0, at - 9);
  const part = words.slice(start, start + 32).join(' ');
  return (start > 0 ? '… ' : '') + part + (start + 32 < words.length ? ' …' : '');
}

export function search(query: string, type?: SearchType, limit = 30): { total: number; counts: Record<string, number>; hits: SearchHit[] } {
  const tokens = normalize(query).split(' ').filter((t) => t.length > 1).slice(0, 8);
  if (!tokens.length) return { total: 0, counts: {}, hits: [] };
  const res = tokens.map(tokenRegex);
  const phrase = normalize(query);
  const scored: { e: Entry; s: number }[] = [];
  for (const e of index()) {
    let s = 0; let all = true;
    for (const r of res) {
      r.lastIndex = 0; const inTitle = r.test(e.nTitle);
      r.lastIndex = 0; const m = e.nText.match(r);
      if (!inTitle && !m) { all = false; break; }
      s += (inTitle ? 12 : 0) + Math.min(m ? m.length : 0, 8);
    }
    if (!all) continue;
    if (tokens.length > 1 && e.nTitle.includes(phrase)) s += 30;
    else if (tokens.length > 1 && e.nText.includes(phrase)) s += 8;
    if (e.type === 'practice') s += 6;
    if (e.type === 'faq') s += 2;
    scored.push({ e, s });
  }
  const counts: Record<string, number> = {};
  for (const x of scored) counts[x.e.type] = (counts[x.e.type] ?? 0) + 1;
  const list = (type ? scored.filter((x) => x.e.type === type) : scored).sort((a, b) => b.s - a.s);
  return {
    total: scored.length, counts,
    hits: list.slice(0, limit).map(({ e }) => ({
      type: e.type, typeLabel: TYPE_LABELS[e.type], title: e.title, url: e.url, meta: e.meta, external: e.external,
      snippet: snippet(e.text, tokens),
    })),
  };
}
