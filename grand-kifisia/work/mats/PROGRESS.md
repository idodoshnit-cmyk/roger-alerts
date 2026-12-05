# mats — PROGRESS (materials / lighting / sky workstream)

## Status log
- [start] Read ARCHITECTURE.md + all modules. Private copy created (work/mats/gk3). No other docs existed yet.

## Plan
1. Baseline shots of current main (work/mats/shots/base_*).
2. Texture pipeline tools/tex/: download ambientCG / Poly Haven 1K sets -> pick -> 512² jpg layers in gk3/tex/.
3. 10_atlas.js rewrite: DataArrayTexture (manual GL upload layer by layer), defTile(), RECT contract kept.
4. World material (per-pixel, normal array, specular, glow) in 00_core.js / 10_atlas.js.
5. 82_sky.js: sky/sun/fog/env/tone mapping, night.
6. Verify (close-ups, wide, 4 times of day), docs/MATERIALS.md, CREDITS.md, integrate.

## Decisions
(none yet)

## Resume log (2nd process, 14:22)
- Found from earlier process: baseline shots work/mats/shots/base_*.png; tools/tex/{acg_fetch,acg_search,ph_fetch,ph_fetch_maps,sheet}.py;
  texraw/ph/<id>/<id>_diff.jpg for 203 Poly Haven textures (diffuse only, 1K), texraw/phm/<model>/ foliage maps (16 models);
  contact sheets work/mats/tmp/c_*.jpg (candidates) + ref_sheet*.jpg (reference photos).
- Design decisions:
  * RECT[i] stays a 4-number array in 0..1 (GB.build keeps Uint16 normalized): [layer/255, uScale/64, vScale/64, spare]. Sign atlas (2D) keeps old rect semantics via atlasMat().
  * World material = MeshPhong/Lambert + onBeforeCompile, sampler2DArray colour + RG normal array, per-layer params in a small LUT texture (texelFetch).

## Resume log (3rd process, 14:45)
- Found tools/tex/build_layers.py (complete draft, never run?) -> writes gk3/tex/{c,a,n}<N> sheets (4x4 cells of 512) + manifest.json. All chosen PH ids have diff+nor in texraw/ph.
- Facts checked: r147 Lambert is ALREADY per-pixel (no vLightFront in build). fog_fragment is applied AFTER tonemapping+encoding => fog.color is a display-space colour.
  Sky/light globals (sky, skyU, hemi, amb, sun, sunV, U.night) are only used in 00_core/82_sky. Pause menu (85_hud) sets Q=QP[..] and calls applyQuality().
- Design (final):
  * RECT[i]=[i/255,0,0,0]; per-layer params (uv scale, normal layer, spec, shininess, flags) in a LUT texture fetched in the VERTEX shader.
  * Colour array SRGB8_ALPHA8 created by hand (texStorage3D + texSubImage3D per layer from canvas, generateMipmap), attached to a THREE.DataArrayTexture via renderer.properties (version stays 0).
  * World material = MeshPhongMaterial + onBeforeCompile (own varyings, no USE_UV dependency). MAT.atlas / MAT.cut / MAT.leaf (leaf: no back-face normal flip, translucency).
  * Sky = own dome ShaderMaterial writing display-space colour; fog colour == dome horizon colour.
- 15:40 WRITTEN (private copy, untested yet): js/10_atlas.js (tile registry defTile/paint/texSrc, array loader loadTextures, worldMat, cutDepthMat, legacy atlasMat, initMaterials),
  js/82_sky.js (sun path Athens mid-Aug, KEY keyframes over sun elevation, sky dome shader, skyEnv/useEnv PMREM, buildLampMap, updateSky with shadow texel snapping),
  00_core.js renderer block (Q before renderer, QP +tex/ntex/aniso/aa, U uniforms, fog range, shadow bias), 90_main.js boot (initMaterials, skyEnv, useEnv(carMat)).
  tools/tex/build_layers.py updated (asph<-gravel_stones, marble<-marble_01, soil<-forest_leaves_04, ballast<-ganges_river_pebbles, plasterC<-beige_wall_002, tiles<-ceramic_roof_01, +noise layer).
  gk3/tex built: c0-2.webp a0.webp n0-2.jpg manifest.json (8.2 MB). ambientcg.com downloads are BLOCKED by the proxy (403) -> Poly Haven only.
- NEXT: run harness, fix shader/JS errors, look at shots, tune. Then apply 00_core.js + 90_main.js edits to MAIN by hand (shared files), integrate.sh for 10_atlas.js 82_sky.js tex/.

## Resume log (4th process, 19:43)
- Found: private copy already RENDERS (shots work/mats/shots/t2_*.png from 15:10). Re-verified at 19:50 (r2_*.png): no errors, 76 colour layers 512² + 39 normal layers 256² = 107.8 MB on medium.
- 19:52 **INTEGRATED v1 INTO MAIN**: tex/ (8.2 MB), js/10_atlas.js, js/82_sky.js via integrate.sh; js/00_core.js renderer block + js/90_main.js boot lines (initMaterials, skyEnv/useEnv) by hand in MAIN (mirrored in my copy).
- tools/tex/mshot.js rewritten: waits for rendered FRAMES (machine is slow/shared: 5-8 s per frame), forces updateChunkVis after a camera jump, options: quality, nohud, noaa (SETTINGS.aa=false).
  usage: cd tools/tex && GK_DIR=$ROOT/work/mats/gk3 GK_SHOTS=$ROOT/work/mats/shots node mshot.js <prefix> <views.json> 900x420 medium [nohud] [noaa]
- NEXT (in this order, integrating after each): (1) verify main run main1_*; (2) docs/MATERIALS.md + CREDITS.md (v1 so others can use defTile/new names);
  (3) close-up review of every material vs ref photos, fix scales/tints; (4) sky/atmosphere tuning at 13/19.3/20.3/23; shadows acne check; (5) low/high presets + WebGL2 message test; (6) perf numbers.
- 20:08 **INTEGRATED v2**: two shadow cascades (sun + sun2, global ShaderChunk patch in 00_core.js: 9-tap PCF, cascade blend), LIGHTS/addLight registry for the night light map,
  TM.<name> metric twins + tileM(), late defTile (TEX.spare=4 spare layers, per-layer mip upload), indoor exposure pin. Verified r3_*.png (day/gold/dusk/night), no errors.
  tools/tex/sync_core.py copies ONLY my blocks (renderer block + GB.build) of 00_core.js into main (use it instead of integrate.sh for that file).
- 20:12 docs/MATERIALS.md v1 written (API for the others) + docs/CREDITS.md lines appended. tools/tex/tiletable.js regenerates the table (cat doc_head + table + doc_tail in work/mats/tmp).
- NEXT: tuning pass — (a) asphalt sparkle at grazing angles (fade normal strength with distance), (b) golden hour / dusk too dark & flat: hemi + exposure keys, sunset glow,
  (c) roof tiles too pale (re-grade terracotta), ballast should be angular grey stone, (d) presets low/high + runtime switch + late defTile test, (e) perf table.

## Resume log (5th process, 00:50 next day)
- Found unintegrated tuning in my copy (r5_* shots, no errors): asph<-clean_asphalt, normal fade with distance, haze uniform, cut flag in LUT (only cut:true tiles discard), sky keys, sunset glow, MOBILE tex 384.
- 00:55 **INTEGRATED v3** (tex/, 10_atlas.js, 82_sky.js via integrate.sh; 00_core.js via tools/tex/sync_core.py). Copy synced from main first (60_people, 75_npc).
- Running main3_* verification (tmp/viewsF.json, log tmp/main3.log). No docs/ORDERS.md exists yet.
- NEXT: look at main3 shots; then tuning list: roof tiles colour, ballast, facade/plaster look, foliage quality, dusk/night readability; run tools/tex/mtest.js (late defTile, presets, no-WebGL2) — not yet run; perf table; MATERIALS.md update.

## Resume log (6th process, 08:25)
- Found unintegrated r6 work (vc hue param for foliage/grass, wind sway GK_VWIND for leaf/cut materials, glowC horizon light, tiles/ballast scale). r6 had no errors.
- 08:27 **INTEGRATED v4** (10_atlas.js, 82_sky.js, tex/ via integrate.sh; 00_core.js via sync_core.py). No ORDERS.md exists.
- NEXT: verify main4; "gold" shot looks not golden -> check time-of-day keys; facade/plaster look; dusk/night readability; mtest.js; perf; MATERIALS.md update (vc, wind).
- 09:20 tuning pass r7/r8 (shots work/mats/shots/r7_*, r8_*; no errors): night darker (hemi .10/.13, moon .13, expo .88), lamp pools steeper + brighter (lampC 1.55,1.02,.52; light reaches 7.5 m),
  golden hour warmer (sunC 10° = 1,.62,.36; sunI 1.6), blue hour 20:30 ok. Measured night facade upper floors ≈ sRGB 50, lamp-lit ≈ 110 warm.
- 09:22 **INTEGRATED v5** (10_atlas.js, 82_sky.js). MATERIALS.md: vc option, wind, horizon glow documented.
- NEXT: run tools/tex/mtest.js on MAIN (late defTile, presets, no-WebGL2), fix; then perf table; close-up material review.
- 09:45 **INTEGRATED v6**: new photo layers karystos (PH stone_tiles) + timber (PH wooden_planks) with normals (tex/ rebuilt: 82 colour / 41 normal layers, 116.2 MB medium, 8.2 MB download), P() in 10_atlas.js.
  mtest.js on main: ALL CHECKS PASSED (mt1.log). MATERIALS.md: table regenerated, memory numbers, verification line, building-material mapping. CREDITS + ORDERS_DONE appended.
- ORDERS.md now exists: nothing for mats; project priority = buildings/landmarks (lm-* bots, gk3/js/89*_lm_*.js).
- NEXT: verify MAIN boots with everyone's latest work (main5 run: spawn, mythos, platanos, station, kefalari + gold/night); perf table; look at lm-* files for material misuse.

## Resume log (7th process, 12:47)
- ORDERS.md 12:50 directive for mats: GRAPHICS OVERHAUL (ACES+sRGB, PMREM env lighting, cascaded stable soft shadows, SSAO/baked contact AO, subtle bloom,
  haze, PBR facades normal+roughness, wet/dirty variation, AA, better trees/grass, presets: High default desktop + auto phone preset 30+ fps, before/after shots in MATERIALS.md).
- Main unchanged since 09:14 (my v6 is live). Plan: (B) in-shader colour grading + presets/High default + phone auto preset; (C) heightfield AO (top-down height RT
  around camera, contact AO + street-canyon sky occlusion on indirect light); (D) LDR bloom via copyFramebufferToTexture + additive composite; (E) analytic sky reflection
  on glass/water/wet + macro dirt variation; (F) docs before(base_*)/after.
- 13:15 WRITTEN in copy (not yet integrated, testing run a1 = tmp/a1.log, shots a1_*): QP +ao/bloom/prMin/fpsLo, autoQ() (desktop high, phones medium), ACES colour grade patch (00_core);
  height-field AO (82_sky.js HF*, world shader GK_AO/GK_AO2 in 10_atlas.js, U.hf/hfR/hfK), bloom+vignette postFX() (82_sky.js), autoQuality() step-down (skips navigator.webdriver),
  fxQuality() hook from applyQuality. Shared edits in COPY only so far: 90_main.js (postFX call after renderer.render; Q.fpsLo/Q.prMin in auto-res loop), 88_menu.js setQuality auto->autoQ().
  Must apply those 2 shared edits to MAIN by hand at integration.

## Resume log (8th process, 17:50)
- Found a2 run (14:03, no errors) of the unintegrated overhaul: a2_spawn (AO on) vs a2_spawnN (AO off) — AO subtle; a2_spawnD = AO debug view. Main unchanged since 13:52. No new orders for mats after 12:50/13:00.
- NEXT: diff copy vs main for shared files (90_main.js changed in main 12:51, 88_menu.js), integrate the overhaul, then visual push (sky blue not white, stronger contact AO, facade normals, FXAA, trees/grass).
- 18:05 b1 FAILED: my 13:55 edit in 82_sky.js hfTag had a // comment swallowing the rest of the line (syntax error) -> fixed (node --check OK). ALWAYS run `node --check` on edited js.
  Synced others' work into copy (syncwork, owned: 10_atlas 82_sky tex 00_core 90_main 88_menu), merged main's 90_main.js line 18 into copy.
  Test runs now use a SNAPSHOT (work/mats/snap/gk3) so I can keep editing gk3. Run b2 (tmp/viewsB.json: A/B lighting variant via eval on KEY) started 18:06.
- 18:55 **INTEGRATED v7 = GRAPHICS OVERHAUL part 1** (b2 run: 8 views, no errors): 10_atlas.js (height-field AO in world shader), 82_sky.js (HF AO, bloom+vignette postFX, autoQuality step-down,
  autoQuality() without dt returns autoQ() because game's 88_menu.js qAuto() calls it), 00_core.js block (QP ao/bloom/prMin/fpsLo, autoQ: desktop high / phone medium, ACES grade patch),
  MAIN 90_main.js by hand (postFX after render; Q.fpsLo/Q.prMin in auto-res). 88_menu.js: NOT edited (game's qAuto handles it). Copy now = main for 90_main/88_menu.
  A/B test of lower hemi/higher exposure: marginal -> KEY kept. Texture array is now 114 layers (others' defTiles) = 179 MB on high: CHECK medium memory.
  main6 verification run started (tmp/viewsM.json).

## Resume log (9th process, 22:50)
- main6 (19:22) only produced spawn (OK). Found unintegrated weathering streaks + lawn dry patches in copy 10_atlas.js (untested).
- Texture array is now 150 layers (others' defTiles) = 227 MB at 512. ADDED texMB budget per preset (QP low 60 / medium 150 / phone-medium 125 / high 320):
  loadTextures steps layer size 512→448→384→320→256 until it fits; TEX.want = requested size (texQuality compares against it).
- Synced others' work; snapshot; run c1 (tmp/viewsC1.json, log tmp/c1.log): before/after views (spawn mythos platanos station kefalari alsos facade gold night), medium, nohud.
- NEXT: look at c1; integrate; build before/after composites (base_* vs c1_*) into docs/img/mats/ + MATERIALS.md section; then parks/grass/trees push.
- 23:10 WRITTEN (copy, untested): 3-D GRASS in 82_sky.js (GRASS section, updateGrass() from updateSky): one instanced Lambert draw, tufts on a grid ahead of camera,
  HF render target now RGBA (B = top of lawn-photo surface, A = dry grass, clear -1000 via alpha trick); 10_atlas.js grassLut (256x1 R8 tile->1 grass/2 dry, writeGrassLut in writeLut)
  + TEX.avg[photo] mean colours. Restarted run c1 with grass + lawn view. tools/tex/beforeafter.py <prefix> names... -> docs/img/mats/ba_<name>.jpg.

## Resume log (10th process, Nov 24 13:12)
- Main unchanged since Nov 21 22:50; ORDERS.md unchanged (last mats orders: 12:50 overhaul, 13:05 parks). c1 run of Nov 21 died after load (no shots).
- No rsync on this machine: snapshot with `rm -rf snap/gk3 && cp -a gk3 snap/gk3`.
- 13:20 re-running c1 (texMB budget + weathering + 3-D grass, untested) -> shots c1_*, log tmp/c1.log.
- 14:50 c1 (killed by my own 3500 s timeout: queue 30 min + load 4 min + ~4 min PER VIEW now) gave spawn/mythos/platanos/station: no visible errors in shots;
  BUG: 3-D (dry) grass blades grew on asphalt (road 1-2 cm above lawn/scrub polygons, threshold 7 cm). FIX in copy: non-lawn surfaces enter HF.R +2 cm, threshold 1.2 cm.
  Use timeout 7100 and <= 8 views per run. MATERIALS.md overhaul section drafted in tmp/doc_overhaul.md (insert as §1a with before/after images).
- 14:55 run c2 (tmp/viewsC2.json: lawn alsos spawn facade kefalari gold night spawnB[A/B hemi*0.72 expo*1.12]) started, log tmp/c2.log.

## Resume log (11th process, Dec 4 22:00)
- New ORDERS (Dec 4 22:00): MASTER_CHECKLIST line C1 is mine ("look like a video" at 6 viewpoints junction/Kassaveti/Starbucks courtyard/Platanos/station/Alsos, phone >=30 fps, desktop >=60).
- c2 of Nov 24 never ran (no shots). Synced others' work into copy (owned 10_atlas 82_sky tex 00_core). Main still has my v7 (Nov 21).
- 22:03 run v1 (tmp/viewsV1.json = the 6 C1 viewpoints + spawn + gold, shots v1_*, log tmp/v1.log) on snapshot of copy (texMB budget, weathering, 3-D grass w/ asphalt fix).
- 22:05 WRITTEN in copy (after v1 snapshot, untested): alpha-to-coverage for cut-outs (GK_A2C when the canvas is multisampled; #undef OPAQUE; a2cOK()),
  fake street reflection in glass (virtual facade row 9 m away, height from gkCany; window grid) in GK_FEXTRA. Test both in the next run (v2).
- 22:08 killed v1 (still queued); re-snapshot with A2C + glass street reflection -> run v2 (same views, tmp/viewsV1.json, log tmp/v2.log)
- 22:14 WRITTEN + put into the waiting v2 snapshot (v2 browser not started yet): coverage-preserving, alpha-weighted, linear-light mip chain for every cut-out layer
  (mipChain() in 10_atlas.js; replaces the shader's alpha*(1+0.25*lod) hack that turned far leaf cards into solid squares), uploadLayer() uses it too (late defTile, cut flag);
  in-game benchmark gkBench() / index.html#bench in 82_sky.js (7 views, avg + 5% low fps, pr, draws, tris; window.__bench + panel).
- 22:16 run v2 restarted with tmp/viewsV2.json (C1 views + grade A/B kassavetiG + gold + bench) via tools/tex/mrun.sh (retries slot waits); snapshot = copy incl. mips/bench/grade.
- 22:17 also in copy+snapshot: post composite now reads the frame (no blending) with optional grade BL.grade=[sat,Scurve,gain] (identity default) + BL.fx=[sharpen,grain];
  T.white macro .12 (lm-junction/lm-kassaveti use T.white a lot = flat colour); near shadow cascade every Q.shEvery frames (MOBILE medium = 2), sun.shadow.autoUpdate=false.
  tools/tex/imgstats.py: photos ref/r*.jpg p95 0.75-0.90, sat ~0.25; game shots p95 0.60-0.72 (highlights dim), sat 0.33-0.42 (too saturated) -> kassavetiG A/B in v2.
  v2 (tmp/viewsV2.json) waiting for a slot via tools/tex/mrun.sh. NEXT: look at v2 shots -> pick grade, bake into tone-map chunk or keep in post -> integrate.

## Resume log (12th process, Dec 5 02:17)
- Machine restarted; v2 never ran. CAREFUL: syncwork.py owned paths are relative to gk3/ (js/10_atlas.js js/82_sky.js js/00_core.js tex) — calling it with gk3/js/... overwrote my copy;
  restored my 3 files from snap/gk3 (22:15-22:17 versions = all unintegrated work). Main 00_core.js unchanged since Nov 21 (only my diffs).
- 02:21 run v2 (tmp/viewsV2.json, log tmp/v2.log) on fresh snapshot.
- 02:33 v2 DONE, no errors (machine fast now: load 30 s, ~15 s/view, whole run 10 min). Shots v2_* (HUD still visible: nohud CSS ids outdated).
- 02:40 **INTEGRATED v8** (10_atlas.js, 82_sky.js via integrate.sh; 00_core.js via sync_core.py): texMB budget, weathering, 3-D grass, A2C, glass street reflection, cut-out mip chains, gkBench, post grade hook (identity), shEvery, SETTINGS.phone.
- FINDING: asphalt in shade renders sRGB 24-30 vs photo r16 57-60: three's ACES fit has a very strong toe (f(0.047)=0.0125) -> shadows crushed, too contrasty/saturated = "CG look".
  NEXT: CustomToneMapping (photographic curve: linear 0.92 slope to knee .25, exponential shoulder, tiny toe) + rebalance sun/sky ratio; A/B in one run (renderer.toneMapping switch).
- 02:36 t1 A/B (shots t1_*: kassaveti/junction/night with A = old ACES, T = stronger toe): photographic curve wins (shade asphalt 49-53 vs photo 57-60; ACES 24-30; sat .22 vs photos .12-.30).
  Chosen: CustomToneMapping gkCurve(k .25, slope .92, toe .01); night ambient lowered (hemiI .055/.085, moon .085, expo .80). soil <- PH forest_ground_04 (dusty Attic soil, 3.15 m, rep 1.19), tex rebuilt (build4.log).
- 02:37 run t2 (tmp/viewsT2.json) to verify before integrating.
- 02:45 t2 OK (no errors; shots t2_*: 6 viewpoints + dusk + night). **INTEGRATED v9** from snap/gk3 (NOT the copy, which already has untested SSAO): photographic tone curve,
  night ambient, soil=forest_ground_04 + rebuilt tex/. base.md5 refreshed.
- WRITTEN in copy (untested): SSAO for Q.ssao (high only): scene.onBeforeRender pre-pass (MeshNormalMaterial override + DepthTexture, ~half res capped 560 px high),
  Alchemy-style AO 12 samples R .9 m, depth-aware blur, world shader GK_SSAO depth-aware 4-tap upsample, multiplies indirect only. Debug: SAO.debug=true; off: SETTINGS.ssao=false;fxQuality().
  run s1 (tmp/viewsS1.json, high, snapshot work/mats/snap2/gk3 via GK_SNAP) queued after t2.
- 03:08 s1/s2 (high, shots s1_*, s2_*: SSAO on/off/debug, 6 viewpoints, gold, Starbucks interior): no errors. SSAO R 1.1 K 2.0, foliage/cut-outs excluded, depth-match fade.
  **INTEGRATED v10** (SSAO on High; default indoorExposure .7 — interiors set their own per room). Pre-pass ~95 draw calls on top of ~230.
- NEXT: MATERIALS.md (§0 C1 status, §1a overhaul table, tone curve, SSAO, memory numbers, soil row); then a MAIN verification run; then phone-preset run.
- 03:11 mainP (MAIN snapshot, phone preset 390x844, shots mainP_*): 8 views no errors; phone layers now 320² (173 layers, 96.9 MB of the 125 MB budget).
  MATERIALS.md updated (§0 C1 status incl. tone curve + SSAO rows, §1a overhaul, soil rows, §8 memory, §11 verification).
- NEXT: ground wear in the world shader (grime where ground meets walls/kerbs via HF occ, stains/blotches, dry leaves under crowns via HF foliage height).
- (timestamps above corrected from file mtimes: t2 02:45, v10 + s2 03:08, mainP 03:11.)
- 03:14 run w1 (tmp/viewsW1.json, high, snapshot snap2/gk3 = copy with untested ground wear: HF-occ grime, blotches, stains, dry leaf litter under crowns via gkLt).
- 03:20 w1 done (no errors): leaf litter under crowns visible but uniform "confetti" and too bright; grime/stains subtle. Tuned: leaves cluster at kerbs/wall bases (HF occ) + drifts, darker tan.
  ADDED (copy, untested): wet ground after rain — U.wet (10_atlas.js defines it), SKY.wet from URL ?wet=1, SETTINGS.wet overrides, 0 indoors; porous darkening, water film gloss,
  puddles in hollows/kerbs (flat mirror normal, sharp sun glint, street/sky reflection via the glass reflection path), covered ground (HF roof/balcony/canopy) stays dry.
- 03:22 run w2 (tmp/viewsW2.json: dry leaves + wet at 6 views, gold, night).
- 03:30 w2/w3: wet reflections first showed the virtual-facade window grid as vertical stripes -> wet ground now a rough mirror (soft roof line, no window grid,
  canopy reflects dark under crowns, lamp/shop light pools at night). Leaves: base density .3. w3 shots OK, no errors.
- 03:35 **INTEGRATED v11** (10_atlas.js, 82_sky.js): ground wear (grime at wall/kerb bases, blotches, stains, leaf litter under crowns) + wet ground (SETTINGS.wet / ?wet=1).
- 03:36 run m3 (MAIN snapshot snapM, high, 6 viewpoints + wet Platanos/station).
- 03:41 m3 (MAIN, high) 8 views, no errors; MATERIALS.md §0/§1a + ORDERS_DONE entry written.
- 03:50 foliage grade: photos' foliage saturation 0.20-0.31, game 0.44-0.53 -> GK_LEAF desaturate (mix .66) + crown-interior AO .8 (f1: sat .26-.32). Ground bounce (uGlowC) now
  AO-occluded on leaves. Copy synced with main (syncwork owned: js/10_atlas.js js/82_sky.js tex). Run f2 (3 views) to verify the bounce change.
- 03:49 **INTEGRATED v12** (10_atlas.js): foliage grade + crown AO + occluded bounce. 03:51 MAIN checks p2 (phone) and l2 (low preset) 0 errors. MATERIALS.md + ORDERS_DONE updated.
- 03:55 asphP (PH asphalt_02) had a wide black crack that repeated every 3 m on older side streets + patch decals (seen at Platanos/spawn/r16 match):
  build_layers.py FIX table + strip_swap (band replaced by clean ground from the same photo, stays tileable; colour + normal). Rebuilt -> tmp/texout3 (only the asphP cell
  changed beyond webp noise), copied into the copy's tex/. Run a1 (platanos, spawn, kassaveti).
- 03:57 **INTEGRATED tex/** (asphP crack removed; a1 shots OK, 0 errors). MATERIALS.md rows + ORDERS_DONE note.
- 04:00 notes to interiors (shop interiors too bright from the street, no reflective glass) and streets (Kassaveti east clay pavers) in ORDERS_DONE; MATERIALS.md §11 updated.
  State: main == copy for js/10_atlas.js, js/82_sky.js, js/00_core.js, tex/. NEXT ideas: leaf edge-on haze (fade by |N.V|), softer High shadow filter, clay-paver layer if asked.

## Resume log (13th process, Dec 5 06:40)
- State: main == copy (10_atlas, 82_sky, 00_core, tex). No new orders for mats since Dec 4 22:00 (C1). No critic report on C1 yet.
- Looked at c1_m3 sheet (docs/img/mats/c1_m3.jpg) vs refs: biggest CG cue in my area = procedural fbm sky clouds + saturated sky. Plan:
  (1) photographic cloud layer from a Poly Haven *_puresky HDRI (tools/tex/skyclouds.py -> gk3/tex/sky0.jpg, fisheye R=density G=shade), lit per time of day in SKY_FS; fallback fbm.
  (2) flat-colour surfaces at the 6 viewpoints (Platanos red paving, tactile) -> find tiles, add detail. (3) docs + integrate after each.
- 06:55 WRITTEN (copy): photo cloud layer (SKYU.uCloudTex/uCT/uCloudRot/uCov, SKY.cov 0.55, SETTINGS.clouds / ?clouds=), tex/sky0.jpg from tools/tex/skyclouds.py (kloofendal_48d). Run k1 (tmp/viewsK1.json, shots k1_*) started.
- 07:00 k1 OK (no errors): photo clouds look real but soft at 1024 -> sky0.jpg now 2048 (from 4k HDR, 541 KB); zenith desaturated (KEY.zen e>=4). NEW layers redSlab (terracotta_floor_tiles) + redPav (brick_pavement_04) in build_layers.py; PHOTO_SUB in 10_atlas.js turns streets' painted 'redtile' into redSlab (opt-out keepPaint, auto-revert if photo missing). tex rebuilt (tmp/texout4, 50 colour/43 normal layers, 8.4 MB + sky 0.54 MB). Run k2 (tmp/viewsK2.json).
- 06:55 k2 OK (no errors; shots k2_*: sunset clouds pink-lit, skyUp sharp, Platanos red tiles photographic). **INTEGRATED v13** (from snap/gk3): photo cloud layer + tex/sky0.jpg (2048), zenith desaturated, redSlab/redPav layers + PHOTO_SUB redtile->redSlab, tex/ rebuilt. CREDITS appended (sky HDRI, terracotta_floor_tiles, brick_pavement_04).
  Copy has UNTESTED: leaf edge-on fade (GK_LEAF gkEdge in GK_FMAP), clear zone round the sun disc in the cloud layer. Next run k3.
- 06:59 k3 OK (0 errors): leaf edge fade subtle, harmless; sun clear-zone looked like a round lens hole in a big cloud -> SKY.cloudOff=0.89 puts the sun on the clearest meridian of the photo (density .12 vs .43), smaller softer hole, drift = small oscillation. Run k4 (tmp/viewsK4.json).
- 07:02 k4 OK (0 errors): sun now in clear sky; but the photo-sun inpaint left an elliptical ring -> skyclouds.py fill rewritten (fine-to-coarse normalized conv., ragged clear fill). Plane bark: build_layers bark con 1.45 sat .95, P('bark') rep [.92,.81] (photo covers ~1.2x1.6 m of trunk: visible camouflage patches). tex rebuilt (tmp/texout5). Run k5.
- 07:05 k5 OK (0 errors): sun area clean, plane trunks show camouflage bark. **INTEGRATED v14**: leaf edge-on fade, SKY.cloudOff + soft sun clear zone, new sky0.jpg (clean inpaint), bark regrade+rescale, tex rebuilt.
- 07:11 g1 A/B (contrast): game p5 .14-.22 / rms .13-.17 vs photos p5 .06-.09 / rms .19-.26 -> post grade S .35 gain 1.03 sat .93 (BL.grade default; S eased at night). Lower hemi+higher expo (V2) made it worse. Run g2 (C1 views + gold/dusk/night).
- 07:15 g2 OK (0 errors; C1 sheet docs/img/mats/c1_g2.jpg, rms contrast .17-.23 now). **INTEGRATED v15** (82_sky.js: default post grade [.93,.35,1.03], S eased at night). Copy has UNTESTED: RG8 cloud texture + tex/sky0m.jpg (1024) for phones/low.
- 07:20 p3 (copy, phone flag, 390x844): RG8 cloud map from tex/sky0m.jpg (1024) renders (skyUp, Platanos, sunset clouds), 0 errors; 320² layers, 174 layers, 97.8 MB.
- 07:23 h1 (copy, High 900x420, C1 views + skyUp/gold/dusk/night): RG8 2048 path renders, 0 errors; 512² layers 260.7 MB, 134-305 calls, 0.85-1.25 M tris. Sheets docs/img/mats/c1_h1.jpg, c1_p3.jpg.
- 07:24 **INTEGRATED v16** (82_sky.js + tex/sky0m.jpg): cloud map is RG8 (11 MB -> was RGBA 22 MB at 2048²), phones/Low load the 1024² map (2.8 MB GPU, 0.2 MB download). MAIN phone check m4 running.
- 07:27 MAIN m4 (phone, 390x844): clouds from sky0m.jpg render, 0 errors. Seen in m4/p2 (also before v14, so not the edge fade): pale see-through SQUARE leaf cards + straight
  card borders on crowns (cards are windows into a tileable foliage photo; deep mips = dithered uniform square). WRITTEN (copy, untested): GB.build() tags leaf-card corners
  (attribute aCard, only on geometries with leaf tiles, GB.card[] set by 10_atlas for leaves/leafPine/leafCypress/leafOlive/leafOrange, not palm), GK_LEAF clump mask
  (rounded-square + noise outline) multiplies the cut alpha. Runs p4 (phone A/B vs m4) + l1 (High, crownUp/trunk/kassaveti/platanos/alsos).
- 07:50 leaf debugging (phone Platanos): clump mask removed the straight card borders (p4) but the pale veil stayed; debug views d1/d2 (GK_DBGL 1-5: coverage 1,
  texel + vertex colour normal) and d3 (sun off -> region dark saturated green; hemi off -> unchanged) => Blinn-Phong grazing Fresnel specular on fake leaf normals.
  GK_LEAF specularStrength 0.2 (p6: region sat .14 -> .29, veil gone). Also leaf normals mirrored by view component when facing away (underside not lit like top).
  l3 (High, 7 views) + p6 (phone) 0 errors.
- 07:55 **INTEGRATED v17** (10_atlas.js + 00_core.js GB.build() via sync_core.py): leaf clump outline (aCard), leaf specular 0.2, back-side leaf normals, GK_DBGL debug views.
  MAIN checks m5 (phone) + m6 (High C1 + gold/dusk/night) running.
- 08:00 MAIN m5 (phone 4 views) + m6 (High, C1 + gold/dusk/night) 0 errors; sheet docs/img/mats/c1_m6.jpg. State: main == copy for js/10_atlas.js, js/82_sky.js, tex/,
  00_core.js renderer block + GB.build(). ORDERS.md unchanged since 02:31 (nothing new for mats). NEXT ideas: same clump outline for leaf shadows (cutDepthMat still
  casts square card shadows), cloud shadows on the ground, redPav use by streets.
- 08:15 order (commander 08:05): BENCH_VIEWS starbucks -> [159.0,1.7,70.0,166.0,3.5,37.5]; s7 (High) + s8 (phone) 0 errors; **INTEGRATED** 82_sky.js. Docs + ORDERS_DONE updated.
