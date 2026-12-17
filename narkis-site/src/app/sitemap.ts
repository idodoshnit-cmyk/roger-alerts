import type { MetadataRoute } from 'next';
import { CATEGORIES, getArticles, getBooks, getLegalPages, getLegislation, getPractices, getSite } from '@/lib/content';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSite().url;
  const u = (p: string, lastModified?: string, priority = 0.5): MetadataRoute.Sitemap[number] => ({ url: base + encodeURI(p), ...(lastModified ? { lastModified } : {}), priority });
  return [
    u('/', undefined, 1), u('/about', undefined, 0.8), u('/practice', undefined, 0.8), u('/knowledge', undefined, 0.8), u('/contact', undefined, 0.8),
    u('/articles', undefined, 0.7), u('/judgments'), u('/books'), u('/books/forewords', undefined, 0.3), u('/legislation'), u('/videos'), u('/faq', undefined, 0.6), u('/press', undefined, 0.3), u('/magazine', undefined, 0.3),
    ...getPractices().map((p) => u(`/practice/${p.slug}`, undefined, 0.9)),
    ...Object.keys(CATEGORIES).filter((c) => getArticles().some((a) => a.category === c)).map((c) => u(`/articles/category/${c}`)),
    ...getArticles().map((a) => u(`/articles/${a.slug}`, a.updated ?? (a.date || undefined), 0.6)),
    ...getBooks().map((b) => u(`/books/${b.slug}`, undefined, 0.4)),
    ...getLegislation().map((l) => u(`/legislation/${l.slug}`, undefined, 0.4)),
    ...getLegalPages().map((p) => u(`/${p.slug}`, undefined, 0.2)),
  ];
}
