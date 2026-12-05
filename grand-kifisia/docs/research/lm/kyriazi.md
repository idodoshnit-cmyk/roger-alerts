# lm-kyriazi — the Kyriazi street shop block (central part, both sides)

Owner: bot `lm-kyriazi`. Code: `gk3/js/89o_lm_kyriazi.js` (registers landmark `kyriazi` with `LM.register`). Debug in the page: `window.KY`
(`KY.built` buildings modelled, `KY.units` shopfronts drawn, `KY.slotted` late MAP.pois placed into blank shopfronts, `KY.warn`, `KY.tris`, `KY.ms`).
Source of the file: `work/lm-kyriazi/src/*.js` assembled by `tools/lm/kyriazi/assemble.py` (the facade toolkit is forked from `89g_lm_kassaveti.js`,
so the Kassaveti and Kyriazi blocks share one architectural language: same shopfront, balcony, rail, awning and roof parts).

## Where it is
Kyriazi (Κυριαζή, OSM way 30611774) is a narrow one-way street (one 3–4 m lane northbound, parking on the east side) that arrives at the spawn junction
(93.9, 61.1) from the south. In the map it runs (92, 67) → (70, 161) → (50, 235, Alonion) → (1, 371, Agios Dimitrios church). Agiou Dimitriou runs
parallel 10–25 m to the west, so the WEST side of central Kyriazi is a wedge of buildings between the two streets; between z ≈ 105 and 150 the
wedge is an open paved plaza with stone pines (photo kotsovolos_02) and no building.

| side | map idx | OSM way | address / tenants (MAP.pois, verified in PLACEMENT_AUDIT.md) | levels (OSM) | model |
|---|---|---|---|---|---|
| E | b389 | w1076626154 | Kyriazi 40–42 block behind an 8 m forecourt; no verified tenant | 4 | polykatoikia 1960-80, continuous marble-edged balconies, iron rails, awnings |
| E | b390 | w1076626155 | **Zara**, Kyriazi 40 (store locator) | 4 | polykatoikia, stone-clad shop floor, Zara over 11 m of the front |
| E | b391 | w1076626156 | **Kyriazi 36**: eyeQ · **Κωτσόβολος** · ALE · Regalinas · Φαρμακείο Τσίτσου · Gap | 3 | white-clad retail block (PHOTO) |
| E | b392 | w1076626157 | Sugarfree (Kyriazi 36A) | 4 | modern retail/office block, travertine piers + glass bands (inferred) |
| E | b393 | w1076626158 | HEEL (Kyriazi 34) | 3 | 1980s polykatoikia, beige plaster, stone base, set-back top floor |
| E | b395 | w1076626160 | Kyriazi 30: Lynne · Petros Tasoulis Jewellery | 3 | 1980s, stone base, balconies, terracotta hip roof (orthophoto: 96 % tile) |
| E | b394 | w1076626159 | Ariel Motor Greece (Kyriazi 30, corner Alonion) | 2 | small house with converted showroom, flat roof (orthophoto) |
| W | b285 | w1075665252 | Kyriazi 21–23: Simple Caracters · Miss Simbolo (facing the path on the north) | 3 | polykatoikia, masonry balcony parapets |
| W | b282 | w1075661265 | no verified tenant | 4 | 1980s, stone base, masonry parapets |
| W | b283 | w1075661266 | Kyriazi 15–21: Vice Versa Studio · Detroit | 3 | polykatoikia, terracotta hip roof (orthophoto: 99 % tile) |
| W | b284 | w1075661268 | Kyriazi 19: The Dalliance House (faces the steps to Alonion) | 2 | house, tiled hip roof (OSM roof=hip) |

NOT modelled here: Kifisia Tower b388 (corner Kassaveti, lm-junction) and SEPHORA b432 (Levidou 8 — on Levidou, not Kyriazi; claimed first by
lm-levidou; the homeless man's spot is MAP.special.sephora, owned by chars/game).

## Dimensions (1 unit = 1 m, nothing rescaled)
Footprints are the OSM polygons. Ground-floor datum = highest pavement level along the street front + 0.17 m; each shop unit steps down with the
4.3 % street grade; a marble/stone plinth fills to the pavement on the low side. Storeys: shop floors 4.2–5.0 m, upper floors 3.0–3.4 m
(door 2.1–2.4 m, rail 1.0 m), balcony slabs 1.3–1.4 m deep. Heights checked against Urban Atlas building height (map `ua.hM`: 10–15 m for the
4-storey blocks, 8–10 m for b390/b395/b283).

## Kyriazi 36 (b391) — the photo-matched building
Reference: `docs/research/img/shops/kotsovolos_01_kyriazi36_front_newmoney_REFONLY.jpg` (opening day, June 2025; © newmoney.gr — look only, never shipped).
- White cladding (#f0f4f5) over the whole street front; ground floor = full-height shop glazing (≈ 3.3 m) between proud white pilasters.
- Kotsovolos: a deep white fascia box (≈ 1.6 m) over its whole width; a red box sign with ΚΩΤΣΟΒΟΛΟΣ in white capitals; a big red letter K standing on
  the band and rising in front of the first-floor glazing. Modelled as a plain block capital K (three extruded parts) — not the logo artwork.
- The pier between Kotsovolos and ALE carries the house number plaque "36"; ALE has a black frame and black fascia with light capitals.
- Upper floor: recessed, dark-framed glazing between square white piers; a projecting white top slab (the soffit visible top right of the photo).
- Shop order N→S: eyeQ, Κωτσόβολος, ALE, Regalinas, Φαρμακείο Τσίτσου, Gap. The photo shows ALE directly south of Kotsovolos, so ALE and Regalinas
  are swapped relative to their geocoded listing positions (which are only ±5–15 m precise); every other shop is within 2 m of its verified position.
  Kotsovolos is 10 m wide (785 m² on three floors, forin.gr/lifo.gr) and contains its OSM node 13284916388.

## Everything else — honesty
Wikimedia Commons has no photo of Kyriazi (text search "Κυριαζή Κηφισιά", "Kyriazi Kifisia/Kifissia" and geosearch 200 m around
(38.0714, 23.8136) and (38.0708, 23.8132), 2026-12-04: nothing). No Google imagery is used (project rule). So every building except b391 follows
`gk3/data/buildings_spec.json` (research-arch; style class, colours, balcony type, roof from the Ktimatologio orthophoto) and is marked **inferred**.
Shopfronts whose tenant is not in any verified source are drawn as plain shopfronts without a name ("blank"); a MAP.pois shop added later on such an
edge is slotted into the nearest blank shopfront automatically, so no real business is ever left undrawn.

## Match log
(see below — updated every iteration)
