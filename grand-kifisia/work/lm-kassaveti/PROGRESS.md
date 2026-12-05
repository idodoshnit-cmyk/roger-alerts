# lm-kassaveti PROGRESS
## Scope (decided)
West Kassaveti block, Platanos -> spawn junction, both sides, excluding lm-junction buildings (b30 AB, b293, b294 Mythos, b295 Kassaveti 9, b388...).
Mine: north b291 (Kassaveti 1, neoclassical HSBC/CrediaBank, photo r11), b298 (K3 Wagamama/Magnifique), b297 (K5 Varsos neo 2-storey), b296 (K7 Holland&Barrett/Nova/Ancho);
south b14 (K4 MrPhone/Zenith/sweet spot), b289 (Bibi/Chantrokosmos/Triumph/L'Occitane), b288 (K6 Dust Cream...), b286 (Pischos/Vodafone/pharmacy), b264 (Leonidas, Drosini 11).
## Done
- read docs, map analysis (work/lm-kassaveti/lsb.py lists buildings along axis)
## Next
- research Varsos / Kassaveti photos; write js/89g_lm_kassaveti.js; shoot; integrate
## 2026-11-21 session 2
- Commons API rate-limited (429) -> no new photos; refs: ref/r11 (b291 neo corner), r16 (residential Kassaveti, not my block). Everything else inferred (say so in kassaveti.md).
- Decision: shop positions = PLACEMENT_AUDIT real x,z / OSM nodes; units hand-laid per edge (s0,s1); MAP.pois of my buildings patched at build so interior doors follow my geometry (Leonidas -> b264 north edge e3 per OSM node).
- Writing js/89g_lm_kassaveti.js (IIFE, own tiles kv*, junction-style polykatoikia builder + neo builder for b291/b297).
- DONE: js/89g_lm_kassaveti.js v2 written (9 buildings, 43 units, 38 POIs patched); node smoke test passes (work/lm-kassaveti/smoke.js: `node smoke.js work/lm-kassaveti/gk3`); docs/research/lm/kassaveti.md written.
- NEXT: browser run k1 (views1.json, run.js) -> look -> integrate (tools/integrate.sh lm-kassaveti js/89g_lm_kassaveti.js) -> main check -> iterate.
- Browser slots are scarce (runs wait 30+ min): always run node run.js in background with timeout 7200000.
## 2026-11-21 session 3 (after machine reboot)
- main gk3/js/89g_lm_kassaveti.js == work copy (integrated in session 2, base.md5 18:54); index.html has its tag. k1 browser run had failed (no slot) -> relaunched k1 against MAIN.
- k1 (main) -> "load timeout" (7 min harness limit; load avg 14). run.js now waits 30 min (waitReady(1800000)) and prints loadTxt on failure.
- work copy changes (NOT yet integrated): SyWear unit on b298 (Kassaveti 3, MAP.pois 461; Magnifique narrowed), b288 low grey-green metal hip roof (buildings_spec aerial roofDetail) via cfg.roof='hipSheet'. Synced others' files into copy (syncwork). k2 run (work copy, views2.json) launched.
- Web: Commons API still 429; lifo.gr / historiccafesroute.com not reachable (sandbox network) -> no new photos.
- FIX (copy, not integrated): Leonidas back on b264 Drosini face e1 s1.5-6.7 (OSM node n10098070077 = (-32.3,82.8) -> nearest face e1; north-tip placement was WRONG). e1 now curated: Leonidas, Xana, La Vie En Rose, Sfantos.
- NEW: regShop() pushes every unit into engine BLD.shops (via global-scope Function since my local const BLD shadows). smoke: 40/40 map bays drawn. kassaveti.md updated.
- k2 run (work copy) launched 22:59 BEFORE these Leonidas/regShop edits (it loads files at page load, so it may include them partially — re-check).
## 2026-11-24 session 4 (machine reboot, main unchanged since 11-21)
- k2 (first try) failed: page.click('#play') timeout -> run.js now clicks via DOM. k2 relaunched 13:23 (work copy). Load takes ~5 min under load 14.
- Photo hunt: Commons API still 429 for us; Openverse API works (sparingly). Kifisia panoramio set = suburban walks, Platanou-2.jpg = Platanos square other side (Bodyline), nothing of my block. Stop hunting.
- NEXT: look at k2 shots -> integrate work copy (SyWear, hipSheet, Leonidas fix, regShop) -> main check run -> improvements.
- 13:52 INTEGRATED work copy into main (SyWear, b288 hipSheet, Leonidas on Drosini face, regShop). syncwork pulled 32_facades.js etc.
- k2 died: no browser slot in 40 min (3 slots held 40+ min by mats/streets/ralphlauren). rr.sh = retrying wrapper. k3 (MAIN, views2) launched 14:04 -> run_k3.log, shots/k3_*.png
## 2026-12-04 session 5 (machine reboot; new ORDERS: MASTER_CHECKLIST B1/A3/C1)
- main == copy for 89g (md5 4bec97...). k3 never ran (reboot). k4 (MAIN, views2) launched 22:05 -> run_k4.log.
- No ownership overlap with new lm bots (OWNERSHIP.md lists my 9 ways).
- TODO this session: match_<n>.jpg side-by-sides in docs/research/img/lm/kassaveti/ (B1), compare_runtime 0 missing (A3), PBR/normal detail (C1).
- 22:30 FINDING (r11 crop + Ktimatologio ortho): b291 pediment is on e5 (SSW face to the junction, 15 m, full width), ridge parallel to e4 (Kifisias), hip at back;
  core = rect ps4,ps5,ps6,Q; rest of b291 (Kassaveti part) + NW sliver have FLAT roofs. Upper floor cream, GF pale yellow, grey stone pilasters, blue-grey frieze,
  salmon aprons under windows, iron balconies (e4: one balcony over windows 1-2; e5: windows 2,4). Photo cam pose fit (pose.py): [-68,1.6,40 -> -40.5,6.3,28.9] hfov 58.
- Backup of v2 file: work/lm-kassaveti/89g_v2_backup.js. Editing b291 (v3) now.
## 2026-12-05 session 6 (machine reboot 02:15; load low)
- work copy 89g = v3 b291 (core gable roof + e5 pediment, colours, aprons, per-edge windows/balconies, rooftop room). NOT integrated yet. smoke OK (built 9, warn []).
- k5 (work copy, views5.json) launched 02:20 -> run_k5.log, shots/k5_*.png
- 02:40 k5 OK (no errors, 9 built, warn []). INTEGRATED v3 into main (md5 3f63de...). Backup of v3: work/lm-kassaveti/89g_v3_backup.js
- KartaView API (api.kartaview.org) works but has 0 photos within 500 m of the block; Mapillary needs a token. No new street photos -> r11 stays the only one.
- NEXT (v4): neo GF = tall openings (top ~gy+3.9) w/ fanlights between smooth grey pilasters (photo r11), signs on wall band; then look at south/westN/aerial; match_1 (r11) + match_2 (ortho) jpgs (B1).
- 03:00 v4 in work copy (NOT yet integrated): neoShop (tall GF bays between smooth grey pilasters, fanlights, wall plaques, iron guards for bank/services), shop glass darker+reflective + depth() vignette, kvShopB redesigned, frieze 0.72 m, e2 window+apron, b291 PARTS (core datum e4/e5, Kassaveti part datum e7/e8/e10 -> no more 8 m tall GF at the corner: terrain rises 3.6 m along b291), b288 roof matte, flat roofs greyer, core tiles weathered.
- k6 (pre-parts) showed the corner GF ~8 m tall (gyMax = top of hill) -> fixed by parts. k7 (views7: m1 photo pose + ortho top-down 1200x912) launched 03:00.
- Tools: mk_match.py (match_1_r11.jpg, match_2_ortho_REFONLY.jpg), orthofit.py (ortho px <-> world similarity, 8.07 px/m).
- k7 (pre-split, 2.2 m single step) gave match_1_r11.jpg + match_2_ortho_REFONLY.jpg in docs/research/img/lm/kassaveti/ (ortho outlines align with game buildings). GF proportions now match r11.
- run.js nohud: hide only non-CANVAS body children (mats added a 2nd canvas; id filter gave black shots).
- b291 now 3 datums (core e5 / west e7 / east e10) + rest roof split at vertex 9 (e9 jog): steps 0.95 m + 1.66 m (smoke uses REAL terrain now; KV.datums).
- synced others' files into copy (syncwork) 02:50. k8 (views8) launched ~03:10. kassaveti.md + CREDITS updated (match images).
- NEXT: look at k8 -> integrate v4 -> regenerate match_1 from k8 -> ORDERS_DONE entry.
- k8 (work copy) OK, no errors: GF proportions match r11, W/E steps fine, night OK. Fixed sloping hip cappings (stray rod), shop glass glassDark 0.5.
- INTEGRATED v4 into main (md5 10932d09...; backup work/lm-kassaveti/89g_v4_backup.js). k9 = MAIN check (views9) launched -> then regenerate match images from k9, ORDERS_DONE entry.
- 03:18 k9 MAIN (v4) OK: no errors, warn [], KV tris 38547; match_1_r11.jpg + match_2_ortho_REFONLY.jpg regenerated from k9 (MAIN).
- FINDING for data/streets: synthetic wall MAP.walls[279] ('center' style: 0.7 m ashlar + green railing, (-49.7,41.2)..(-50.5,32.1)) stands on the pavement at the
  Kassaveti 1 / Kifisias corner; photo r11 shows open pavement + marble pedestal monument there -> should be removed (not my file; report in ORDERS_DONE).
- work copy after v4 (NOT integrated): b291 colours closer to r11 (wall #e9e0c8, GF #d9c690, frieze #b4c2c9, apron #cc7461, pil #7f7d78, pediment #d26c59), band 1.3 (GF sign band ~1 m as
  in photo), pilaster tops aligned to band. smoke OK (9 built, tris 40568, warn []). k10 (views10: m1, m1c, kassE, roofA) launched 03:19 -> look -> integrate.
- 03:27 k10 (copy) OK -> INTEGRATED colour/band tweak into main (md5 76ad3d...; backup 89g_v5_backup.js is this state). k11 = MAIN check: no errors, warn [], match_1_r11.jpg regenerated from k11 (MAIN).
- compare_runtime.py on signs_smoke.json: my 40 bays: 0 missing, 21 exact, 4 width-only, 15 moved (6 deliberate + grid snapping <= 1.6 m), none on another building. Documented in kassaveti.md.
- work copy v5 (NOT yet integrated): blanks MAP.walls[279] (feature-detected: 'center' wall with all points within 6.5 m of (-52.5,37)) and paves the grass it enclosed with the
  sidewalk tile (sidewalkMat/sidewalkTint, groundPoly at +0.18, polygon pushed 0.45 m outward). k12 (wall gone -> grass visible), k14 (paved; thin grass seam), k15 (seam fix) runs.
- Seen, not mine: the marble pedestal monument (places.json x -46 z 41, photo r11) is not visible in my top-down k13/k14 shots.
- 03:49 INTEGRATED v5 into main (md5 4e7f52a8...; backup 89g_v5b_backup.js): walls[279] blanked + paved, forecourt gap fillers (KV.sfGaps 26), buildForecourts wrapper
  (my kv:1 forecourts in the sidewalk tile = red tiles to the facade, photo r11; KV.forecourts 28). k16/k17 (copy) no errors; k17_m1 came out black (uniform dark frame,
  kassE/topC of the same run fine) -> re-checked in k18 (MAIN, views18: topC m1 kassE south north eastS).
- docs: kassaveti.md updated (3 datums, colours, compare_runtime result, pavement v5, glass/interiors, gaps).
- 03:58 k18 MAIN OK (0 errors, warn [], version 5, sfGaps 26, forecourts 28; m1 fine -> k17 black frame was a passing vehicle at the camera, eastS k18 shows a taxi there).
  match_1_r11.jpg regenerated from k18. ORDERS_DONE entry written (incl. pedestal monument missing -> streets, walls[279] -> data, buildForecourts wrapper note).
  Header comment updated + integrated (main md5 8c82c894, code identical to k18's). Backup 89g_v5c_backup.js.
- NEXT (if more time): photo-less facades stay inferred; possible: pilaster texture smoother (marble shows joints), remaining tiny grass triangle at (-43.5,41.6).
