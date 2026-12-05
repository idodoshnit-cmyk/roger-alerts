# OWNER-INSTANCE: this workstream ("data") is being worked on by the agent labelled "team:data" started by the project lead in a dedicated workflow.
# If you are ANY OTHER process started with id "data": STOP. Do not create or modify anything. Report: "handled by the dedicated team:data instance".
# (The owning instance keeps these three header lines at the top of this file and writes its progress below.)
# STATUS: COMPLETE and integrated — nothing left to do


## Log (team:data)
- [start] Read OWNER_BRIEF, ARCHITECTURE, tasks/data.md, build_map2.py, consumers of MAP in js/. Private copy created (work/data/gk3).
- Decisions: build_map3.py = build_map2 logic kept index-compatible (same roads/buildings order) + NEW keys only; per-road extras in parallel array; building extras appended as 12th element.
- NEXT: survey kif.osm tags -> write build_map3.py (POIs, facades/bays, furniture, road tags, building tags, width calibration) -> Overture -> Sephora -> check_map.py -> verify_placement.js -> MAP_DATA.md -> render -> integrate.

## OWNER UPDATE (from the project lead, newest demand — act on it now)
The owner now demands: "not only the shops I named — really EVERYTHING; every shop that exists in reality must be there; the map exactly like Google Maps with an identical metre-to-metre ratio; abnormal precision."
See docs/OWNER_BRIEF.md item 9. A new research bot (research-census) is building gk3/data/census.json: a complete directory of every business in the play area, geocoded to real addresses.
- data: merge gk3/data/census.json (when present) into the map POIs with source:"census", posMethod and posErrM kept; every census entry must get a facade bay (none dropped). Add a scale audit to check_map.py: geodesic distance vs game distance for 20 point pairs, max relative error ≤ 0.1 %; the world is strictly 1 unit = 1 metre; building footprints and street geometry must follow the survey exactly (no smoothing that moves a corner by more than 0.3 m).
- [resume 2, Nov 21 00:50] Re-read docs. No ORDERS.md yet, no census.json yet, gk3/data has only shops.json. Overture places already downloaded (tools/data/src/overture_places_2026-11-18.geojson, 1328 in bbox, 604 in focus; has Sephora "Levidou 8" at x=129.4 z=-3.5, Starbucks/KFC/Paul/Mythos/AB too).
  Scale check: KX=87716 vs geodesic 87745.7 m/deg (0.034 % short E-W), KZ exact -> within 0.1 %, constants kept (documented).
  DESIGN (build_map3.py): same roads/buildings order as v2. New keys: pois[] (objects, every POI with facade bay), roadx[] (parallel to roads), buildings[i][11] extras dict, carriage (asphalt polygons), fillets, addr, barriers, tree_rows, restrictions, junctions, driveways, seats, extra props kinds, special[k].interior/e/t/w, key.junction/sephora, meta.
  buildings[].shops = ALL shop bays [edge,t,name,bg,fg,kind,poiIndex,bayW].
- NEXT: write build_map3.py -> run -> check_map.py -> harness shot -> integrate v1 -> verify_placement.js -> MAP_DATA.md -> iterate.
- [resume 3, Nov 21 08:30] build_map3.py found complete (1517 lines, written by run 2 before cut-off). Fixed a sort bug (own[0] referenced during sort). Pipeline runs in 10 s: 1417 POIs (OSM 412 + Overture 470 + census 532 added/682 matched), 0 unplaced, 6 specials incl. sephora. Output 1889 KB.
- NEXT: check_map.py -> harness shot with new JSON in private copy -> integrate kifisia_map.json -> verify_placement.js -> MAP_DATA.md.
- [08:55] Census merge per contract (tiers A/B built, C not built, X/closed dropped; streetLevel=false -> plate). legacy buildings[i][8] capped at 165 (v2 renderer sign atlas = 224 slots, crashed otherwise); full list in buildings[i][11].shops + MAP.pois.
  Shared-file fix in MAIN 90_main.js (lines 70/76): cdirty only for car types with instances (crash when a type had 0 cars -> black screen). Mirrored in my copy + base.md5.
  Shots v1_* OK, no errors. INTEGRATED kifisia_map.json v3 (1048 POIs, 701 shop bays, 6 specials incl sephora, key.junction) into main.
- NEXT: harness on main; check_map.py; verify_placement.js; MAP_DATA.md; ORDERS_DONE; then improvements (top-down low-altitude shots, width check).
- [09:10] tools/data/check_map.py written (HARD: facades, bay overlap, furniture/synthetic in buildings/carriageway, buildings in carriageway, specials, scale audit 20 pairs geodesic, survey Hausdorff <=0.3 m; INFO spot check 15 POIs). Fixed: carriageway cut back to facades; bay overlap post-pass; building coords snapped to dm before bay layout. check_map PASS (scale max err 0.036 %, worst building 0.29 m, road 0.07 m, spot check max 0.19 m). INTEGRATED.
- NEXT: verify_placement.js; MAP_DATA.md; ORDERS_DONE; low-altitude top-down review shots.
- [09:45] tools/verify_placement.js written + run on main: 5290 focus features, 67.4 % placed (streets agent registers props; shops/buildings/cars not registered yet -> 0 %). Report work/data/tmp/verify_main.log.
  Pipeline: house-number parity side inference (20 way/parity pairs from OSM) -> Sephora now on EAST side of Levidou (b432, matches SHOPS.md), key.sephora = pavement at its door (key.sephora_src = raw).
  Starbucks override per SHOPS.md: courtyard pavilion b426 (w1076768349), door ESE at (158.2,66.5); key.starbucks = door. Specials keep researched widths (Mythos 6.5, PAUL 9.5, KFC 7.4 (edge), Sephora 8, AB 18). check PASS. INTEGRATED.
- NEXT: MAP_DATA.md, ORDERS_DONE, review shots (low top-down) of Levidou/Sephora/Starbucks.
- [10:30] ORDERS.md appeared: done for data -> buildings[i][11].tags (all OSM tags), shops.json linking (pois[].sj/sjName, 382 linked, 22 pinned to researched building, Ralph Lauren -> b425). MAP_DATA.md written; CREDITS + ORDERS_DONE appended. check PASS. INTEGRATED. Shots v2_* reviewed (Sephora on east side with homeless man, Starbucks pavilion, top junction clean).
- [10:45] Final: main harness main2_* no errors; check_map PASS on main. Known gaps: 35 POIs on 'directory' (no free frontage), legacy b[8] capped at 165 until buildings v2 reads b[11].shops, KX kept at 87716 (0.034 % E-W), verify_placement shows 0 % for shops/buildings/cars until those modules call placed().

- [resume 4, Nov 21 13:xx] New ORDER (item 16): SHOP PLACEMENT AUDIT -> docs/research/PLACEMENT_AUDIT.md + overlay image + pipeline fix (OSM wins, overture/census only if address verified & no OSM collision, brand dedupe 60 m, closed dropped, side/building correct). STATUS line removed while working.
- [13:55] build_map3.py PLACEMENT AUDIT rules implemented (backup work/data/build_map3.before_audit.py): Overture-only never built; census-only built only with verified address
  (exact surveyed number / bracketed interpolation <=12 / tier-A two-source listing on its street with clear side) AT the address, only in frontage free of OSM bays, else building directory;
  OSM: containing building only, else <=12/25 m without crossing a main road, courtyard edges allowed (+3), never moved for capacity (overflow -> directory same building);
  same-name within 60 m merged; snorm() fixes 'Κηφισίας' vanishing (STOP word bug that broke all Kifisias address matching); parity re-learnt after census (58 pairs) -> Sephora east side b432.
  Map-level audit (tools/data/placement_audit.py): OSM shop -> game bay >4 m: 80 before -> 14 after; signs 691 -> 422 (Overture 285 -> 0). check_map PASS. NOT yet integrated.
- NEXT: runtime dump (tools/data/dump_signs.js) on my copy, shots, integrate, write PLACEMENT_AUDIT.md sections B/C.
- [14:20] INTEGRATED kifisia_map.json v3.1 (placement rules) into main: 397 shop bays (OSM 262 + census verified 132 + 3 address specials), 0 Overture-only; Sephora east side b432.
  Courtyard edges only when open + reachable (courtyard_ok). Audits: mine (bay-segment metric) OSM >4 m 54 -> 24; research-census 09_placement_audit (copy in work/data/cxtools, outputs in work/data/audit/cx) osmOver4 86 (old main) -> 59, DUPLICATE 0, WRONG_SIDE 1.
  Runtime dump (dump_signs.js on my copy) queued for a browser slot (queue very long).
- NEXT: when dump arrives -> compare runtime vs map (renderer moves?), shots of Levidou/Kassaveti/Kolokotroni; write PLACEMENT_AUDIT.md sections B/C; MAP_DATA.md update; ORDERS_DONE.
- [14:50] INTEGRATED map v3.1b: + buildings[i][11].ua (Copernicus Urban Atlas Building Height 2012 class, 880/948 buildings; public EEA ImageServer getSamples, no login; tools/data/ua_heights.py; CREDITS appended)
  + HSBC -> CrediaBank (census rebrand, formerName kept) + meta.audit.overtureUnbuilt/censusUnbuilt with x,z. Per-shop verification table (ORDER 13:05): tools/data/shop_table.py -> docs/research/PLACEMENT_AUDIT_DATA.md section D (1020 rows); assemble with tools/data/assemble_audit_doc.py.
- NEXT: runtime dump still queued; then shots; ORDERS_DONE entry.
- [15:05] INTEGRATED: OSM `branch` kept (Intimissimi Uomo is a separate shop, no longer merged as a duplicate). Docs regenerated (assemble_audit_doc.py). ORDERS_DONE entry written (14:50).
  Runtime dump+shots job (tools/data/dump_and_shoot.js -> work/data/audit/signs_after.json, shots work/data/shots/pa_*) queued for a browser slot.
- [resume 5, 17:50 UTC] previous dump_and_shoot job never produced output (process cut off). Main map == my copy (v3.1b). No new orders for data in ORDERS.md. Re-launched dump_and_shoot on MAIN -> work/data/audit/signs_runtime.json + shots work/data/shots/pa_* (waiting for a browser slot).
- NEXT: compare runtime signs vs map bays (renderer moves?), review shots, add section to PLACEMENT_AUDIT.md, ORDERS_DONE, STATUS line.
- [18:03 UTC] INTEGRATED map v3.2 (build_map3.py, backup work/data/build_map3.before_abld.py), answering research-census ORDERS_DONE 13:45 (a)-(d):
  * census tenant whose address = an OSM building's own addr (99 keys, ranges expanded, building within 20 m of the address) -> that building only, facades on its street only, else its directory board (Kolokotroni 1 listings -> b33 Phoenix, not b931; Kifisias 232 -> b262).
  * bay growth never moves a bay centre away from its surveyed/address point; directory names share one board per 6 m cluster (no longer push surveyed plates).
  * geocode ignores anchors beyond a street end > 20 m (AB "Levidou 2" tag on Kyriazi corrupted Levidou 2).
  * V4 fallback: census AddrModel (tools/census/addr.py, feature-detected) exact-number geocode err<=18 m and listing within 35 m -> built (2 entries, e.g. Imaginarium Levidou 2).
  research-census audit main(before) -> v3.2: WRONG_BUILDING 43 -> 14, WRONG_STREET 0 -> 0, missing 22 -> 15, osmOver4 60 -> 48, OSM median 0.9 -> 0.5 m, p90 6.4 -> 5.7, DUPLICATE 0 -> 1 (two OSM-surveyed Alpha Bank branches 72 m apart, kept). check_map PASS.
- NEXT: runtime dump job (queued, boots MAIN so it measures v3.2), compare_runtime.py, shots, docs update (MAP_DATA, PLACEMENT_AUDIT_DATA), ORDERS_DONE.
- [18:10] docs: PLACEMENT_AUDIT_DATA.md §C2 + tables/images regenerated (assemble_audit_doc.py now uses A2_map = v3.2), MAP_DATA.md v3.2 notes, ORDERS_DONE entry 18:05 written.
  First runtime dump attempt failed (page.click timeout under machine load) -> dump_and_shoot.js now clicks via evaluate with long timeouts; re-launched (log work/data/audit/dump_runtime.log).
- NEXT: compare_runtime.py on signs_runtime.json, review pa_* shots, append runtime result to PLACEMENT_AUDIT_DATA §C2 + ORDERS_DONE, then STATUS line.

- [18:20] Runtime dump OK on MAIN v3.2: 369/398 bays drawn by 30_buildings.js, all exact (0 moved/resized, 0 errors); 29 on landmark-owned buildings (23 ordinary shops not drawn unless lm-* read MAP.pois) -> reported in ORDERS_DONE + PLACEMENT_AUDIT_DATA §C2. Shots pa_* reviewed. DONE.

- [resume 6, Dec 4 22:00 UTC] NEW ROUND (OWNER_BRIEF 18/19, MASTER_CHECKLIST). STATUS line removed while working. My lines: A3 (Travel Plan/Fondazione/Kessaris restored, every verified business has a sign, 0 wrong-building w/o reason, all MAP.pois bays drawn), A5 (every hairdresser/barber on its verified address), A2 data side (scale audit table + terrain vs DEM <= 0.5 m).
- NEXT: inspect census/unbuilt list + barbers -> build_map3 fixes -> check_map -> integrate -> runtime dump (bays drawn) -> scale/terrain audit -> docs.
- [22:45] build_map3.py r6 (backup work/data/build_map3.before_r6.py): A3 "every real business has a sign": census entries CONFIRMED = tier A, or tier B with >= 2 independent providers
  (fsq / vrisko / overture-meta / overture-microsoft …; same-phone same-street listings pooled only if the entry itself is on vrisko) are never dropped: estimated position
  (research-census address model, else listing) -> shop/plate/building or directory board; reason in POI field 'est'; 'confirmed':1. No-facade fallback = nearest building directory.
  Travel Plan already plate b259; Kessaris + Bubble Tale -> b305 directory; Fondazione -> b357 directory; ELTA Levidou 3a -> b292; barber Nikitopoulos (Miltiadou 10, vrisko+FSQ 'Nikolas Mens Hairsalon' same phone) -> b14.
  Dedupe: OSM short name == first word of listing (UÉ = 'UÈ! Pizza Bar', Koi = 'Koi Sushi Bar'). 0 tier-A unbuilt; census unbuilt 211 -> ~151 (all tier B single-provider). POIs 687 -> 740. Existing POIs unchanged (4 widths/centres < 0.4 m). check PASS.
  Terrain vs EU-DEM nodes (focus, 659 nodes): max 0.38 m, rms 0.09 -> A2 terrain PASS (offline). Runtime audit job tools/data/runtime_audit.js queued on my copy (work/data/audit/ra_copy_r6.*).
- NEXT: runtime audit result -> integrate map -> compare_runtime --all on main -> scale audit doc (A2) -> barber table (A5) -> PLACEMENT docs -> ORDERS_DONE.
- [resume 7, Dec 5 08:05 UTC] r6 map (Dec 4 22:22) is in my copy only — NOT yet in main (main = v3.2). Runtime audit of r6 copy done (audit/rt_copy_r6.md: 0 errors, 406/424 shop signs, 620/693 bays drawn).
  New commander ORDER 08:05 to data (FIRST): (1) per-segment carriageway widths from streets.json (Kifisias north 9.5, Kolokotroni_2 5.0, Levidou_3 4.5, Kyriazi 4.0, Kyprou 4.5,
  Drosini w389226509 4.0) + Kassaveti east sidewalks 3.0 + w742577734 in focus; (2) MAP.special.starbucks -> b427 (w1076768350), door [166.61,40.27], interior = b427 front range;
  (3) recycling n4721275664 moved 6.3 m (it is 5.9 m INSIDE b30 AB footprint -> must move; give reason in meta).
- NEXT: implement (1)-(3) in build_map3.py -> build -> check_map + street_widths -> integrate -> runtime audit on main -> streets verify run.
- [08:40] build_map3.py r7 (backup work/data/build_map3.before_r7.py) DONE in my copy, check_map PASS:
  (1) SEGW: streets.json segment carriagewayM per OSM way wins (then tag, street research, class); researched ways keep their own width (no street 25th pct),
      footway min 0.3 m at the building line, single corners may reach 0.6 m into the strip (asphalt cut back there); residential segments use researched
      sidewalk widths (Kassaveti east 3.0/3.0 -> property-line walls at 3 m); segment ways forced infocus (w742577734). Map kerb-to-kerb (street_widths.py):
      Kifisias north 9.5, Kyriazi 4.0, Kyprou 4.5, Kolokotroni_2 5.0, Levidou_3 4.5, Drosini w389226509 3.8 (facades 4.6 m apart, 0.3 m footways), Kassaveti east 3.8.
  (2) Starbucks -> b427 w1076768350, bay centre 167.34,37.98, door 166.61,40.27, interior poly = front range 6.7 m (95 m2), key.starbucks = door.
  (3) recycling n4721275664: 5.9 m INSIDE b30 (AB, OSM w668312663) -> must move; reason in MAP.meta.furnitureMoved (new key) + meta.widthSources (new key).
  Runtime audit (tools/data/runtime_audit.js on my copy, shots work/data/shots/r7/) queued -> work/data/audit/ra_copy_r7.{json,log}.
- NEXT: when audit shows 0 errors -> integrate kifisia_map.json -> ORDERS_DONE -> tell streets to re-run verify (or run it) -> A3/A5 docs.
- [08:20] docs prepared (not yet published to main docs except MAP_DATA.md r7 notes): work/data/audit/sectionC3.md (r6+r7 rules), sectionF.md regenerated (A5 barbers, verdict now
  explains address-street mismatches); assemble_audit_doc.py now appends C3 + F. street_widths.py judges per research segment (all segments within 0.05 m on my copy).
  scale_audit.py works offline (SCALE_AUDIT_test.md). Waiting for runtime audit ra_copy_r7 (boot slow under load).
- [08:14 machine clock] INTEGRATED map r7a into main (md5 d9dee74e) (r6 census + r7 widths/Starbucks b427/furnitureMoved). Runtime audit on copy: 0 errors, signs 463, plates 203, boot 178 s; shots work/data/shots/r7/*. NEXT: r7b (courtyard rule: surveyed shops onto open reachable non-street edges; OSM signs >6 m 109 -> 74) runtime test -> integrate; ORDERS_DONE; streets verify run on main.
- [08:25] ORDERS_DONE entry written (08:16). r7b built (work/data/tmp/map_r7b.json, now also my copy's map): courtyard rule (surveyed shop onto a non-street wall within 4 m
  facing open ground connected to a street); my metric OSM sign->survey >4 m 144->104; research-census 09 audit scores it worse (its truth = nearest STREET facade) — documented
  in work/data/audit/sectionC3.md rule 21. verify.js --core on main running (log work/data/audit/verify_main_r7.log); r7b runtime audit queued after it (ra_copy_r7b).
  A2: runtime people "2.41 m" was a measurement bug (mesh bbox of shader-skinned avatars) -> runtime_audit.js now uses avatar h x scale; SCALE_AUDIT.md (docs/research) written
  WITHOUT section 4 until the fixed runtime numbers arrive.
- NEXT: r7b runtime OK -> integrate r7b -> regenerate PLACEMENT_AUDIT_DATA (assemble_audit_doc.py) + SCALE_AUDIT with runtime -> ORDERS_DONE addendum.
- [08:27] INTEGRATED map r7b (md5 eeef582f): runtime on copy 0 errors, 669/697 bays drawn (28 missing all on landmark buildings), people stature fixed method (player 1.81, NPC median 1.77). verify run 8 on main: all WIDTH PASS (126 pass / 4 fail: Adrianou subway entrance=lm-station, Kassaveti recycle=inside AB building, Drosini CENTRE=runtime ground render (map carriage present), bench n11345878072 1.5 m=runtime (map exact)). NEXT: docs regen + ORDERS_DONE addendum.
- [08:33] r7c: WRONG_BUILDING review (24 flags) -> 7 WRONG_STREET are PLATE_CAP overflow boards moved to a non-address-street face (b33 e13, b478 e5); patched overflow to prefer address-street faces; building r7c to work/data/tmp/map_r7c.json. Others: reasons being written into sectionC3.
- [08:42] INTEGRATED map r7c (md5 d548b7a0): plate-cap overflow boards now prefer a face of the ADDRESS street, then a side wall right next to it facing open ground (b33 Kolokotroni 1: 4 names 63.7 m -> 15.8 m from their listing, Time of art 56.7 -> 41.7; b478 Kolokotroni 7: 3 names 18.6 -> 8.4 m). Only 10 POIs changed vs r7b; runtime on copy 0 errors, 669/697 bays drawn (same 28 landmark-owned missing), runtime plates at the new spots within 0.05 m. NEXT: WRONG_BUILDING reasons table in sectionC3 + regen PLACEMENT_AUDIT_DATA.
- [resume 8, 11:40 UTC] main = r7c (d548b7a0). My copy = r7d (built 08:44, never runtime-tested: process was cut off): public-institution buildings (museum/library/school/church) closed to census shop signs -> 2 ESTIMATED census POIs (Χτενομανια, Jar Bar) moved b7 Drosini museum -> b280 directory. Only change vs r7c. check_map PASS. syncwork pulled 89c/82_sky. Runtime audit r7d queued (work/data/audit/ra_copy_r7d.*, shots work/data/shots/r7d).
- NEXT: r7d runtime OK -> integrate; WRONG_BUILDING reasons table (sectionC3) -> regen PLACEMENT_AUDIT_DATA; ORDERS_DONE addendum r7b/c/d; re-check ORDERS.
- [~11:45] r7d runtime on copy: 0 errors (ra_copy_r7d.log) -> INTEGRATED r7d into main (md5 b7e9cfa3).
  r7e (backup work/data/build_map3.before_r7e.py): census second pass stays on the ADDRESS building (gaps >= 2.2 m there, else that building's directory board; research-census WRONG_BUILDING 23 -> 16);
  shops.json brand-substring link (>= 8 letters, < 40 m: 'Polo Ralph Lauren' census -> shops.json Ralph Lauren -> pinned b425 villa, single-tenant exclusion lets its own tenant in). check PASS. Runtime audit r7e queued.
- [~11:50] r7e runtime on copy: 0 errors, boot 60 s; 668/697 bays drawn (29 missing, ALL on landmark buildings: lm-kassaveti b14/b264/b286/b289/b291, lm-junction b292-b295/b388/b435, lm-kfc b305 (9), lm-isa b752). Shots r7e_* OK (RL villa sign). INTEGRATED r7e into main.
  Census audit r7e: WRONG_BUILDING 16 (r7c 24), all with written reasons -> work/data/audit/sectionC4.md (tools/data/wrong_building_table.py), 8 'missing' all explained. assemble_audit_doc.py appends C4.
- NEXT: regen PLACEMENT_AUDIT_DATA.md; ORDERS.md note to lm bots (undrawn POIs list); ORDERS_DONE entry; MAP_DATA r7d/e notes.
- [~11:56] r7f (backup work/data/build_map3.before_r7f.py) in my copy, check PASS, runtime audit queued (ra_copy_r7f.*): research-census CENSUS.md "tiers A+B = build set" + A3 "every real business has a sign":
  tier-B ONE-listing entries whose address is not on the surveyed numbering (were dropped) -> deferred 2nd census pass, deduplicated against every built business (distinctive-word subset rule, 300 m, Greek/Latin homoglyphs, Greeklish),
  generic names / kiosks / banks / public / church / hotel / transport excluded -> 112 NAMES on the directory board of the building at the estimated position (bay 'directory', POI field single:1 + est reason). No existing POI moved (5 boards regrouped <= 1.8 m).
  Also census plates/directories now obey the single-tenant/public building exclusion. Census audit r7f: WRONG_BUILDING 20 (4 new = estimated singles, reasons auto-written).
- [~12:00] ORDERS.md note appended (to lm-kfc/junction/kassaveti/isa: draw + placed('poi') every MAP.pois entry on their buildings; Kessaris + Bubble Tale missing from lm-kfc's hard-coded board).
  MAP_DATA.md updated (r6-r7f rules, POI fields est/confirmed/single). sectionC4 regenerated for r7f. Waiting for a browser slot (all 5 busy) for ra_copy_r7f.
- NEXT: r7f runtime 0 errors -> integrate r7f -> regen PLACEMENT_AUDIT_DATA (assemble_audit_doc.py) -> ORDERS_DONE entry -> STATUS.
- [~12:02] r7f runtime on copy: 0 errors, 771/809 bays drawn (38 missing, ALL on landmark buildings -> ORDERS.md note 12:00), label atlas 1980/4096 rows. INTEGRATED r7f into main. check PASS on main. PLACEMENT_AUDIT_DATA regenerated (C4, D, E r7e runtime, F).
- [~12:06] r7g (backup work/data/build_map3.before_r7g.py): courtyard rule distance 4.0 -> 5.0 m and the open-ground test point kept >= 1 m inside the edge (concave corners):
  Αίγλη stoa (Κολοκοτρώνη 8-10) White Angel 26 -> 9.8 m, M kids 25.8 -> 4.0, The Body Shop 22 -> 2.3, Ama lounge 15.7 -> 4.2, Blanc 20.5 -> 4.6 (now a shopfront), Coco Chanel 9.8 -> 3.5.
  tools/data/osm_excess.py (new): OSM signs excess over nearest wall > 4 m 21 -> 16, sign->point p90 8.8 -> 7.8. research-census metric (truth = street facade) worse as expected (osmOver4 74 -> 80; Fama WRONG_BUILDING b449 vs b443, point lies in the passage between them).
  check PASS; runtime audit r7g queued (ra_copy_r7g.*).
- [12:10 machine clock] NOTE: earlier entries of this resume were first stamped with guessed times (12:20-13:30); corrected to the machine clock (~). ORDERS.md note = 12:00, ORDERS_DONE entry = 12:02.
- [12:13] r7g runtime on copy (ra_copy_r7g.*): 0 errors, signs 481 / plates 291 / placedPoi 702; shots r7g_the_body_shop / ama_lounge / coco_chanel looked at (stoa signs on the stoa walls).
  INTEGRATED r7g into main (md5 33aeb984). PLACEMENT_AUDIT_DATA regenerated (C4 r7g census audit with reasons, E = r7g runtime, F barbers).
- [12:14] r7h: MAP.forecourts[] (37 polys, ~1680 m2, open ground in front of courtyard/arcade shopfronts; no garden trees there; only 2 garden trees changed, POIs/buildings identical to r7g).
  Plot work/data/audit/forecourts_r7h.png checked; check PASS; runtime on copy 0 errors (counts unchanged). Court still renders as grass (ground module does not read it yet).
- [12:20] INTEGRATED r7h into main (md5 ba33a73d). MAP_DATA.md: forecourts key + r7g COURT_D rule. ORDERS.md 12:17 -> streets: pave MAP.forecourts. ORDERS_DONE 12:22 addendum.
- [12:25] Checked: Travel Plan (plate b259) and Fondazione (directory b357) drawn + registered at runtime; Kessaris is in MAP.pois (directory b305) but listed by the runtime only
  under landmarkPois (lm-kfc's hard-coded board, file unchanged since 11-24) -> ORDERS.md 12:00 stands. lm-junction/kassaveti/isa unchanged since the order too. Done; status line added.
