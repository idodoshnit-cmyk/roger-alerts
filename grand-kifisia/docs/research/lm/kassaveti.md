# Kassaveti shop block (lm-kassaveti)

Owner: bot `lm-kassaveti`. Code: `gk3/js/89g_lm_kassaveti.js` (registers landmark `kassaveti` with `LM.register`). Debug: `window.KV` in the page
(`built`, `units` = every drawn shopfront with its x/z, `patched` = MAP.pois moved onto the drawn doors, `warn`, `tris`, `ms`, `datums` = level datums of b291,
`removedWalls`, `paved`, `sfGaps`, `forecourts`, `version` = 5).

Scope: west Kassaveti between Kifisias Ave / Platanos and the spawn junction, both sides. The junction corner buildings (AB b30, Kassaveti 9 b295,
Mythos b294, b293, b292) belong to lm-junction; the Kassaveti 19 courtyard to lm-starbucks / lm-ralphlauren.

## Buildings (OSM footprints, 1 unit = 1 m)

| map | OSM way | address | design | storeys (GF + upper) | source of the look |
|---|---|---|---|---|---|
| b291 | w1075949217 | Kassaveti 1 / Kifisias Ave | neoclassical corner block (v4, photo-matched): the 15 x 11.7 m **core** at the corner (OSM vertices 4-5-6) has a red-tile gable roof with the ridge parallel to Kifisias and a hip at the back, and a full-width **salmon pediment (#d26c59) on e5 = the SSW face onto the Platanos/Kassaveti junction**; the Kassaveti part and the narrow NW end bay (Vivify) have flat roofs behind a parapet (+ white rooftop room and chimney over the NW end, photo). Upper floor cream #e9e0c8, ground floor pale yellow #d9c690, **smooth grey stone pilasters** (#7f7d78) with plinths and capitals between all ground-floor openings, moulded string course, **blue-grey frieze band** (#b4c2c9, 0.72 m) under a dentil cornice, salmon aprons (#cc7461) under the first-floor windows, iron balconies (Kifisias face e4: one balcony over the two northern windows; junction face e5: windows 2 and 4). Ground floor = tall openings (to 3.6 m; ~1 m sign band above, as in the photo) with grey-green frames, transom fanlights, low iron guards on the bank/office windows; shop names are plaques on the wall band above the openings (as the HSBC letters in the photo). The building has **three level datums** (`parts`: core e2-e5 on the mean pavement of e5; west Kassaveti part e6-e8 on e7; east part e9-e0 on e10) because the pavement rises 3.6 m along its 49 m (game terrain); the flat rest roof is split at OSM vertex 9 (the e9 jog), so the cornice steps up 0.95 m at the core's east side and 1.66 m at the jog (values with the current game DEM, see `KV.datums`). The balconied 3-storey block left of the Vivify bay in the photo is Kifisias 236 (b290, plate '236'), not part of b291. | GF 4.9 m + 4.3 m | **photo** ref/r11.jpg (C messier, CC BY-SA 4.0), camera pose fitted to 4 points; Ktimatologio orthophoto for the roof split; the Kassaveti side is not in any open photo (same order continued, inferred) |
| b298 | w1075949840 | Kassaveti 3 | 1960-80 polykatoikia, continuous marble-edged balconies with aluminium rails, roller shutters, fabric awnings, top floor set back 1.6 m, solar heaters | GF 4.3 + 3 × 3.0 | inferred (buildings_spec style poly_6080) |
| b297 | w1075949838 | Kassaveti 5 — Varsos | 2-storey neoclassical: salmon-ochre plaster #e8cdb5, quoins, raised ground floor (+0.3 m, two marble steps), central marble balcony on consoles with a small pediment over the door, green louvred shutters, cornice + white balustrade parapet | GF 4.6 + 4.2 | description (buildings_spec features list); no open photo |
| b296 | w1075949837 | Kassaveti 7-9 | 3-storey polykatoikia, iron balcony rails | GF 4.3 + 2 × 3.0 | inferred |
| b14 | w378932290 | Kassaveti 4 (corner Drosini) | 3-storey, masonry balcony parapets | GF 4.2 + 2 × 3.0 | inferred |
| b289 | w1075948791 | Kassaveti 4 (east part) | 4-storey, stone-clad ground floor, top floor set back, planters | GF 4.2 + 3 × 3.05 | inferred |
| b288 | w1075948790 | Kassaveti 6 | 4-storey, continuous balconies, **low hip roof of grey-green metal sheet** (no set-back floor) | GF 4.2 + 3 × 3.0 | roof: **aerial** (Ktimatologio orthophoto c.2007-10, buildings_spec `roofDetail`); facade inferred |
| b286 | w1075948788 | Kassaveti 6 (east) / Miltiadou 4 | 4-storey (Hotel des Roses entrance on Miltiadou) | GF 4.2 + 3 × 3.0 | inferred |
| b264 | w1075656859 | Drosini 11 | modern 3-storey, stone cladding, glass rails | GF 4.5 + 2 × 3.1 | inferred |

Kassaveti climbs ~7 % from Kifisias (pavement ≈ 26.5 m) to the junction (≈ 33 m). Each shop's floor follows the pavement in front of it
(shops step down the slope, as in reality); upper floors of a building are level. Long neoclassical buildings may declare `parts` (edges + datum edges):
each part gets its own level datum (mean pavement + 0.17 m), so the ground floor is never taller than ~5-6 m at the low end (b291 v4: before, the
whole building took the top-of-hill datum and the corner ground floor was ~8 m tall).

## Shopfronts in real street order

Positions: OSM-surveyed nodes and verified addresses from docs/research/PLACEMENT_AUDIT.md §7, carried to the facade. s = metres along the OSM edge.
Widths: from the spacing of neighbouring OSM nodes (no open source gives unit boundaries). "weak" = census tier B listing (drawn, marked unverified).

**North side (odd numbers), west → east**
- b291 Kifisias face: Vivify - The Beauty Lab (edge 2, photo), CrediaBank (former HSBC branch in r11), RepairLogic.
- b291 Kassaveti: OJO Sunglasses (weak) · **Bueno** (9.4 m, terrace, green awning) · THIROS (weak) · glamur (weak) · **Lilá** · **Το Χωριάτικο** (bakery) ·
  **Deli To Bacco** · **Bottega Belleza** · entrance no. 1 (plates: Akouson, OJO, glamur) · **TheFixers** · **Swiss Corner**.
- b298: **Wagamama** (10.3 m, terrace with umbrellas) · **Magnifique** (6.7 m café, terrace) · **SyWear** (3.5 m, Kassaveti 3 per Overture, verified address in PLACEMENT_AUDIT_DATA) · entrance no. 3.
- b297: **Βάρσος** (whole 7.8 m front, raised floor, terrace).
- b296: **Holland & Barrett** · **Nova** · **Ancho**. (then lm-junction: Kassaveti 9 …)

**South side (even numbers), west → east**
- b264 Drosini face (south → north): **Leonidas** · **Xana** · **La Vie En Rose** · **Σφαντος** (dry cleaner). Leonidas = OSM survey node n10098070077 at (-32.3, 82.8), which lies inside the footprint 3.8 m behind the Drosini face (other faces 4.9–13 m away) → projected to s = 5 m on that face, (-28.8, 84.3). (An earlier version put Leonidas on the north tip; that was wrong and is fixed.)
- b14: **Coffee Island** (corner, both faces) · i-bank corner · **The sweet spot** · **Ζενίθ** · **MrPhone.gr**; Drosini face: entrance no. 4 (plates Drip, Naturafoods — weak listings) · **Fresco Gelateria** · closed unit (roller shutter).
- b289: **L'Occitane** · **Triumph** · **Χαντρόκοσμος** · **Bibi boutique**.
- b288: **Dust Cream** · **Pisxos optics visionworks** · **pharmacy** (green cross) · TISSA (weak) · entrance no. 6.
- b286: **pharmacy** (green cross) · **Vodafone** · **Πίσχος** optics. (then lm-junction: AB.)

Sign colours of chains use their usual livery as plain text (Vodafone red, Holland & Barrett green, L'Occitane yellow, Nova black/red rule,
Wagamama black/white); everything else is **inferred** (no open-licence photo of these shopfronts exists; Wikimedia Commons API was rate-limited
during this work). No logos.

## Photo match (MASTER_CHECKLIST B1)
Side-by-sides in docs/research/img/lm/kassaveti/: `match_1_r11.jpg` (photo r11 | game from the photo's fitted camera pose [-68,1.6,40] → [-40.5,6.3,28.9],
hfov 58° | 50 % blend) and `match_2_ortho_REFONLY.jpg` (Ktimatologio orthophoto with OSM outlines | game top-down from 250 m with the same outlines,
similarity fit work/lm-kassaveti/orthofit.py, 8.07 px/m). Both regenerated from MAIN runs (match_1 from k18 = v5, match_2 from k9; roofs unchanged since). r11 is the only open-licence photo of any building of this block (Commons geosearch within
250 m, Openverse, KartaView: no other street-level image; Mapillary needs a token).

Remaining differences in match_1 (honest list): the photo is overcast, the game sunny, so the game reads whiter; the pilasters use the shared
`marble` texture, which shows faint block joints where the photo has smooth stone; the low ashlar wall with a green railing in front of the corner
(MAP.walls[279]) was not in the photo: removed in v5, see below. The pedestal monument itself (places.json x -46 z 41, drawn by 50_props.js) is not visible
in my top-down shots (work/lm-kassaveti/shots/k16_topC.png) — reported to streets.

## Pavement in front of my buildings (v5)
- The synthetic `center` wall + green railing ring at the Kassaveti 1 / Kifisias corner (MAP.walls[279], points (-49.7,41.2) … (-50.5,32.1); not in OSM,
  not in photo r11, which shows open red-tile pavement with the marble pedestal monument) is blanked by this module before `buildWalls()` runs (feature-detected:
  a `center` wall whose points all lie within 6.5 m of (-52.5,37); `KV.removedWalls`). The bare ground it enclosed is paved with the sidewalk's own tile
  (`sidewalkMat`/`sidewalkTint`, world UVs, +0.18 m; `KV.paved`).
- Forecourts: this module wraps `buildForecourts()` (20_ground.js). SHOPFRONTS entries it pushes carry `kv:1` and are paved with the sidewalk's tile
  (red tiles to the facade, photo r11) instead of marble; all other entries go through the original builder unchanged. Pier/pilaster gaps <= 1.6 m between two
  units of one edge get their own entry (`KV.sfGaps`), so no grass seams remain between forecourts.

## Shop glass and interiors (C1)
Shop windows are reflective tinted glass (`glass` 0.7-0.75, `glassDark` 0.42-0.5) over painted interior tiles with depth cues (darker ceiling band and
side walls, vignette, a reflection streak): kvShopC café, kvShopF fashion, kvShopT tech/services (backlit panel, side shelves, white counter with demo units),
kvShopB beauty/pharmacy (white gondolas with products grouped by brand colour, display table, counter). They are painted canvases, not modelled rooms;
walk-in interiors are 35_interiors.js (interiors bot).

## Registry for team tools
Every drawn unit is also pushed into the engine's `BLD.shops` (`{name,x,z,nx,nz,door,w,cat,b,src:'lm-kassaveti',id,kind:'shop'}`; `id` = the MAP.pois id it
represents), so `tools/data/compare_runtime.py` sees the bays on these buildings. Node check (work/lm-kassaveti/smoke.js): all 40 MAP.pois shop bays on
the 9 buildings are drawn, 0 missing. Bays deliberately not at the map's point: Wagamama/Magnifique/SyWear (3 m, b298 re-divided), Bueno 2.3 m, glamur
12 m and Pisxos optics visionworks 7 m (address-only listings, unit unknown — placed in free units of their address), all listed in `KV.patched`.
`tools/data/compare_runtime.py gk3/kifisia_map.json work/lm-kassaveti/signs_smoke.json` (2026-12-05): of the 40 bays on my buildings 0 are missing, 21 are exact
(centre <= 0.3 m, width +-0.3 m), 4 differ only in width (CrediaBank 6.04 -> 5.60, Magnifique 5.01 -> 6.70, Vodafone 4.86 -> 5.30, Holland & Barrett 5.85 -> 6.20:
units divided between neighbouring OSM nodes / pilaster rhythm) and 15 are moved > 0.3 m: the six deliberate moves above, The sweet spot 1.6 m and THIROS 1.2 m
(unit boundaries estimated from neighbouring nodes), the rest 0.3-0.9 m (snapped to the pier/pilaster grid of the facade). None is on another building.

## Interiors hook
Before building, every curated shop's `MAP.pois` record is moved onto the drawn unit (`fx,fz` = unit centre on the facade, `door` = drawn door,
`e,t,w` updated, `lm:'lm-kassaveti'`); 35_interiors.js registers its walk-in doors after `buildBuildings()`, so "Enter <name>" appears at the
drawn door. `KV.patched` lists every move (name, old, new).

## Known gaps (kept current)
- No open photo of the Kassaveti side of b291, of Varsos or of any south-side shopfront: all facade colours / awnings / window rhythms there are inferred.
- Unit widths between OSM nodes are estimated.
- b291 step heights (0.95 m / 1.66 m) follow the coarse game DEM (8 m grid); the real steps are not visible in any open photo.
- Shopfront interiors are painted tiles (see above), not geometry.
- The Kassaveti 4 directory businesses (Drip, Naturafoods) and the Kassaveti 1 ones (OJO, glamur, Akouson) are shown as plates or narrow units; their exact unit is unknown.
