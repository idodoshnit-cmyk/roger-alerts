# lm-ralphlauren progress
## Done
- [step 0] read briefs (OWNER_BRIEF, ARCHITECTURE, lm-common, task, ORDERS). Work copy exists (work/lm-ralphlauren/gk3, made by setup).
- [step 1] research: footprint b425 analysed in local frame (u along front W->E from (161.5,62.8), d = depth N): main block 11.9 x 11.8, rear annex to d 18.9.
  Heights from photo 3 (perspective-corrected, 81.4 px/m): floor +1.65, cornice 5.3-6.05, eaves 10.1 (gable) / 10.8 (left wing), apex 14.1, dormer 12.9.
  POIs on b425 from map: "Ralph Lauren Kifisia" door (165.11,65.22) -> interiors module makes it enterable.
## Next
- write docs/research/lm/ralphlauren.md, model v1 in js/89c_lm_ralphlauren.js, screenshot, integrate.
## Decisions
- geometry via GB into chunkAt(cx,cz).o/.cut; custom tiles via defTile (stone graded from PH rubble, windows, awning text, balustrades).
- stairs: wrap groundY() with a bbox-limited step function so the player can climb the marble steps to the raised door.
- [step 2] (found on resume 12:45) docs/research/lm/ralphlauren.md written; model v1 drafted in work copy js/89c_lm_ralphlauren.js (42 KB), NOT yet screenshotted/integrated.
- [step 3] 13:30 synced main into copy; v1 boots with LM.built=['ralphlauren'] (no errors seen at boot). Harness is overloaded: use tools/lm/ralphlauren/shot.js (JS-click play, 240 s screenshot timeout, timeout 5000 on the node run). Views in work/lm-ralphlauren/tmp/v1.json (front, se, night, street, aerial).
  NEXT: look at v1 shots -> fix -> integrate js/89c_lm_ralphlauren.js ASAP.
- [step 4] 17:55 v1 screenshots looked at (front/se/night/street/aerial): recognisable, no errors, 0 conflicts. INTEGRATED v1 into MAIN (js/89c_lm_ralphlauren.js). Synced main into copy.
  Seen issues to fix in v2: round hanging sign over canopy (from shopfronts POI?), gable slope pieces near apex look broken (white bits), stone too uniform/bright vs photo, green street fence hides plinth (40_walls, not mine), annex roof flat grey OK.
- [step 5] 18:25 v2 in work copy (NOT yet integrated): night up-lights (additive mesh, FRAME_HOOKS + SKY.night, RL_VILLA.night(n)), LED frieze strip, monument plaque tile rlPlaque,
  arched barrel glass canopy (photos 2/3), SE garden bed (brick kerb, junipers, box balls, roses; u10.95-14.3 w0.3-5.6), east passage paving to b423 (uses T.sbFlags, lm-starbucks height formula terr+lvl+0.025).
  Harness queue is ~25+ min: NEVER wrap shot runs in `timeout 1500` (killed m2 run while queued). v2 views: work/lm-ralphlauren/tmp/v2.json -> shots/v2_*.png.
- [step 6] 19:05 v2 (+0934 planting, bench bed, lanterns, hoops, iron railing tile, west eave brackets, 3 east windows/floor, white chimney) passes tools/lm/ralphlauren/stubtest.js (14k tris, no errors) -> INTEGRATED into main before screenshots (queue >30 min). v2 shot run pending (tmp/v2.log). docs: ralphlauren.md v2 section, kassaveti19_site.md agreement appended.
- [step 7] 23:10 RESUMED after reboot (v2 shot run of 18:54 never ran). Synced main -> copy. v2 shot run restarted (tmp/v2.log).
  v3 in copy (NOT integrated yet): ORDERS "MUST DO" shop bays on b425: (a) Different Beast (real brunch/coffee bar at Kassaveti 19, web-confirmed; not visible on the villa in photos)
  -> black A-frame board at its OSM point u6.7 w4.9, POI fx/fz/door moved onto it, pushed into BLD.shops (kind 'board'); (b) Polo Ralph Lauren POI (bay 'directory' -> not enterable)
  -> patched to bay 'shop', nameLatin 'Ralph Lauren' (matches shops.json), fx/fz = door centre at the top of the steps -> interiors makes the boutique enterable; (c) Da Vinci gelato A-frame as in 0934.
  New tile rlBoards (both boards in one tile). stubtest OK.
- [step 8] 2026-11-24 13:15 RESUMED. Main untouched since 11-21 22:50. v3 stubtest OK -> INTEGRATED v3 into main (boards, POI patch, potted conifer). Starting screenshot run v4 against MAIN (tmp/v4.json -> shots/m4_*.png, log tmp/m4.log).
- [step 9] 14:25 m4 shots (main, v3) looked at: boards OK (Different Beast board readable), night OK, east OK. BUG found with new offline raycaster tools/lm/ralphlauren/raycast.js
  (node raycast.js file.js '[views with px]' -> hit u/y/w, normal, backface; also counts zero-normal tris): 132 wall tris had normal (0,0,0) -> black triangles on the descending gable slopes (front + rear).
  Fix: lq/oq/fq pick the quad normal from the best-conditioned corner (qn) and rotate degenerate quads. 0 zero-normal tris now. INTEGRATED (fix only).
  Views note: cameras ref3 (162.97,77.96) and door (162.29,69.87) sit inside lm-starbucks umbrellas -> use other camera spots.
- [step 10] 14:40 v4 in copy (NOT integrated): gold RALPH LAUREN lettering on the bay display glass, lighter mortar in rlStone. m5 run (copy, portrait 600x900, tmp/v5.json, EVAL doors/BLD.shops) started -> tmp/m5.log. ORDERS_DONE entry written.
- [step 11] 2026-12-04 22:40 RESUMED (machine rebooted; m5 run had failed with load timeout). New ORDERS 12-04: MASTER_CHECKLIST B1 (copy-paste level,
  docs/research/img/lm/ralphlauren/match_<n>.jpg ref|game for EVERY ref photo: 01, 02, 03, 0934), A3 (bays drawn), C1. Synced main -> copy.
  Analysis: photos are perspective-corrected; 03 (far, frontal) is consistent with the model; awnings in 02/0934 are ~2.6 m (wing) / ~3.1 m (RL) wide, much wider than modelled.
  Tools: tools/lm/ralphlauren/grid.py (pixel grid crops), calib.py (level shift-camera fit; ill-conditioned -> use as rough guide only).
  NEXT: v5 = procedural polygonal stone (Voronoi, light mortar, baked bevel), rlQuoin rock-faced block tile + qbox, wider awnings, 6-pane bay fanlight,
  leaf-card shrubs; shot.js 'pc' photo-camera views + HUD hidden -> match images.
- [step 12] 2026-12-05 08:05 RESUMED. Copy has v5 (polygonal rlStone, rlQuoin+qbox quoins/voussoirs/bay rustication, gold lettering, 6-pane fanlight,
  east marble plinth + lanterns, wider awnings, rlShrub leaf cards, roses) NOT integrated; v6 shot run (tmp/v6.json) died at reboot.
  New order 12-05 08:05: Starbucks pavilion = b427 north of b425; keep the shared passage/courtyard paving continuous with 89b.
- [step 12b] 08:20 paving ring fix (toL(179.3,47.2) shared edge with 89b) in copy; stubtest OK. v7 shot run on copy started (tmp/v7.json -> shots/v7_*.jpg, log tmp/v7.log): p0934,p01,p02n,p03n,m08 (lm-starbucks 2008 cam),north,nejoin,lane.
- [step 12c] 08:45 west side stair in the lane (2008 photo): 4 marble steps u -1.15..0, w -0.35..-1.25, landing to w -3.45, rendered parapet+iron railing, open spear-topped gate, potted box balls, navy RALPH LAUREN blade sign at w -5.6 (y 2.45-3.45); collision segs; RL_VILLA.sideStair. stubtest OK; offline preview tmp/pv_m08s.jpg plausible (camera in courtyard ~5 m S of SW corner).
- [step 13] 09:05 v7 shots seen (tmp/m7_*.jpg): day stone too grey/pale, bay rustication+quoins bright yellow, night bay blown white (rlShop glowK 2.4), LED band thick; photo cameras for 01/0934 fit ~2 m outside the street wall -> v8 cameras moved inside (f scaled). v8 in copy: warm grade on rlStone/rlQuoin, bay bands W1, glowK 1.05, up-lights ~-45%, LED 0.1 m. v8 run started (tmp/v8.json, log tmp/v8.log).
- [step 14] 09:40 v8 shots seen (tmp/m8_*.jpg): stone warm honey OK, bay/quoins now same family, night no blow-out (mannequins visible), 2008 courtyard-cam view matches the photo composition (stair, parapet, open gate, pots, blade sign). Lowered window glowK 1.6->0.95, door 2.0->1.2. INTEGRATED v8 into MAIN (v5 tiles+qbox, paving edge fix, west side stair, grade, night). NEXT: match_<n>.jpg into docs/research/img/lm/ralphlauren, ORDERS_DONE, main boot check run (m9), then wing roof pitch (photos show tiles above the wing eave -> pitch > 40 deg?).
- [step 15] 09:55 ORDERS_DONE entry + site-doc note for lm-starbucks written. v9 in copy (NOT integrated): wing roof pitch 30->45 deg (0934 crop shows a tall tile slope above the wing eave), dormer hole dback=w0-(12-ye)/tn (no gap), chimney top = ridge-0.1. fitpos.py (position-grid camera fit): photo 01 camera ≈ (15,1.75,8.6) yaw -105.2 fx681 fy708 c(792,1096). Waiting for m9 (main) run, then v9 run.
- [step 16] 10:05 m9 (main) booted with v8, LM.built incl. ralphlauren, no page errors (shots failed: GK_SHOTS unset). v9 copy adds rlStone n=8 (0.375 m stones) + 2 palette stones + wider per-stone brightness. v9 run queued (tmp/v9.log).
- [step 17] 10:35 v9 shots seen (tmp/m9_a/b/c.jpg): wing roof tiles now visible above the eave (matches 0934/03), night soft, paving NE join continuous (v9_nejoin), lane top view OK. Moved juniper bed 2.4 m W (fit of photo 01), hoop shortened. INTEGRATED v9 into MAIN. NEXT: final match images from a main run (m10) incl. 01 with junipers moved.
- [step 18] 2026-12-05 11:50 UTC RESUMED (note: earlier step times were ~UTC+2). m10 main shots (v9) looked at: c01/c0934/c02/c03 side-by-sides in tmp/x/.
  Gaps seen: junipers = dark hard cones (photo 01: fluffy lit shrubs), night windows glow cold white (photos: amber), bay rustication/quoins too smooth vs photo 03,
  stone contrast low (photo std ~58 vs game ~36). Hedge wall in front of the steps in 02/03 views = 40_walls kassaveti_e 'garden_green_bars' (not mine);
  lamp in front of the stair in 02/03 = lm-starbucks gate lantern (163.78,72.62). NEXT: v10 = warm rlCase, rougher rlQuoin + quoin relief, stone size variety/contrast, fluffy junipers.
- [step 19] 11:46 UTC v10 in copy (NOT integrated): warm rlCase interiors (amber night glow), rougher rlQuoin + quoin relief 0.05, stone contrast, junipers = stacked leaf-card masses with photo-01 heights (2.5/2.2 m), east lantern moved (12.75,3.75)->(15.6,0.3) (0934+01+02 consistent). stubtest OK. v10 run started (tmp/v10.json -> shots/v10_*.jpg, log tmp/v10.log).
- [step 20] 11:51 UTC v10 shots seen (tmp/x/d01.jpg, d03.jpg, d_bay.jpg): junipers fluffy + right size, lamp gone from photo-01 view (good); night windows still white -> glowK 0.5; quoins/bay blocks too yellow+dark -> paler grey-cream rlQuoin + per-block tint; bay piers now bonded (2 blocks/course, alternating joint). stubtest OK -> INTEGRATED v10 into MAIN. Site doc: lantern note for lm-starbucks. NEXT: m11 run on MAIN (tmp/m11.json) -> new match images + docs + ORDERS_DONE.
- [step 21] 12:16 UTC m11 (MAIN, v10) shots seen: night windows amber with bars, bay piers bonded, no errors, LM.built incl. ralphlauren. Match images regenerated from m11 (tmp/mkmatch.sh m11). Research doc v10 section written. m12 run (fitted 0934 cam + courtyard cams for 02/03) started -> 3-panel match images.
- [step 22] 12:17 UTC v10b: voussoir arches over the bay display window (11) + side lights (5) (0934). stubtest OK -> INTEGRATED (before m12 started, so m12 shows it). ORDERS_DONE + CREDITS entries written.
- [step 23] 12:24 UTC m12 (MAIN, v10b) seen: courtyard cameras 02i/03i reproduce the photos' open forecourt + steps; 0 errors. Match images 2/3/4 = 3 panels. Docs (ralphlauren.md v10/v10b, ORDERS_DONE, CREDITS, site note) written. NEXT (if resumed): night wall brightness/roof darkness, rock-faced bay relief, casement pattern 2x2+transom.
