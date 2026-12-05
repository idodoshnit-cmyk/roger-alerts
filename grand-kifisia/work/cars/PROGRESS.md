# OWNER-INSTANCE: this workstream ("cars") is being worked on by the agent labelled "team:cars" started by the project lead in a dedicated workflow.
# If you are ANY OTHER process started with id "cars": STOP. Do not create or modify anything. Report: "handled by the dedicated team:cars instance".
# (The owning instance keeps these three header lines at the top of this file and writes its progress below.)


## Log (newest last)
- [session 2, start] Found from session 1: raw/ferrari/ferrari.glb downloaded (three.js example model, "Ferrari 458 Italia" by vicent091036 on Sketchfab),
  tools/cars/glb_decode.js (Draco decoder, uses work/cars/tools/node/node_modules draco3d + meshoptimizer). Nothing integrated yet. No ORDERS.md exists yet.
- PLAN (milestones, integrate after each):
  M1 70_vehicles.js rewrite: lofted procedural car bodies, instanced near/far LOD, glass, wheels, lights, plates; API kept (CARS, CARTYPES, addCar, syncCar, flushCars, carPush, initCars, buildTrain, placeTrain, updateTrain).
  M2 72_driving.js physics + 83_audio.js layered synth. M3 76_traffic.js lanes/junction curves/signals/bus/taxi/scooters.
  M4 Ferrari (decoded glb → models/ferrari.json) + exotics, train ISAP stock with doors, scooters rows. M5 docs/VEHICLES.md + verification shots.
- Viewer for fast iteration: tools/cars/viewer.js (standalone studio page; uses same .locks slot protocol as harness).
- [session 3, 08:30 21 Nov] Resumed. Still nothing integrated (my copy's 70/72/76/83 == main). viewer.js expects updateCarLOD/updateVehicles/vehiclesReady (optional).
  Design for M1 (writing now): own loft builder in 70_vehicles.js; per type: near body InstancedMesh (paint mask via aux attr, light groups, plate atlas UV, dent weights),
  glass InstancedMesh, far LOD InstancedMesh; one shared wheel InstancedMesh (unit wheel scaled); driver silhouettes; headlight ground pools. flushCars() = per-frame LOD/frustum packer.
  Boot's type names hatch/sedan/suv/taxi/van kept; parked 'hatch' etc remapped to variants inside addCar.
- [09:20] Written in work copy (NOT yet integrated, game test queued): 70_vehicles.js (loft cars: mini,hatch,sedan,taxi,exec,suv,suvL,van,bus + exotics wedge,coupe,offroad,cabrio,
  ferrari via models/ferrari.json built by tools/cars/ferrari_build.js; near/far LOD packer in flushCars; plates atlas; lights shader; pools; driver silhouettes; attachDriver/seatPos),
  72_driving.js (gearbox, slip, handbrake, springs from 4 wheel heights, substep collisions, car shoving DRV.loose, door hook carDoor if present),
  76_traffic.js (TRF pool, Bezier junctions, signals/stop/bus stops, out-of-sight spawn, density by tod, trafficLost), 83_audio.js (layered engine, tyres, wind, traffic voices, train).
  Viewer studio verified everyday types look like cars (shots/v/sheet1.png sheet2.png). Name clash MK fixed (87_missions uses MK) -> VK.
  NEXT: game test g1 -> integrate all 4 files + models/ferrari.json; then scripted drive test; train ISAP model; scooters; docs/VEHICLES.md; CREDITS line for Ferrari.
- [session 4, 12:50] Resumed. ORDERS: owner directive 15 for cars = DRIVING MUCH SIMPLER (auto-throttle, one-finger steer, big brake, auto-straighten,
  traction assist, auto-reverse, soft walls + auto-unstuck 2 s, one-tap Car, phone 390x844 test). synced copy from main (syncwork).
  Rewrote driveCar in 72_driving.js as simple arcade (backup of session-3 version: work/cars/72_driving.session3.js). nearestCar range 3.6 m.
  Shared edits applied in MAIN + copy: 90_main.js joySet (in car jx=clamp(dx/R)), index.html #bBrake 96px corner / #bGas 70px / #bHand / #bHorn moved.
  Running phone test sc/p1.json (gtest.js). NEXT: check result -> integrate 70/72/76/83 + models/ferrari.json; ORDERS_DONE entry.
- [13:20] p1 phone test (gtest, wall-clock steps) OK: 533 vehicles incl. 5 exotics, ferrari loaded, no page errors; car drove, crashed into a shop, auto-unstuck fired.
  Added: better unstuckCar (clear path ahead, turn away), exitCar while moving = auto-stop then exit (DRV.exitReq), 80_player.js car camera: portrait boom x1.28 / fov +16
  (shared edit, MAIN + copy). New tool tools/cars/ptest.js (fixed-step physics test in page + phone shots).
  INTEGRATED into main 13:20: js/70_vehicles.js 72_driving.js 76_traffic.js 83_audio.js models/ferrari.json. CREDITS Ferrari line appended. VEHICLES.md driving section rewritten.
  NEXT: read pt1 results (running), harness run on MAIN, ORDERS_DONE entry, then traffic watch + beauty shots.
- [session 5, 17:50] Resumed (team idle since 13:52, main unchanged for my files). pt1 fixed-step run: OK (no errors; hatch/ferrari drive, brake→reverse, unstuck fires).
  Studio shots (work/cars/shots/v2/a_*.png) show: Ferrari paint crumpled (normals cancel on double-sided sheets after weld) -> FIXED in tools/cars/ferrari_build.js
  (original normals clustered per position, per-corner pick after simplify; models/ferrari.json rebuilt in my copy, not yet integrated).
  NEXT: verify Ferrari shot; hatch looks like an estate (raked tailgate), headlights flat bars -> wrap clusters; A-pillar fin artifact; order 13:10 smooth driving
  (input low-pass + speed-dependent steer rate); integrate; beauty shots; traffic watch; train doors; VEHICLES.md.
- [19:10] INTEGRATED into main: 70_vehicles.js (A-pillar fin fixed: side glass runs to windscreen + slim A-pillar strip; modern headlights: smoked housing,
  projector, LED DRL strip; hatch tailgate raked), 72_driving.js (order 13:10: stick low-pass, gentler curve, speed-dependent turn-in, progressive yaw),
  models/ferrari.json (smooth original normals, finer glass + interior). Verified in studio: work/cars/shots/v2/c_*.png.
  Running tt1 (traffic watch + exotics + scooters + taxi + train at platform) on main. NEXT: read tt1, ptest p2 phone, ORDERS_DONE entry, then more car modelling.
- [session 6, 22:50] Resumed. tt1 never finished (cut off). Copy had unintegrated 70_vehicles detail tweaks (grille slats, fog lamps, smaller mirrors, 20-seg wheels).
  Synced copy from main. NEXT: tt1 traffic watch + beauty shots on copy; game's note (Ferrari into Sephora frontage on Levidou, camera in shop window); integrate.
- [23:00] Copy (not integrated yet): rounded lofted mirrors, rounder plan-view nose/tail (mini/hatch/sedan hw), hatch roof droop, mini lower roof, brighter rims;
  LOD budget: far LOD 634 -> ~310 tris (ring 11 pts, 4+keys stations, 3 per arch), near ~3400 -> ~2950 (+ wheel 418 -> 342), underside faces dropped
  (tools/cars/tricount.js counts per type without a browser). Taxi ranks per PLACES.md/GAPS_STREETS 2: initTaxiRanks() 6 taxis on N kerb of Kassaveti x-58..-26
  + 3 at station (-356,-85); taxi colour #f0c810; boot (copy only so far) random parked taxis near Platanos i%2 -> i%9 (shared edit to do in MAIN at integration).
  New test tools/cars/ptest2.js (Sephora wall check + filmed drive). tt1 queued for a browser slot.
- [session 7, 13:15 24 Nov] Resumed. Main unchanged since 21 Nov 22:50 (team was idle); no new cars orders. Copy == main except 70_vehicles.js (s6 work) + 90_main taxi i%9.
  Running tt2 (ttest traffic watch + beauty shots) on copy -> then integrate 70 + shared taxi edit in MAIN.
- [13:40] Proportions pass in copy (work/cars/exp for the viewer, copied into gk3 copy): hatch/sedan/exec/suv/suvL windscreen base moved back (longer bonnet, more raked screen, B-pillar moved), seats moved. Offline side-profile plotter work/cars/tools/prof (prof.js + plot.py). Browser queue very slow (load 19).
- [14:10] exp only (not yet in gk3 copy): leanEnds() shear (front fascia leans back 0.32, tail 0.14; normals fixed), longer tapered headlight wrap, crossover re-profiled (higher belt, sloping roof, raked tailgate, wider D-pillar). Viewed a_*.png (s7v): proportions OK, fronts flat -> lean. Queue: q1 (tt2 + p2 on copy) then q2 viewer b on exp.
- [session 8, 22:05 4 Dec] Resumed after 10 days. NEW ORDERS 2026-12-04 22:00: cars = MASTER_CHECKLIST E1 (driving simple/smooth, scripted drive Kifisias Ave +
  loop junction->Platanos->station never stuck/crash, chase cam look-ahead, touch steer stick + analog gas/brake) + E2 (traffic never blocks: overtake/go round,
  unstick/despawn after 5 s, never spawn in view/<40 m/in junctions, 5-min soak log) + E3 (>=4 exotics). Main unchanged for my files since 21 Nov.
  Copy: 70_vehicles s6 work unintegrated; exp/js/70_vehicles.js (lean ends) never viewed. PLAN: sync copy -> E2 traffic rewrite + soak tool -> E1 driving assists
  (road-follow assist, auto-brake before walls, analog pedals) + drive-loop test -> integrate each -> then vehicle models (exp) after a viewer check.

## QA-GATE round 1 (implementer, 2026-12-05)
- [start] Read SPEC docs/qa/drive_SPEC.md + QA problem list. Synced copy from main (syncwork, owned 70/72/76). Copy base: 70_vehicles.js = MAIN
  (s6/s7 visual work kept aside in work/cars/bak_r1/70_vehicles.copy_s7.js, not adopted this round: needs a viewer check), 72_driving.js = MAIN (to be rewritten),
  76_traffic.js = v2 (work/cars/bak_r1/76_traffic.v2.js) + deadlock fixes to come. Plan: all in-car input/pad/camera/HUD from 72_driving.js
  (capture-phase listeners, injected CSS, updateCamera wrap) so 90_main.js / index.html / 80_player.js need NO edit.
- [11:40 resume] New implementer instance (round 1 continues). Found prior instance's unlogged work: copy 72_driving.js (68 KB, new model), 76_traffic.js (v2+fixes),
  70_vehicles.js (Ferrari pos + parkAtKerb), qa/impl/{feel.js,drv_page.js,layout.js,eval.js}, accept/drive/F.json (08:17, older than 72 at 08:39) + L.json (08:53).
  Known fails from those: L1 boost edge, L2 near EXIT/HORN, L7, C5 screenDir 70%, F11 ferrari boost cross, F13 ferrari 56°, F6 governed overshoot. Continuing from there.
- [12:10] Changes since resume (copy only): 72 — controls hit-tested geometrically (circle+4 px), button box 0.75 px bigger (L1/L2 edges); exotic Rmin 5.2;
  aLat 6.5, jerkDn 20, wnInFast 15, kVCorner 3.0 (F5 hatch 45 km/h 15.0 → ~14.4 m); prompt stop when the guard target is 0; camera reverse feed-forward 0.55
  (C5 14° → 6.3°). 76 — internal-link rule (short link between two signalled junctions skips the 2nd light); lane profile clamped to hard parked-car
  bounds after smoothing (T3 overlaps with parked car 79 on Adrianou gone); fairness: only cars held by a conflict count (not red/box waiters — they
  starved green traffic at Platanos: 30–38 s waits), short-link cars get priority after 1 s. Tools: qa/impl/repl.js + q.sh (persistent page),
  trf_page.js + mksoak.sh (T1/T2/T3/T7 soaks, root cause per stop), r_page.js + play2.js (R1/R2/R6 runner, touch-only pilot), layout.js T.up fixed.
  Soak (spawn, 300 s, noon) T1/T2/T3/T7 pass once; Kifisias/Platanos soaks had Platanos-complex waits → fixed above, re-running.
- [12:40] R1 runner works (qa/impl/r_page.js: touch-only teen/skilled/novice/reckless pilot, DRV.m metrics, camera C1–C3 samples; mkr1.sh + runbatch.sh
  run it in the repl page; play2.js = standalone version with frame strips). First Ferrari-teen loop: leg D never finished — stuck for 80 s behind
  parked car 80 on Adrianou (guard binds, pilot steers straight, "straight wait" waited for ever, DRV.m.stuck did not count an ongoing stall).
  Fixed in 72: squeeze nudge (static obstacle ahead on a nearly straight path → smallest steering offset ≤0.25 (≤0.6 at walking pace) that
  clears it), straight wait expires after 4 s, stuck metric counted live (2 s; 5 s when held by traffic/people). Also: lefty pad box was
  mirrored wrong (L4/L7 lefty failed), crash shake is now a pure translation (C1 α spikes 515°/s²). 76: congestion-aware exit choice.
  After the nudge: Ferrari-teen R1 PASS once (138 s, 0 crashes/stuck/resets); previous run failed on traffic (slow car ahead 25 s, 4.1 m/s hit).
