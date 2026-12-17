# 4 · Israeli legal and regulatory notes

**This is a research summary by the site's builder, not legal advice. Nothing here certifies compliance.
Every item needs review and approval by the firm's responsible attorney.** Official government and
Bar Association sites blocked automated access during research, so the sources actually read were
largely secondary (Hebrew Wikisource texts of the statutes and law-firm client updates). Items marked
**[verify]** were not confirmed against an official source.

| Area | What the research found | What the site does | Needs the attorney |
|---|---|---|---|
| Privacy — notice at collection (Protection of Privacy Law, 1981, s.11) | A request for personal data must say whether there is a legal duty to give it, the purpose, and who receives it; Amendment 13 (in force 14 Aug 2025 **[verify]**) adds controller identity and access/correction rights | Notice sits directly under the contact form with all five elements; privacy policy draft at `/privacy` | Approve wording; confirm controller name, recipients (hosting + mail provider), any database-registration or officer duties under Amendment 13 |
| Cookies | No binding Israeli cookie-banner rule was found **[verify]** | The site sets no advertising, analytics or tracking cookies and loads no third-party scripts, so there is no banner. The policy says so | Re-check if analytics are ever added |
| Marketing messages (Communications Law, s.30A) | Promotional e-mail/SMS needs prior explicit consent | The contact form does not subscribe anyone to anything; the magazine sign-up is a separate, clearly labelled link to the existing mailing service | Confirm the mailing service's consent/unsubscribe flow |
| Accessibility (Equal Rights for Persons with Disabilities regs, reg. 35; Israeli Standard 5568) | Level AA conformance; an accessibility statement listing adjustments, known gaps and a contact person | Built and tested to WCAG 2.1/2.2 AA techniques (see QA); statement draft at `/accessibility` | Name the accessibility coordinator + contact details; which WCAG version SI 5568 currently references **[verify]**; firm-size exemptions; office (physical) accessibility details |
| Older documents | PDFs published before 26 Oct 2017 appear exempt from document-accessibility duties **[verify]** | Judgment PDFs are linked as-is and labelled as PDF | Confirm; decide on alternatives on request |
| Video captions | Not mandatory for a small business's legacy video **[verify]** | The videos page states that some videos have no captions | Confirm |
| Advocate advertising (Bar Association rules) | Avoid "expert/specialist" claims without a recognised basis, superlatives, promises of results; client names need consent; no third-party advertising | New interface copy states facts only; no testimonials, ratings, client names or review markup anywhere; no fabricated structured data | Review all firm-descriptive copy (home, about, practice pages); decide what to do with legacy articles that use "מומחה" |
| Publishing judgments (Courts Law, ss.68, 70) | Family-court proceedings are closed; decisions may be published only in a version permitted for publication, without identifying details | Nothing re-hosted; list links to the existing files | **Audit every PDF in the judgments list before launch** |
| Copyright | No copyright in statutes and judgments (Copyright Law, 2007, s.6); the firm's articles and books are its own | Copyright page draft; legislation pages carry an "unofficial text" note | Approve; confirm rights in book-cover images and the press scan |
| Legal disclaimer / terms | — | Drafts at `/disclaimer`, `/terms`; the form states that an enquiry creates no attorney–client relationship | Approve wording |

All five legal pages carry a visible "draft — awaiting attorney approval" banner, driven by `status: draft`
in each file. Switching a page to `approved` in the CMS removes the banner.
