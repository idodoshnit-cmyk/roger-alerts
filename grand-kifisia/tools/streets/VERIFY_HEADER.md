# STREETS_VERIFY — game streets vs OpenStreetMap, measured (MASTER_CHECKLIST A1 + A4)

Owner complaint (OWNER_BRIEF 18): "The streets are still not really like in reality — go over them a hundred times to see they are exactly the same."
This file is the log of every verification pass. It is written by `tools/streets/verify.js` (team:streets); every row below is one pass = one street × one check,
with the measured game value, the reference, the result and the overlay image it came from. Runs are appended, newest last.

## How the game is measured (not the map data — the built 3D world)
1. `tools/streets/osm_ref.py` reads the raw OpenStreetMap extract `kif.osm` (ODbL) **independently of the game's map pipeline** and projects it with the
   documented formula x = (lon − 23.8125) × 87716, z = −(lat − 38.0727) × 110998 (metres) → `tools/streets/osm_ref.json` (ways, crossings, furniture nodes).
2. `verify.js` boots the game headless and injects `sv_page.js`. For every named car street in the detailed play area (MAP.focus) it takes a cross-section
   every 2 m along the OSM centreline (skipping 5 m + half the crossing road around every junction node, where carriageways merge), renders an orthographic
   top-down **class pass** of the built world at 0.08 m/pixel around each 30 m piece, and walks each cross-section in 0.04 m steps:
   every pixel carries the atlas tile id of the surface and its height above the terrain (mm), and everything more than 0.45 m above the ground
   (roofs, balconies, awnings, tree crowns, furniture, cars, people) is ignored, so kerbs are measured even under trees and balconies.
   carriageway = road-level surface that is not grass/soil; kerb/sidewalk = surface 0.115–0.45 m above the terrain.
3. Results per cross-section: carriageway centre offset from the OSM line, kerb-to-kerb width, what is beyond each edge (raised kerb + sidewalk or not),
   sidewalk width, centre paint. Crossings: a 16 × 16 m class pass at 0.05 m/pixel around each OSM crossing node (nearest zebra paint pixel).
   One-way arrows: the game's own marking log `ROADMARKS` (js/20_ground.js). Furniture: the game's placement registry `PLACED` vs the OSM nodes.
4. One overlay image per street (`docs/img/streets_verify/run<N>/<street>.jpg`): normal top-down render of the game (trees, furniture and cars hidden so the
   ground is visible), red = OSM centreline, yellow dashed = reference kerb lines (± reference width / 2), dots = measured kerb edges (green within tolerance,
   orange outside), rings = OSM crossings (cyan ok, red missing), squares = OSM furniture placed within 1 m (blue) / missing (red ×).

## Tolerances (MASTER_CHECKLIST A1/A4)
- CENTRE: 90th percentile of |game centre − OSM centreline| ≤ 0.5 m.
- WIDTH: median game width of every OSM way within 0.5 m of the reference width.
- KERB: raised kerb on both sides in ≥ 80 % of the sections (Levidou's first block is a flush shared surface by research, so it is exempt).
- CROSSING: marked crossing → zebra paint within 1.0 m of the OSM node; unmarked → no zebra: no paint within 1.5 m, or paint on < 5 % of the 1 m disc round the node (a lane/edge line passing by; from run 3).
- ONEWAY: arrows present and none against the OSM direction.  FURNITURE: every OSM furniture node of the street placed within 1.0 m.
- ONEWAY counts painted arrows and one-way plates (`sign_oneway`) from run 2 on.
- Sample size (from run 6): a way with fewer than 3 measured sections (10–20 m stubs between two junction zones, where the kerbs flare into the corner
  radii) is listed with its n but not judged for WIDTH; a street with fewer than 3 measured sections is not judged for CENTRE. Such rows are `info`.
- Sections beside a parallel carriageway of another way (dual carriageways, slip roads, squares) are skipped: from run 4 when its centreline is within the
  reference half-width + 3 m, from run 7 also when it is closer than the two half-widths + 0.5 m (the asphalt strips touch).

## Honesty about the references
- Centrelines, crossings and furniture: OpenStreetMap as of the kif.osm extract (2026-11-20). OSM itself is traced from aerial imagery (typically ±1–2 m);
  "exact" here means exact to OpenStreetMap. No Google Maps / Street View data is used anywhere (terms of use).
- Widths: OSM has **no** `width` tags in this area. The reference is the research file `gk3/data/streets.json` (carriagewayM per street/segment); the column says
  whether that research value is `photo` (measured/estimated from a photo) or `inferred` (typical value for the street class). An inferred reference is the best
  available, not a survey. Where the map build had to narrow a street to fit between the OSM building footprints, the note says "= map width": that is a conflict
  between the research width and the OSM buildings, not a rendering error.
