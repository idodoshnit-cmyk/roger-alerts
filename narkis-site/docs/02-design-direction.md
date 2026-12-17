# 2 · Design research and creative direction

## Research board (what was looked at, and what was taken from each)

Reference sites were studied for *principles*, not copied. Several could not be fetched by automated tools
(403), so observations of typefaces/CSS for those are from memory of the public sites and are marked ~.

| Reference | Observation | Principle taken |
|---|---|---|
| Slaughter and May | Almost no imagery; confidence from restraint and plain statements | Copy-led hero, no slogan |
| Schillings ~ | Dark closing bands, few navigation items | One charcoal band per page, 5 nav items |
| Lenz & Staehelin, Homburger (Zurich) ~ | Hairline rules, lists rather than cards | Ruled index lists |
| Hengeler Mueller ~ | Publications treated as a library | Knowledge centre as a first-class section |
| Mishcon de Reya ~ | Editorial article pages with strong reading measure | 40rem measure, contents rail |
| David Chipperfield Architects — bibliography pages | Citation rows: year · title · detail | "Citation row" pattern for articles, books, judgments |
| Herzog & de Meuron | Numbered project index | Numbered practice index (01–08) |
| Pentagram case pages | Label column + content column | 12-col split: label 1–3, content 4–10 |
| Pictet, Lazard ~ | Serif display over quiet sans | Serif/sans pairing |
| Tel Aviv Museum of Art; Israeli firms (Meitar, Gornitzky) ~ | Hebrew at large sizes; local conventions | True RTL, Hebrew-first type choices |

## Direction: "the editorial ledger"
A law office that writes the books on its subject should look like a well-set legal publication:

- **Typography carries the page.** Frank Ruhl Libre (the classic Hebrew book face) for display; Assistant for
  text and interface. Both have real Hebrew designs; loaded via `next/font` (self-hosted, no layout shift).
- **Rules, not boxes.** Hairlines and numbered lists; square corners; no shadows; almost no cards.
- **One device.** A two-tone headline (ink, then grey) is the only headline flourish, used once per page.
- **Bronze is a spice.** `#9A805B` appears only as small markers and rules; never as body text (it fails AA),
  where the darker `#725D3C` is used instead.
- **Facts, not adjectives.** The hero states what the firm does and shows live counts from the content
  (184 articles · 26 books · 66 judgments). No superlatives, no outcome promises, no English taglines.
- **Photography is rare and real.** One greyscale portrait. Nothing staged, nothing stock.
- **Motion is quiet.** A single staggered entrance and a small position-only scroll reveal; all disabled
  under `prefers-reduced-motion`. Text is never faded below readable contrast.

## Why not the obvious alternatives
- *Dark luxury theme* — reads as nightlife/fintech; poor for long Hebrew reading.
- *Card grids with icons* — the template look the brief rules out; weak for 184 articles.
- *Full-bleed hero photo* — no truthful photograph exists to carry it.

## Typeface evaluation (Hebrew)
| Candidate | Verdict |
|---|---|
| Frank Ruhl Libre | **Chosen (display).** Literary, authoritative, unmistakably Hebrew; weights 400/500. |
| Assistant | **Chosen (text/UI).** Open, calm, excellent at 16–18px; good numerals. |
| Heebo | Sturdy but ubiquitous; makes the site look like every Israeli template. |
| Noto Sans/Serif Hebrew | Complete but neutral to the point of anonymity. |
| David Libre | Close second for display; reads slightly more governmental. |
| Rubik, Secular One | Too rounded / too casual for the subject. |
