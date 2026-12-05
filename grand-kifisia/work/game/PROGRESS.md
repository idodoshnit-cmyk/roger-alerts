# game agent — PROGRESS (movement / camera / HUD / menus / missions / ambience)

Private copy: work/game/gk3. Shots: work/game/shots. Test scripts: work/game/tests/.

## Plan (milestones)
1. [ ] 80_player.js: velocity-based controller (sub-stepped collision, curb smoothing, slide), SmoothDamp camera (on foot / indoors / car), FRAME_HOOKS.
2. [ ] 90_main.js: touch input (floating stick + drag-look inertia), keyboard/mouse, main loop with __gk.step(dt) for scripted tests. boot() untouched except my lines.
3. [ ] 85_hud.js: HUD (radar w/ GPS route, cash anim, health, clock, objective, subtitles w/ speaker, toasts, edge objective arrow, onboarding).
4. [ ] 86_map.js: vector map (Path2D), routing on ROADS graph (route()), pan/zoom big map, waypoint.
5. [ ] 87_missions.js: mission framework + 6 missions + dialogue + shops + interactions.
6. [ ] 88_menu.js: title menu, pause tabs (MAP/BRIEF/STATS/SETTINGS/CREDITS), persistence (SAVE), new game confirm.
7. [ ] 84_ambience.js: WebAudio ambience + footsteps + stingers.
8. [ ] index.html: markup + CSS (local fonts in gk3/fonts/), responsive portrait/landscape, lefty.
9. [ ] Verify: movement tests 30/120 Hz, all missions scripted, screenshots 844x390 + 390x844. docs/GAMEPLAY.md, CREDITS.md. Integrate.

## Decisions
- 85_hud_missions.js is split into 85_hud.js, 86_map.js, 87_missions.js, 88_menu.js (old file deleted from main at integration; index.html script list updated).
- Fonts shipped locally (OFL): gk3/fonts/*.woff2 (Bebas Neue, Inter variable, Barlow Condensed 600/700) — no Google Fonts link any more.
- Kept globals other modules use: player, ph, input, keys, camYaw, camShake, hurt(), subtitle(), banner(), objective(), sfx (theirs), INTER contract, running, sheet()/closeSheet(), openShop(), mission, startMission(), endMission(), use(), useTarget, window.__gk (extended).
- #play stays the element that starts the game (harness clicks it); #loadTxt, #sheet kept.

## Status log
- 15:00 read all docs/code, baseline shots (work/game/shots/base_*). Fonts fetched from npm (@fontsource).
- 20:15 RESUMED (session 2). State found: work copy has UNTESTED drafts of 80_player.js (controller+camera+save), 85_hud.js, 86_map.js (vector map, route(), GPS, big map),
  87_missions.js (events, shops, dialogue, interactions, mission framework). NOT yet written: index.html (new markup/CSS), 90_main.js (input+loop), 87b_mission_data.js, 88_menu.js, 84_ambience.js.
  Nothing integrated yet. Synced copy from main (mats+chars changes; boot() in 90_main.js changed by mats -> keep main's boot()).
  PRIORITY NOW: write the 5 missing files minimal-but-complete, one harness run, INTEGRATE, then iterate in small integrated steps.

## OWNER UPDATE (from the project lead — newest demand, act on it)
- The owner again: "improve the control of the player". Treat movement/camera/touch feel as your first deliverable; integrate it into MAIN as soon as it is clearly better than what is there.
- "Add guns": a separate weapons bot will build js/81_weapons.js (paintball markers and toy blasters only — see the Weapons rule in docs/OWNER_BRIEF.md). Give it clean hooks and document them
  in docs/GAMEPLAY.md: registerAction({id,label,key,onDown,onUp,visible}) for extra touch buttons/keys, a HUD weapon/ammo slot, setAimMode(on) for an over-the-shoulder aiming camera with a reticle,
  and a way for missions to equip/holster. You do not build the weapons themselves.

- 00:50 (Nov 21) RESUMED (session 3). Found MORE than the log said: work copy ALSO has index.html (new markup/CSS, 377 lines) and src/90_head.js + src/90_tail.js
  (input + main loop + debug hook), assembled into gk3/js/90_main.js by work/game/tools/build_main.py (boot() is taken verbatim from MAIN; `--main` writes MAIN too).
  Still missing: 84_ambience.js, 87b_mission_data.js, 88_menu.js. Nothing integrated, nothing run yet. Main changed only in mats files (atlas/sky/tex).
  NOW: write the 3 files -> one harness run -> integrate (delete main 85_hud_missions.js, replace index.html (I own it), build_main.py --main).
- 08:50 (Nov 21) RESUMED (session 4). Wrote 88_menu.js (MENU, openMenu/closeMenu/menuTab/menuKey/menuMapInfo, titleReady, startGame, newGame w/ in-page confirm, openingCinematic 4 shots).
  Fixed: stationFront name clash with 30_buildings (renamed stationDoorPt in 87b), radar never initialised (radarResize in startGame), #wslot markup added (hudWeapon), dlgOpen body class hides pads/keys.
  Smoke test (tests/smoke.js) passes with 0 errors at 844x390: title, play, walk, HUD, all 5 tabs, dialogue, gyro intro. NEXT: portrait run + gyro playthrough -> INTEGRATE.
- 09:10 INTEGRATED into main: index.html, 80_player, 84_ambience, 85_hud, 86_map, 87_missions, 87b_mission_data, 88_menu, fonts/, 90_main (build_main --main, boot verbatim); deleted main js/85_hud_missions.js. Backups of previous main files in work/game/tmp/*.prev.*. Smoke on main: 0 errors. NEXT: scripted playthrough of all 6 missions, GAMEPLAY.md, CREDITS fonts.
- 10:30 IB students (tag labels via hudTags, linesOnly dialogue, fallback spawner on 'start' event), docs/GAMEPLAY.md written, CREDITS fonts appended. Waiting for browser slot to verify IB (tests/ib.js), then integrate 85_hud/87/87b/88/index.html.
- 12:50 UTC (Nov 21) RESUMED (session 5). IB students (85_hud hudTags, 87 linesOnly, 87b ibStudents, 88 'start' event) were NOT yet in main. Synced copy from main (21 files), .ntag CSS added to MAIN index.html + copy.
  New orders (ORDERS.md 12:50): interiors+game "every shop enterable, Enter <name>, test 10 shops" -> tests/shops.js; cars "driving much simpler" -> my part = touch layout (one-finger steer, auto-gas, big brake, auto-reverse) + car camera.
- 13:25 written in copy (NOT yet integrated, test queued: tests/all.js = shops.js 844x390 + drive.js 390x844, log tmp/all_a.log):
  one-finger driving (90_head joySet car rail steer; 80_player readStick auto-gas while thumb down, CARX{t,exit,cruise}; carBtn exit-at-speed auto-brake; index.html big BRAKE pad, bCar.ready pulse;
  85_hud ONB_DRIVE hint; 88_menu setting autoGas), map search (88_menu mapFind + #mapFind CSS), districtName shows INTERIORS name indoors. GAMEPLAY.md updated.
  NEXT: read all_a.log + shots -> fix -> integrate 80/85/86/87/87b/88 + 90_main(build_main --main) + index.html (hand-merge into MAIN: CSS blocks + bBrake markup).
- 17:50 UTC RESUMED (session 6). Found: cars integrated their own one-finger/auto-throttle driving (72_driving DRV.auto/setAutoThrottle/exitReq) and shared edits in MY main files
  (90_main joySet, index.html #bBrake layout, 80_player portrait car boom); chars integrated IB students with sprite tags + castDialog (p.dialog).
  RECONCILED copy: 80_player = main's; dropped my CARX auto-gas/exit-at-speed + ONB_DRIVE (duplicates); menu toggle now calls setAutoThrottle; hudTags only for n.domTag (my fallback students);
  joySet keeps my rail (linear, cars do curve); index.html = main + brake label/ready pulse/mapFind CSS. Synced 18 files from main.
  Testing a frozen snapshot (work/game/snap, tests/run_snap.sh <pfx>, log tmp/all_<pfx>.log) so I can keep editing gk3 while it queues. Run 'c' queued 17:55.
  NEXT: integrate after 'c' passes; then ORDER 13:10 smooth movement (accel/decel curves, turn-in-place, start/stop blends, fades for car/shop transitions).
- 18:15 copy also has: speed as critically damped spring (sdamp; player.spdV) for eased starts/stops, turn-in-place pivot from standstill (10.5 rad/s, speed held ≤0.12-0.9 until facing),
  TF screen dip (90_head tfTick/tfDip, own overlay z18) for entering/exiting cars incl. following the auto-stop of DRV.exitReq. New test tests/feel.js (in all.js). Run 'd' queued (snapshot).
- 18:42 INTEGRATED into main: index.html, 80_player, 85_hud, 86_map, 87_missions, 87b_mission_data, 88_menu, 90_main (build_main --main equivalent: work build + integrate.sh).
  Verified on snapshot before: tmp/all_d.log (16 shops entered via "Enter <name>" -> counter -> order -> leave: 14/16 full OK; Bank sells nothing (paid 0), ΟΠΑΠ counter next to door;
  0 errors), FEEL 30/60/120 Hz: 90% run speed in 0.37-0.38 s, stop in 0.40-0.42 s, 180° turn in place 0.30 s with ≤0.10 m drift; tmp/drv_e.log 390x844: tap Car -> dip -> in car,
  auto-throttle drive, brake+reverse, exit at speed -> on foot, map search ok, 0 errors. Added after the test (syntax-checked only): initial body.touch/kb class (no pad+legend overlap
  before first input), walking hints paused while driving. Smoke on MAIN 390x844 queued (tmp/smoke_m6.log).
- 19:20 copy (NOT integrated yet, needs tests/f.js run): indoor minimap draws the interior floor plan (IN.alive.segs) + gold/blue dots for counter/door; useTarget picks the
  NEAREST option (mission step first) so "Leave" beats "Order" at a door next to a counter; xactBuild()/xactKey() implemented (registerAction buttons in #xact above the pad + keys;
  weapons noted it was missing). Waiting for smoke_m6 (main) -> missions_m6 (chained, main) -> then run tests/f.js on a snapshot.
- 22:50 UTC RESUMED (session 7). smoke_m6/missions_m6 never ran (session cut). No new orders for game since 13:10. Main unchanged in my files except mats edit in
  90_main loop (postFX + Q.fpsLo/prMin) -> merged into src/90_head.js. Synced 21 files from main. Copy still holds unintegrated: indoor minimap plan, useTarget nearest,
  xactBuild/xactKey (+#xact CSS, keydown/keyup hooks). NEXT: one combined snapshot run (tests/g.js = shops+xact+missions) -> integrate.
- 13:15 UTC (Nov 24) RESUMED (session 8). Main untouched in my files since Nov 21 (only 89c_lm_ralphlauren changed; synced). No new orders for game.
  Copy still holds unintegrated: indoor minimap plan, useTarget nearest, xactBuild/xactKey, cam look-ahead pivot wall clamp, big-map label collision.
  Running tests/g.js on snapshot (log tmp/g8.log, shots g8*); first attempt died waiting for a browser slot (my timeout 1500 too short; slots held 30+ min by others) -> rerun with timeout 5400. NEXT: if clean -> integrate; then g2.js (portrait drive + map labels).
- 14:10 copy (after the g8 snapshot, untested): big-map STREET style (light street-atlas look, owner: "map exactly like Google Maps") as default + NIGHT toggle
  (86_map MAPTHEMES/MT/setMapStyle/mapStyleName, bigMapDraw wraps bigMapDraw0; radar always night), map-tab button mSty + Settings "Map style", light panel CSS
  (#tabBody.mapLight in index.html), search-result highlight ring (BM.hl). tests/g2.js shoots both styles at 3 zooms portrait+landscape.
- 22:05 UTC (Dec 4) RESUMED (session 9). New owner items 18+19 + MASTER_CHECKLIST: my lines G3 (map close ✕/outside/back/Esc/M, waypoint, search, GPS route map+minimap+arrow+distance, clear on arrival),
  D2 (phone control), G1 (missions end-to-end), G2 (intro/menu/map style), G7. g8 run (Nov 24) failed: page.screenshot timeouts under load (1/16 shops) -> nothing integrated since Nov 21 18:42.
  Synced copy from main (19 files; removed stale models anims/michelle/rpm from copy -> work/game/tmp/stale), index.html = main + my #xact + mapLight CSS.
- 22:20 snapshot run tests/h.js h1 (log tmp/h1.log) = gate for integrating the Nov-24 copy work (shops/xact/missions/maps both styles).
- 22:45 G3 written in copy (snap2, test tests/map3.js chained after h1 -> tmp/m3a.log): quick map (radar tap / M) = floating panel over dimmed game (#menu.qm + #menuBack),
  big gold ✕ (#mapX), tap outside (#menuBack), phone Back (history.pushState while a menu is open; popstate closes), Esc/M/Backspace, MENU button -> full tabs (menuFull()).
  Route card (#mapInfo.route: name, distance, ETA, via street, CLEAR, GO). Turn-by-turn: route() returns rs[] (road per segment), navManeuvers()/navText()/gpsNext() in 86_map,
  HUD banner #nav in new #topc column (85_hud hudNav, icons NAVIC). Radar shows a "MAP" tag. Resume button has ✕ and is bigger.
- 22:10 (real clock; earlier entries this session have wrong times) FOUND+FIXED a real bug: route() Dijkstra used Float32Array distances -> popped double d > float32 dist[v]
  -> nodes skipped -> most routes returned null -> GPS fell back to a straight line through buildings. HOTFIXED IN MAIN (86_map.js one line, Float64Array; base.md5 updated).
  Offline route/turn test: tests/node/nav.js (no browser). Also in copy: bigMapFit (search frames whole route), turn rings on big map, fling inertia. snap2 refreshed.

## QA-GATE round 1 (MAP + PLAYER CONTROLS, implementer)
- 07:24 UTC Dec 5: analysis done (spec docs/qa/mapctl_SPEC.md read, diag read). Synced 21 non-owned files from main. Starting implementation in copy:
  order = index.html overlay/scrim/X/cluster CSS -> 88_menu overlay manager (uiTop/uiClose/back guard) -> 90_main input (tap rule, stick zone, stick map) ->
  80_player (direction lock, auto-follow, cam substeps) -> 87_missions (leave-first, beams via USE, close-as) -> 86_map/85_hud nav+search -> tests qa/impl.
- 08:40 UTC QA-GATE r1: 86_map.js navigation rewritten (snap with LOS + 3x3 edge retry, no straight-line fallback, junction/name-change turns, banner text, arrival at <=3 m / USE label, reroute 1 s, indoor banner, confirmed-last wins, search index with aliases, tap = select + dashed preview + GO, UI-aware fit, label collision with UI/player). 85_hud.js: banner from navBanner (0.5 s text hold), pointer at route lookahead, radar zoom exp smoothing, CAR->Exit indoors, hudRects(). probe.js: boots, no console errors (only GL ReadPixels perf warnings). Running A.js (landscape) + missions wrapper.
- 08:50 UTC QA-GATE r1: synced 35_interiors / 82_sky / 89b / tex from main (tools/syncwork.py; my owned files unchanged on main since base). Acceptance scripts written in work/game/qa/impl/ (A.js, B.js, C.js, D.js, G1.js, lib.js). Results so far: missions wrapper on the work copy = school + valet complete, fail->Retry works, 0 errors (baseline: school only). C3 stick table exact (17/17). C1 found: car pad gaps (fixed: H-BRAKE right 200 / portrait [96,176], GAS Ø64 portrait), subtitle lane over AIM/RELOAD at 740 px (fixed: lane ends 12 px left of the cluster), weapon slot over the radar at 360 px (fixed: name hidden < 400 px). ORDERS.md: lm-junction Mythos fence, interiors (till/fades/IN.ret), drive (camYaw snap, pad), weapons (selectors).
- 08:40 UTC real clock (the two entries above carry guessed times) QA-GATE r1: A.js landscape run 1 -> accept/A_L.json: A1 all 3/3 except "shop x" (test artifact: openShop() from the street walks into Mythos first, so the sheet only opened on the 3rd try; opener fixed to enter first), A3 43/43 + 57/57, A8 5/5, A9 ok.
  FIXED from it: (1) #uiX morph animated the button box itself (rotate/scale) -> 37/49 hits while it ran; now only the glyph <span> animates, the 52x52 box never moves. (2) guards (reopen 300 ms, HUD 250 ms, tap length) now use the events' own timestamps (inT/uiNow in 88_menu) so a long frame cannot drop a tap (A6 radar 19/20).
  A4 test fixed (points were inside the frame: CAR and the stick centre are not "outside"; now each control clipped to the outside strips, controls wholly inside the frame tapped through the panel). Queue started: B L, D, G1, A L (accept/logs/queue1.log); C.js still running (C1 was run before the pad CSS fixes).
- 09:00 UTC QA-GATE r1: B L run (old 86_map): B1 30/30, B3 24/24, B4 6/6, B5 9/10 (ISA: fit clamped by minS + pan clamp), B6 11/12 (one mission label dropped at 2.4 px/m), B7 400/400 + 35/35 routed but 5 pairs crossed a building on a footway edge from the data.
  FIXED: footway segments that cross a building (camRay) are never walked or snapped to (navSegBlocked, lazy cache); fit may go to 0.6x the whole-map zoom and the pan clamp always allows the fitted centre; mission labels try 12 positions. 80_player: auto-follow idle (1 s after a drag) counted in game time, not wall time.
  Tests added: C7 corner, C9 feel at 20/30/60 Hz, B8 pointer (inside the B10 walks), A10 soak (A10.js). Quick re-check B2/B5/B6/B7 running (B_quick_L.json); chain2: C re-run (C1,C2,C7,C9,C11 -> C_r2.json), then A P, B P, A10.
- 11:40 UTC Dec 5 RESUMED (QA-GATE r1, new session; the box rebooted, chain2/queue runs of 09:00 died mid-C). Synced 00_core, 10_atlas, 82_sky, 89c, kifisia_map.json from main
  (owned files untouched on main). Re-running A L/P + B L/P (accept/logs/r1b/). Next: D5 (no movement 2 s after exit, re-enter prompts), D4 347/432 exit spots, C1 car/armed at 740/360.
- 12:00 UTC fixes in copy: (1) 80_player: the direction lock survives transition freezes while the thumb is held (D5: after a walk-out the held stick kept
  re-latching to the new camera and walked back into the door, moved2s 0.01 m); (2) 87_missions exitSpot: "connected" = within 1.6 m of any walkable
  street/footway SEGMENT (was: of a node), search radius 70 m (Starbucks courtyard), ISA campus counts as connected, cached per interior -> D4 463/464 (+21 doors
  outside the playable area, N/A); (3) 90_main carBtn + 80_player player.autoWalk: §7.1 walk to the door (2.4 m/s, ≤ 0.6 s, camera eases to the car heading
  ≤ 240°/s) before the full dip; (4) 86_map: no duplicate label when a badge is selected; (5) WORK COPY ONLY, NOT MY FILE: 89a_lm_junction.js MY.encL
  [2.97,4.16,5.35] -> [2.97,3.87,4.77] (left wind-screen box ends at the door's left edge as in mythos_01; table/heater/decal moved inside) — lm-junction has not
  answered the 08:45 order; the gate must take this file from my copy or have lm-junction apply it.
  Tests: B10 and G1-2 rewritten to step the game deterministically (real touch for the stick; 0.2 s of game time per steering update) — in real time the loaded box
  ran ~0.25 s of game per wall second and every walk timed out. D7 now its own check (EXIT tap, stand at the exit spot 2.45 s). C1 masks the USE pill shape.
- 11:52 UTC (real clock; the "12:00" entry above was written at ~11:47) QA-GATE r1: r1b results so far (copy, GK_PRIO=1): A1 L all 3/3 (incl. shop x), A2 true; B1 30/30, B2 ok, B3 24/24, B4 6/6,
  B5 10/10, B6 11/12 (Gyro label dropped once at 2.4 px/m, spawn), B7 400/400 0 crossings + 35/35; D1 ok both (run loaded before the car-door walk), D4 463/464 (ISA, fixed after),
  D5 0/10 on the wall-clock 2 s (box at ~0.25x speed) -> D5 now measures the 2 s in game time with the thumb held. FIXED: re-enter guard (SHOPX) counts game time (simT), not
  performance.now (D7 test samples game time too); UI names in English: enName()/enLabel() in 86_map (shops.json nameLatin, else Greek runs transliterated) on the
  USE pill, shop sheet title, place line, big-map labels and search ("Enter Κηφισιά Cinemax 3" was shown). A7 save check reads localStorage on a plain text page.
- 12:01 UTC QA-GATE r1 (copy): FIXED (1) on-foot GPS pointer never points through a wall: a lookahead point hidden behind a building/garden wall/fence (3 parallel
  camRay rays, body width) is pulled back along the route to the furthest visible point (B10 Starbucks: autopilot stuck 54 s against a corner, minDist 32.6 m);
  (2) a door destination arrives only when its own USE option shows (or on the USE point) — Mythos arrived at 2.48 m with an empty USE label; (3) Gyro Run /
  Stranger mission target = the interiors' USE point for Mythos (the map point is 1.8 m out in front of the terrace, where no USE shows: missions script STUCK
  step 1 useT=null); (4) portrait turn banner was capped at 44vw ("Stra…"): cap is landscape-only now; (5) the waypoint pointer slides below the radar/money/
  clock/☰/banner instead of covering the clock; (6) big-map mission labels wrap onto two lines when no single-line spot is free (B6 spawn 2.4: Gyro label dropped).
  Tests: D6 added (Mythos from 10 m, real stick); D5/D7 measure game time; G1-3 waits in game time; G1-4 quits the leftover mission first; B10 checks the USE label.
  Stopped stale runs (A L after A3, B L at B10, G1 at G1-2: they had loaded the old code). New queue accept/logs/r1c: probe, D, missions script, G1, B L.
- 12:19 UTC QA-GATE r1 (copy): FOUND+FIXED a serious bug of mine (since the 09:00 change): the drag-idle tracker reused CAMS.ld, which is also the
  portrait look-down spring -> after ANY camera drag (and every overlay close, which sets lastDrag) camT.y became piv - <timestamp>: the camera looked
  straight down at the pavement and the 1 s auto-follow idle never ran (B13 banner shots, dbg3: ld=286684 after closing the map). Renamed to CAMS.dragSeen.
  Runs before 12:19 that drag the camera or close overlays (C9/C10, B13 shots, A-series screenshots) carry this bug and must be re-run.
  Also: Mythos street door follows the lm-junction facade door (87_missions alignShopDoors: moved 2.09 m right, out from behind the terrace wind-screen;
  verified: "Enter Mythos Plus" at its USE point during Gyro step 1); exit facing = straight out unless blocked within 6.5 m (exitYaw), and a thumb held
  through the exit turns the stick lock with the body (CTL.hIn); car-door walk starts the dip in its last steps (D1 control 0.55 s / 0.62 s, was 0.70 / 0.78).
  Results r1c (code of ~12:01): probe 0 errors; D1 ok; D4 464/464 + 1268/1268 Leave cells; D7 6/6 (game time); D5 12/20 (OPAP 0 m, KFC 0.6, Alda 4.8,
  Cinemax 2.9: obstacles straight out -> exitYaw); D6 1/3 (Mythos door behind the wind-screen -> door alignment); G1-3 3/3; G1-4 7/7 (START labels, beams >= 4.5 m from doors).
