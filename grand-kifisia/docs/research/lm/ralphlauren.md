# Ralph Lauren — villa "Οικία Κότσικα" (Kotsikas house), Κασσαβέτη 19, Kifisia — landmark model notes (bot lm-ralphlauren)

Game file: `gk3/js/89c_lm_ralphlauren.js` (registered with `LM.register({id:'ralphlauren', at:[[169.84,56.4]]})`, replaces map building b425).

## Identity and sources
- Listed monument, built 1910: "an English suburban villa combined with a stone version of the Swiss-cottage style" (archaiologia.gr via SHOPS.md §1b). Wikidata Q122260203, OSM way/1076768348 (map b425, no height tags in OSM).
- Tenant: Ralph Lauren (LH Group franchise list: "Ralph Lauren, Kifisia — 19 Kassaveti Str.").
- Photos used (looked at, measured):
  - `docs/research/img/shops/ralphlauren_01_kotsikas_house_day_CCBYSA.jpg` — Commons, C messier, CC BY-SA 4.0. Day, from the south-east: front + east side.
  - `docs/research/img/shops/ralphlauren_02_night_lhgroup_REFONLY.jpg` — LH Group, reference only. Night, straight on, current awnings.
  - `docs/research/img/shops/ralphlauren_03_night_starbucks_left_travelstyle_REFONLY.jpg` — travelstyle.gr, reference only. Night, straight on, perspective-corrected → used for all heights.
  - `docs/research/img/arch/commons/Οικία_Κότσικα_Κηφισιά_0934.jpg` — Commons, C messier, CC BY-SA 4.0 (same day as photo 1, c. Dec 2023). Day, straight on from the SSW, slightly west: whole front, the
    west-wing west side (bracketed eave), the courtyard planting (bench bed, lantern, hoop rails). Primary daylight reference since 18:50.
  - Orthophoto `docs/research/img/arch/ortho_kassaveti19_REFONLY.jpg` (look only) for the site; shared ground plan with lm-starbucks: `docs/research/lm/kassaveti19_site.md`.
- No Google imagery used.

## Plan (1:1 from OSM)
Local frame used in the code: origin = front-left (south-west) corner (x 161.5, z 62.8); **u** along the front towards the east (unit (0.9528, 0.3035) in x/z); **w** outwards from the front
(negative = into the house); y = metres above the courtyard in front of the steps. The front faces SSW (azimuth ≈ 197°) towards Kassaveti, ~17 m back from the kerb.
OSM outline in (u, w): front (0,0)→(11.86,0) with a bay; east (11.86,0)→(11.98,−11.79); step to (11.16,−11.74); rear annex east →(11.2,−18.9); back →(1.62,−18.99); →(1.56,−14.87) →(0.10,−14.83) → west back to (0,0).
- Main block 11.9 × 11.8 m (three storeys incl. attic); rear annex to 19 m depth.
- **Deviation:** OSM draws the bay as a 4.0 × 1.7 m rectangle at u 5.6–9.6. All three photos show a *canted* bay centred under the main gable and the gable balcony, with only ~0.7 m of wall to its right.
  The model uses a canted bay: base u 5.98–10.98, front face u 6.83–10.13 (3.3 m), projection 1.5 m. Everything else follows the OSM outline exactly.

## Heights (photo 3 = 81.4 px/m on the facade plane, courtyard = 0)
| element | height (m) |
|---|---|
| raised ground floor / door threshold (10 marble steps) | 1.65 |
| plinth sill band (white) | 1.52–1.68 |
| door opening (2.2 m wide, segmental arch) | 1.65–4.63 |
| bay display window (1.9 m wide, segmental arch) | 1.80–4.90 |
| fluted frieze / moulded cornice (wraps the front, bay and sides) | 5.30–5.65 / 5.65–6.05 |
| bay balcony: floor / pierced stone balustrade top | 6.05 / 7.17 |
| first floor: gable French window 1.9 m / wing window 1.3 m (with marble apron 6.05–6.65) | 6.10–8.60 / 6.65–9.00 |
| navy box awnings (valance bottom) | 8.2 (gable, lettered) / 8.6 (wing, plain) |
| gable attic balcony floor (white timber railing, carved brackets) / attic window | 9.60 / 9.75–11.45 |
| wall dormer of the west wing: ledge / window / gable peak / finial | 9.55 / 9.97–11.70 / 12.9 / 13.35 |
| eaves: main gable section / west wing | 10.0 / 10.8 |
| main gable apex (bargeboard top) / finial top | 14.1 / 14.7 |
| rear annex parapet (2 storeys, flat roof) | 8.35 |

## Facade elements (front = SSW)
- Two parts: **west wing** (u 0–5.1) with a low hipped roof, a stone wall-dormer with its own pointed gable + finial, and a chimney; **gable section** (u 5.1–11.86)
  with a steep (≈49°) front-facing gable.
- Walls: rough-faced, irregular coursed honey limestone (#c4a68a lit, #8a7461 shade) with lighter long-and-short rusticated quoins at every corner and
  block surrounds/voussoirs around openings. Bay piers have banded rustication with deep horizontal joints.
- Gable: deep white timber bargeboards, three Swiss-cottage brackets per side (purlin end + drop + diagonal brace), king-post truss with collar and braces in the apex, turned finial.
- West wing ground floor: arched door with dark blue-grey frame (#2f3a40) and gold "RALPH LAUREN" on navy in the fanlight; curved glass canopy on black scroll brackets;
  10 white marble steps flaring outwards, white marble side parapets with black wrought-iron railings; terracotta pots with fan palms at the foot.
- Bay: big arched display window + narrow arched side lights, lit display (mannequins); stone plinth with a vent; cornice wraps it and carries a balcony with a white pierced
  balustrade (small round-arched slots).
- First floor: small-paned white casements; navy box awnings (#2b3a66), the gable one lettered "RALPH LAUREN" in gold serif capitals (plain text, no logo).
- Black iron "X" tie-rod anchors at upper floor level near both front corners (and on the sides).
- East side (photo 1): white cornice band continues; tall round-arched windows on both floors; bracketed white eave soffit (triangular knee braces); white down-pipes;
  rear part lower (annex, flat roof with parapet). Raised brick planters with shrubs along the east walkway.
- West and north sides: **no photo found** — modelled plausibly with the same window type as the east side (stated here honestly).

## Added in v2 (2026-11-21 evening)
- Arched (barrel) glass door canopy, front edge a segmental arch (rise 0.4 m), black ribs, iron brackets with scroll rings (photos 2/3/0934).
- Wrought-iron stair railings: custom cut-out tile `rlIron` (bars + band of figure-8 scrolls + rings at the foot, photo 2).
- Monument plaque left of the door (`rlPlaque`, "ΟΙΚΙΑ ΚΟΤΣΙΚΑ 1910" — the real plaque text is not legible in any photo; this is a stand-in, said honestly).
- East side: three tall round-arched windows per floor (photo 1). West wing: knee-brace brackets under the west eave (0934). Chimney: white render with a terracotta cap at the wing's front-left (0934).
- Night: warm ground up-lights grazing the bay piers, the door surround, the front corners and the gables + an LED line on the frieze (photos 2/3). One additive mesh + one strip mesh, faded by `SKY.night` from a `FRAME_HOOKS` entry (`RL_VILLA.night(n)` can force it).
- Courtyard items (see kassaveti19_site.md): bench bed, two Victorian lantern posts (night lights), hoop rails, low shrub bed right of the bay, juniper bed (photo 1), east walkway paving to b423.

## Surroundings modelled with the building
Marble steps (walkable: `groundY` is wrapped for the stair area only), side parapets + railings, glass canopy, terracotta pots with fan palms, east brick planter with clipped shrubs.
The courtyard paving, lamps and trees belong to the streets/ground agents.

## Known data conflicts (for data / interiors)
- MAP.pois puts "Different Beast" (cafe) door at (167.84, 67.84) = in front of the RL bay window and "Da Vinci Gelato" at (162.46, 64.37) = on the RL stair landing.
  Both are really separate units in the Kassaveti 19 courtyard; their doors should not sit on the villa. The "Ralph Lauren Kifisia" door (165.11, 65.22) is correct (top of the steps).

## v5–v8 (2026-12-04/05) — photo-match iterations (B1)
Match images (ref | game, same camera as far as the fit allows): `docs/research/img/lm/ralphlauren/match_<n>.jpg` for photos 01, 02, 03, 0934 and the 2008 courtyard photo.
Cameras: level "photo cameras" with general intrinsics (the photos are perspective-corrected), fitted by `tools/lm/ralphlauren/calib.py` from model points; the fit is
ill-conditioned in depth (mostly one facade plane): the fitted cameras for 01 and 0934 land ≈ 2 m south of the game's street wall while the photos were taken just inside
the courtyard, so the match cameras are moved ≈ 2–3 m forward with the focal length scaled to keep the facade framing (foregrounds differ slightly; the villa is what is compared).
- **Stone**: procedural polygonal ("random rubble") honey limestone `rlStone` (seamless jittered Voronoi, 3 m tile, light lime joints, baked bevel, rust/cream patches);
  v8 adds a warm grade because the game's sky ambient + grading turned it grey (v7 sample: game (189,182,172) vs photo 01 (173,154,136) on the sunlit gable).
- **Dressed blocks** `rlQuoin` (drafted margin + pitched rock face) on every quoin, the arch voussoirs and the bay's banded rustication (`qbox`); v8: same colour family as the
  wall (v7 bay piers read bright yellow (229,210,169) vs photo (144,124,105) in shade).
- Bay display window: 6-pane fanlight, gold "RALPH LAUREN" on the glass (0934); night glow reduced (v7 blew out to white; photos 02/03 show the lit interior with mannequins).
- Night up-lights ≈ 45 % weaker and narrower, frieze LED line 0.1 m (photos 02/03: soft warm grazing light, thin LED line).
- East side: white marble plinth cladding below the sill band + two small black wall lanterns (photo 01); wider awnings (02/0934: ≈ 3.1 m RL, 2.7 m wing).
- Shrubs: leaf-card shrubs (`rlShrub`) instead of plain blobs; rose clusters in the east bed.
- Paving: the east-walkway ring shares the edge villa NE corner (177.9,48.2)–(179.3,47.2) with lm-starbucks' courtyard ring (ORDERS 12-05: continuous paving).
- **West side stair** (from the 2008 courtyard photo `docs/research/img/shops/starbucks_01_courtyard_2008_REFONLY.jpg`, look-only): 4 white marble steps (≈ 1.15 m wide)
  rising north along the west wall from just north of the SW corner to a landing (+0.64 m), white rendered parapet with a scrolled wrought-iron railing on the lane side,
  a tall spear-topped iron gate hinged on the wall at the top step (open, as photographed), box balls in terracotta pots, and a navy blade sign "RALPH LAUREN" projecting
  from the west wall further north (faces the courtyard). Interpretation: the photo shows the SW-corner quoins at its right edge with the sill band at ≈ 1 m above the landing,
  so the stair is in the lane just north of the corner. lm-starbucks' camera fit for that photo fixed the camera position (only Starbucks points were fitted), so it does not
  pin the stair; my courtyard-camera preview (`tools/lm/ralphlauren/preview.py`, tmp/pv_m08s.jpg) reproduces the photo's composition. Dimensions are estimates (no drawing).
- **v9** (integrated 10:35): west-wing hipped roof pitch 30° → 45° (the 0934 crop shows a tall Marseille-tile slope above the wing's boxed eave from inside the courtyard;
  from ≈ 11 m that requires a pitch > 40°; 45° reproduces the ≈ 0.4 m apparent slope); ridge 13.9 m; dormer cut-out ends where the roof reaches the dormer eave (no gap);
  chimney top just under the ridge. Wall stones 0.375 m (tile 3 m / 8 cells) with two more stone colours (grey-beige, rust-brown) and wider per-stone brightness.
  Juniper bed moved 2.4 m west (u 10.6–13.9, w 5.2–8.0): a position-grid fit of photo 01 (`tools/lm/ralphlauren/fitpos.py`, camera ≈ (15.0, 1.75, 8.6), yaw −105°,
  17 px mean error) puts both junipers left of the bay in that photo; the hoop rail in front of the bay shortened accordingly. Both are estimates (no survey).
- Known remaining differences (from the match images): the photo cameras for 01/0934 are only approximately recovered, so foreground items (bench bed, hoop rails,
  junipers) and the courtyard edge differ in position; the bay's rock-faced banding is flatter than the real deep-jointed rustication; the gable bargeboards are thinner
  than the real carved boards; the stone reads finer than reality at > 15 m; seasonal garland on the bay balcony not modelled.

## v10 (2026-12-05 ~12:30 UTC, integrated) — from the v9 match images
- **Junipers** (photo 01 foreground): were hard dark cones 4.2 / 3.1 m that filled the photo-01 camera view; at the fitted camera the photo's shrub tops sit ≈ 2.5 m
  (left, rounded bush) and ≈ 2.2 m (right, soft cone) above the paving -> rebuilt as stacked leaf-card masses (`rlShrub`) with those heights.
- **East lantern post** moved from villa-local (12.75, 3.75) to (15.6, 0.3) (in front of the arcade corner, at the east end of the low brick bed): photo 01 shows no post beside
  the bay; Commons 0934 shows the post beyond the bed's east end; photo 02 has it at its right edge. (The ray from the fitted 0934 camera passes through both points; 01 decides.)
- **Night windows**: casement panes are now a warm lit interior (amber at night, photos 02/03) with glowK 0.5 (0.95 saturated to white); darker by day (glassDark 0.5).
- **Dressed blocks** (`rlQuoin`): paler, greyer cream than the rubble wall (photos 01/0934: the quoins and the bay blocks read lighter than the wall), deeper joint line,
  per-block honey/grey tint; quoins project 0.05 m (was 0.035).
- **Bay piers**: each 0.3 m course is now two bonded blocks with the vertical joint alternating at 38 % / 62 % (0934), not one long band.
- **Stone**: per-stone brightness range widened and edge bevel stronger (photo 01 stone std ≈ 58 vs game ≈ 36 in v9).
- Not mine but visible in the match views (reported): the stone garden wall + hedge in front of the steps in the 02/03 cameras is 40_walls' `kassaveti_e` north
  'garden_green_bars' segment; the lantern in front of the stair in 02/03 is lm-starbucks' gate lantern (163.78, 72.62) — neither photo shows a post there
  (note in kassaveti19_site.md).
- v10b: dressed voussoir arches over the bay's display window (11) and side lights (5) (0934). Integrated.
- Match images now: match_1_01 (ref | game, fitted camera), match_5_2008 (ref | game, courtyard camera); match_2_02 / match_3_03 are three panels: ref | game from a
  courtyard camera at w = 8.6 m (focal scaled to keep the facade framing; shows the steps and open paving as the photos do) | game from the fitted camera (which lands
  behind the street wall / across the street because the fit is ill-conditioned in depth); match_4_0934 = ref | fitted camera | camera 3 m closer.
- Known remaining differences (honest): at night the whole wall reads brighter and warmer than the photos (global night ambient; my up-lights are only part of it) and the
  wing's red roof shows where the photos are dark; the rubble texture is a flat albedo (no per-stone normal map in the engine), so it reads smoother than the real rock-faced
  stone under grazing light; the bay's rock-faced blocks are flatter than reality; window glazing is a generic 4-column grid (real casements: 2 leaves x 2 panes + arched transom).
