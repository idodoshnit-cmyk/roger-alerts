# Design system — MASTER (single source of truth)

Implementation: `src/app/globals.css` (tokens at the top). Components use tokens only — no raw colour values.

## Pattern and style
Editorial / "ledger": page head → ruled sections with a label column → numbered or citation lists → one
charcoal closing band → footer. Variance low-medium (asymmetric label column), motion low, density spacious.

## Colour (semantic)

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--c-bg` | #F7F6F2 | page | — |
| `--c-surface` | #EFEEE9 | alternate sections | — |
| `--c-ink` | #20211F | text | 15.0:1 on bg |
| `--c-ink-2` | #55564F | secondary text | 6.9:1 |
| `--c-ink-3` | #6B6B64 | meta | 5.0:1 on bg, 4.6:1 on surface |
| `--c-line` / `--c-line-strong` | #DEDDD6 / #C4C2B8 | hairlines | decorative |
| `--c-accent` | #9A805B | markers and rules **only** | 3.5:1 — never text |
| `--c-accent-ink` | #725D3C | accent as text/links | 5.8:1 |
| `--c-dark` / `--c-on-dark` / `--c-on-dark-2` | #191A18 / #F2F0EA / #BDBAB0 | closing band, footer | 9.0:1+ |
| `--c-error` / `--c-success` (+ `-bg`) | #9B2C1F / #2C6446 | form feedback, always with text | 6.4:1 / 5.9:1 on their tints |

The brief's secondary text (#777770) measured 4.2:1 on the background — below AA — so it was darkened.

## Type
Display `--f-display` Frank Ruhl Libre 400/500 · Text `--f-text` Assistant 400/500/600.
Scale (fluid): display 2.5→4.9rem · h1 2.15→3.75 · h2 1.7→2.6 · h3 1.3→1.6 · lede 1.2→1.45 · body 1.125 ·
small 1 · meta 0.875. Line-height: 1.08 display, 1.2 headings, 1.75 body. Reading measure 40rem.
No letter-spacing on Hebrew body text. Numbers, phones, case numbers: `dir="ltr"` / `<bdi>` + lining numerals.

## Space and grid
4px base: 4 8 12 16 24 32 48 64 96 128. Section rhythm `--section` 72→152px. 12 columns, max 90rem,
fluid gutter. Label column 1–3, content 4–10 (collapses to one column ≤ 960px).
Breakpoints: 30 / 36 / 48 / 60–64 / 75 rem.

## Shape and elevation
Radius 0 (circle only for the video play ring). No shadows. Depth comes from rules and the two surfaces.

## Components
Header (sticky; disclosure menus; search dialog; mobile sheet) · PageHead with breadcrumbs · `.rows`
citation list · `.index` numbered list · `.split` label/content · Prose (long-form) · TOC (rail on desktop,
disclosure on mobile) · chips (filters) · FAQ disclosure · form fields + alerts · video (click-to-load) ·
closing band · footer.

## Interaction rules
- Targets ≥ 44px; visible 2px focus ring with offset on every control; skip link first.
- Hover is never the only way: menus open on click/Enter, close on Esc and outside click.
- Forms: visible labels, validate on blur, re-validate while typing once an error shows, error text under
  the field (`aria-describedby`, `role="alert"`), focus moves to the first invalid field, honest submit states.
- One primary action per view (charcoal button); everything else is a text link with an arrow.
- Arrows point toward reading direction (left in RTL); logical CSS properties throughout.

## Motion
`--t-fast` 140ms · `--t-base` 240ms · `--t-slow` 520ms; `--ease-out` for entering. Transform/opacity only.
Entrance stagger 70ms (max 4 items). Scroll reveal is position-only. All off under reduced motion.

## Do not
Stock imagery · icons as decoration · emoji · gradients · rounded cards · centred marketing blocks ·
bronze text · superlatives ("מומחה", "המוביל") · English slogans · auto-playing media · pop-ups.
