# 6 · Open questions and items awaiting approval

Nothing below was guessed. Where a fact was unknown the site leaves it out.

## Needs the responsible attorney's approval before launch
1. **All five legal pages** (privacy, accessibility statement, terms, copyright, disclaimer) — drafts, flagged on-page.
2. **Firm-descriptive copy** written for the new site: homepage hero and statement, About page, the eight
   practice-area summaries and service lists, attorney summaries. Written from the old site's own text and
   kept factual, but it describes the firm and must be confirmed.
3. **Judgment PDFs (66)** — confirm each is a version permitted for publication (family-court confidentiality).
4. **Legacy articles** — 184 migrated verbatim. Those five years or older show a "may be out of date" note.
   Decide: review, update, or retire individual articles. Some use "מומחה" / promissory wording.
5. **Legislation texts (5)** — old copies, shown with an "unofficial text" note. Update, or replace with
   links to the official source.
6. **Privacy notice under the contact form** — wording and named recipients.

## Information the firm needs to supply
7. Public **e-mail address** (none on the old site; the field is empty and nothing is shown).
8. **Accessibility coordinator** name, phone, e-mail; physical accessibility of the office (parking, lift, etc.).
9. **Office hours**, if they should be shown.
10. **Photography** — only one real portrait exists. Needed: Adv. Iris Marcus, the office, optionally both together.
11. Bar licence numbers / year of admission / notary appointment year, if the firm wants them shown (not invented).
12. **Book purchase links** — the field exists; old pages carried none in usable form.
13. Whether duplicate book entries (older/newer editions) should be merged.

## Technical decisions for the owner
14. **Repository** — the site was built in `narkis-site/` inside the `roger-alerts` repository because that
    is the only repository this session could write to. It should move to its own repository.
15. **Hosting and domain** — not chosen. Needed to finish: deployment, CMS sign-in (GitHub OAuth), DNS cut-over.
16. **Contact e-mail delivery** — needs a Resend account (or another provider) and the three variables in `.env.example`.
17. **Move media off the old host** — judgment PDFs (87 MB) and 7 MP4 videos are still served from
    `narkis.advlaw.net` / `advlaw.net`. They will break when that host is retired. Object storage or the new host
    should take them, after item 3.
18. **Rate limiting** — the form's limiter is in-memory per server instance. On serverless hosting add the
    platform's rate limit / WAF rule in front of `/api/contact`.
19. **Content-Security-Policy** allows inline scripts (`'unsafe-inline'`), which Next.js needs for static pages.
    A nonce-based policy is stricter but turns off static generation; current choice favours speed.
20. **Analytics** — none installed. If wanted, choose a cookieless one and update the privacy policy first.
21. **English / Russian versions** — out of scope so far; routes are structured so a locale prefix can be added.

## Known limitations
- Field performance (real-user LCP/INP) can only be measured after deployment; lab numbers are in the QA file.
- The CMS review workflow (draft → review → publish) is configured but could only be exercised in local mode,
  which saves directly. It needs the GitHub backend to be seen end to end.
- Screen-reader testing was automated (axe) plus keyboard scripts; no manual pass with NVDA/VoiceOver/TalkBack yet.
- Not tested on physical devices or Safari; tested in Chromium at 390, 1440 px.
