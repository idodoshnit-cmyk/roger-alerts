# 1 · Audit of the existing site (narkis.advlaw.net)

## Method
Every page id of the old system (`index2.php?id=N&lang=HEB`) reachable from the homepage, menus, category
lists and in-page links was fetched: 404 ids probed, **253 real pages**, 151 empty/404. All images (20) and
judgment PDFs (~70 files, 87 MB) were downloaded for inspection. The PDFs were deliberately **not** copied
into the repository (see Open questions).

## What the old site is
A table-based PHP site from a shared legal-sites platform. Fixed-width, not responsive, no semantic headings,
menus built from images/tables, in-page "contents" lists built as tables, no meta descriptions, no structured
data, no canonical URLs, URLs carry no meaning (`?id=348`), search is absent, the contact route is a bare form.

## Content inventory (all migrated)

| Type | Count | New home |
|---|---:|---|
| Articles (inheritance 146, family, enduring POA, general) | 184 | `/articles/…` with topic archives |
| Books and publications | 26 | `/books/…` |
| Forewords written by judges for the books | 6 | `/books/forewords` |
| Legislation texts | 5 | `/legislation/…` |
| Judgments (PDF) | 66 | `/judgments` (filterable list) |
| FAQ entries | 19 | `/faq` |
| Videos (MP4) | 7 | `/videos` |
| Lectures | 7 | `/videos` (lectures list) |
| About, notary, press, "cited in judgments", magazine + issue 1, old accessibility page | 7 | `/about`, `/practice/notary`, `/press`, `/magazine`, … |

Two old "articles" are image-only pages with no text; they are kept and render their image.
Several books exist as older and newer editions with near-identical titles; both are kept (not merged).

## Findings that shaped the build
1. **The firm's real asset is its writing.** 184 articles, 26 books, 66 judgments. The new site is built as a
   firm page plus a legal knowledge centre with real search, rather than a brochure.
2. **Only one genuine photograph exists** (Adv. Shlomi Narkis). No photo of Adv. Iris Marcus, none of the
   office. The design therefore leans on typography; no stock imagery was added.
3. **Old copy uses terms the Bar's advertising rules discourage** ("מומחה", outcome-flavoured promises).
   Migrated articles are untouched; *new* interface copy avoids these terms. Legacy text is flagged for review.
4. **Dated legal content.** Articles go back to 2013. Nothing was rewritten; any article five years or older
   carries a visible note that the law may have changed.
5. **Family-court material.** Publication of family-court decisions is restricted to permitted, anonymised
   versions. The existing PDF library must be checked by an attorney before it is re-hosted.
6. **Media still lives on the old host**: judgment PDFs and MP4 videos are linked to `narkis.advlaw.net` /
   `advlaw.net`. They must be moved before the old host is switched off.
7. **No e-mail address is published** on the old site; none was invented.

## Migration notes
HTML → Markdown by `scripts/migrate.py` (pandoc). Layout tables unwrapped, bold-paragraph and single-cell-table
headings turned into real headings (305 section headings recovered), duplicate in-page contents lists removed
(the new article template generates its own), decorative images dropped, zero raw HTML left in content.
No sentence of legal content was edited.
