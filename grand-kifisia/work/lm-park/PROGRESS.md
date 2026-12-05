# lm-park PROGRESS
## 2026-11-21 step 0
- done: read docs, extracted OSM features in park polygon -> tools/lm/park/extract.py, park_osm.json. OSM has only 1 tree (carob), 6 footways, fountain, gate, dovecote, cafe, bench.
- ref: ref/r05.jpg = aerial straight down centred at fountain (CC BY-SA 4.0, C messier), ref/r07.jpg = water tank.
- next: georeference aerial r05 -> world, trace walks/beds/trees; check current game render of park; build v1 in js/89f_lm_park.js; integrate.
## 12:45 step 1 (resumed)
- found: tools/lm/park/layout.py (aerial-traced layout: 44 beds, 128 trees, 194 shrub balls, 28 benches, 8 lamps, features) + full 89f_lm_park.js (ground, trees, benches, lamps, fountain, pavilion, small houses, tank, cafe). Embed with: python3 tools/lm/park/layout.py ROOT work/lm-park/gk3/js/89f_lm_park.js
- next: sync, boot test, shots, integrate v1.
## 13:20 step 2 — v1 INTEGRATED into main (js/89f_lm_park.js, layout embedded). Shots work/lm-park/shots/v1_*.png, no errors.
- fixed: limb() tile index vs rect crash (trees failed). tools/lm/park/shot.js now uses 240 s screenshot timeout.
- docs/research/lm/park.md written.
- next: (a) tree instancing per species (54 meshes -> ~20 calls), (b) gravel colour to beige #cdbb9a, (c) cafe terrace inside the fence (now on the outside/south), (d) tank dark green + inscription, (e) tree crowns less faceted, (f) match image ref|game, ORDERS_DONE note to streets.
## 13:45 step 3 (work copy, not yet integrated)
- trees now via shared 45_trees treeGeo()/lodPool() (buildTreesShared; own geometry only for fan palms / fallback), own per-species instancing.
- gravel tint 0.9,0.84,0.72; cafe flipped (terrace north, inside the wall which bends to z=1.4); tank darker matte green.
- tools/lm/park/match.py ROOT top.png out.jpg -> aerial|game side by side (top cam [-182,140,-10,-182,0,-12]).
- ORDERS_DONE entry written (13:20). main boot check running (main.log), v2 views in tools/lm/park/v2.json.
## 18:20 step 4 (resumed after cutoff; work copy, not integrated)
- synced others into copy; v2 shot run (step-3 alsos changes) launched -> run2.log, shots/v2_*.png.
- Kefalari grove written: kef_layout.py extended (OSM benches w/ yaw, baskets, feat: fountain1872/art/kiosk/chapel/recycling, base ring; species cedar/aleppo/plane/holmoak, 81 trees);
  JS section 10 buildKef() in 89f (embedded KEF_LAYOUT via: python3 tools/lm/park/kef_layout.py ROOT work/lm-park/gk3/js/89f_lm_park.js), LM id 'kefalari'.
  deep() now covers both parks (areas park+water, trees, footways, benches, lamps suppressed in K); MAP.seats benches in both parks filtered.
- next: check v2 shots, then kef shots (tools/lm/park/v3.json), integrate.
## 19:30 step 5 (work copy, still not integrated)
- v2 (alsos) + v3 (kefalari) runs: no errors. Kefalari renders (lawns, walks w/ stones, lamps, benches, agaves, statue, busts, 1872 fountain, chapel).
- fixes after v3: generic MAP.props.fountain inside Kefalari suppressed (octagon basin was showing); pond = own opaque-ish material, level above highest ground;
  bridge: collision gap + railings + LVL raised along deck (walkable); alsos fountain pedestal now chunk lathe (was invisible Mesh); tank uses metal texture (was pale).
  groundVar(): per-vertex colour noise for lawns + gravel in both parks.
- v4 run (tools/lm/park/v4.json -> run4.log) checks these; then INTEGRATE.
- harness note: some shots come out black intermittently (v2_overSW, v3_aTop) — re-shoot, not a code error.
- next after integrate: Platanos island (OSM way 648699659, extract -> tools/lm/park/plat_osm.json): only 529 m2; plane tree is 45_trees' (streets).
## step 6 — INTEGRATED v2 (alsos fixes + Kefalari grove + ground variation) into main js/89f_lm_park.js. v4 run: no errors.
- main boot check running: tools/lm/park/main2.json -> work/lm-park/main2.log, shots m2_*.png (views after a far camera jump need "wait":5000+ or chunks are not streamed yet).
- next: ORDERS_DONE entry; Platanos (ref r09 = Commons "Κηφισιά 4102.jpg" oblique aerial over Platanos, look before modelling).
## 22:55 step 7 (resumed) — Platanos research
- main == copy for 89f (v2 integrated, ORDERS_DONE written). synced others into copy.
- r09 camera (research-arch corr_r09.json, cam -55.5,57,28 yaw26 pitch-23) shows only the area NORTH of the island (bank plaza) -> island itself not in r09 (tools/lm/park/projr09.py).
- new photo: Commons File:Platanos.jpg (2013, Dimorsitanos, CC BY-SA 3.0) -> plat/dl/p4.jpg: island = lawn + low black iron railing behind yellow kerb, trees; across slip road: round terracotta raised planter, benches, 3-lantern cast-iron lamp, green bin, black bollards.
- p0 run (current game at Platanos) -> p0.log, shots/p0_*.png
- next: build section 11 buildPlatanos() in 89f (LM id 'platanos'), suppress generic grass/trees there.
## 2026-11-24 step 8 (resumed)
- WARNING learned: syncwork owned paths are RELATIVE TO gk3: `tools/syncwork.py lm-park js/89f_lm_park.js` (passing gk3/js/... overwrote my copy; section 11 restored from work/lm-park/plat_sec.js).
- section 11 buildPlatanos() re-inserted (work/lm-park/plat_sec2.js = current text): lawn body clipped north of the zebra cut (OSM footway 1410928863 crosses the S tip), tip paved,
  railing round the body, shrubs, flower bed round the 50_props fountain, synthetic garden trees kept only well inside the lawn. LM id 'platanos' registered at file end.
- p1 run (tools/lm/park/p1.json -> work/lm-park/p1.log, shots/p1_*.png) running.
## 2026-12-04 22:30 step 9 (resumed; new owner directive items 18/19, MASTER_CHECKLIST B1 = match_<n>.jpg per ref in docs/research/img/lm/park/)
- new lm bots: lm-platanos (89i, buildings round the square, LM id platanos_ring) and lm-kefalari (89r, buildings/hotels, kefalari_town): square/grove/trees/paving stay MINE.
- synced copy. tank rewritten after r07 (dark riveted plates, canvas inscription band ΚΗΦΙΣΙΑ/ΑΛΣΟΣ + Σ·Α, thick columns, ladder, ivy, no ring fence).
- placeEl wrapped: 50_props no longer draws a 2nd tank/dovecote/statue/busts/basin inside my parks (it did: v4_tank showed two tanks).
- v5 run (tools/lm/park/v5.json -> work/lm-park/run5.log, shots v5_*) running; then INTEGRATE (Platanos sec 11 + topiary + trunk bases + tank + placeEl), then match images.
