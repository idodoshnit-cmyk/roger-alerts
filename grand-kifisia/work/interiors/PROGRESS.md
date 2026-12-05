# interiors agent — progress log (team:interiors)
Private copy: work/interiors/gk3. Owned: gk3/js/35_interiors.js, gk3/interiors/**, docs/INTERIORS.md.
AUTHORING SOURCE: work/interiors/src/*.js  -> concatenated by work/interiors/tools/build.sh into work/interiors/gk3/js/35_interiors.js (never edit the built file by hand).
Texture pipeline: work/interiors/tools/build_tex.py (raw CC0 Poly Haven photos in work/interiors/raw/ph -> gk3/interiors/c*.jpg, n*.jpg, manifest.json).
Full-game scenario tests: node work/interiors/tools/walk.js <prefix> <plan.json> [WxH] [main]  (plans in work/interiors/tmp/plan*.json, local coords). Shots: work/interiors/shots/.
Build: work/interiors/tools/build.sh (src/*.js -> gk3/js/35_interiors.js). Integrate: tools/integrate.sh interiors js/35_interiors.js interiors
Old first draft (not used any more, kept for reference): work/interiors/old/35_interiors_v0.js.

## Plan (milestones) — integrate after EVERY milestone
1. [ ] Core (src/00..40): registry INTERIORS, own lit material on a per-interior WebGL2 texture array, builder, baked light, enter/exit with fade,
       tick via updateCamera wrapper, world hidden while inside, lights override, camera clamp, staff, shop menu through SHOPS/openShop.
2. [ ] Texture sheets (build_tex.py) -> gk3/interiors/.
3. [ ] Furniture kit + generic generator (templates by category) + "Enter <name>" at every shop door  -> INTEGRATE (v1).
4. [ ] Mythos Plus hand-made after the real reference photos (docs/research/img/shops/mythos_*)  -> INTEGRATE.
5. [ ] PAUL, Starbucks, KFC, AB Vasilopoulos hand-made; cosmetics (Sephora/Hondos) hand-made -> INTEGRATE each.
6. [ ] Verify (walk-in scripts, buy, Gyro Run inside Mythos, exit, day/night, stats), docs/INTERIORS.md, CREDITS.md, ORDERS_DONE.md.

## Decisions (current)
- Whole module is ONE IIFE (other modules already use globals named IN, T, R, U, Q ...). Public globals only: INTERIORS, buildInteriors, enterInterior, exitInterior, updateInteriors.
- Cells live at x,z >= 3200 (terr() constant there, lvl()=0, lamp light map black). Specials: own slot each; generic shops: one slot per shop (collision segments are added once per slot).
- Cell authored in LOCAL coords: origin = street-door centre on the inner face of the front wall, +z = out to the street (door normal), -z = into the shop, +x = right when entering.
  Group rotation.y = atan2(nx,nz) of the real shopfront => same compass orientation as reality.
- Only ONE interior is alive at a time: geometry + textures are built on entry (during the fade) and disposed on exit.
- Own material (MeshPhong patched: sampler2DArray colour layers 512² + normal/gloss layers 256², vertex colours carry baked AO/light pools, aGlow emissive).
  Unlit "board" material (menu boards, screens, street panorama in the windows) on a per-interior canvas texture. Glass = transparent Phong.
- Lighting: scene.onBeforeRender overrides sun (0), hemi, amb while inside and restores them in onAfterRender; up to 3 PointLights that exist only while inside.
- Per-frame hook: buildInteriors() wraps updateCamera (camera clamp + tick), updatePeople/updateTraffic (skipped while inside), openShop (door of a special -> enter instead).
- Shop UI: the module registers SHOPS['i:'+key] = {t,s,items} and calls the game's openShop(); the five specials use the game's own SHOPS[k] when present.
- game agent's draft (work/game/gk3) expects: INTERIORS[k].counter {x,z}, exitInterior(true) on respawn, gameEvent('interior',{key}); FRAME_HOOKS exists there.

## Status log
- [start] read all docs + modules; working copy created.
- [resume 20:15] re-read docs (MATERIALS.md, CHARACTERS.md new), synced work copy from main, looked at the Mythos reference photos (contact sheets in work/interiors/tmp/ref_mythos_*.jpg).
  Real Mythos Plus: black steel-framed glazing + brick arch entrance, long counter on the LEFT faced with vertical cream tiles + white marble top, gyro spits behind,
  ochre tile vault, "garden in" yellow neon at the end of the corridor, dining hall with timber posts/beams, wood floor, terracotta tile wainscot + white square tiles above,
  B&W photos of old Kifisia, banquettes with green cushions, white marble tables on black pedestals, walnut armchairs, gold ring + fork emblem on a wood plank wall. Footprint ~10 m wide x ~30 m deep.
- [08:24 21/11 resume] src had only 00/10/20. Wrote 30_kit (furniture kit), 40_core (cell build/bake/enter/exit/hooks), 50_doors (every shop door from MAP shops + data/shops.json + census A/B),
  60_generic (21 category templates), 70_mythos (hand-made per research §1), 80_specials (PAUL/Starbucks/KFC/AB via templates for now), 90_boot.
  Game agent (main) now has: shopDesc/openShop(k) reading INTERIORS[k].menu, own 'Order at the counter' near INTERIORS[k].counter, camRay indoor-aware, respawn calls exitInterior(true).
  => I do not add my own counter INTER when shopDesc exists; order() calls the original openShop(key).
- [09:00] FIRST INTEGRATION into main: js/35_interiors.js + interiors/ + one line in index.html + one line in 90_main.js boot(). 670 doors. Mythos 42k tris/5 calls (+people), ~3 s build in SwiftShader.
  Test t1 (work copy): enter/order/exit OK for mythos, clothes, starbucks; no errors.
## Next
- verify m1 run on main; fix menu boards (board atlas was full -> 2048), fabric roof winding (fixed), check sepia photos.
- hand-made PAUL, Starbucks, KFC, AB, Sephora/Hondos; polish generic templates (plaster too blotchy, lighting flat); docs/INTERIORS.md; CREDITS; ORDERS (none yet).
- [09:00] map v3 in main: doors now from MAP.pois (bay shop/building/standalone) + 6 specials (incl. sephora) at MAP.special x,z (facade). 85_brands.js: hand-made Starbucks/PAUL/KFC/AB/Sephora per research §2-6.
  shelving auto 'flat' goods for runs > 3.5 m (cheap). docs/INTERIORS.md written; CREDITS line appended (Poly Haven CC0 + procedural).
  Test t3 (work copy, all 6 specials) running; NOT yet integrated (main has the first build from 09:00).
- [09:20] SECOND INTEGRATION (brands + POI doors + fixes). Verified on MAIN (m4): 720 doors; enter/order/exit OK mythos, starbucks, sephora, jewellery, salon; 0 errors.
  t3 (copy) also OK for paul, kfc, super. ORDERS_DONE entry written.
## Next (polish)
- Starbucks still dark-ish; AB looks sparse; generic plaster walls blotchy; geometries counter grows ~3 per entry (check leak: Ped caches?).
- Starbucks first floor/balcony not built. Mythos garden hall is axis-aligned.
- [12:50 resume] main == copy (09:11 build). Order (12:50 directive): every shop door enterable + test >= 10 shops. Started realism pass (src backup old/src_1250):
  contactAO() (soft floor contact shadows from a 10 cm occupancy raster; floor grids 0.35-0.4 m), makeEnv() (box-projected cube-map reflections of the room,
  HDR + mips, strength = gloss channel; glass reflects too), spineWall fixed (carcass front face hid the books -> black walls), styleFor uses shops.json
  interiorTemplates (ceilingM, kelvin). Test m7 running (copy). NOT yet integrated.
- [17:50 resume] m7 never ran (log empty). Synced copy from main (8 files), rebuilt. Browser slots are contended (runs wait 15+ min):
  tools/snap.sh <name> makes a frozen snapshot (work/interiors/snap/<name>) so queued tests do not pick up later edits. Run m8 (realism pass: mythos, starbucks, cafe, clothes, pharmacy, books) queued.
  NEXT: commander order 13:10 = rebuild Mythos strictly from photos mythos_01..18 + side-by-side photo|game images in docs/research/img/lm/mythos_interior/.
  Plan for Mythos v3: yellow tile vault over the WHOLE grill hall (photo 05/18 show it at the neon end too), lighter honey-pine garden hall, cream fabric roof, many disc lamps, glazing+bamboo, brighter.
- [19:15] Mythos v3 work in src (NOT integrated yet): MA()/TM('@name') = tint is the ABSOLUTE surface colour (divided by the photo layer's mean, computed lazily on first entry: ensureMeans());
  runtime-painted layers pavers/pine/pineh/concrete/tilev/mesh in 70_mythos.js; yellow tile vault over the whole grill hall + pine tympanum; concrete wall above hood; garden south wall now faces INTO the garden
  (was back-facing = invisible), honey floor/pine posts absolute colours, salmon band above glazing, north door pulls. tools/sbs.py makes photo|game pairs.
  m9 run failed to enter (machine overloaded: load 67 s, the door prompt never appeared within 1 s) -> walk.js now polls for the prompt 20 s and falls back to enterInterior. m10 queued.
- [24/11 13:15 resume] main unchanged since 21/11 22:50 (mine = 09:11 build). Synced copy. Fixes: minimarket till >= 2.9 m from the Leave spot (game radius 2.6 -> OPAP bug),
  bank/office menus with real fees (no more €0), ΟΠΑΠ (category bookmaker/betting/lottery) gets its own ticket menu. Test m13 (snapshot snap/m13: gyro, mythos v3 7 views, 12 shops via the real door) running.
  NEXT: look at m13 -> integrate Mythos v3 + fixes into main.
- [14:15] m13 killed by its own 50-min timeout (load ~18, 15 agents queue for 3 browser slots; load took 361 s). New tools/qrun.sh <prefix> <plan> (retries "no free slot", 90-min timeout per try).
  Also in src: Starbucks lighter (cream plaster + dark half-timbering, colourful cups), Mythos garden canvas now ABOVE the beams (beams were hidden -> posts looked like trees), IN.doorsMs.
  m14 (snap/m14, plan14 = plan13 without gyro + 'gbeams' view) queued via qrun.
- [04/12 22:00 resume] OWNER items 18/19 + ORDERS 22:00: F1 FIRST = Starbucks rebuilt completely (current one is dark/ugly, see shots/t3_starbucks_*), then F2 Mythos, F3 every shop.
  Synced copy from main (20 files). m15 (snap/m15 = Mythos v3 + 24/11 fixes): mythos 8 views + order, starbucks/paul/kfc/super/sephora enter+order+exit all OK (machine was idle: load 50 s).
  Plan F1: new src/86_starbucks.js — room built from the REAL b426 footprint (MAP.special.starbucks.interior.poly in local coords: 13.8 x 6.45 m, entered through
  the south bay of the 3 projecting French-door bays on the courtyard side), bar along the back (west) wall facing the entrance, herringbone oak, lime plaster,
  exposed oak joists/beams/posts, limestone piers, French doors with small panes + painted courtyard view (villa, umbrellas, pine), stair to the gallery,
  communal table, window bar, armchair lounge in bay 3, banquette, pendants 2700 K, baristas, IB student with laptop + label + IB talk.
- [22:20] INTEGRATED into main: snap/m15 build (Mythos v3 + 24/11 fixes: OPAP/bank menus, minimarket till spacing) + interiors/c1,n1. main js/35_interiors.js md5 7f8f27b2.
  New Starbucks written: src/86_starbucks.js (TPL.sbux2, overrides SPECIALS.starbucks), core: X.extra hook (objects added after the env capture, disposer on exit).
  Test m16 (snap/m16, plan16 = 8 Starbucks views + order) queued. NOT integrated yet.
- [05/12 03:58 resume] m16 looked OK (new Starbucks: herringbone oak, cream plaster, oak joists, bar+pastry case+3 menu boards, French doors, stair, green banquette, IB student w/ laptop, order OK, 0 errors).
  INTEGRATED m16 build into main (35_interiors.js md5 8c7fd1e0). NEXT: main smoke test (main changed a lot: 00_core, 10_atlas, 82_sky...), then F1 polish vs references, F2 Mythos side-by-side, F3.
- [05/12 06:40 resume] m17 (03:58, copy with new plant()/leaf()/bamboo() = NOT in main yet) was cut off after 8 shops. Its generic-shop failures ("door lbl null", stale Sephora menu)
  were a TEST artifact: Sephora order failed (money 14 < 24) -> sheet stayed logically open (running=false) and the test only hid #sheet. walk.js now calls closeSheet() and tops money up to 300.
  Synced copy from main (13 files), Starbucks floor/communal table less orange (#97734f/#94704a). m18 (snap/m18: gyro mission + Starbucks 5 views + Mythos 8 views + 23 shops via the real door + F3 audit) running.
  NEXT: look at m18 -> integrate (plants/bamboo/floor) -> F1/F2 side-by-sides -> F3 audit doc.
- [07:05] m18 (snap m18, 04:00 plants/bamboo): gyro mission OK through the interior (Enter Mythos Plus at the door -> Order at the counter -> 'Pork gyro pita' Mission -> step 2);
  F3 audit: 435 bays, 432 doors, only 4 'building' POIs without a door (3 churches + police station, not shops); 23 shops entered via the REAL door prompt "Enter <name>" + ordered with their own menu, 0 errors.
  (Starbucks shots in m18 spoilt by the gyro 'mission failed' card: gyro must run LAST in a plan.) New since m18: bar pendants = black domes, bamboo leaves droop, shelves fuller,
  category menus beat shops.json 'inferred' placeholder lists (bag/florist/e-cig/sports/...), florist = flower buckets + plants, cinema/theatre -> gallery (lobby) template.
  Commons references for F1 saved: docs/research/img/lm/starbucks_interior/ref_*.jpg (CC BY-SA / CC BY). m19 running (snap m19).
- [07:20] m19 (snap m19) OK, 0 errors: door prompts for all, Aladin now sells bags, Florist flowers menu + buckets, Cinemax -> lobby template + cinema menu, AB shelves fuller, bamboo droops (reads as bamboo),
  Starbucks bar domes; gyro mission OK (step 0 -> 2). After m19: Mythos tris 62.8k -> bamboo node rings cut (2 per culm), garden floor/roof/posts tuned to photos 07/08 (honey floor, salmon canvas),
  interior glass darkens at night. INTEGRATED into main 07:20 (35_interiors.js md5 4ff35f75). m20 = verification ON MAIN (Mythos 8 views day/night, Starbucks 6 views, PAUL/KFC/Sephora, 4 shops, gyro last) running.
  NEXT: side-by-sides F1 (docs/research/img/lm/starbucks_interior/sbs_*.jpg) + F2 refresh (mythos_interior/*), ORDERS_DONE entry, INTERIORS.md update.
- [07:45] m20 ON MAIN (4ff35f75): Mythos/Starbucks/PAUL/KFC/Sephora + florist/cinema/pharmacy/jewellery via the door + order OK, gyro mission OK, 0 errors.
  Side-by-sides regenerated: docs/research/img/lm/mythos_interior/* (F2), NEW docs/research/img/lm/starbucks_interior/sbs_*.jpg (F1). INTERIORS.md, ORDERS_DONE, CREDITS updated.
  In copy, NOT integrated yet: cinema lobby (film posters + popcorn), florist buckets denser, painted bamboo screen behind Mythos glazing, courtyard veil lighter, glass opacity 0.14. m21 (snap m21) running.
- [07:55] m21 (snap m21) 0 errors: painted bamboo screen behind the Mythos glazing (garden now reads like photos 07/08), cinema lobby posters + popcorn, florist, Starbucks courtyard clearer,
  exits put the player on the street with the world visible (m21_mythos_out / m21_starbucks_out). INTEGRATED into main 07:55 (35_interiors.js md5 8b2e2dce).
  NEXT (if budget): Starbucks first-floor gallery; generic templates polish (bank/jewellery dark wood walls look heavy); F2 side-by-sides refresh from the new build.
- [08:05] copy: bank walls white (shops.json 'white with brand-colour panels' was mapped to wood panelling), Mythos garden marble tops + walnut wishbone chairs. m22 (snap m22, PHONE 844x390) running.
- [08:15] bank template furnished (brand band, ATM, ticket kiosk, advisor desks, waiting row). m23 (snap m23) running; m22 (phone 844x390) OK 0 errors.
- [08:25] INTEGRATED main 6cb1e151 (bank furnished + band, Mythos marble/walnut, bank wall mapping). m24 = final verification ON MAIN (F3 audit + 6 specials + 17 shops + gyro) running.
- [08:45] m24 ON MAIN (6cb1e151): F3 audit 432/435 (4 non-shops), 23 shops via the real door (0 fallbacks) + order OK, gyro OK, 0 errors. ORDERS_DONE + INTERIORS.md updated.
  Known small gap: bank brand band takes the shops.json palette's mid colour (grey) instead of the brand blue. NEXT: Starbucks gallery floor; more generic-template polish.
