# buildings agent — PROGRESS (buildings / shopfronts / landmarks / roofs)
# OWNER-INSTANCE: workstream "buildings" is worked on by the agent labelled team:buildings.

Private copy: work/buildings/gk3. Shots: work/buildings/shots. Owned: gk3/js/30_buildings.js (+ 31_/32_ splits), docs/BUILDINGS_IMPL.md.

## Status log
- [start] read OWNER_BRIEF, ARCHITECTURE, tasks/buildings.md, sibling briefs; working copy created.

## OWNER UPDATE (from the project lead, newest demand — act on it now)
The owner now demands: "not only the shops I named — really EVERYTHING; every shop that exists in reality must be there; the map exactly like Google Maps with an identical metre-to-metre ratio; abnormal precision."
See docs/OWNER_BRIEF.md item 9. A new research bot (research-census) is building gk3/data/census.json: a complete directory of every business in the play area, geocoded to real addresses.
- buildings: build a real shopfront with its real name for EVERY POI, including those merged from census.json/Overture (MAP data from the data agent); 100 % coverage is the goal that tools/verify_placement.js must show. Strict 1:1 scale: doors 2.1 m, floor heights from data or ~3.0-3.3 m, nothing rescaled.

## [resume 2026-11-21 00:50] state + design decisions
- Found: baseline shots only (work/buildings/shots/base_*), no code changes. Work copy re-synced from main (syncwork).
- Research data NOT published yet (gk3/data empty, no MAP_DATA.md, no ORDERS.md) -> build from MAP.buildings[].shops now, feature-detect later data.
- DESIGN (v2 buildings module):
  * own LOD cells (BCELL=48 m): far GB (flat painted bays) + near GB (real 3D facade) + near cut GB + label GB; LOD swap by camera distance;
    hooks: buildBuildings() wraps finalize() and updateChunkVis() at boot (no shared-file edit).
  * Shop sign text: own single-channel LABEL atlas (4096 x N canvas, alpha = glyph, vertex colour = ink) -> crisp, ~1000 signs; legacy sign atlas API kept for other modules.
  * Shopfronts: recessed diorama box behind glazing (category picture sheets, 4 per layer), fascia + label, awning, door, plinth.
  * Files: js/30_buildings.js (core+facades+roofs+signs), js/31_shopfronts.js, js/32_landmarks.js (index.html script list edited in MAIN when integrating).
- NEXT: write v2, shots, integrate ASAP (milestone 1), then iterate: landmarks, specials, night, data hookups.

## [resume 2 2026-11-21] data now present in main: gk3/data/shops.json (388 OSM shops w/ specs, 1 'building'), gk3/data/census.json (1359, build tiers A/B, streetLevel). No ORDERS.md, no MAP_DATA.md, no verify_placement.js yet.
- PLAN M1: rewrite js/30_buildings.js (shell, allocation of ALL shops to facades, LOD cells, label atlas R8 4096², legacy sign API kept) + js/31_shopfronts.js (interior picture tiles via defTile, shopfront near-detail, specials). Boot edit in MAIN 90_main.js: `if(typeof bldLoad==='function')await bldLoad();` before buildBuildings(); index.html: add 31_shopfronts.js.
- [M1 code written] 30_buildings.js v2 + 31_shopfronts.js in work copy; work copy synced from main (main now has 84_ambience, 85_hud, 86_map, 87_missions, 88_menu…); re-applied index.html (31 script tag after 30) + 90_main.js line ~111 bldLoad edit in COPY only (MAIN still to do at integration). First shot run v1 started.
- [v1/v2 shots OK, no errors] boots; arch Mythos, setback+balustrade, terraces, interiors, AB/KFC fascia render. Fixed: labels were back-facing (labQuad u=(nz,-nx)); atlas filled up -> shelf packer + smaller rows (44 names, 30 plates); sign colours now linear (hexL).
- Consumes MAP.pois (data agent v3 map: b,e,t,w per POI, bay shop/plate/directory/building) via allocateFromPois(); own allocation is fallback. Registers placed('poi',..,poi.id), placed('building'), placed('addr') (house-number plates from MAP.addr), placed('entrance').
- Night roller shutters (cell.shutM, visible 21:30-08:30). Building specs: shops.json building{} -> specToOvr (floors,height,eaves,colour,roof hip/colour,stone/wood/brick + punched windows, balcony type, setback, quoins).
- scripts: work/buildings/scripts/bshot.js (stats + near tris). NEXT: v3 check -> integrate into MAIN (copy 30,31 via integrate.sh; Edit MAIN index.html + 90_main.js bldLoad line).
- [M1 INTEGRATED 09:11] 30_buildings.js + 31_shopfronts.js in MAIN; index.html 31 tag + 90_main.js bldLoad edit done in MAIN. Copy has small window-relief addition (sills/shutter boxes/cornices) not yet integrated.
## [resume 3 ~09:50] new: gk3/data/buildings_spec.json (research-arch, 948 bldgs keyed by OSM id MAP.buildings[i][11].id, _styles); ORDERS: architecture #1, start junction then outward (OWNER_BRIEF 12); LM bots own landmark buildings (89_*), b425=RalphLauren, b426=Starbucks, b305 Mela/KFC, AB=b30, PAUL=b434. NEXT: consume buildings_spec.json.
- [M2 code ~10:20] NEW js/32_facades.js (parametric facade generators per buildings_spec style class: archProfile/archHeights/bayLayout/openingN/railP/awningN/perimRoof/pergolaN/groundResP/buildShellP/archApplyAll; own tiles gkWin gkLouv gkAlu gkFab).
  30_buildings.js hooks: bldLoad fetches data/buildings_spec.json; cells have far GB/farM (shown beyond bldNearD, hidden when near meshes show); applyBuildingSpecs calls archApplyAll(); buildBuildings dispatches archHeights/buildShellP when B.P.
  Copy index.html has 32_facades.js tag (MAIN still needs it at integration). LM bots own: junction 8 bldgs (lm-junction), b425/b426, b305/b290? (lm-kfc), ISA b752.
  test script: scripts/bshot2.js (views by cls/bld). views4.json.
- [~13:20] lazy near facades (FAC: 32 m cells built on demand; scripts/lazy_patch.py applied to 32_facades.js). v4 run failed: no browser slot (40 min). Process cut off.
## [resume 4 17:50] synced copy from main (20 files), re-added 32 tag in copy index.html. Running v4 test, then integrate M2 (30,31,32 + MAIN index.html 32 tag).
- [18:30] dbg2: copy boots fine (ready 62 s, 0 errors, 1.47 M scene tris total / 200 calls at title view). v4 failure was page.click timeout under machine load -> bshot2 now clicks via evaluate.
- Test snapshots: scripts/snap.sh <name> -> work/buildings/snap/<name> (js+index copied, rest symlinked) so I can keep editing while a run waits for a slot.
- [18:50] layoutEdges rewritten: POI bays keep their real centre+width, overlaps split at the middle, BLD.moved logs deviations (bshot2 prints moved count). partTiled(): partly_tiled_roof -> small tiled penthouse (roofPartColour). Both untested (v4 queued on snap/v4 which has the layout change but NOT partTiled).
## [resume 5 22:50] v5 run (19:15, snap/v5 = current copy) OK: 0 errors, moved 0, unplaced 0, 938 bldgs specced. M2 still NOT in main. Now: syncwork -> re-add 32 tag -> quick test -> integrate M2.
- [23:10] copy synced (29 files) + 32 tag re-added in copy. Small edits: more lit windows at night (34%+10% dim) with lit windows' roller shutters mostly up; census rebrand rule (p.formerName -> current name wins over shops.json sign). v6 cancelled (queue), v7 run queued = snap/v7 with views7.json (central streets lev/kyr/kol/arg/kif + photo bldgs b391 b477 b471 b167 b8 b3 b50 b68 + night). After v7 OK -> integrate M2.
- [23:40] (copy, untested) PHOTO_FX in 32_facades.js: per-building photo extras driven by buildings_spec features/parts: porchGable (Perrakis b471: chalet porch, fretwork, gable+bargeboards, SkourasMed board, 14-step flaring marble stair + collision), turretsFx (Kokkotas b167 parts.turrets: octagonal turrets + spires), halfTimberFx (half_timbered features), Kotsovolos red box sign (b391; NO 3D K logo: no-logo rule). Far/near lit-window hash unified. Next: v8 test of these after v7.
## [resume 6 2026-11-24 13:15] v7 never ran (log empty). Main unchanged since 11-21 except index.html + 89c. Synced copy, re-added 32 tag, snap/v8 = current copy (incl. PHOTO_FX). v8 run (views7.json) started -> if 0 errors: INTEGRATE M2 (30,31,32 + MAIN index.html 32 tag).
- [13:40] v8: boot OK in snap/v8 (loaded 325 s under load), 0 page errors, 927 bldgs (LM took more), unplaced 0; first screenshot timed out (30 s harness limit under load).
  Added try/catch guards (archHeights / shell / photo-fx pre -> console.error). **M2 INTEGRATED 13:40**: 30,31,32 in MAIN + MAIN index.html 32 tag (copy identical).
  bshot2 now uses its own page.screenshot with 180 s timeout. NEXT: v9 run on copy (= main) to verify visuals incl. PHOTO_FX; ORDERS_DONE entry.
- [14:15] ORDERS_DONE entry written. v9 killed (queue). M3 in COPY (untested): PHOTO_FX nbgFx (NBG b3: white piers + glazed bays, fins, PV rows, glass pyramid, GR/EU flags),
  ogeeGableFx (Goulandris b8: ogee gable + attic window + finial, red brackets/bargeboards, pilaster strips), cornerGlassPre (Kol 11 b482 glazed round corner fl 1-2),
  muralPre/muralFx (b303 side-wall mural). bayLayout: P.vglaze / P.blankSide. scripts/run.sh <name> <views> = snapshot+run+retry on no-slot. v10 started (views10.json).
## [resume 7 2026-12-04 22:00] machine rebooted; OWNER items 18/19 + MASTER_CHECKLIST (my lines: B2, A3 "every MAP.pois bay drawn / every business has a sign"). 11 new lm bots (station, platanos, church, drosinis, agora, kolokotroni, levidou, kyriazi, cinemas, goulandris, kefalari) will take central buildings via LM.register.
- main 30/31 == copy; 32 differs only by M3 (nbgFx, ogeeGableFx, cornerGlass, mural). Synced copy (18 files). v11 run (views11.json) started on snap/v11 -> if OK integrate 32.
