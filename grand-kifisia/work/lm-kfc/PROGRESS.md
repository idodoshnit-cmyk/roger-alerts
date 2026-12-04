# lm-kfc PROGRESS
## Done
- 08:50 read briefs; map: KFC/Mela = b305 (w1075952145), T-shaped footprint, forecourt open to Kifisias Ave. special.kfc originally on edge 11.
- Research: travelstyle.gr (Grand Hotel de Kifissia 1897, Kifisias 238-240). Main ref = Commons 4102 aerial (CC BY-SA) in docs/research/img/lm/kfc/; crops work/lm-kfc/c1..c4.jpg.
- v1 (09:14) built without errors (13:40 run; screenshot timed out under CPU load). Backup: work/lm-kfc/v1_backup.js.
- 13:00 docs/research/lm/kfc.md written. tools/lm/kfc/shots.js = robust shot script (JS click, 240 s timeouts, GK_EVAL).
- 14:00 v2 written (work copy js/89d_lm_kfc.js == work/lm-kfc/draft_v2.js): photo re-read -> court SUNKEN 1.75 m below the avenue, KFC on the
  UPPER gallery level at the avenue end (black sign band), upper flight pavement->gallery (13 steps) next to the kiosk, lower flight into court,
  rubble retaining wall, pavilion with WHITE awnings + red floor; terrain mesh cut around the court (buildTerrain wrapper); LVL grid set so
  stairs/gallery/terrace/court are walkable (double collision segs 0.75 m either side of each level change); garden trees removed from court.
## Next
- check v2 render (run2.log, shots v2_*) -> integrate (tools/integrate.sh lm-kfc js/89d_lm_kfc.js) -> match_1 image -> iterate.
- 17:50 RESUMED. v2 render checked (shots/v2_*: no errors, stairs/kiosk/gallery/court OK). v2 INTEGRATED into main (js/89d_lm_kfc.js).
  Next: verify main boots (run3 on main), match_1 image, then iterate v3.
- 17:55 v3 edits in work copy (backup of integrated v2: work/lm-kfc/v2_integrated.js): brighter restaurant-glass texture (was reading as dark
  bookshelves), light-grey gallery mullions, chairs with legs + cushions, tan steps, and a faithful KIOSK (white booth, blue band, white
  canopy + hood with ad screens) that REPLACES the generic MAP.props.kiosk prop nearest the stair foot (splice before buildProps; INTER kiosk kept).
  Waiting for run3 (main boot check) then run v3 (views v3.json).
- 18:15 main3 check: main boots with v2, no errors, all 5 LMs built. v3 run started (run4.log).
- 22:50 RESUMED (container restart; run4 never finished). syncwork done. ORDER (data run, MUST DO): draw every MAP.pois shop bay on b305.
  v4 edits in work copy: tenant signs = ONLY names in MAP.pois on b305 (dropped invented CELEST/Bubble Tale/KESSARIS/ROJO/Meligan);
  avenue arcade (edge 13) units driven by MAP.pois (Simply Burgers, Φώτο, Κέντρο Μελά at surveyed centre+width, frieze board over bay + fascia),
  leftover unit = entrance wall with tenant directory board (tile lmMelaDir); courtW (e11) = Gordo + Slut Boardshop; wing lower units = Fairynails,
  OLD BOY, Move Your Hair; gallery = Mailo's, Rakkan, La Puerkita; Hachiko on the EAST face (OSM node at NE corner; map snapped it 43 m to edge 3).
  shopReg(): pushes BLD.shops entries (lm:'kfc') + moves runtime POI fx/fz/door to the glazing. KFC also pushed to BLD.shops.
  run5 (v4.json, 10 views) started 22:58.
- 2026-11-24 13:15 RESUMED (machine reboot; run5 never ran). main unchanged since 11-21 22:49. Re-running v4 shots (run5.log).
- 14:15 v4 INTEGRATED into main (tenant bays from MAP.pois, shopReg, Hachiko east face). Evidence: run5 shots v4_ref/v4_c3 OK, LM built incl kfc, run6 no page errors through load (load timeout under load avg 23). Backup work/lm-kfc/v4_integrated.js. shots.js waitReady now 40 min.
