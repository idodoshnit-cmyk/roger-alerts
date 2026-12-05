# Starbucks Kifisia — Kassaveti 19 courtyard (landmark model, bot lm-starbucks)

Model: `gk3/js/89b_lm_starbucks.js` (since v6, 2026-12-05: `LM.register({id:'starbucks', at:[[156.5,61.5],[170.5,33.5]]})` = map buildings b426 (OSM way/1076768349) AND b427 (OSM way/1076768350)).

## 2026-12-05 CORRECTION (v6): the Starbucks pavilion is b427 (OSM way/1076768350), NOT b426
Everything below this section that says "b426 = the pavilion" is the v1–v5 reading and is superseded.
- **Evidence 1 — Commons "Οικία Κότσικα 0934"** (C messier, CC BY-SA 4.0, c. 2023; full image work/lm-ralphlauren/tmp/r/full0934.jpg). lm-ralphlauren's calibrated level camera
  (tools/lm/ralphlauren/calib.json '0934', mean error 23 px) projects the villa boxes onto the villa. With the same camera (tools/lm/starbucks/overlay0934.py →
  `img/lm/starbucks/evidence_0934_overlay_b426_b427_CCBYSA.jpg`): an 8 m b426 (red) would cover the pine and the sky at the left edge, which the photo shows open; the photographed
  "…RBUCKS COFFEE" lettering under a red-tile hipped eave lands on the west end of **b427** (green, 6.2 m box), ~49 m from the camera, with its right part hidden behind the
  villa's west side. At b426's distance (~17 m) the lettering would be only ~2.3 m above the ground, i.e. on a one-storey building — but the pavilion is two storeys (2008 photo).
  What the photo shows on b426 instead: a ONE-storey unit (wall top ≈ 3.0–3.4 m) with a steep black fabric awning (white lettering, not readable at this resolution) over glazed fronts on
  its lane side, people seated in front of it.
- **Evidence 2 — the night photo** (ralphlauren_03, travelstyle.gr, REFONLY): lm-ralphlauren's point list for this photo fitted with a copy of their calib.py
  (work/lm-starbucks/fit/calib_sb.json '03', mean error 18 px): the lit "…RBUCKS C…" lettering at the left edge projects to the top (≈ 5.9 m) of b427's front, immediately left of the
  villa's west wall; b426 is outside that photo's frame altogether (`img/lm/starbucks/evidence_night03_overlay_b427_REFONLY.jpg`).
- **Evidence 3 — the 2008 courtyard photo** (starbucks_01, REFONLY): fitting a level camera to the b427 model (chimney top, lettering ends, west eave corner, west ridge end, pier foot;
  tools/lm/starbucks/fit08.py, work/lm-starbucks/fit/c08b.json) gives rms 8.7 px with the camera at (159.8, 1.6 m, 60.5) in the lane between b426 and the villa, looking 18° east of
  north; the villa's NW corner then projects to u = 538 px (photo: the villa wall starts at u ≈ 518) — the photo's right-hand wall is the villa's WEST wall, and the pavilion stands
  north of the villa, its lettered front parallel to the villa front (both face SSW).
- **Ktimatologio orthophoto** (reference only, tools/arch/ortho.py): b427 has an orange-red pitched (hipped) roof with a chimney over its front (south) range and a lighter flat part
  at the back; b426 reads as a flat roof.
- Confidence: high (three independent photos agree; the remaining uncertainty is the exact roof plan and the rear part of b427, which no photo shows).

### What v6 builds
- **b427 = the pavilion.** Front = the 13.85 m SSW edge (163.0,36.6)→(176.2,40.8), outward normal (−0.30, 0.95). Ground floor (2008 photo, piers/bays measured from the west end,
  scaled to the real edge): stone pier 0–0.55, French bay 0.55–1.95, pier 1.95–2.95, **door bay 2.95–6.15** (lit green panel; MAP door), pier 6.15–6.85, bay 6.85–10.05,
  pier 10.05–10.75, bay 10.75–13.3, pier 13.3–13.85. Balcony 1.3 m deep along the whole front (cream slab edge with tile frieze, timber balustrade, glass wind-screen, café
  tables), upper floor = limestone with tall timber-glazed openings over each bay, dark band with "STARBUCKS COFFEE" from 2.1 to 7.4 m, dark awning under it (0934).
  Hipped clay-tile roof over the front range (eave 6.42, ridge ≈ 8.25, short steep hips: 2008 photo), chimney at 4.8 m, flat roof with parapet over the rear strip (behind the
  notch 6.7 m back). Other sides: brick on a stone plinth, timber band, dark vertical boards upstairs, small windows (inferred, no photo).
- **b426 = one-storey unit**: light render, 3.05 m + 0.22 m parapet, flat roof, glazed timber fronts on its five lane-side (ENE) edges under a black awning (no lettering: name not
  readable). No shop of ours is placed in it; MAP data has no other POI on it.
- **Paving**: one ring from the street wall → b423 corner → villa front → villa west wall (the lane) → villa north wall → the terrace in front of b427 → west of the terrace →
  b426's lane side (37 vertices, ~555 triangles), `sbFlags` panels.
- **Terrace** in front of b427 (between its front and the villa's north wall, 6.4 m deep): 7 tables (3 under the balcony, 3 under charcoal umbrellas, 1 further out), 22 NPC
  seats, honey-timber planters in front of the piers, A-frame by the door; the tall umbrella pine at (159.8, 48.6).
### B1 match images (photo | game from the same fitted camera; renders on main, 2026-12-05, tools/lm/ralphlauren/shot.js photo-camera views, work/lm-starbucks/views_pc3/4.json)
- `img/lm/starbucks/match_1_2008_REFONLY.jpg` — 2008 courtyard photo, camera fitted to the b427 model (rms 8.7 px): the pavilion's roof, chimney, lettering band (u 319–494 game vs
  318–497 photo), balcony and ground-floor piers/bays sit where the photo has them. Differences: 2008 umbrellas were green (game: 2023 charcoal); the villa's west-wall side stair +
  iron gate (photo right) are not modelled (lm-ralphlauren); planters/people in the photo foreground are not reproduced.
- `img/lm/starbucks/match_2_0934.jpg` (+ `match_2_0934_left.jpg`) — Commons 0934 with lm-ralphlauren's calibrated camera: villa, b426's black awning at the left, the view up the
  lane to the Starbucks. Residual: the pavilion appears ~100 px right of the photo while objects at ~19 m appear ~30 px left — a lateral camera error of a few metres that the
  near-planar villa calibration cannot pin down (the night photo shows the opposite shift, see below), so the b427 position itself is not contradicted.
- `img/lm/starbucks/match_3_night_REFONLY.jpg` — night photo 03, camera fitted from lm-ralphlauren's point list (mean 17 px), moved 2 m forward with the focal length scaled to
  keep the villa front identical, because the fitted spot stands 1.5 m behind a street plane tree in the game. The lit lettering appears at the left edge as in the photo
  (game shows its "COFFEE" end there, the photo its "…RBUCKS C…" middle: ~2.5 m the other way than in 0934).
- **MAP.special.starbucks** is corrected at runtime (door x,z = (167.32, 38.04), door = (166.61, 40.27), n = (−0.30, 0.95)) until data changes the record
  (ORDERS_DONE 2026-12-05); the interior room polygon is left as it is.

Debug hook in the game: `window.LM_STARBUCKS` (frame, door, seats, courtyard triangles, roof heights, build time).

## Sources (reference only unless stated)
| file | what it shows | licence |
|---|---|---|
| docs/research/img/shops/starbucks_01_courtyard_2008_REFONLY.jpg | the pavilion seen from the courtyard gate (looking NW): two storeys, hipped tile roof, rendered chimney, "STARBUCKS COFFEE" lettering on the eave band, full-width timber balcony with green umbrellas, ground floor of stone piers + timber French doors, stone-flag paving with a linear drain, street planters in the foreground, villa (Ralph Lauren) steps on the right | starbuckseverywhere.net 2008, REFONLY |
| docs/research/img/shops/ralphlauren_03_night_starbucks_left_travelstyle_REFONLY.jpg | night: the lit green "…RBUCKS C…" lettering and cast-iron lanterns at the left edge, courtyard paving at the villa steps | travelstyle.gr, REFONLY |
| gk3/data/buildings_spec.json `w1076768349`, gk3/data/shops.json buildings `w1076768349` | research-arch / research-shops spec: chalet_villa / timber_brick_pavilion, 2 levels, gfH 3.6, ~8.0 m, hip roof #a4553c, facade brick #7b5a43, timber #5a3d2a, continuous timber balcony ~1.2 m deep | team research (photo) |
| kif.osm / kifisia_map.json b426 | footprint, 14 vertices, ~92 m² (used vertex for vertex) | ODbL |
No free-licence photo of the pavilion exists on Commons (searched by the research bots; Commons answered 429 for this session). No Google imagery used.

## Footprint and frame (metres, x east, z south)
OSM ring: (150.7,67.2) (156.0,69.2) (156.6,67.6) (157.7,68.0) (158.8,65.1) (157.8,64.7) (158.3,63.3) (159.2,63.6) (160.3,60.8) (159.4,60.5) (159.7,59.8) (160.5,60.1) (162.1,56.1) (156.0,53.7).
- Long WEST wall (156.0,53.7)→(150.7,67.2) = 14.5 m, azimuth ≈ 159° → local frame: `s` along the west wall (south end = Kassaveti side), `d` from the west wall into the building = towards the courtyard (ENE).
- The EAST side is a saw-tooth: three projecting bays (≈ 1.1–3.1 m wide, projecting ≈ 0.9 m) separated by recesses — read as the projecting timber French-door bays of the photo. The main east wall line is at the recesses; the balcony deck spans the bays.
- South gable (150.7,67.2)→(156.0,69.2) = 5.7 m faces Kassaveti (shops.json lists "LOL the BRAND" kids' wear on that edge: not modelled as a separate shop yet).

## Heights (door 2.1 m and the timber gallery as scale, cross-checked with spec gfH 3.6 / 8.0 m)
plinth 0.32 · French-door head 2.95 · floor beam 3.30 · balcony deck 3.48 · gallery glazing 3.62–5.72 · lettering band 5.79–6.12 · eave 6.42 · ridge ≈ 8.2 (27° hip) · chimney top ≈ 9.3.
Floor level: highest ground around the footprint + 4 cm (the courtyard is almost flat; Kassaveti falls to the east).

## Facade elements (per side)
- EAST (courtyard, main): GF = three timber French-door bays (1.5 m leaves, 3 x small panes, transom), dark timber posts, head beam, stone sill; rough limestone piers in the recesses; the bay nearest MAP.special.starbucks is the entrance (lit green "STARBUCKS COFFEE" panel on its head beam). FF = continuous small-paned timber gallery glazing behind a full-width timber balcony (posts, handrail, mid rail, square balusters at 13 cm), diagonal brackets under the cantilever; cream "STARBUCKS COFFEE" lettering on the timber band under the eave (photo).
- WEST (back, to the neighbouring lot): GF brick with stone plinth and small timber windows with stone lintels/sills; FF vertical dark timber cladding with small casements. Not visible in any photo → plausible, flagged inferred.
- SOUTH gable (Kassaveti): brick GF with one window, timber FF with two casements, second lit sign high on the gable (inferred from the night photo glow).
- NORTH: brick/timber like the west side (inferred).
- ROOF: hipped, red clay tiles #c8704f, ridge/hip caps, deep eaves (0.55 m, 0.36 m over the balcony) with dark fascia, timber soffit and rafter tails; one square rendered chimney with a tiled hood (photo).

## Courtyard (built by lm-starbucks; boundary agreed in docs/ORDERS_DONE.md 09:20)
Grey stone-flag paving (random-length courses, 1 cm joints) over the whole courtyard polygon (street wall → b423 corner → villa front → villa west wall → Starbucks east facade) at sidewalk level + 2.5 cm; linear drain grate parallel to the facade; three street-edge stone planter troughs with clipped shrubs on the west street-wall segment (photo foreground; replaces that MAP.walls entry), granite kerb, rusticated gate piers with the "ΚΑΣΣΑΒΕΤΗ 19" plate, litter bin, terrace of square dark-wood bistro tables + slatted timber chairs (seats registered in `SEATS` for NPCs), brick-red timber planter boxes, square dark-green market umbrellas with "STARBUCKS COFFEE" valances (one small one on the balcony), A-frame menu board, two cast-iron lanterns (night lights), the tall courtyard pine (photo, left of the facade).
lm-ralphlauren builds the villa, its marble steps/railings (standing on this paving) and the side passage.

## Honesty / gaps
Heights are photo-estimated (no survey). West/north sides and roof plan are inferred. Terrace layout is estimated from one 2008 photo (umbrella/table count may differ today).
