# DRIVING: final spec (design judge, 2026-12-05)

Lines covered: MASTER_CHECKLIST **E1** (simple, smooth, comfortable driving), **E2** (traffic never blocks the road) and **E3** (a Ferrari and crazy exotic cars to drive).

The owner on 2026-12-04, after three earlier complaints: *"No no no. The car is still hard to drive. The driving is very, very, very broken."* Earlier: *"driving is still stiff and hard, and the (traffic) cars block the road"*, *"car driving much, much simpler"*, *"driving must be much smoother and more comfortable"*, *"Put in a Ferrari and crazy cars that you can drive."*

**What this spec is for**
- The implementer builds exactly this.
- Independent playtesters check it against the numbered targets in §12. A target passes only with the script output or screenshot it names.
- Every number in here is either measured (the source is named) or a target to be measured. Nothing is claimed as verified unless §0.4 says I verified it.

**Inputs read**
- docs/OWNER_BRIEF.md (items 15–19), docs/MASTER_CHECKLIST.md, docs/ARCHITECTURE.md.
- docs/qa/drive_ANALYSIS.md (root causes, probes A–F) and the QA playtest problem list with its files in `work/cars/qa/diag/` (play_*.json, feel*.json, soak*.json, frame strips).
- The three designs:
  - **Designer 1:** full text.
  - **Designer 2 ("Street Pilot"):** text up to its §13 (my copy was cut there), plus `work/d2_driving/` (speedplan.py, spot.js, spot.json).
  - **Designer 3:** I did **not** receive the written design. I judged it from its in-game prototype and results: `work/designer3/d3_page.js`, `r6b.log`, `d3r6a.json`, `d3r6b.json`, the camera model `cam/camsim.js` + `camsim.json`, and the layout mock `layout/mock.html` + PNGs.
- Main code: `gk3/js/72_driving.js`, `80_player.js` (car camera), `90_main.js` (input), `70_vehicles.js` (CARTYPES, EXOTIC_SPOTS), `index.html` (pad CSS), `88_menu.js` (auto-throttle setting) and the cars bot's unintegrated traffic v2 `work/cars/gk3/js/76_traffic.js`.
- docs/qa/mapctl_SPEC.md: the sibling spec for on-foot controls. This spec keeps its stick zone, its EXIT position and its text lanes, so walking and driving share one layout.

---

## 0. Verdict on the three designs

Each criterion is scored 1–10. For risk, 10 means the lowest implementation risk in this codebase.

| criterion | Designer 1 (pedals + assists) | Designer 2 (Street Pilot) | Designer 3 (one-thumb arcade, prototyped) |
|---|---|---|---|
| Simple and obvious for a teenager on a phone | 7 | 6 | **9** |
| Smooth feel | 8 | 7 | **9** |
| Fixes every problem found (completeness) | **9** | **9** | 7 |
| Robust: never stuck or trapped | 7 | **8** | **8** |
| Implementation risk (10 = lowest) | 6 | 3 | **8** |
| **Total** | 37 | 33 | **41** |

### 0.1 Designer 3 is the base of this spec

**Strengths**
- **It keeps the owner's habit and removes the bug.** The thumb that steers still drives the car, but the car drives at a safe speed set by the street, not at full power. This is exactly the fix the QA analysis asked for (§7 item 2).
- **Turning slows the car by itself.** Steering commands path curvature, so the same stick position gives the same circle at any town speed.
- **The crash guard looks along the path the player is steering.** It slows the car before walls, posts, cars and people. Kerbs are taken slowly instead of being blocked.
- **When pinned, the car backs up with the wheels turned the other way.** Holding full lock therefore makes an automatic 3-point turn, with no extra button.
- **It is the only design tested in the real game.** The prototype runs on the game's own `collide`, `roadProj` and `carCarCollide` and drove the owner's loop with the QA pilots (traffic hidden). Results from `d3r6b.json`, default frame step:
  - hatch teen/skilled/novice and Ferrari teen/novice: **0 crashes, 0 teleports**;
  - Ferrari skilled: 1 light contact at 1.6 m/s;
  - stuck episodes: 0–1 per loop, each under 2 s.
- **Measured feel:**
  - steering reaches 90 % of the yaw rate in 0.35–0.40 s, with 0 % overshoot, and returns in 0.33 s;
  - a wall ahead at 15°, 30°, 45° or 90° with the thumb held gives 0 hits and 0 hp lost;
  - stopping by lifting the thumb from 40 km/h takes 2.57 s and 15.1 m;
  - BRAKE held at standstill: the car does not move.
- **Its camera model** cuts the peak camera turn rate from 234°/s to 81°/s. It also removes the reverse flip, which today points the camera at the car's front in 18 % of frames.
- **It is a port, not a rewrite.**

**Weaknesses (fixed in this spec)**
- **BOOST is unsafe as tuned.** The reckless Ferrari pilot reached 80 km/h on Kassaveti and failed at Platanos: 15 auto-reverses and 34 s on the pavement.
- **Cruise acceleration is too soft and the same for every car.** 0–30 km/h takes 5.65 s, so the Ferrari feels like the hatch. BOOST is also capped to the same slew (0–50 km/h in 8.8 s for both cars).
- **Weak spots remain:**
  - leg B at Platanos square, around (−70, 36): auto-reverses and pavement time up to 8.2 s;
  - the station end, around (−344, −107): stuck episodes of 1–2 s.
- **Traffic was hidden in every run.**
- **Its last resort still calls the old `unstuckCar`,** which can spin the car 180°.
- **Nothing in its files covers** traffic, parked cars, the Ferrari spot or the HUD.

### 0.2 Why not Designer 1 as the base

- **It changes the owner's habit.** The car moves only while a GAS pedal is held: two thumbs all the time, and one-thumb auto-gas is off by default.
- **Its handbrake slides add a new way to crash.**
- **RECOVER is a button the player must notice.**
- **All its numbers come from a simplified Python model.** Its Ferrari spot was not checked in the game (I checked a nearby one, §0.4).

**Grafted from Designer 1:**
- the button-ownership rule and the pad box that never rotates the camera;
- the visible speed-limit disc and the "ASSIST" lamp;
- the crash guard's prediction of moving cars;
- the camera's obstacle kinds, framing band, minimum boom and rise;
- damage regeneration;
- traffic rules T1–T8;
- parked cars pushed to the kerb;
- radar icons and labels for exotics;
- a Ferrari facing Platanos (and its finding that this is the wrong way on a one-way street);
- most of the probe targets (P1–P7, U1–U5, G1–G5, X1).

### 0.3 Why not Designer 2 as the base

- **The stick does not steer.** It shifts the car sideways in the lane or picks the exit at a junction. After 0.6 s at full lock it switches to "free steer". That is two hidden modes a teenager has to discover, and it drives like a train on rails, not like "crazy cars".
- **It needs new map-scale machinery:** a split road graph, junction complexes over 102 junctions, Bézier feasibility checks, a corridor scanner and automatic turn planners. Every piece can fail on imperfect OSM geometry, and none of it was run in the game.

**Grafted from Designer 2:**
- the breadcrumb safe reset (never back into the trap, never turned more than 30°);
- the traffic contract (player priority, yield to a wrong-way player, never keep the player waiting);
- bollards that stop cars;
- the parked-car numbers;
- the EXIT hold while moving;
- moving the hints off the car;
- telemetry for testers;
- the frame-rate, graph-crawl and hand-check tests;
- the in-game check of the Ferrari spot, which I re-ran facing the other way.

### 0.4 What I checked myself (read-only, main `gk3/`, `GK_PRIO=1`)

**1. Ferrari spot facing west.** Script: `work/judge_drive/spot_west.js`, output `spot_west.json`.
- At the Kassaveti north kerb, 12–26 m west of the spawn junction, **every candidate is free (`carFree`) facing west, with ≥ 100 m clear ahead** (the probe stopped at 100 m). Facing east there are only 26–40 m before the junction.
- Designer 1's spot (72.0, 57.1) is also free, with ≥ 100 m clear.
- The road there is Κασσαβέτη, `w` 6, `ty` 2, `ow` 1 (one-way). The spawn screenshot shows the no-entry sign at the junction.
- With the Ferrari at (77.16, 57.54) facing west, it is on screen at spawn, 15 m away, as a 48×35 px box (`shots/spawn_ferrari_west.png`).
- `enterCar` works there.
- The in-car screenshot of the **current** game (`shots/in_ferrari_west.png`) shows:
  - a tree trunk beside the camera;
  - the speed digits on the car's body;
  - a 3-line subtitle over the car.

**2. My re-implementation of Designer 3's step function.** Script: `work/judge_drive/turnsim.py`.
- It reproduces the prototype's in-game 0–30 km/h time (5.53 s against the measured 5.65 s).
- I used it only to size two things nobody had measured: the acceleration constants (§3.4) and the full-lock 90° turn from cruise:
  - hatch from 32 km/h: 90° in 1.94 s, 8.7 m forward, 5.6 m sideways;
  - hatch from 45 km/h: 13.4 m forward.
- These are model numbers. §12 makes the implementer measure them in the game.

---

## 1. The design in twelve rules (any change must keep these)

1. **One thumb drives.**
   - Put the left thumb down anywhere in the steer zone: the car drives at a safe speed for the street.
   - Slide sideways to steer. Lift the thumb to stop gently.
   - The steering finger never adds speed beyond the street's cruise speed.
2. **The street sets the speed.** Each street has a cruise cap (§3.3).
   - Turning slows the car by itself (corner governor).
   - BOOST (right thumb) allows a faster cap where the street is wide. Exotic cars get the strongest acceleration and the highest caps.
3. **BRAKE stops hard and holds. It never reverses.** R reverses.
4. **The crash guard protects the car.** It slows and stops the car before walls, posts, bollards, trees, parked and moving cars and people, along the path the player is steering.
   - Kerbs are crossed at walking pace.
   - Cruising never ends in a hard hit.
5. **Never stuck.**
   - A pinned car backs up by itself with opposite lock, which is an automatic 3-point turn.
   - The only teleport is a last-resort fade-reset onto the road just driven, facing along it, never back into the trap.
6. **Mistakes are cheap.**
   - No damage below a 6 m/s impact. Exotics take cosmetic damage only. hp regenerates.
   - No "wrecked, crawls", no "find another car".
7. **The camera stays behind the car.**
   - It never flips when reversing and never sits inside a tree, wall or kiosk.
   - Its turn rate and acceleration are capped, and it follows an interpolated pose.
8. **Screen-right is right,** forward and in reverse.
9. **One obvious control per action.**
   - No overlaps, no invisible elements, gaps ≥ 12 px.
   - A touch on the pad never moves the camera.
10. **Traffic never blocks the player for more than 5 s,** never deadlocks, and yields to a player driving the wrong way.
11. **The Ferrari is in view at spawn** on an open street, pointing down a clear 100 m. One tap gets you in.
12. **Physics is frame-rate independent:** a fixed 120 Hz step, assists at 30 Hz of game time, and rendering interpolated between steps.

---

## 2. Phone controls

Conventions (same as mapctl_SPEC §2):
- Units are CSS px.
- Round controls are given as **box offsets from the safe bottom-right corner** (CSS `right`/`bottom` = `env(safe-area-inset-*)` + value).
- Absolute values are for 844×390 and 390×844 with no insets.
- Hit area = the visible circle + 4 px.
- Left-handed mode mirrors x for the steer zone, the pad and the pad box. The ☰/✕ spot stays top-right.

### 2.1 Landscape 844×390

| element (id) | box offset [right, bottom] | size | screen box | centre | acts on |
|---|---|---|---|---|---|
| **BRAKE** `#bBrake` (red rim, "BRAKE") | [16, 16] | Ø100 | x 728–828, y 274–374 | (778, 324) | press (touchstart) |
| **BOOST** `#bBoost` (green rim, "BOOST ▲") | [136, 12] | Ø80 | x 628–708, y 298–378 | (668, 338) | press |
| **EXIT** `#bExit` (door icon + "EXIT"). Same slot as on-foot CAR (mapctl §2.2) | [108, 98] | Ø60 | x 676–736, y 232–292 | (706, 262) | tap / hold (§2.4) |
| **R** `#bRev` ("R", small "reverse") | [18, 128] | Ø60 | x 766–826, y 202–262 | (796, 232) | press (hold to reverse) |
| **HORN** `#bHorn` | [100, 172] | Ø52 | x 692–744, y 166–218 | (718, 192) | press |
| Speed group `#drvSpeed` (display only, `pointer-events:none`) | right 16, top 72 | 120×56 | x 708–828, y 72–128 | — | — |
| Radar, ☰/✕ | as mapctl §2.1 | | radar 10–128²; ☰ 782–834 × 10–62 | | tap |
| **Steer zone** (invisible) | — | — | **x 0–421, y 152–390** (= mapctl stick zone) | | first touch = steering finger |
| **Pad box** (invisible, swallows touches) | — | — | **x 612–844, y 150–390** | | §2.4 |
| LOOK (camera drag) | — | — | everything else: x 422–611, the band above y 150 on the right, and above y 152 on the left (except the radar) | | drag |

Removed in the car: **GAS** `#bGas` (replaced by BOOST), **H-BRAKE** `#bHand`, `#bUse`, the bottom-centre `#speedBox`. The handbrake is dropped deliberately: auto-reverse turns the car round, and slides were a new way to crash.

### 2.2 Portrait 390×844

| element | box offset [right, bottom] | size | screen box | centre |
|---|---|---|---|---|
| **BRAKE** | [16, 20] | Ø88 | x 286–374, y 736–824 | (330, 780) |
| **BOOST** | [118, 12] | Ø72 | x 200–272, y 760–832 | (236, 796) |
| **EXIT** (same offsets as mapctl's CAR slot; mapctl prints its portrait centre as y 714, the offsets give 716) | [108, 98] | Ø60 | x 222–282, y 686–746 | (252, 716) |
| **R** | [18, 124] | Ø60 | x 312–372, y 660–720 | (342, 690) |
| **HORN** | [106, 178] | Ø52 | x 232–284, y 614–666 | (258, 640) |
| Speed group (display only) | right 16, bottom 246 | 112×52 | x 262–374, y 546–598 | — |
| **Steer zone** | — | — | **x 0 to (pad box left − 4), y 338–844**. At 390 wide: x 0–192 | |
| **Pad box** | — | — | x from (BOOST left − 4) = 196 to 390, y 540–844 | |
| LOOK | — | — | everything else, mainly y 130–537 | |

At 360×740 the same offsets apply. The pad box starts at x 166 and the steer zone ends at x 162, so no button lies in the steer zone (mapctl target C1).

### 2.3 Gaps (edge to edge, both orientations; target L3 re-measures them)

| pair | landscape | portrait |
|---|---|---|
| BRAKE–BOOST | 20.9 | 15.4 |
| BRAKE–EXIT | 15.0 | 26.9 |
| BRAKE–R | 13.7 | 16.8 |
| BOOST–EXIT | 15.0 | 15.6 |
| EXIT–HORN | 15.0 | 20.2 |
| EXIT–R | 34.9 | 33.7 |
| R–HORN | 31.7 | 41.8 |
| Speed group–HORN | 38 | 16 |

Every pair is ≥ 12 px. Today EXIT is 8 px from GAS.

### 2.4 Touch rules

- **Ownership.** A control belongs to the touch that started on it. Sliding onto another control never triggers it. In particular, a thumb sliding from BOOST onto EXIT never exits.
- **Pad box.** Any touch that starts inside the pad box never becomes LOOK or steering.
  - If it starts within 20 px of the edge of BRAKE, BOOST or R, it presses the nearest of those three. EXIT and HORN never snap.
  - Otherwise it is ignored.
- **Steer zone.** The first touch that starts there becomes the steering finger (`JOY.id`). Any later touch there becomes LOOK.
  - The steering finger keeps steering wherever it moves, including over the pad. Touch targets are fixed at touchstart, so it can never press a pad button.
- **EXIT.**
  - If |v| ≤ 4 m/s, a tap gets out. Above 1 m/s the car first brakes at 8 m/s².
  - If |v| > 4 m/s, a tap shows "HOLD TO EXIT" on the button for 1.5 s and fills a ring. Holding 0.5 s confirms: the car brakes at 8 m/s² to a stop, then the player gets out on a validated free side (mapctl §7.2).
- **`#skip`.** `pointer-events:none`, except `body.cine.skippable #skip{pointer-events:auto;opacity:1}`.
  - The rule must win the cascade: same stylesheet as index.html:141, or `!important`.
  - Today the invisible Skip steals 24 % (landscape) and 33 % (portrait) of BRAKE, including its centre in portrait.
- **Camera.** LOOK pauses auto-follow. Auto-follow resumes **1.0 s** after the last LOOK move (today 1.5 s).
- **Left-handed.** Mirror x for the pad, the pad box and the steer zone.

### 2.5 The steering finger

- **Base.** The base is where the thumb lands and **stays there until the thumb lifts**. There is no floating centre.
  - Today the base starts following after 70 px, so returning the thumb to where it started steers the other way (analysis §3 item 7).
- **Only x counts.** Vertical movement is ignored.
- **Throw.** T = **80 px** (landscape) or **64 px** (portrait) on each side.
  - Near the left screen edge the left throw shrinks: T_L = clamp(x_down − 8, 24, T), so full left lock is always reachable. T_R = T.
- **Mapping.**
  - u = (x − x_down) / T_side, clamped to ±1.
  - Dead zone: 5 % of the throw.
  - y = (|u| − 0.05) / 0.95; s = sign(u) · y · (0.5 + 0.5·y).
  - Resulting s at 20/40/60/80 px (landscape): 0.13 / 0.35 / 0.64 / 1.00. These values come from Designer 3's curve, as validated by its pilots.
- **Visual.** A rail 2T wide and 6 px tall, centred on the touch-down point, with a Ø48 knob that follows x (clamped to the rail). Both hide when the thumb lifts.
- **Lifting the finger:** s → 0, and drive mode → coast (§3.2).
- **Owned by 90_main.js:**
  - in a car, `joySet` no longer moves `JOY.cx`/`JOY.cy`;
  - `moveSide` uses the zones above;
  - `input.jx = s` (already shaped);
  - `driveCar` no longer applies its own dead zone or curve.

### 2.6 Keyboard (pad hidden; no mouse needed)

| key | action |
|---|---|
| W / ↑ | drive (= steering finger down: cruise) |
| Shift (with or without W) | BOOST |
| S / ↓ / Space | BRAKE. **Keyboard only:** held 0.5 s more after a stop, reverse (R lamp and beep). This is the PC convention; touch BRAKE never reverses. |
| A / D, ← / → | steer: s → ±1 through the same wheel spring (§3.5). Above 40 km/h a key gives at most 0.6 for its first 0.4 s, so lane changes stay smooth. |
| F or Enter | EXIT / get in. Above 4 m/s, press twice within 1.5 s or hold 0.5 s. |
| H or J | horn |
| C | re-centre the camera |
| M, Esc/P/Tab | map, pause (unchanged) |

None of these keys is bound by 81_weapons.js, which uses Q, R and K, so there is no conflict.

---

## 3. Driving model (72_driving.js)

**Port Designer 3's prototype** (`work/designer3/d3_page.js`: `D.P`, `stepCar`, the `assist` closure inside `D.drive`, `world`, `circles`, `freeArc`/`blocked`, `kerbFree`, `addRails`, `D.damage`) into `driveCar(dt)` as the player-car model, with the changes in this section. Everything the prototype got from the QA libs (`__T`, `__F`) is test code and is not ported.

### 3.1 Timing

- **Fixed step:** h = **1/120 s**, with an accumulator: `acc += dt`, then step while `acc ≥ h`. `dt` is still clamped at 0.05 by the main loop.
- **Assists** (guard, kerb, pinned detection, breadcrumbs) run once every **1/30 s of game time** inside the step loop, not once per frame. This is Designer 3's `fixedAssist`; its r6a runs without it were frame-rate dependent.
- **Render interpolation:** keep the previous and current physics pose. The car mesh and the camera pivot use pose = lerp(prev, cur, acc/h), with yaw wrapped.
  - Designer 3's camera model: jitter p95 at 30 fps drops from 0.55 px to 0.09 px.

### 3.2 Inputs and modes

**One input struct**, `DRV.in = {touch, jx, boost, brk, rev}`.
- The input layer writes it each frame: the steering finger, the pad and the keys.
- Probes write it directly when `DRV.dbg.lockIn = true`.
- "Drive requested" = `touch || boost`.

**Mode priority** (highest first):

| mode | when | what the car does |
|---|---|---|
| `unpin` | auto back-up running (§3.8) | reverse at target −1.4 m/s. **BRAKE or releasing all drive inputs cancels it at once.** |
| `brake` | BRAKE held | decelerate at BRAKE (§3.4), then hold at 0. Never reverses. |
| `rev` | R held | if v > 0.3 m/s, brake at 8 m/s² first; then target −3.3 m/s |
| `boost` | BOOST held | governed target = BOOST cap (§3.3) |
| `cruise` | steering finger down | governed target = cruise cap |
| `coast` | nothing held | decelerate at COAST to 0, then hold (no creep, hill-hold) |

**Governed target** (cruise, boost, rev, unpin) = min(street cap, corner cap, guard cap, kerb cap, pavement cap). `DRV.capWhy` names which one binds.

### 3.3 Speed caps (km/h)

The road comes from `roadProj(x, z, 8, r => r.ty ≤ 5)`, with `w` = carriageway width.

| where | cruise (thumb) | BOOST, normal car | BOOST, exotic |
|---|---|---|---|
| w < 4.5 m, or ty ≥ 4 (living street, service) — e.g. Kyriazi 3.0, Kolokotroni 3.5, Levidou 3.8 | **22** | 30 | 30 |
| 4.5 ≤ w < 6.5 m — Kassaveti 6, Adrianou 6, Papadiamanti 5 | **32** | 50 | 50 |
| w ≥ 6.5 m, ty ≥ 1 — Platanos 6.5, Lambraki 6.5 | **45** | 65 | 80 |
| ty 0 (primary: Kifisias Ave) | **50** | 80 | **110** |
| on the raised pavement or a plaza (`lvl(x,z) ≥ 0.06` under the car's centre), or no car road within 8 m | **15** | 20 | 20 |

- The cruise caps 22/32/45 are Designer 3's validated values. 50 on Kifisias Ave is new.
- The BOOST caps replace Designer 3's 60/90 ×1.35, which failed the reckless test.
- **Exotic BOOST above 80 km/h is limited only by the guard.** At 110 km/h the guard needs about 71 m free (§3.6), so the full speed happens only on an open, straight Kifisias Ave.
- **The target changes smoothly.** It rises at most at the acceleration A_up (§3.4) and falls as fast as needed. A change of street never jerks the car (Designer 3's `tgtSlew` logic, with the rates below).

### 3.4 Longitudinal

| quantity | value | notes |
|---|---|---|
| cruise acceleration A_up | **clamp(0.5 · dyn.acc, 2.8, 5.0) m/s²** | hatch (dyn.acc 6.5 by default) 3.25; mini 2.8; Ferrari 5.0. Model: hatch 0–30 km/h ≈ 3.2 s, Ferrari ≈ 2.3 s. Designer 3's fixed 1.7 gave 5.65 s for both. |
| BOOST acceleration | a_b(v) = 0.85 · dyn.acc · (0.45 + 0.55 · (1 − (v/dyn.vmax)^2.2)) | Ferrari 9.35 m/s² at low speed. Model: 0–50 km/h Ferrari 1.8 s, hatch 2.9 s. |
| speed controller | a_cmd = clamp(kV · (target − v), −7.5, A) | kV **1.6 /s** in cruise, rev and unpin; **3.0 /s** in BOOST |
| jerk limit | up **8 m/s³** (BOOST **20**), down **14 m/s³** | |
| COAST (nothing held) | 4.5 + 0.012·v m/s² | Designer 3 measured: 40 km/h → 0 in 2.57 s / 15.1 m. Today 2.6 m/s². |
| BRAKE | **8.0 m/s²** (exotics 10) | measured: 40 → 0 in 10.7 m (hatch), 9.8 m (Ferrari) |
| reverse (R) | target −3.3 m/s (12 km/h), accel 2.5 m/s² | |
| no throttle while scraping | if in wall contact (`wallT > 0`, 0.5 s window) and v > 1 m/s, a_cmd ≤ 0 | stops today's "scrape and accelerate to 121 km/h" |
| slope | + g · sin(pitch) · 0.6 while \|v\| > 0.5 m/s. Hold when stopped. | |
| drag | −0.00028 · v·\|v\| | |

### 3.5 Steering and yaw

- **Wheel.** δ follows the shaped stick s through a critically damped spring:
  - ω_n = lerp(18, 12, clamp(v/16.7, 0, 1)) rad/s while s ≠ 0;
  - ω_n = 18 rad/s when s = 0.
- **Curvature limit:** κ_max(v) = min(1/R_min, a_lat / max(0.25, v²)).

  | vehicle | R_min | a_lat |
  |---|---|---|
  | L < 3.8 m | 4.8 m | 6.0 m/s² |
  | 3.8–4.8 m | 5.2 m | 6.0 m/s² |
  | L > 4.8 m | 5.8 m | 6.0 m/s² |
  | exotics | 5.6 m | 7.5 m/s² |
  | motorbikes, scooters (`cls 'moto'`) | 3.0 m | 6.0 m/s² |
  | bus | max(class value, 1.5 · wb) = 8.85 m | 6.0 m/s² |

- **Yaw.**
  - Commanded yaw rate r* = −v · κ_max(|v|) · δ (positive s turns right on screen).
  - r follows r* with τ = **0.07 s**.
  - No sideways slip in normal driving (v_r = 0).
  - Visual body roll ≤ 3°.
- **Corner governor.** In cruise and BOOST, target ≤ sqrt(3.2 / κ_c), where κ_c = |s| / R_min.
  - Full lock → about 14.7 km/h (hatch) and 15.2 km/h (Ferrari), measured.
- **Measured** (Designer 3, in game): full lock from rest gives a steady 5.2 m radius at 14.7 km/h (hatch) and 5.6 m at 15.2 km/h (Ferrari).
- **Model** (mine, §0.4): full lock from 32 km/h turns 90° in 1.9 s, 8.7 m forward; from 45 km/h, 13.4 m forward.
- **Removed from today's code:**
  - `maxSt = steer · lerp(1, 0.24, v/36)`, which made turning collapse with speed;
  - the stick curve `0.45x + 0.55x²` and the low-pass inside `driveCar`.

### 3.6 Crash guard

Runs at 30 Hz of game time, in every governed mode (cruise, BOOST, rev, unpin). It never adds speed and does not act in `brake` or `coast`.

**Sweep**
- **Path:** sweep the car's footprint along the arc of the commanded curvature κ = κ_max(max(v, 2)) · s (in `unpin`, the back-up steering). It runs forward, or backward when reversing.
- **Footprint:** Designer 3's `blocked()` points:
  - 4 points across the nose (r 0.3 m);
  - 2 at the middle of the sides (r 0.13);
  - 2 at the tail corners (r 0.13).
- **Steps:** 0.5 m up to 20 m, then 1 m.
- **Horizon:** d_max = clamp(v² / (2·a_G) + 4, 5, **75**) m (Designer 3 used 60).
  - a_G = **4.0 m/s²** (BOOST **7.0**).

**What blocks**
- Collision-grid kinds **b, w, f, t, p**.
- The car-only kerb-rail grid `KERB` (§3.7).
- Every non-hidden car footprint, inflated by 0.1 m.
  - **Moving cars are predicted:** test their position at the time the player's car reaches that arc sample, using constant velocity. A head-on car on Kassaveti is then seen at the closing speed. (Designer 1)
- **People:** radius 0.6 m, at their position now and along their velocity for up to 1.2 s (Designer 2). People lying down or in a car are excluded.

**Speed limit**
- free = the arc length to the first blocked sample.
- v_guard = sqrt(2·a_G · max(0, free − **1.2**)).
- While 0.72 < free < 1.2 + ε, a creep of **1.2 m/s** remains, so the player can still nose up to park.
- At free ≤ 0.72, v_guard = 0.

**Lamp:** when the guard binds for more than 0.3 s, the limit disc turns amber and reads ASSIST (§5).

**Cost budget:** ≤ 2.0 ms p95 per frame for the whole `driveCar` in the harness with rendering off (target Q2). Use 1 m steps beyond 20 m and collect candidate cars and people once per assist tick.

**Protected people.** Children, CAST characters and the homeless man (OWNER_BRIEF item 16) are always guard targets. As a P1 item, the chars track also makes them step 1.5 m aside when a moving car is within 8 m and heading at them (75_npc.js hook `npcAvoidCar(p, c)`).

### 3.7 Kerbs, pavement and bollards

- **Soft kerb** (Designer 3 `kerbFree`, mode 'soft').
  - If the predicted arc puts either front corner on the raised pavement (`lvl ≥ 0.06`) within **3 m**, cap v at max(2.5 m/s, sqrt(2·a_G·d_kerb)). That is about 9 km/h at the kerb, and never a stop.
  - **This applies in BOOST too.** Designer 3 switched it off in BOOST, and that is where the reckless Ferrari went onto the pavement.
- **On the pavement or a plaza:** 15 km/h cruise, 20 km/h BOOST (§3.3).
- **Kerb rails** (Designer 3 `addRails`). Built once at boot:
  - Take the short posts: `'p'` segments ≤ 0.41 m long **and every `MAP.bollards` position**.
  - Keep those lying between w/2 − 0.3 and w/2 + 2.5 m from a car road's centreline.
  - Join neighbours 0.3–2.6 m apart into rail segments. Give isolated posts a car-only circle of r 0.15.
- **Rails are stored in a separate car-only grid `KERB`,** not in the shared collision grid. People, NPCs and the camera are unaffected; the car's world collision and the guard test it.
  - This also fixes "bollards have no collision" for cars without changing walking.
  - Log `KERB.posts` and `KERB.rails`.

### 3.8 Pinned: automatic back-up (Designer 3 `v6` rules)

**Trigger.** All three hold:
- drive is requested, and neither BRAKE nor R is held;
- the car has made no 0.25 m of progress for **1.0 s**;
- there was wall contact in the last 0.5 s, or v_guard < 0.3 m/s.

**Back-up**
- Reverse at a target of −1.4 m/s (5 km/h), accelerating at 2.5 m/s², with the guard looking behind.
- **Steering δ during the back-up:**
  1. if the player steers (|s| > 0.1): δ = −sign(s), so the nose keeps swinging the way the player steers;
  2. otherwise, away from the contact side;
  3. otherwise, toward the freer side (compare free arcs at ±κ_max(2) over 6 m).
- **End:** after 2.5 s or 2.5 m. It also ends early after ≥ 0.8 m if the forward arc, with the player's steering, has ≥ 3.5 m free. Then normal driving resumes.

**Feedback**
- The R lamp and the reverse beep play during the back-up.
- The first time ever, a toast: "Backing up — keep steering to turn round".

**Result.** Holding full lock with the thumb down in a narrow street makes an automatic 3-point turn. There is no turn-around button.

### 3.9 Last resort: safe reset (Designer 2's breadcrumbs; replaces `unstuckCar` for the player)

**Breadcrumbs**
- Every 2 m of travel, store {x, z, yaw, s_path} when all of these hold:
  - the car is on the carriageway (`lvl < 0.06`);
  - `carFree` is true at the pose;
  - `carFree` is true 2 m and 4 m ahead.
- Keep a ring of 40.

**Trigger:** 3 back-ups within 12 s, **or** less than 2.5 m of net progress over the last 8 s while drive is requested. Excluded: time when the guard's binding obstacle is a traffic car or a person (traffic and people have their own rules), and red-light waits.

**Reset**
1. Fade to black over 0.25 s.
2. Place the car on the newest breadcrumb at least 6 m of path behind the stuck point that is still free, with 4 m free ahead.
   - Heading = the breadcrumb's heading. The car is never turned more than 30° from that heading, and never rotated in place.
   - If there is no breadcrumb, use the nearest lane point within 30 m (`roadProj`), heading along the lane direction closest to the car's heading.
3. v = 0. Fade in over 0.25 s and show the toast "Back on the road".
4. The camera snaps under the fade.

**Never.** The old 2-second `unstuckCar` teleport and its 180° fallback are removed for the player's car. Keep the function only if other code uses it for non-player cars.

**Counter:** `DRV.m.resets`.

### 3.10 Collisions and damage

- **Footprint:** 3 body circles of r = 0.95·W/2 along the axis, plus **4 corner circles of r 0.28** (Designer 3). Today the corners sink about 0.37 m into walls.
- **Wall response** (Designer 3 `world`):
  - remove the velocity component going into the wall;
  - restitution 0.12 above 3 m/s, otherwise 0;
  - friction factor exp(−0.6·h);
  - on a glancing hit (< 40°), turn the nose toward the wall line at a rate of (1 − exp(−6h)) per step;
  - no throttle while in contact (§3.4).
- **Damage** (replaces `hp -= imp·1.6`). Let v_n be the normal impact speed against the world, or the relative normal speed against a car.

  | v_n | effect |
  |---|---|
  | ≤ 6 m/s | 0 hp; sparks and a scrape sound only |
  | > 6 m/s | hp −= min(25, 1.5 · (v_n − 6)) |
  | exotics, any v_n | dents and smoke only; hp never changes |

  - Check values: a 30 km/h head-on (8.3 m/s) costs 3.5 hp; 50 km/h head-on (13.9 m/s) costs 11.9 hp. Today's 30 km/h 45° graze costs 64 hp; with this rule it costs 0.
  - **Regeneration:** +2 hp/s after 8 s without an impact.
  - **At hp 0:** smoke and BOOST disabled. Cruise is unchanged. No "wrecked", no crawl, and the message "Find another car" is deleted.
  - **The player is hurt** only above 16 m/s, as now.
- **Car to car:** keep today's mass impulse (restitution 0.22). A hit traffic car stays in traffic (§7 T5); line 130 `o.mode='free'` is removed.
  - When the player shoves a parked car more than 0.3 m, set `o.moved = true`. Traffic v2 tests that flag but nothing sets it today.
- **People.** The guard prevents contact. If contact still happens:
  - above 5 m/s, today's knock-down (`npcHitByCar`) applies, **except** to children, CAST characters and the homeless man, who are only pushed aside;
  - below 5 m/s, a push aside, as today.

### 3.11 Getting in and out

- **Getting in:** follow mapctl §7.1.
  - Remove the `camYaw = c.yaw` snap at 72_driving.js:149 and ease the camera instead.
  - Initialise the new model's state (`DRV.s`), set the breadcrumb ring to the entry pose, and set `c.vf = 0`.
- **Getting out:** §2.4, then mapctl §7.2.
- **Entry text:**
  - normal car, first time: no text (coach marks instead, §5);
  - exotic: one line for 3 s, e.g. "Ferrari 458 Italia — hold BOOST on Kifisias Avenue".
  - Delete the 3-line subtitle with the top speed and the "Car to get out" hint (72_driving.js:151–153).

### 3.12 Removed or changed in today's code (checklist for the implementer)

- `driveIntent`'s full throttle while the finger is down (`thr = 1`).
- `DRV.revT` (BRAKE turns into reverse).
- The 2-s `unstuckCar` push.
- `maxSt` steering collapse with speed.
- The wreck state (`acc × 0.2`, grip × 0.75) and its subtitle.
- The coast rate 2.6.
- The `camYaw` snap in `enterCar`.
- `DRV.auto`, the `gk_autogas` key and the menu switch "Auto-throttle when driving" (88_menu.js:144 and :158) are removed. `setAutoThrottle()` stays as a no-op returning `true`, because other code may call it. Thumb-down driving is the only touch scheme.

---

## 4. Camera while driving (80_player.js, car branch of `updateCamera`; `camRay`)

| parameter | landscape | portrait |
|---|---|---|
| pivot | interpolated car pose + 1.15 m | same |
| boom | 5.6 m + 0.035 m per km/h, max 8.0 m | × 1.2 |
| pitch | 12° + 0.1° per km/h, max 20° | +3° |
| FOV | 60° + 0.15° per km/h, max +14° | 72° base, same slope |
| framing (vertical position of the car's centre on screen) | **60–69 % of the height** (aim 64 %) | **52–61 %** (aim 56 %) |
| look-ahead | the pivot is offset along the velocity by 0.25·v m, clamped to −1.5…4.5 m, smoothed 0.4 s | same |

The framing band is set with the look-at offset. It keeps the car above the landscape subtitle lane (y ≥ 330) and clear of the pad.

- **Yaw follow.**
  - Target = the car's heading. **No +π when reversing.**
  - Critically damped spring with smoothing time lerp(0.45, 0.25, clamp(v/15, 0, 1)) s.
  - Then clamp |ω| ≤ **120°/s** and |α| ≤ **400°/s²** (Designer 3's model of these rules peaked at 81°/s and 148°/s² on a turning and reversing script).
- **Auto-follow** resumes 1.0 s after manual look, easing in over 0.5 s.
- **Reversing:** pitch +5° and boom −0.5 m. With the camera behind the car, steering right moves the car toward screen-right when reversing too.
- **Obstacles.**
  - Outdoors, `camRay` tests kinds **b, w, f, t and p**. Today it tests only `b` (80_player.js:129).
  - Rays: centre, whiskers at ±0.5 m, and one ray to the car's roof.
  - Pull in with smoothing 0.05 s. Hold at least 0.4 s before easing back out over 0.6 s, so a row of trees does not pump the camera.
  - **Minimum boom 3.0 m.** If the camera is still blocked there, raise it by up to 1.8 m and pitch down (up to 35°) instead of moving into the car.
  - The car-only `KERB` grid is **not** tested by the camera.
- **Shake:** only for impacts above 3 m/s, amplitude ≤ 0.05 m.
- **Safe reset:** the camera snaps behind the car while the screen is black.

---

## 5. HUD and onboarding while driving (85_hud.js, index.html)

- **Speed group** `#drvSpeed` at the positions in §2.1 and §2.2:
  - digits "32" (Bebas 34 px) with "KM/H";
  - a gear lamp **D** or **R**;
  - a **limit disc** Ø32 showing the cap for the current input: the cruise cap with the thumb down, the BOOST cap while BOOST is held.
  - The disc turns amber and reads **ASSIST** while the crash guard is the binding limit for more than 0.3 s.
- **Removed:** the bottom-centre `#speedBox`, which today draws the speed digits on the car's body.
- **Text lanes** (mapctl §2.4): landscape subtitles and hints at the bottom centre (x 262–582, bottom 10, ≤ 2 lines); portrait at top 268.
  - While driving: **at most one** text at a time, each **≤ 4 s**, never over the car's screen box or a control.
  - On-foot hints are suppressed in a car.
- **WRONG WAY pill:** a small red pill left of the speed group when the car drives against a one-way road (`r.ow`) for more than 2 s. It hides 1 s after the car leaves that road.
- **First time in a car: coach marks on the controls,** not text over the car.
  1. A pulsing ghost thumb in the middle of the steer zone, labelled "THUMB DOWN · SLIDE TO STEER". It disappears when the steering finger first moves ≥ 20 px.
  2. After 3 s of driving, a pulse on BRAKE labelled "BRAKE", until pressed or for 10 s.
  3. The first time the car is on a road whose BOOST cap is ≥ 50: a pulse on BOOST labelled "HOLD TO GO FASTER".
- **Exotic entry:** one line for 3 s (§3.11).
- **Sounds** (83_audio.js):
  - reverse beep during R and back-ups;
  - a soft chime on a safe reset;
  - a short warning chime when the guard brakes harder than 3 m/s².

---

## 6. Exotics (E3), the Ferrari spot and parked cars (70_vehicles.js)

### 6.1 The Ferrari

**Spot:** `EXOTIC_SPOTS` Ferrari moves to **Kassaveti north kerb, (79.15, 57.73), yaw −1.666, facing west toward Platanos.**

- **Verified by me** (§0.4):
  - this pose and its neighbours 12–26 m from the junction are `carFree`, with ≥ 100 m clear ahead;
  - from 15 m away the car is on screen at spawn. This spot is 13 m from the spawn, so it should look larger;
  - one `enterCar` works.
- **Why west, not east:**
  - the player spawns facing west-north-west, so the camera does not swing round on getting in;
  - the first 100 m are open and straight, toward Platanos;
  - east has only 26–40 m before the junction.
- **The cost:** Kassaveti is one-way **east**, so the first drive is the wrong way.
  - Both cars keep right, so oncoming traffic passes on the south half of the 6 m street.
  - Traffic rule T6 and the guard's moving-car prediction handle it, and the WRONG WAY pill tells the player.
  - Targets X3 and R4 test it.

**Finding it**
- A floating label within 40 m while on foot: "FERRARI 458 · TAP CAR", in the `.ntag` style. It hides in a car.
- A gold car icon on the radar within 400 m, and on the big map with a legend entry "Exotic cars".

### 6.2 The other exotics

- Furia V12, Riviera Spider, Cobalto RS and Titan 4x4 stay drivable. Each goes on an open kerb with ≥ 20 m clear ahead, checked with `carFree` at boot. Log any spot that fails and move it along the kerb in 2 m steps.
- **Distinct engine voices.** Today Ferrari, Titan and Riviera all use `'v8'`. Give each exotic its own voice preset in 83_audio.js, e.g.:
  - Ferrari: flat-plane V8, high rev;
  - Titan: low V8 rumble;
  - Riviera: smooth I6;
  - Furia: V12;
  - Cobalto: flat-6.
- **Respawn.** An exotic left more than 200 m away and out of view returns to its home spot 60 s later.

### 6.3 Parked cars (`MAP.parked`, `initTaxiRanks`, 90_main.js:135)

- Move each slot to the kerb on its side: centre offset from the road centreline = w/2 − W/2 − 0.1.
- On carriageways under 5 m, park half on the pavement (inner body edge ≤ 0.2 m into the carriageway) if the pavement is ≥ 1.6 m wide. Otherwise drop the slot.
- Drop any slot that still leaves less than **2.8 m** of free carriageway beside it.
- Log `PARK = {slots, placed, shifted, halfOnPavement, dropped}`.
- **Today:** 444 slots; 78 put the body across the centreline (QA analysis); 89 leave less than 2.6 m (Designer 2). Kyriazi's three slots stand across the 3 m street.

---

## 7. Traffic (E2) (76_traffic.js)

**Base:** the cars bot's v2 (`work/cars/gk3/js/76_traffic.js`), which has the lane profile, IDM following, Bézier junctions with reservations, overtaking and the stuck despawn. Integrate it **only together with** the rules below; v2 as it is deadlocked in its first soak (QA analysis §6). Rules T1–T8 are from Designer 1, merged with Designer 2's traffic contract.

| rule | what | code hook |
|---|---|---|
| **T1 Stop signs** | A stop is complete after 1.0 s with v < 0.4 m/s within minGap + 0.8 m of the stop target, or when the car is first in its queue. The car then enters through the junction reservation. | v2 `trfDrive` stop logic (line ~208) |
| **T2 Dead ends** | Precompute `TRF.deadRoads` (roads with no onward link in their legal direction). `trfChooseNext` never returns them and `placeTraffic` never spawns on them. A car that ends up in one makes a 3-point turn (≤ 8 s) when the end is within 6 m. If out of view it is hidden; in view and ≥ 25 m from the player it fades out over 0.6 s after 6 s. | v2 lines ~212 and ~238 (today `c.vf = 0` for ever when visible) |
| **T3 Any blocker** (player car, `free` car, double-parked car, a shoved parked car with `o.moved`) | After 1.5 s stopped: overtake at ≤ 15 km/h if the corridor is ≥ W + 0.8 m and the oncoming lane is free for 40 m (`trfTryPass`). At 5 s: reverse ≤ 15 m and re-route at the previous junction. At 8 s: hide if out of view, or fade out if ≥ 25 m from the player. Never drive through. | `trfDrive`, `trfTryPass` |
| **T4 Player priority, and never keep the player waiting** | A traffic car not yet inside a junction box, whose path crosses the player's predicted path (current heading, next 3 s), waits at its stop line. If the player, with drive requested, is held by a traffic car (the guard binds on it) for 3 s, that car is released from any wait except a red light. At 5 s, if it still blocks and the player cannot pass, it fades out over 0.6 s. Red lights apply to the player's waits too and are not counted. | new `trfPlayerYield(c)`; guard reports `DRV.guardBlocker` |
| **T5 A car the player bumps stays in the pool** | Hazards for 2.5 s, then it rejoins its lane at ≤ 10 km/h and drives on. If it ends > 1.5 m off its lane or turned > 60°, it becomes `free` with a 15 s timer, then is recycled out of view or faded if ≥ 25 m from the player. | 72_driving.js:130 (remove `mode='free'`), v2 `TRF.recT` loop |
| **T6 Player driving the wrong way** | When the player's car is ahead within 30 m on the same road and closing, the traffic car slows to ≤ 15 km/h and moves right by up to w/2 − W/2 − 0.3. If less than W + 0.8 m would remain beside the player, it stops 6 m before the player and waits. After 3 s face to face it reverses ≤ 15 m and re-routes, or hides out of view. | `trfDrive` |
| **T7 Hard separation** | Traffic footprints never overlap each other or parked cars by more than 0.1 m. The follower is held and pushed back along its path, never sideways. The lane profile keeps ≥ 0.3 m from parked cars. | after `trfDrive` |
| **T8 Spawning and junction boxes** | Spawn only ≥ 60 m away and out of view, never on the player's road ahead within 120 m, never inside a junction box, never on a dead-end road. A car never stops inside a junction box: it enters only when its exit has 6 m free. | `placeTraffic`, `trfGate` |
| **T9 Abandoned player cars** | Normal cars are recycled when the player is > 150 m away and they are out of view. Exotics go home (§6.2). | v2 `TRF.recT` |

---

## 8. Constants (one table; the implementer keeps them in `DRV.P`)

| name | value |
|---|---|
| physics step h | 1/120 s |
| assist rate | 30 Hz of game time |
| steering throw T | 80 px landscape, 64 px portrait; left throw near the edge clamp(x_down − 8, 24, T) |
| steering dead zone and curve | 5 %; s = sign · y(0.5 + 0.5y), y = (\|u\| − 0.05)/0.95 |
| wheel ω_n | 18 → 12 rad/s by v/16.7 while steering; 18 on release |
| yaw lag τ | 0.07 s |
| R_min | 4.8 / 5.2 / 5.8 m by length; exotics 5.6; moto 3.0; bus 8.85 |
| a_lat | 6.0 m/s² (exotics 7.5) |
| corner governor a_corner | 3.2 m/s² |
| cruise caps | 22 / 32 / 45 / 50 km/h; pavement or off-road 15 |
| BOOST caps | normal 30 / 50 / 65 / 80; exotic 30 / 50 / 80 / 110; pavement 20 |
| cruise A_up | clamp(0.5 · dyn.acc, 2.8, 5.0) m/s² |
| BOOST a_b(v) | 0.85 · dyn.acc · (0.45 + 0.55 · (1 − (v/vmax)^2.2)) |
| kV | 1.6 /s (3.0 in BOOST) |
| jerk | up 8 m/s³ (BOOST 20), down 14 m/s³ |
| governed decel limit | 7.5 m/s² |
| COAST | 4.5 + 0.012·v m/s² |
| BRAKE | 8.0 m/s² (exotics 10) |
| reverse | −3.3 m/s, 2.5 m/s² |
| guard a_G | 4.0 m/s² (BOOST 7.0) |
| guard stop gap / creep | 1.2 m / 1.2 m/s while free > 0.72 m |
| guard horizon | clamp(v²/(2a_G) + 4, 5, 75) m; 0.5 m steps to 20 m, then 1 m |
| person radius / prediction | 0.6 m / 1.2 s |
| kerb look-ahead / creep | 3 m / 2.5 m/s |
| pavement test | `lvl(x,z) ≥ 0.06` |
| rails | posts ≤ 0.41 m plus `MAP.bollards`, within w/2 − 0.3 to w/2 + 2.5, joined at 0.3–2.6 m |
| pinned | 1.0 s without 0.25 m of progress |
| back-up | −1.4 m/s, 2.5 m/s², ≤ 2.5 s or 2.5 m; ends early after ≥ 0.8 m if 3.5 m forward is free |
| safe reset trigger | 3 back-ups in 12 s, or < 2.5 m net progress in 8 s |
| breadcrumbs | every 2 m, ring of 40, reset ≥ 6 m back |
| damage | 0 up to 6 m/s; then min(25, 1.5(v_n − 6)); exotics cosmetic; +2 hp/s after 8 s |
| EXIT | tap at ≤ 4 m/s; above that, hold 0.5 s; braking 8 m/s² |
| camera boom / pitch / FOV | 5.6 + 0.035/kmh (max 8.0, ×1.2 portrait) / 12° + 0.1°/kmh / 60° (72°) + 0.15°/kmh (max +14°) |
| camera yaw smoothing / caps | lerp(0.45, 0.25, v/15) s / 120°/s, 400°/s² |
| camera obstacles | kinds b w f t p; min boom 3.0 m; rise ≤ 1.8 m; pull-in 0.05 s; hold 0.4 s; ease out 0.6 s |
| auto-follow delay | 1.0 s |

---

## 9. Debug hooks and metrics (in `#debug` mode; testers depend on them)

- **`DRV.in`, `DRV.dbg.lockIn`:** the probe input (§3.2).
- **`DRV.dbg.forceRoad = {w, ty}`:** the road class for open-field probes, where `roadProj` finds no road.
- **`DRV.dbg.noGuard`:** switches the guard off, only for the damage probe F14.
- **`__gk.drive()`** returns `{mode, v, kmh, cap, capWhy, cruiseCap, boostCap, guardFree, guardBlocker, onCarriage, wallT, unpin, hp, x, z, yaw, wrongWay}`.
  - `capWhy` is one of `street | corner | guard | kerb | pavement`.
  - `guardBlocker` is one of `wall | car:<id> | person | rail`.
- **`DRV.m`** (reset with `DRV.mReset()`) holds:
  - `contacts [{t, vn, kind, x, z}]` and `crashes` (v_n ≥ 3 m/s);
  - `people`, `backups`, `resets`, `teleports`;
  - `stuck [{t, dur, x, z, why}]` and `pavementS`;
  - `maxImp`, `assistMsP95`.
- **Teleport detector:** inside `driveCar`, a position change of more than max(1.0, 2·|v|·dt + 0.5) m in one frame, not caused by a safe reset, counts a teleport. The target is always 0.
- **`__gk.hudRects()`** (from mapctl) also returns the car's projected screen box.
- **`trfStats()`** adds `stoppedOver5`, `deadEndStops`, `fades`, `overlaps` and `playerWaits`.

---

## 10. Build order, files and owners

**P0 — one integration; do not ship parts of it**
1. index.html (shared):
   - the `#skip` fix;
   - the new pad (`#bBoost`, `#bRev`, resized `#bBrake`, `#bExit` in the CAR slot, `#drvSpeed`);
   - `#bGas` and `#bHand` removed from the car pad;
   - `body.driving` class rules.
2. 90_main.js (shared, minimal edits):
   - steer zone and pad box;
   - fixed base and asymmetric throw;
   - ownership and the EXIT hold;
   - `DRV.in`;
   - the keyboard map.
3. 72_driving.js (cars): the ported model, §3.1–§3.12, including the guard, soft kerb, rails, back-up and damage. The safe reset may follow in P1, but `unstuckCar` must not run for the player even in P0.
4. 80_player.js (car branch): no reverse flip, obstacle kinds, minimum boom and rise, rate caps, interpolated pivot.
5. 70_vehicles.js: the Ferrari spot.
6. 76_traffic.js: v2 + T1, T2, T5 (the deadlock fixes).
7. 85_hud.js: the speed group; no text over the car.
8. 88_menu.js: the auto-throttle switch removed.

**P1**
- Safe reset with breadcrumbs.
- Camera framing band and look-ahead.
- Traffic T3, T4, T6, T7, T8, T9.
- Parked cars to the kerb.
- Exotic labels, radar icons and voices (86_map.js, 83_audio.js).
- Protected-NPC step-aside (75_npc.js, chars track).

**P2**
- Coach marks, WRONG WAY pill, sounds, exotic respawn.

**Integration rule** (ARCHITECTURE §Working protocol):
- Develop in `work/<id>/gk3`.
- Shared files get minimal hand edits in main.
- After integrating, run the R1 teen Ferrari landscape loop on main and attach the JSON.

---

## 11. Root cause → fix → target

| problem found (QA analysis and playtest) | fix | target |
|---|---|---|
| Thumb down = full throttle; 0–100 km/h in 2.7 s (Ferrari), 330 km/h top | cruise caps per street, BOOST caps, governor | F1, F2, R1 vmax |
| Turning collapses with speed (radius 4.6 → 31.8 m in 3 s) | curvature steering + corner governor | F5, F6 |
| Lifting barely slows (35 m from 50 km/h) | COAST 4.5 m/s² | F3 |
| BRAKE → reverse; camera flips | BRAKE holds; R reverses; no flip | F4, F8, C5 |
| Invisible Skip over BRAKE | `#skip` pointer-events | L5 |
| EXIT 8 px from GAS; 43 % of the pad rotates the camera | new pad, ownership, pad box, EXIT hold | L1–L3, L6 |
| Floating stick centre; short curved throw | fixed base, 80/64 px throw, Designer 3 curve | L4 |
| Damage wrecks cars after a few scrapes | 6 m/s threshold, cosmetic exotics, regen | F14, R1 hp |
| 2-s teleports with 180° turns | back-up, then breadcrumb reset only | F13, R1, R7 teleports/resets |
| Corners clip 0.37 m into walls | 4 corner circles | F9 |
| Bollards have no collision; posts are rigid | kerb rails (car-only) + guard | F10 |
| Traffic deadlocks at stop signs and dead ends, crashed cars block for ever | T1, T2, T5 | T1–T4 |
| Player trapped in traffic jams | T3, T4 | T5, T6 |
| Ferrari parked in a trap, behind the camera | Kassaveti spot, label, radar | X1–X3 |
| Camera through trunks, walls, kiosks | camRay kinds, minimum boom, rise | C3, C4 |
| Speed digits and subtitles drawn over the car | speed group, text lanes | H1, H2 |
| Parked cars across narrow streets | kerb offsets, drop rule | X6, R3 |
| Ferrari, Titan, Riviera share one engine voice | distinct voices | X4 |

---

## 12. Measurable acceptance targets

### General rules

- Every script runs with **`GK_PRIO=1`** and **`GK_DIR=<game dir>`** through `tools/harness.js` `launch({touch:true, width, height})`.
- Both 844×390 and 390×844, unless a target says otherwise. Layout targets also run at 740×360 and 360×740.
- **Input.**
  - Touch-layout targets (L) use **real touches**: `page.touchscreen` or CDP `Input.dispatchTouchEvent`.
  - Route targets (R) use real touches for the steering finger and the pad. The QA script `work/cars/qa/diag/play.js` is updated to the new controls:
    - the pilot puts the steering finger down in the steer zone and moves it by s·T;
    - it taps BRAKE, BOOST and R by their rects.
  - Feel probes (F) may write `DRV.in` with `DRV.dbg.lockIn`.
- **Time.** Feel, route and camera metrics use deterministic stepping (`__gk.DBG.manual = true` + `__gk.step(dt)`, or `an_lib.js`'s simulated clock) at **dt 1/60**, unless a target names other steps. The frame rate of the shared software renderer is never an excuse. A doubt about speed is settled by a fixed-dt run.
- **Conditions:** noon, traffic **on**, fresh start, unless a target says otherwise.
- **Pilots:** `teen`, `skilled` and `novice` exactly as in `work/cars/qa/diag/feel2_page.js` `F.PROFS`, plus `reckless` (Designer 3: no braking, delay 0.35 s, gain 1.25, stick quantised to 0.25, **BOOST held all the time**). All pilots keep the steering finger down while driving.
- **Definitions.**
  - **Crash:** an impact with v_n ≥ 3 m/s (world), or a relative normal speed ≥ 3 m/s (car).
  - **Contact:** any impact.
  - **Stuck:** more than 2.0 s below 1 km/h while drive is requested. Waits at a red light, in a moving queue, or for a person in the path are excluded when ≤ 5 s.
  - **Teleport:** §9 detector. **Reset:** a safe-reset fade. **Pavement time:** time with `lvl ≥ 0.06` under the car's centre.
- **Evidence** goes under `work/<implementer>/accept/drive/`:
  - one JSON per group (`L.json`, `F.json`, `R.json`, `C.json`, `H.json`, `X.json`, `T.json`, `Q.json`) with every raw number;
  - the screenshots and frame strips named below.

### L. Layout and touch (E1)

| # | check | pass |
|---|---|---|
| **L1** | Every control's hit rect (circle + 4 px) sampled on a 4 px grid with `elementFromPoint` and with real touches at its centre and at 8 points at 75 % of its radius | 100 % land on that control. No element with `opacity 0` or `visibility:hidden` receives any of them. |
| **L2** | Real touches on a 4 px grid inside the pad box but outside every control | 0 % rotate the camera (`camYaw` unchanged) and 0 % steer. Touches ≤ 20 px from BRAKE, BOOST or R press the nearest of them; touches near EXIT or HORN press nothing. |
| **L3** | Gaps measured from `__gk.hudRects()` | every pair of driving controls ≥ 12 px apart; no control intersects the steer zone (all four viewport sizes) |
| **L4** | Steering mapping, real touches | (a) touch-down → s = 0 exactly; (b) +40 px → \|s\| 0.30–0.40; +80 px (landscape) or +64 px (portrait) → \|s\| = 1.0; (c) 150 px straight up or down → \|s\| < 0.01; (d) out to +200 px and back to the touch-down x → \|s\| < 0.02; (e) touch-down at x 30 → full left lock reached |
| **L5** | BRAKE centre: tap in both orientations, outside cutscenes | `DRV.in.brk` true on the first frame. `#skip` receives 0 touches. |
| **L6** | EXIT | stopped: tap → on foot within 0.8 s. At 30 km/h: one tap → still in the car after 2 s, with "HOLD TO EXIT" shown; hold 0.5 s → stopped at ≤ 8 m/s², then on foot. Slide from BOOST onto EXIT, 10 trials → 0 exits. |
| **L7** | Three touches at once: steering finger + BOOST + BRAKE; then lift BOOST | all three registered; steering continues |
| **L8** | Left-handed setting | L1–L4 pass, mirrored |
| **L9** | Keyboard | W drives; Shift boosts; S brakes; S held 0.5 s at rest reverses; A/D steer; F exits (twice when moving); C re-centres. No weapon action fires in the car. |

### F. Feel probes (deterministic, open field from `an_lib.js`, `DRV.dbg.forceRoad`, hatch and Ferrari)

| # | check | pass |
|---|---|---|
| **F1** | Thumb down from rest, road class w = 6 | 0 → 30 km/h: hatch **2.9–3.8 s**, Ferrari **1.9–2.7 s**. Settles at 32 ± 1 km/h, overshoot ≤ 1 km/h. On classes w 3.8 / 7 / ty 0: 22 / 45 / 50 ± 1 km/h. |
| **F2** | BOOST from rest | 0 → 50 km/h: Ferrari **≤ 2.3 s**, hatch **≤ 3.4 s**, ratio Ferrari/hatch ≤ 0.70. Caps per §3.3 within ±2 km/h for every class. |
| **F3** | Lift from 40 km/h | stops in 2.2–3.0 s and ≤ 17 m; then moves ≤ 0.05 m in 4 s, also on the steepest road within 300 m of the spawn |
| **F4** | BRAKE | 40 → 0: hatch ≤ 11.5 m, Ferrari ≤ 10.5 m; 60 → 0: hatch ≤ 23 m. BRAKE held 4 s at rest: moved ≤ 0.05 m, never reverses. |
| **F5** | Full lock with the thumb down | from rest: steady radius ≤ 5.4 m (hatch) / ≤ 5.8 m (Ferrari) at 12–17 km/h. From 32 km/h: 90° within ≤ 2.4 s, ≤ 10 m forward and ≤ 7 m sideways. From 45 km/h: ≤ 15 m forward. |
| **F6** | Steering step, s = 0.5 and 1.0, at 15 / 30 / 45 km/h | yaw-rate t90 ≤ 0.45 s; overshoot ≤ 5 %; release to 10 % ≤ 0.40 s |
| **F7** | Straight: 200 m with s = 0, then 100 m with ±3 px random thumb jitter at 5 Hz | heading change ≤ 1°; sideways drift ≤ 0.5 m |
| **F8** | R | from rest: moving backward within 0.3 s; 12 ± 1 km/h; release → stopped within 1.0 s. R pressed at 20 km/h forward → brakes to 0, then reverses. |
| **F9** | Wall at 15 / 30 / 45 / 90° ahead, thumb down at 32 km/h, s = 0; then steer away | 0 crashes; 0 hp lost; 0 resets; ≤ 1 back-up; after steering away the car moves ≥ 5 m within 4 s |
| **F10** | A lamp post, a tree and a bollard 20 m ahead (centred, and 0.9 m off-centre); two bollards 1.2 m apart across the path | 0 crashes; the car never passes between the bollards |
| **F11** | A standing NPC 20 m ahead; an NPC crossing at 1.4 m/s from the side; a child NPC; in cruise and in BOOST | 0 people contacts; stop gap ≥ 1.2 m |
| **F12** | A parked car 20 m ahead in the lane; a traffic car head-on at 30 km/h in the same lane | 0 contacts ≥ 1 m/s |
| **F13** | Ferrari nose 0.3 m from a wall (today's trap); thumb down with full left lock | within 6 s the car has backed up and turned ≥ 60°; 0 resets; ≤ 2 back-ups |
| **F14** | Damage, with `DRV.dbg.noGuard` | hatch: 10 head-on hits at 30 km/h → hp ≥ 60. One 50 km/h head-on → loses ≤ 12 hp. Ferrari: hp unchanged. After 8 s, +2 hp/s. The texts "wrecked" and "Find another car" never appear. |

### R. Routes: the E1 gate (in the world, traffic on, real touches)

| # | check | pass |
|---|---|---|
| **R1** | **The QA loop.** `play.js`: spawn → walk → tap CAR → leg 0 → A → B → C → U-turn → D. Landscape: all legs; portrait: up to the U-turn. Cars: Ferrari and hatch. Pilots: teen, skilled, novice. 12 runs. | every leg finished; **crashes 0** (teen, skilled) and ≤ 1 at < 4 m/s (novice); people contacts 0; **resets 0; teleports 0; stuck 0**; pavement ≤ 6 s per run; back-ups ≤ 4 per run; hp ≥ 95 at the end; leg A ≤ 26 s; whole loop ≤ 190 s. Attach the frame strips of legs B and D. |
| **R2** | **Reckless:** the R1 loop in landscape, Ferrari and hatch | completes; crashes ≤ 2, all < 4 m/s; resets ≤ 1; pavement ≤ 10 s; people contacts 0 |
| **R3** | **Legal GPS route** junction → Platanos → station (`route(…,'drive')`, through Kyriazi 3 m and Levidou 3.8 m). Novice and teen, hatch and Ferrari. | completes; crashes 0; resets 0; stuck 0; back-ups ≤ 6 |
| **R4** | **Wrong way:** from the Ferrari spot west to Platanos (≈ 130 m), with 3 eastbound traffic cars placed ahead on Kassaveti | 0 contacts with traffic; the player never waits > 5 s; a frame strip shows the traffic pulling over |
| **R5** | **U-turn by thumb only** on Kifisias Ave at (−4.5, −163.1): full left lock + thumb down, nothing else | 180° within ≤ 15 s; 0 crashes; 0 resets |
| **R6** | **Frame-rate independence:** R1 teen Ferrari and novice hatch at dt 1/20, 1/30, 1/144 and with the seeded random 16–50 ms frames | every R1 pass rule holds for every step size |
| **R7** | **Wander soak:** 10 minutes per car (hatch, then Ferrari). The pilot takes a random legal exit at every junction, with novice noise, traffic on. | ≥ 2.5 km covered; resets ≤ 1 per 10 min; crashes ≤ 2 and none ≥ 6 m/s; stuck > 5 s: 0; teleports 0; people contacts 0. List every reset and crash with a screenshot. |

### C. Camera (measured during the R1 runs and the F probes)

| # | check | pass |
|---|---|---|
| **C1** | Camera yaw rate and acceleration, excluding manual look and safe resets | \|ω\| ≤ 120°/s; \|α\| ≤ 400°/s² |
| **C2** | Framing | car centre inside the band (landscape 60–69 %, portrait 52–61 % of the height) in ≥ 95 % of frames; car box fully on screen in ≥ 99 % |
| **C3** | Occlusion: 15 rays from the camera to the car's box (8 corners, 6 face centres, centre) against kinds b/w/f/t/p | ≥ 12 clear in ≥ 98 % of frames, never < 8; 0 frames with the camera inside a b/w/f/t/p footprint |
| **C4** | Screenshot review: strip every 0.5 s through legs A–D, landscape and portrait | no frame where a trunk, wall or kiosk covers more than 10 % of the screen, or where the camera is behind a wall |
| **C5** | R held 3 s, steering ±1 | camera yaw changes ≤ 10° because of reversing; the sign of the car's screen-right velocity equals the steering sign in 100 % of samples with \|s\| > 0.2 |
| **C6** | Jitter, dt 1/30, straight at 45 km/h | second difference of the car's screen x: p95 ≤ 0.5 px, max ≤ 2 px |
| **C7** | Getting in (`enterCar`) | no camera yaw jump > 10° in any single frame |

### H. HUD while driving

| # | check | pass |
|---|---|---|
| **H1** | The car's screen box against every visible HUD element (`__gk.hudRects()`), 1 Hz frames of the R1 runs, both orientations | no intersection in ≥ 98 % of frames |
| **H2** | Texts while driving | at most 1 at a time; each ≤ 4 s; none over the car box or a control |
| **H3** | Speed group | speed within ±1 km/h of `__gk.drive().kmh`; D/R lamp correct; limit disc = the current cap; amber ASSIST while the guard binds (screenshot in F9) |
| **H4** | First drive (fresh save) | coach marks on the steer zone, BRAKE and BOOST (screenshots); each disappears after its first use |
| **H5** | Old texts | `grep` in gk3/js for 'Car to get out', 'wrecked', 'Find another car', 'hold it to reverse' → 0 matches; the pause menu has no auto-throttle switch |
| **H6** | WRONG WAY pill | shown on Kassaveti westbound; hidden on Kifisias Ave (screenshots) |

### X. Exotics and parked cars (E3)

| # | check | pass |
|---|---|---|
| **X1** | Ferrari at (79.15, 57.73), yaw −1.666 (±0.5 m, ±3°) | `carFree` true; clear ≥ 80 m ahead (`carFree` every 2 m). In the first spawn frame after the welcome card closes: on screen, box ≥ 45×32 px, not covered by HUD, label visible (screenshot). |
| **X2** | Fresh start, real touches | in the Ferrari within ≤ 15 s, with ≤ 2 taps plus walking |
| **X3** | First 10 s in the Ferrari: thumb down, s = 0 | ≥ 60 m down Kassaveti; 0 contacts |
| **X4** | All exotics | ≥ 4 drivable (5 exist); every exotic on the radar within 400 m and on the map with a legend; 5 distinct engine voice ids; Ferrari BOOST reaches ≥ 100 km/h on Kifisias Ave with 0 crashes |
| **X5** | An exotic left > 200 m away, out of view | back home within 70 s |
| **X6** | Parked cars | the `PARK` log is attached; 0 parked bodies leave < 2.8 m of free carriageway; 0 across the centreline on roads ≥ 5 m. Screenshots of Levidou and Kyriazi with tree meshes hidden show cars at the kerb. |

### T. Traffic (E2)

Each soak is 5 minutes at noon at three places: the spawn junction, Kifisias Ave and Platanos. Each runs twice: once with the player on foot, and once while the teen pilot drives R1 in the hatch.

| # | check | pass |
|---|---|---|
| **T1** | Stops | 0 traffic cars stopped > 5 s, except at red lights or for crossing people (≤ 15 s); no first-in-line stop-sign wait > 4 s |
| **T2** | Dead ends | 0 stops at a dead end > 8 s; turnarounds counted |
| **T3** | Overlap | 0 pairs (traffic–traffic, traffic–parked) overlapping more than 0.1 m for more than 0.25 s |
| **T4** | A traffic car bumped at 20 km/h | moving again within 6 s; the number of `free` cars back to its baseline within 60 s |
| **T5** | The player's car stopped in a Kifisias Ave lane for 30 s | no traffic car waits behind it > 6 s |
| **T6** | Player waiting behind traffic (R1, R3, R7) | each wait not at a red light ≤ 5 s |
| **T7** | Spawns | 0 in view; 0 within 60 m; 0 within 120 m ahead on the player's road; 0 inside a junction box |

### Q. Determinism, cost and regressions

| # | check | pass |
|---|---|---|
| **Q1** | A 10 s scripted open-field drive at dt 1/20, 1/30, 1/60, 1/144 and with random 16–50 ms frames | end positions within 0.3 m of the 1/60 run |
| **Q2** | `driveCar` cost, rendering off, during R1 | p95 ≤ 2.0 ms per frame in the harness |
| **Q3** | Regressions | on-foot controls: mapctl targets in group C, where implemented, still pass. Missions G1: the scripted runs still pass. `h.errors` is empty in every run. |

### P. Independent playtest (the final gate; not run by the implementer)

- At least **5 testers** who did not build it: agents driving the harness at phone size with real touch events and reviewing their frame strips, and/or people on phones.
- At least 2 test landscape and at least 2 test portrait.
- Fresh save, no instructions beyond the task.

| # | task | pass |
|---|---|---|
| **P1** | "Get into the red Ferrari." | everyone within 20 s |
| **P2** | "Drive to Platanos square, then to the station." (GPS allowed) | ≥ 4 of 5 arrive with no hard crash; nobody needs help |
| **P3** | "Turn around" (on Kifisias Ave) | ≥ 4 of 5 within 20 s, without help |
| **P4** | "Park next to the kerb and get out." | ≤ 30 s each |
| **P5** | Free drive, 3 minutes, any car | nobody reports "stuck", "it jumped", "the controls are inverted", "I couldn't see the car" or "traffic blocked me"; the observer logs 0 waits > 5 s behind traffic |
| **P6** | Rate 1–10: "easy to drive", "smooth", "fun" | median ≥ 8 on each; nobody ≤ 5 |

**Hand-check list (each tester, yes/no):**
1. From spawn, could you see the red Ferrari without moving the camera?
2. With only your thumb down, did the car pull away within half a second and follow Kassaveti without touching anything?
3. Did the car slow down by itself when you turned hard?
4. When you lifted your thumb, did the car stop within about three car lengths and stay still?
5. When you held R, did the view stay behind the car, and did steering right still move the car to the right of the screen?
6. When you steered at a wall on purpose, did the car stop short and then back off by itself as you kept steering?
7. Did the speed number and the texts stay off the car?
8. After 5 minutes, was the car still undamaged (or nearly), and did traffic never block you for more than about 5 seconds?

---

## 13. Not verified (be honest in reports)

- **Designer 3's text.** I scored it from its prototype, logs and mock only. Its feel and route numbers are from that prototype (test code calling the game's helpers):
  - traffic hidden;
  - QA pilots steering through `D.in`, not real touches;
  - its old cruise slew (1.7 m/s²) and its BOOST caps, which this spec changes.
  
  The new acceleration constants and BOOST caps are untested in the game. F1, F2 and R2 must confirm them.
- **My numbers.** The full-lock turn and acceleration numbers in §3.4–§3.5 come from my re-implementation of Designer 3's step function (`work/judge_drive/turnsim.py`), which reproduces its in-game 0–30 km/h time within 0.12 s. They are a model, not a measurement.
- **Ferrari spot.**
  - Verified: `carFree` and clearance at noon in main, with the cars present at that moment, using the old 3-circle footprint.
  - Verified only for a pose 2 m further from the spawn: visibility at spawn (48×35 px at 15 m). At the chosen pose (13 m) it is unmeasured.
  - Not verified: driving it west with traffic flowing east (R4 and X3 test that).
- **Designers 1 and 2's model numbers** (Python simulations and the speed plan) were not re-run by me.
- **Layout.** The pad positions are arithmetic from this spec and have not been rendered. Designer 3's mock rendered a similar pad. L1–L3 must be measured in the game.
- **Real phones.** Guard CPU cost on phones, touch latency and iOS/Android differences are covered only by Q2 (in the harness) and the playtest P.
- **Traffic.** v2 + rules T1–T9 is a design; only v2 without these rules was soaked (QA analysis C, C2), and it deadlocked.
