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
