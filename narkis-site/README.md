# נרקיס, מרקוס — אתר המשרד (Narkis & Marcus Law Offices)

Hebrew-first (RTL) website for the firm, replacing `narkis.advlaw.net`.
Next.js (App Router) · TypeScript · plain CSS with design tokens · file-based content edited through a CMS.

> **Status: built and tested locally; not deployed.** Legal pages are drafts awaiting the firm's
> responsible attorney. See `docs/06-open-questions.md` before launch.

## Run

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
npm run typecheck
```

## Where things are

| Path | What |
|---|---|
| `content/` | All content: Markdown + front-matter, and JSON lists. No content lives in code. |
| `content/data/site.json` | Firm name, phones, address, social links. |
| `content/data/legacy-map.json` | Old page id → new URL (247 entries) used for 301 redirects. |
| `public/admin/` | The content editor (Decap CMS 3.20.0, served from the site itself). |
| `src/app/` | Routes. `src/components/` UI. `src/lib/` content loading, Markdown, search, validation. |
| `src/proxy.ts` | 301 redirects from the old `index2.php?id=N` addresses. |
| `scripts/migrate.py` | Re-creates migrated content from a crawl of the old site. |
| `design-system/MASTER.md` | Design system — the single source of truth for visual decisions. |
| `docs/` | Audit, design rationale, URL map, compliance notes, QA scorecard, open questions. |

## Environment variables (server-side only)

See `.env.example`. The contact form sends enquiries by e-mail through Resend's HTTP API and stores nothing.
Until `CONTACT_TO`, `CONTACT_FROM` and `RESEND_API_KEY` are set, the form answers honestly that it is
not active and shows the phone number — it never shows a success message for an undelivered enquiry.

## Editing content (CMS)

`/admin` opens the editor. Hebrew interface; collections for articles, practice areas, attorneys, books,
legislation, forewords, legal pages, general pages, and lists (firm details, judgments, FAQ, videos, lectures, redirects).

- **Production:** GitHub backend. Each editor signs in with their own GitHub account; repository permissions
  are the roles (write = editor, admin = administrator). `publish_mode: editorial_workflow` gives
  Draft → In review → Ready, each change as a pull request with a preview deployment on hosts that build
  previews. Every save is a git commit: full revision history, restore by revert; the repository is the backup.
  GitHub sign-in needs an OAuth app + a small auth endpoint (provided by Netlify, or a self-hosted
  Decap OAuth proxy on other hosts). **Not yet configured — needs the firm's GitHub organisation.**
- **Local test:** `npx decap-server` from the repository root (the config paths start with `narkis-site/`)
  and `npm run dev`; open `/admin`. Local mode writes files directly (no review step).
- Before launch set `backend.repo` / `branch` and `site_url` in `public/admin/config.yml`.

## Deployment

Any Node host that runs Next.js (Vercel, Netlify, Cloudflare via an adapter, or `next start` behind a proxy).
Checklist in `docs/05-qa.md` § Launch.

## Re-running the migration

`python3 -I scripts/migrate.py <audit-dir>` rewrites `content/articles|books|legislation|forewords`, the
migrated files in `content/pages`, and the JSON lists. It **overwrites manual edits** in those folders —
after launch treat it as a one-off tool, not a routine.
