# lm-junction progress
## Done
- (step 0) read briefs; work copy exists at work/lm-junction/gk3
## Next
- research: shops.json/buildings_spec for b30 (AB), PAUL (Levidou 4), Mythos; map buildings around junction
- (step 1, 09:30) research done: no open-licence photos of AB/PAUL/corners exist on Commons (geosearch 150 m + text search); Mythos has 2 exterior REFONLY photos (shops/mythos_01,02).
  Junction = Kassaveti x Levidou x Agiou Dimitriou at (93.9,61.1). Buildings I own (OSM ids): AB b30 w668312663, NW corner b293 w1075949834, Mythos b294 w1075949835,
  b292 w1075949833 (Kostarelos), b295 w1075949836 (Kassaveti 9), PAUL b434 w1076768357, NE corner b435 w1076768358, SE corner Pyrgos b388 w1076626153.
  NOTE: buildings_spec "setb" = distance to street, NOT upper-floor setback.
- design: generic per-floor outline system (per-edge wall offset w / balcony offset r, line intersections) + custom GF renderers (mythos arch, paul, ab, generic shop)
  own tiles via defTile (jGlass,jShop,jSuper,jBakery,jGrill,jBrand,jSign0-4,jBalus,jRail,jFabric)
- (step 2, 13:10 resumed) synced work copy from main. Full model in work 89a (393 lines) boots: all 8 buildings built, 16.7k tris, 48 ms, no errors (diag.js).
  Switched shop list to b[11].shops (complete), shops.json via BDATA fallback, buildings_spec fetch. h.play() click times out under load -> runner uses evaluate click.
  NEXT: screenshots (tools/lm/junction/run.js + v1.json), fix visuals, INTEGRATE ASAP.
- (step 3, found on resume 17:50) main ALREADY has 89a integrated (13:21, 400 lines). Work copy adds plates() (brass office name plates) + darker AB awning, not yet integrated.
- (step 4, 18:20) ortho overlay docs/research/img/lm/junction/ortho_junction_REFONLY.jpg (tools/arch/ortho.py overlay 35 10 160 120). From ortho+spec: Pyrgos b388 = tiled hip roof round glazed atrium + domed round corner tower (done: atriumRoof(), tower()); b293 hip tiled roof (done); b292 flat (done); b295 tiled pent strip on front (tileEave, done), 3 storeys + copper GF per mythos_01 note (keepLv).
  NEXT: screenshot run b (queued for browser slot), fix, integrate.
- (step 5, 18:55) added category interior tiles jCafe/jFashion/jTech (CAT_TILE by shop kind), Mythos 2nd room on b293 edge 0 (mythos2(); UÉ moved right of it, matches mythos_01).
  junction.md updated (ortho section, table). Browser queue is ~20-40 min per run; run c (tools/lm/junction/v4.json) queued at 18:43. After it: fix, integrate (integrate.sh lm-junction js/89a_lm_junction.js), ORDERS_DONE entry.
- (step 6, 22:55 resumed) run c (19:13) OK: 8 buildings, 17.1k tris, no errors. INTEGRATED work 89a (plates, CAT tiles, mythos2, atrium/tower roofs) into main 22:55.
  NEXT: check ORDERS MUST-DO "draw every MAP.pois shop bay on my buildings" with tools/data/compare_runtime.py; coordinate w/ lm-kassaveti; ORDERS_DONE entry.
- (step 7, 23:10) work: regShop() registers every drawn shop (patches MAP.pois fx/fz/nx/nz/w/door + lm, pushes BLD.shops, JN.shops) in genericShop/mythos/PAUL/AB;
  b292 edge 6 = Nidodileda (was missing: front [1,6], no balconies on 6). Run d queued (tools/lm/junction/run2.js d v5.json work/lm-junction/dump_d.json).
  After run d: python3 tools/data/compare_runtime.py gk3/kifisia_map.json work/lm-junction/dump_d.json -> 0 missing on my b's; integrate; ORDERS_DONE.
- (step 8, Nov24 13:13 resumed after reboot) main unchanged since Nov21; run d started on work copy (regShop + Nidodileda not yet in main).
- (step 8b 13:50) run d OK (0 errors, 22/23 bays drawn, all <=0.06 m except AB 6.2 m, UÉ 3.35 m (photo), Manolea missing (26-char truncated name)). Fixed in work: nmatch() prefix match, Mythos registered over whole edge, AB on its map bay + filmUnit() corner remainder. Run e (v6.json) next, then integrate.
- (14:20) run e #1 died in browser queue (timeout 2400 too short; queue ~40 min). Rerun e started 14:20 with timeout 7000. junction.md got 'Shop bays' section. NEXT: check d/e shots ab/abW/abN/myth, compare_runtime on dump_e, integrate, ORDERS_DONE entry.
- (step 9, Dec 4 22:10 resumed) Owner items 18/19 + MASTER_CHECKLIST: my lines = B1 (match_<n>.jpg ref|game for every ref photo: mythos_01/02/04), A3 (0 missing bays), C1 (junction viewpoint).
  run e never ran. Synced work copy from main (syncwork, owned js/89a + tex/lm/junction). New tool tools/lm/junction/run3.js (per-view size/fov/hud:false/tod).
  Run f queued 22:10 (v7.json: m01n/m01d/m02n/m04n match views 900x900 + spawn/ab/abN/paulC/se/ne/air/phone) -> dump_f.json, run_f.log.
  NEXT: on run f OK -> compare_runtime, integrate (work 89a has regShop/Nidodileda/nmatch/filmUnit, main still Nov21), make match_1..3.jpg, then visual fixes.
- (step 10, 22:35) run f OK (0 errors, 8 buildings, 17.3k tris); compare_runtime: 0 missing on my buildings (only UÉ 3.35 m deliberate, PAUL 0.34). INTEGRATED into main 22:35 (regShop/Nidodileda/nmatch/filmUnit).
  Camera solve of mythos_01 (heater 2.25 m + enclosure + bollards): facade scale 70 px/m, cam 8.7 m out, h 1.49, f=610 px (hfov 73), principal row 581.
  => Mythos front is ~5.45 m tall (row has ~5.5 m GF), arch 3.0 m span at s 2.85-5.85, two awnings (2.95-6.85, 6.85-10.1), balustrade only over the 2nd room, enclosures 2.97-5.35 / 6.55-9.85.
  Draft v3 in work/lm-junction/draft/89a_lm_junction.js (+ mythos_block.js): new Mythos front/hall diorama/2nd room/terrace, b293 edge split (notch), gy from pavement, mezzanine bands, parapet rail. NOT yet tested.
  NEXT: copy draft into work gk3, run g (v8.json: fixed m01 cam + hide minimap canvas + warm-up), fix, integrate, match images.
- (step 11, Dec 5 02:25 resumed) run g (22:32, draft v3 in work) had run OK: 0 warn, 8 buildings, 19.7k tris, 44 ms; shots g_m01n/m01d/m02n/m04n/kassW/ab/paulC (spawn/se/air/phone missing: run cut).
  INTEGRATED v3 into main 02:25 (md5 61093cd6). NEXT: match_1..3.jpg (B1), fixes from m02 compare: arch proportions + left steel window + white painted-brick pillar + pale vault + pale floor inside; ORDERS_DONE entry.
- (02:50) patched work: jWBrick white piers, cream vault+pendants, muted floor, tan ring, jTerra terrace paving, right awning 0.35 lower. run h queued (v9.json, near-clip m01, m04 cam, roofs view) -> run_h.log/dump_h.json
- (03:05) run h OK (0 err, 20.0k tris): cream vault/pendants/white piers/terracotta visible; m04 cam now frames the sign like mythos_04. Found: b293 hip roof on min-area rect
  overhung Mythos (white eave floating in m01 sky) -> replaced hipRoofP with exact lower-envelope hip roof on the convex hull (offline test: faces tile eave polygon).
  Pyrgos corner glazing (gf hook edges 2..7) is called (vm test tmp/t_vm.js) but h_se still shows a plain drum -> run i has pyrC close view to find what covers it.
  jRing lighter/less contrast, jTerra no normal map, terrace paving to d 3.7. Run i queued (v10.json). junction.md Mythos section rewritten (v3 values).
- (03:35) run i OK (0 err, 24.8k tris, hipEnv roof OK in nwHigh, Pyrgos corner glazing visible in se/pyrC, garlands). INTEGRATED into main 03:35. match_1..3.jpg made (from run h). NEXT: warmer bead colour, regenerate match images from final run, ORDERS_DONE entry.
- (03:45) ring glow + floor checker toned down + warmer beads, INTEGRATED 03:45 (untested in work); run j ON MAIN queued (v11.json -> work/lm-junction/shots_main, run_j_main.log) = main boot check + final match shots.
- (04:05) run j ON MAIN OK (0 err, 8 built, 24.8k tris); match_1..3 regenerated from j. ORDERS_DONE entry + junction.md written. Then: sign capsule 16-seg ends, INTEGRATED; run k on main (m04n+spawn) = final boot check.
- (step 12, 04:15) run k ON MAIN OK (0 err, 8 built, 24.9k tris; smooth capsule sign). match_3 regenerated from k. Main == work (md5 c3acff22).
  DONE this session: v3 Mythos + materials pass, b293 exact hip roof, Pyrgos corner glazing, garlands, terrace paving, match_1..3, ORDERS_DONE, junction.md.
  NEXT (if resumed): match images exist only for Mythos (only open/ref photos); possible: lit-wall light pools, b295 lit glass front at s<1 (photo), PAUL/AB still inferred.
