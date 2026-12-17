import { Marked, type Tokens } from 'marked';

export interface TocItem { id: string; text: string; depth: number }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Hebrew court-citation prefixes (as rendered, with HTML-escaped quotes) and statute section references. */
const Q = '(?:&quot;|"|״|\'|&#39;|׳)';
const CASE = new RegExp(
  `(?<![\\u05d0-\\u05ea])((?:בע${Q}מ|רע${Q}א|ע${Q}א|בג${Q}ץ|דנ${Q}א|תמ${Q}ש|עמ${Q}ש|רמ${Q}ש|ת${Q}ע|ת${Q}א|ע${Q}ע|תא${Q}מ|בר${Q}ע|ע${Q}מ|ה${Q}פ|עז${Q}?|ת${Q}ז|ע${Q}ז|בש${Q}א|תה${Q}ס|א${Q}פ|יס${Q}מ|ס${Q}ע)\\s?(?:\\([^)<]{1,14}\\)\\s?)?\\d{1,6}(?:[/-]\\d{2,4}){1,2})`,
  'g',
);
const SECTION = /(?<![\u05d0-\u05ea])((?:סעיף|סעיפים|תקנה|תקנות)\s\d{1,3}[א-ת]?\d?(?:\([א-ת0-9]{1,2}\))*(?:\s(?:ל|של\s)(?:חוק|תקנות|פקודת)\s[\u05d0-\u05ea\-־ ]{2,40}?(?=[,.;:)\s<]|$))?)/g;

function markReferences(html: string): string {
  // operate on text between tags only, never inside links or headings
  let skip = 0;
  return html.replace(/(<\/?[a-zA-Z][^>]*>)|([^<]+)/g, (m, tag: string | undefined, txt: string | undefined) => {
    if (tag) {
      if (/^<(a|h[1-6]|code)\b/i.test(tag)) skip++;
      else if (/^<\/(a|h[1-6]|code)>/i.test(tag)) skip = Math.max(0, skip - 1);
      return tag;
    }
    if (skip || !txt) return m;
    return txt.replace(CASE, '<cite class="ref ref--case">$1</cite>').replace(SECTION, (s) =>
      s.includes('ref--case') ? s : `<span class="ref">${s}</span>`);
  });
}

export function renderMarkdown(src: string, opts: { references?: boolean; headingOffset?: number } = {}): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Map<string, number>();
  src = src.replace(/^#{1,6}[ \t]*(?:[-–—_][ \t]*)+$/gm, '');
  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      heading(this: { parser: { parseInline(t: Tokens.Generic[]): string } }, token: Tokens.Heading) {
        const text = this.parser.parseInline(token.tokens);
        const plain = text.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
        let id = plain.replace(/[^\u05d0-\u05eaA-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
        const n = used.get(id) ?? 0; used.set(id, n + 1); if (n) id = `${id}-${n + 1}`;
        const depth = Math.min(6, Math.max(2, token.depth + (opts.headingOffset ?? 0)));
        toc.push({ id, text: plain, depth });
        return `<h${depth} id="${esc(id)}">${text}</h${depth}>\n`;
      },
      link(this: { parser: { parseInline(t: Tokens.Generic[]): string } }, token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        const href = token.href || '';
        const external = /^https?:\/\//.test(href);
        const pdf = /\.pdf($|\?)/i.test(href);
        const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${esc(href)}"${attrs}${pdf ? ' class="is-pdf"' : ''}>${text}${external ? '<span class="sr-only"> (נפתח בלשונית חדשה)</span>' : ''}</a>`;
      },
      image(token: Tokens.Image) {
        return `<img src="${esc(token.href)}" alt="${esc(token.text || '')}" loading="lazy" decoding="async" />`;
      },
      table(this: { parser: { parseInline(t: Tokens.Generic[]): string } }, token: Tokens.Table) {
        const head = token.header.map((c) => `<th scope="col">${this.parser.parseInline(c.tokens)}</th>`).join('');
        const rows = token.rows.map((r) => `<tr>${r.map((c) => `<td>${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`).join('');
        const hasHead = token.header.some((c) => c.text.trim());
        return `<div class="table-wrap" tabindex="0" role="region" aria-label="טבלה"><table>${hasHead ? `<thead><tr>${head}</tr></thead>` : ''}<tbody>${rows}</tbody></table></div>`;
      },
    },
  });
  let html = marked.parse(src, { async: false }) as string;
  if (opts.references !== false) html = markReferences(html);
  return { html, toc };
}

export function plainText(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/[*_>`|\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
export function readingMinutes(md: string): number {
  return Math.max(1, Math.round(plainText(md).split(' ').length / 180));
}
