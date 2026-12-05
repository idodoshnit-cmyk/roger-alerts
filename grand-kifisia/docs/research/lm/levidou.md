# Levidou shop block (lm-levidou)

Owner: bot `lm-levidou`. Code: `gk3/js/89n_lm_levidou.js` (registers landmark `levidou` with `LM.register`), assembled from
`tools/lm/levidou/parts/*.js` by `tools/lm/levidou/assemble.py <gk3 dir>`. Debug: `window.LV` in the page (`built`, `units` = every drawn
named shopfront with x/z, `patched` = MAP.pois moved onto the drawn doors, `added` = POIs appended for census tier-B shops, `warn`, `tris`, `ms`).
Node smoke test without a browser: `node tools/lm/levidou/smoke.js <gk3 dir>`; browser run: `tools/lm/levidou/run.js`.

Scope: Levidou from the spawn junction (93.9, 61.1) to Kolokotroni / Panagitsas and the first buildings beyond, both sides.
Excluded (other owners, see docs/research/lm/OWNERSHIP.md): the junction corner buildings (lm-junction: AB b30, PAUL b434, b435, Kifisia Tower b388,
b292–b295), the Phoenix mall b33 (lm-kolokotroni), the Bomboniera cinema plot b308/b309 (lm-cinemas).

Levidou here is not a narrow street: between Levidou 5 (west) and Levidou 8/10 (east) the facades stand 20–27 m apart around a paved
pedestrian square with the one-way 3.8 m shared carriageway (streets.json) running through it.

## Buildings (OSM footprints, 1 unit = 1 m)

| map | OSM way | address | design | storeys | source of the look |
|---|---|---|---|---|---|
| b299 | w1075952139 | Levidou 5 (west side, 50.8 m front) | 1980s polykatoikia, cream plaster #efe2c9, stone-clad shop base, individual balconies with black iron rails on every bay, brown shutters, fabric awnings, flat roof with solar heaters, planters | GF 4.2 + 2 × 3.05 (Urban Atlas 11.2 m) | style class poly_8000 + features list (buildings_spec.json); roof: **orthophoto** (long flat white roof); facade colours inferred |
| b306 | w1075952218 | behind Levidou 5 | neoclassical villa: ochre plaster #dcb987, quoins, raised ground floor, green shutters, cornice, tiled hip roof | GF 4.4 + 4.1 (11.3 m) | style neo_villa + features (rusticated plinth, quoins, window pediments, green shutters); roof **orthophoto** (tiled); colours inferred |
| b431 | w1076768354 | Levidou 10 (east) | polykatoikia set back 6 m behind the café forecourt, stone base, continuous slab balconies, aluminium rails | GF 4.2 + 2 × 3.05 (11.2 m) | poly_8000 + ortho; inferred |
| b432 | w1076768355 | Levidou 8 — SEPHORA (east) | 1960–80 polykatoikia, marble slab edges, iron rails, awnings per balcony, top floor set back 1.6 m | GF 4.3 + 2 × 3.0 + set-back floor (14.1 m) | poly_6080 + features; inferred |
| b430 | w1076768353 | Kolokotroni 2 (corner Levidou / Kolokotroni) | 4-storey corner block, continuous balconies on the street faces, big red-tile multi-ridge hip roof | GF 4.2 + 3 × 3.0 + roof (18.6 m) | roof **orthophoto** (clearly tiled hip); levels buildings_spec; facade inferred |
| b469 | w1077109788 | corner Levidou / Kolokotroni, north — Χάρις Καζάκος | octagonal 2-storey neoclassical pavilion (8 sides of 5.5 m), ochre plaster, balustrade parapet, flat roof with a glazed central lantern, shop windows on the street sides | GF 4.5 + 4.0 (9.8 m) | footprint OSM (octagon); roof **orthophoto** (flat with a central raised structure → lantern); style neo_villa; colours inferred |
| b320 | w1076250038 | Παναγίτσα chapel (Panagitsas) | small single-nave Orthodox chapel, whitewashed, stone plinth, tiled gable roof, semicircular apse to the east, bell-cote on the west gable, arched doors | eaves 4.4 m, ridge 6.5 m | footprint OSM (apse visible in the outline); roof **orthophoto** (tiled); typology inferred (the 15 m Urban Atlas height is trees, not the chapel) |
| b322 | w1076250040 | north of the chapel | 2-storey house end-on to Levidou, brown shutters, tiled hip roof | GF 3.1 + 3.0 (8.5 m) | house_suburban + ortho (tiled); inferred |

## Shopfronts in real street order

Positions: OSM-surveyed nodes / verified addresses (MAP.pois, docs/research/PLACEMENT_AUDIT.md) carried to the facade; s = metres along the OSM edge.
Census tier-B listings (one fresh listing only) are drawn and marked *(B, unverified)*; they are packed in house-number order next to their geocode.
Where no current tenant is known the unit is drawn honestly as TO LET (ΕΝΟΙΚΙΑΖΕΤΑΙ bill), closed (roller shutter), an entrance lobby or a window —
no invented names.

**West side, Levidou 5 (b299 edge 4), south → north**: **American Vintage** (A, s 0.3–5.3) · ROCOCO UOMO *(B)* · Lapin House *(B)* · ΝΑΝΑ
jewellery *(B)* · **Φαρμακείο Μαλιωτάκης** (A, 8 m, green cross) · Apivita *(B)* · Moschoutis *(B)* · entrance no. 5 (plate: Dna Centers *(B)*) ·
TO LET · closed unit · **Portobello's** (A, s 45.4–50.5). South end (lane to the junction) and north end (Panagitsas): windows.

**East side, south → north**: b431 Levidou 10: **Amos Café bistro** (A, terrace with 4 tables and umbrellas) · **Mikel Coffee Company** (A, terrace);
south face: entrance no. 10, windows. b432 Levidou 8: **SEPHORA** (A, MAP.special.sephora, the whole 8 m front; black frame with the
black-and-white stripe jambs, plain-text sign; the homeless man sits here, MAP.key.sephora). b430 Kolokotroni 2, Levidou face: TO LET ·
Beautyworld *(B, Levidou 10 listing)* · closed; corner faces: entrance no. 2, TO LET; Kolokotroni face (north): **Γεωργαντάς** jewellery (A) ·
**Anemos** home (A) · **Panaidis** optics (A, e10).

**North of Kolokotroni**: b469 octagon: **Χάρις Καζάκος** shoes (A) — sign over the Kolokotroni face (e4, owns the POI) and over the Levidou face (e2),
display windows on e1/e3, TO LET on e5. b320 **Παναγίτσα** chapel (POI door on the north side). b322 house (no shop).

Not drawn on purpose: Alpha Bank "Levidou 6" and Τσαντίλης "Levidou 8" (single old listings; the data team removed them from MAP.pois);
tier C/X history (Accessorize, Stenia, Monsoon, Little Italy, Artisti Italiani …).

Sign colours: SEPHORA black/white, pharmacy green cross, Apivita yellow rule; everything else **inferred** (no open-licence photo of these
shopfronts exists; see Photo search). No logos, plain-text names only.

## Photo search (honest)
- Wikimedia Commons / Openverse: no open-licence photo of Levidou 5/8/10 or Kolokotroni 2 facades found (Commons API rate-limited on the shared IP
  during this work; to retry). KartaView: no imagery within 100 m.
- ref/r19.jpg (team reference) shows a Levidou-type pedestrian stretch but its orientation/location is uncertain → not used as a match target.
- Orthophoto (Ktimatologio, REFONLY): docs/research/img/lm/levidou/ortho_levidou_REFONLY.jpg — used for roof shapes/colours and setbacks only.
- Google Maps / Street View were NOT used (team rule).

## Registry for team tools
Every drawn named unit is pushed into the engine's `BLD.shops` (`src:'lm-levidou'`, `lm:'lm-levidou'`, `id` = MAP.pois id), so
`tools/data/compare_runtime.py` sees the bays on these buildings.

## Interiors hook
Before building, each curated shop's MAP.pois record is moved onto the drawn unit (`fx,fz` = unit centre, `door` = drawn door, `e,t,w`,
`lm:'lm-levidou'`); tier-B shops without a record get one appended (`src:'lm-levidou'`, `tier:'B'`) so 35_interiors.js gives them a walk-in door.
`LV.patched` / `LV.added` list every change.

## Differences vs reality (kept current)
- Facade colours, balcony details and shop sign styles of independent shops are inferred, not photo-matched.
- Unit widths of the tier-B shops in Levidou 5 are estimates (no source gives unit boundaries).

## Known gaps (kept current)
- No match_<n>.jpg possible yet: no open-licence reference photo of this block exists.
