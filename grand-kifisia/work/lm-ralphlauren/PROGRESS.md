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
