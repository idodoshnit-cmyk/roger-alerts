# MAP + PLAYER CONTROLS — code analysis and root causes (QA code analyst, 2026-12-05)

Scope: MASTER_CHECKLIST **G3** (close the map comfortably + navigate), **D2** (comfortable phone control), **G2** (menu / map),
and **G1** (missions must keep working). Owner, 2026-12-04: *"From the moment I enter the map it is hard to get out"*,
*"make it possible to exit the map comfortably, and to navigate"*; earlier, repeatedly: *"improve the control of the player"*,
*"smoother movement and transitions (start/stop/turn, enter/exit car, enter/exit shop)"*, *"a proper menu and a better map"*.

Everything marked **[verified]** was measured by me in a browser run or an offline script on 2026-12-05 (logs listed in §9).
Everything else is read from the code (file:line of MAIN `gk3/` unless a path says otherwise). No game file was changed.

---

## 0. The answer in ten lines

1. **The map/menu "Resume" button has no event handler at all** (`#menuClose`, `index.html:368`; `88_menu.js:45` only sets its text).
   CDP `getEventListeners(#menuClose)` = `[]` **[verified]**; a real touch tap and a mouse click on it leave the menu open **[verified]**.
   It has been dead since the 2026-11-21 09:10 integration that replaced the old sheet menu (whose `$('pR').onclick=closeSheet` was dropped).
   On a phone the map therefore **cannot be closed** except by starting/retrying a mission from BRIEF or by "New game".
   The same dead button is the title screen's Settings **"Back"** → the title Settings screen is a dead end too **[verified]**.
2. **Phone Back with the map open unloads the game** (no history entry is pushed in main): `history.back()` → `about:blank` **[verified]**.
3. **The radar sits inside the joystick thumb zone in landscape** (radar y 10–128 px, stick zone starts at y 109 px = 28 % of 390):
   a thumb landing at (69,117) to walk opens the map instead **[verified]**. The radar opens on `touchstart`, so even a drag starting there opens it.
   1 + 2 + 3 together are exactly "from the moment I enter the map it is hard to get out".
4. **An invisible "Skip ›" button steals the JUMP and BRAKE buttons.** `#skip` (`index.html:141`, `opacity:0` but `pointer-events:auto`,
   inside `#cine` z-index 9 above the HUD's z-index 5) is always there; its handler calls `preventDefault+stopPropagation`.
   Reachable area **[verified]**: JUMP 62 % (landscape) / **32 %** (portrait); BRAKE 78 % (landscape) / **68 %** (portrait).
5. **Stick → speed curve is a cliff**: 70 % of the stick throw (0–36 px) gives 0.8–1.6 m/s, the last **16 px (~2.5–3 mm of thumb)** gives 1.6→4.4 m/s
   **[verified table §5.2]** → speed hunts between walk and jog with normal thumb wobble.
6. **Camera auto-follow + camera-relative stick = the character runs in circles**: stick held 10° off straight → 69° of turning in 6 s,
   30° → 208°, sideways → 618° (a 2.4 m circle) **[verified, identical at 30/60 Hz]**. Phone thumbs are rarely within ±10° of straight.
7. **Getting into a car snaps the camera 90° and 6.7 m in one frame** under a dip that is only 62 % black **[verified]** (`72_driving.js:149` `camYaw=c.yaw`).
8. Start/stop/turn timings themselves are fine and frame-rate independent (90 % run speed in 0.40 s, stop in 0.43 s / 0.5 m, 90° face in 0.17 s at 20/30/60 Hz) **[verified]**.
   The control complaints come from 4–7 (input mapping, camera feedback, dead buttons), not from the acceleration model.
9. **Navigation was broken until 2026-12-04 22:10**: `route()` stored Dijkstra distances in a `Float32Array` → **398 of 400** random routes failed and the GPS
   drew a straight line through buildings; with the Float64 hotfix now in main 390/400 route **[verified offline, §6]**. Main still has no turn-by-turn.
10. The unintegrated work in `work/game/gk3` (quick map with big ✕, Back, route card, turn-by-turn banner, street map style, label collision) is **worth keeping**,
    but it is **not ready**: in it the full-menu **"✕ RESUME" is still dead** **[verified]**, "tap outside" is a **10 px** band **[verified]**,
    a single tap on the map still drops a waypoint **[verified]**, and its history handling has a race that **navigates the page to about:blank** **[verified]**.

---

## 1. Files and who owns them

| file (main `gk3/`) | what it does for this track |
|---|---|
| `js/90_main.js` (shared; game owns input+loop) | touch/mouse/keyboard input (L5–58), button binding `bind()` (L52–59), car enter/exit dip `TF`/`carBtn` (L62–73), main loop `step()`/`frame()` (L87–103) |
| `js/80_player.js` (game) | `readStick` (L46), on-foot controller `updatePlayer` (L62–101), `placePlayer`, camera `updateCamera` (L133–169), `camCut` cut-scenes (L172) |
| `js/85_hud.js` (game) | `running`, input mode, radar/minimap `drawMinimap` (L43), 3D objective pointer `hudPointer` (L66), onboarding, `hudUpdate` (L89) |
| `js/86_map.js` (game) | map geometry, `route()` Dijkstra (L106), GPS state/`gpsUpdate` (L123–136), big map `BM` + pointer handlers (L155–182) |
| `js/88_menu.js` (game) | `openMenu`/`closeMenu` (L41–53), tabs, map tab + search (L65–96), title menu, opening cinematic |
| `js/87_missions.js` (game) | `interactions()` / USE button (L109–125), missions framework |
| `js/72_driving.js` (cars) | `enterCar` (L142–153: `camYaw=c.yaw` snap at L149), `exitCar` (L154) |
| `js/35_interiors.js` (interiors) | shop `enter`/`exit` with `fade()` (L578–611); wraps `updateCamera` and hard-clamps the camera indoors (L617–626) |
| `index.html` (game) | all HUD/menu markup and CSS; z-index stack below |

DOM layer stack (z-index): `#c` canvas 0 · `#vign` 3 · `#touch` 4 (whole-screen input surface) · `#hud` 5 (pointer-events none except buttons) · `#joy` 6 ·
`#sub` 7 · `#banner` 8 · **`#cine` 9 (contains `#skip`, pointer-events:auto)** · `#dlg` 10 · weapons wheel 12 · TF dip 18 · `#fade` 19 · `#sheet` 20 ·
`#menu` 22 (title: 31) · `#start` 30.

---

## 2. How it works today (main)

### 2.1 Frame loop, update order, timing
`frame(now)` (`90_main.js:96`): `dt = min(0.05, real dt)`; **one variable step per rendered frame** (no fixed-step accumulator).
`step(dt)` (L89–95) order while `running`: `updateSky → inputTick (TF dip, sprint auto-release) → updatePlayer → updateTraffic → updatePeople → updateTrain →
missionTick → interactions (USE button) → FRAME_HOOKS → ambience`, then **`updateCamera`** (after the player, correct), `flushCars`, chunk visibility every 0.35 s,
then `hudUpdate` (radar, pointer, GPS update, onboarding, tags). While a menu is open `running=false` and after 3 frames the world is no longer rendered (L99).
Below 20 fps the 0.05 cap makes game time run slow (not a feel problem in itself). Controller and camera use exact critically-damped springs (`sdamp`,
`80_player.js:125`) and `exp(-k·dt)` easing, so they are frame-rate independent (§5.1). Exceptions (cosmetic): radar zoom `HUDS.view += (want-view)*0.04`
per frame (`85_hud.js:44`).

### 2.2 Touch input mapping
- One full-screen element `#touch` receives every touch that no button takes (`90_main.js:25–30`). Each touch is tracked by identifier.
- **Stick zone** `moveSide()` (L10): left half (`x < 50 %`, mirrored when left-handed) **and** `y > 28 %` of the height. In landscape 844×390 that is y > 109 px.
- **Floating stick** (`joySet`, L15–23): anchored where the thumb lands, radius `JOY.R = 52` px, base follows the thumb beyond 1.35 R; dead zone 14 %,
  response `((c−0.14)/0.86)^1.2`; output `input.jx/jy` (−1..1). In a car only the sideways distance counts (rail).
- **Look**: any other touch drags the camera, `lookBy()` (L12): 0.0052 rad/px × sensitivity × clamp(900/max(W,H)) → **31.8° per 100 px** at 844 px **[verified]**;
  pitch 0.6×. **Fling**: if the finger lifts < 80 ms after its last move, the smoothed drag velocity (clamped to **9 rad/s**) keeps turning the camera and decays
  with e^(−8t) (L29, `80_player.js:138`) → up to **+64°** of unintended rotation.
- **Buttons** (`bind()`, L52–59): `touchstart` → `preventDefault+stopPropagation` → action on press. Radar → `openMenu('map')`, ☰ → `openMenu()`,
  Car/Exit → `carBtn()`, Sprint = toggle (auto-off 0.7 s after the stick is released), Jump, Punch/Horn, Gas/Brake/H-brake (held), USE, **Skip**.
- Keyboard: WASD/arrows camera-relative, Shift sprint, Space jump, E/Enter use, F car, J/H punch/horn, **M map, Esc/P/Tab menu; in a menu Esc/M/P/Tab close** (L44);
  mouse: hold+drag to look, wheel zoom.

### 2.3 On-foot controller (`updatePlayer`, `80_player.js:62–101`)
1. Stick → world direction relative to **the current camera yaw** (L68): `mx=-sin(camYaw)·jy − cos(camYaw)·jx`, `mz=…`.
2. Target speed (L70): `mag<0.02 → 0`; `mag<0.6 → lerp(0.8, 1.6, mag/0.6)` (walk); else `lerp(1.6, 4.4, (mag−0.6)/0.4)` (run); Sprint → 6.5 m/s; indoors ≤ 2.6.
3. Heading (L75–80): eased toward the stick direction; from (near) standstill a pivot at ≤ 10.5 rad/s and the speed is held down until facing; while running the
   turn rate falls with speed; a reversal pivots first. The people runtime steps the feet when the yaw rate is high (`60_people.js` ~L309).
4. Speed (L85–86): critically damped spring — start smoothing time 0.2 s (0.32 s to sprint), stop 0.13–0.18 s.
5. Movement sub-stepped in 0.12 m steps against walls, cars, NPCs, the train and the playable-area edge (`footSolve`, L51–60); blocked → speed bleeds off.
6. Vertical: terrain followed exactly, the 16 cm kerb eased (L97–99).

### 2.4 Camera (`updateCamera`, `80_player.js:133–169`)
Orbit (`camYaw`, `camPitch`, `camDist` 4.4 m, pitch −0.25…1.15) is changed only by the player's drag, the fling, and **auto-follow**:
on foot, **1.6 s after the last drag** and while moving > 0.9 m/s, `camYaw` eases toward `player.yaw` at **1.15/s × (speed/4.4, max 1.3)** unless the player runs toward
the camera (L145–147). In a car: 1.5 s after the last drag, sdamp to the heading (0.6→0.24 s), reverse view after 0.6 s of reversing (L140–141).
Pivot = sdamp copy of the player (0.07 s), look-ahead 0.2 s of velocity; boom shortened by three rays against **building** segments only (outdoors), in fast
(0.05 s) / out slow (0.5 s); shoulder offset 0.3 m; FOV eased. Indoors 35_interiors additionally **hard-clamps** the camera into the room box after the
smooth chain (L624–626) — a rigid clamp, not eased.

### 2.5 Transitions
- **Car** (`carBtn`, `90_main.js:70–73`): `tfDip(fn, 0.62)` — an overlay (z 18) eases to 62 % black (≈0.16 s), runs `enterCar()`/`exitCar()` at ≥ 60 % black, eases back (≈0.4 s).
  `enterCar` hides the character instantly and sets **`camYaw = c.yaw`** (`72_driving.js:149`). Moving > 4 m/s: `DRV.exitReq` brakes to a stop, then exits.
- **Shop** (`35_interiors.js:580–611`): CSS `#fade` to black (0.6 s transition), wait 620 ms, build the room, teleport, wait 60 ms, fade in. The player keeps
  control during the fade-out (`player.spd=0` is only applied after it).

### 2.6 Map / menu UI (main)
- Open: radar tap (`touchstart`) or M → `openMenu('map')`; ☰ / Esc / P / Tab → `openMenu()` (last tab). `openMenu` (`88_menu.js:41`) pauses (`running=false`),
  clears keys and the stick, shows `#menu` **full screen** (`index.html:188`, `inset:0`), header with tabs and a 80×36 px "Resume" (`#menuClose`).
- **Close: only `closeMenu()`**, which is called by: keyboard Esc/M/P/Tab (`90_main.js:44`), BRIEF "Start"/"Retry" (`88_menu.js:115–116`),
  Settings "Erase and start" (L164), `startGame`. **Nothing binds `#menuClose`** (grep over all js + index.html: only `88_menu.js:45`, which sets the text).
  No `history.pushState`, no `popstate` handler → the phone's Back leaves the page.
- Big map canvas (`86_map.js:156–166`): pointer events; 1 finger pans, 2 pinch-zoom, wheel zoom; **a tap (< 9 px, < 450 ms) calls `bigMapTap`** which
  snaps to the nearest place/shop/mission within 18 px×1.4 and **sets (or replaces) the GPS waypoint**; tapping the pin again clears it (L173–181).
  Buttons +, −, YOU, KEY, CLEAR; search box `mapFind()` (`88_menu.js:84`) over shops + landmarks (Greek transliterated) → tap a result = waypoint.

### 2.7 GPS / navigation (main)
`gpsDest()` = the mission's target, else the waypoint. `gpsUpdate` (`86_map.js:128`) re-routes when the destination moves > 4 m, the mode changes
(walk/drive), or the player is > 16 m off the line (every 1.5 s); **fallback when `route()` returns null: a straight 2-point line** (L134). Drawn on the big map
and on the rotating radar (`gpsStroke`); `hudPointer` (`85_hud.js:66`) shows a diamond / edge arrow with the straight-line distance. Arrival within 9 m clears
the waypoint ("You have arrived"). Main has **no turn-by-turn** instructions and no route card (distance/time).

---

## 3. Root causes, complaint by complaint

### 3.1 "From the moment I enter the map it is hard to get out" (G3)  — P0
| # | root cause | where | evidence |
|---|---|---|---|
| M1 | **Resume/Back button has no handler** (regression of the 2026-11-21 menu rewrite) | `index.html:368`, `88_menu.js:45`; old menu had `$('pR').onclick=closeSheet` (`work/game/tmp/85_hud_missions.prev.js:157`) | `listeners_menuClose []`; touch tap + mouse click → `open:true` (main3.log C5, C7); title Settings Back → still open (A) |
| M2 | **No history entry** → Android/browser Back unloads the game | `90_main.js` (no popstate), `88_menu.js:41` | `E2 after: about:blank, game:false` |
| M3 | Map is **full screen** → there is no "outside" to tap | `index.html:188` `#menu{inset:0}` | `C4_outside_band_px` all 0 |
| M4 | **A tap on the map sets a waypoint** — every attempt to "tap it away" drops a GPS pin (+ toast + HUD pointer) | `86_map.js:164,173–181` | `C3_single_tap_on_map wp:"Plateia Platanou"` |
| M5 | **Radar inside the stick zone** in landscape (19 px band, y 109–128) and it opens on `touchstart` → the map opens by accident while walking | `90_main.js:10,59`; `index.html:33` | `C1 x:69 y:117 inJoyZone:true → open:true` |
| M6 | Keyboard-only exits (Esc/M) — the developers' desktop tests passed, the phone had no path | `90_main.js:44` | — |
| M7 | Small target: Resume is 80×36 px (below the 44 px minimum) | `index.html:198` | `menuClose [754,7,80,36]` |

### 3.2 "…and to navigate" (G3)
| # | root cause | where | evidence |
|---|---|---|---|
| N1 | Until the 2026-12-04 22:10 hotfix, Dijkstra distances were `Float32Array` → popped doubles never equalled the float32 store → nodes skipped → `route()` null → **straight line through buildings** | `86_map.js:110` (now `Float64Array`) | offline: Float32 **2/400** routed, Float64 **390/400** (§6) |
| N2 | 10/400 random pairs still return null → straight-line fallback (disconnected road islands / snapping) | `86_map.js:106,134` | §6 |
| N3 | No turn-by-turn, no ETA/route card in main; the only cue is the radar line + a 3D diamond with straight-line distance | `85_hud.js:66–72` | code |
| N4 | Map labels overlap (mission titles over street names / the player arrow, "Line 1 to the Mall" under the search box) | `86_map.js:189–200` (no collision for missions/places) | `work/qa_mapctl/shots/main_l_map_open.png` |

### 3.3 "Improve the control of the player" (D2)
| # | root cause | where | evidence |
|---|---|---|---|
| C1 | **Invisible `#skip` steals JUMP and BRAKE** (always `pointer-events:auto`, z 9 > HUD z 5; handler swallows the touch) | `index.html:132,141,344`; `90_main.js:59` | audit: JUMP 62 % / 32 %, BRAKE 78 % / 68 % reachable (landscape / portrait) |
| C2 | **Speed curve cliff**: walk band 0–36 px (0.8–1.6 m/s), run band 36–52 px (1.6–4.4 m/s), i.e. ~2.5–3 mm of thumb for 75 % of the speed range; no hysteresis | `90_main.js:21` (curve ^1.2, dz 0.14, R 52) × `80_player.js:70` (piecewise at mag 0.6) | stick table §5.2 |
| C3 | **Auto-follow feedback loop**: input is relative to the camera, the camera turns toward the character → a constant off-axis stick becomes a constant turn rate ω ≈ 1.15 s⁻¹ × stick angle (1.5 s⁻¹ sprinting) | `80_player.js:68` + `145–147` | drift §5.3 (69° / 208° / 618° in 6 s) |
| C4 | Look **fling** inertia up to 9 rad/s (+64°) on almost every lift | `90_main.js:14,29`, `80_player.js:138` | code + `look` in D_controls |
| C5 | Map opens under the walking thumb (M5) and then traps the player (M1) | see 3.1 | C1 |
| C6 | Camera collision only against buildings outdoors (walls, fences, trees, props ignored) → the camera passes through garden walls/trees; indoors a rigid clamp | `80_player.js:129`, `35_interiors.js:624` | code |

### 3.4 "Smoother start/stop/turn, enter/exit car, enter/exit shop" (D1/D2 transitions)
| # | finding | where | evidence |
|---|---|---|---|
| T1 | Start/stop/turn model is good and frame-rate independent — **not** a root cause | `80_player.js:75–86` | §5.1 |
| T2 | **Enter car: 90° camera snap + 6.66 m camera jump in one frame**, under a dip that leaves ~40 % of the picture visible; the character vanishes (no walk-to-door / door animation) | `72_driving.js:149`, `90_main.js:69` (depth 0.62) | `enterCar camYawJump 90°, camMove [6.66,0.63,…]` |
| T3 | Exit car is smooth (boom 5.4→4.4 eased, ≤ 0.8 m/frame) | — | `exitCar` in D_controls |
| T4 | Shop: player keeps walking during the 620 ms fade-out; room/door teleport; indoor camera rigid clamp | `35_interiors.js:582–594, 624` | code |

### 3.5 "A proper menu and a better map" (G2)
Main's menu is functional apart from M1/M2, but: dead "Resume"/"Back"; tab bar cut off in portrait (CREDITS clipped, `main3_C9_map_p.png`);
dark-only map with overlapping labels (N4). The work copy's STREET style + label collision is a clear improvement (see §7).

---

## 4. Hit-area audit (which element really receives a touch) **[verified]**
7×7 grid inside each visible button (circle-masked for round buttons), `document.elementFromPoint`:

| viewport | button | rect (x,y,w,h) | reachable | stolen by |
|---|---|---|---|---|
| 844×390 on foot | JUMP `#bJump` | 760,306,72,72 | **62 %** | `#skip` (14 samples) |
| 844×390 in car | BRAKE `#bBrake` | 738,284,96,96 | **78 %** | `#skip` |
| 390×844 in car | BRAKE | 284,738,96,96 | **68 %** | `#skip` |
| 390×844 on foot | JUMP | 306,760,72,72 | **32 %** | `#skip` |
| all | radar, ☰, Car, Punch, Sprint, Exit, Horn, H-Brake, Gas | — | 98–100 % | — |

`#skip` rect: 758,350,72,34 (landscape) / 304,776,72,34 (portrait), `opacity 0`, `pointer-events auto`, `cine false`. Identical in main and the work copy.

## 5. Controller measurements (deterministic fixed-dt stepping; collisions/NPC/car pushes off for the measurement) **[verified]**
### 5.1 Feel timings (same at 20/30/60 Hz within one frame)
| | 60 Hz | 30 Hz | 20 Hz |
|---|---|---|---|
| start: moves 5 cm / 1 m/s / 90 % run | 0.10 / 0.10 / 0.40 s | 0.10 / 0.10 / 0.40 s | 0.10 / 0.10 / 0.40 s |
| stop from run: to 0 / slide | 0.43 s / 0.54 m | 0.43 s / 0.50 m | 0.45 s / 0.46 m |
| stick 90° right of camera: faces within 10° / 90 % run | 0.17 / 0.45 s | 0.17 / 0.47 s | 0.20 / 0.50 s |
| reverse while running: 1 m/s backwards / 90 % | 0.22 / 0.40 s | 0.23 / 0.40 s | 0.25 / 0.45 s |

### 5.2 Floating stick: thumb distance → settled speed (R = 52 px)
| px | 6 | 8 | 10 | 15 | 20 | 25 | 30 | 36 | 40 | 44 | 48 | 52+ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| magnitude | 0 | .007 | .035 | .12 | .22 | .33 | .44 | .59 | .69 | .79 | .89 | 1 |
| m/s | 0 | 0 | 0.85 | 0.96 | 1.09 | 1.24 | 1.39 | 1.58 | 2.21 | 2.93 | 3.66 | 4.40 |

### 5.3 Drift: stick held at a constant angle off "straight up", camera not touched, 6 s at run speed
| stick angle | auto-follow on (normal play) | camera held (no follow) |
|---|---|---|
| 5° | turned 34.7°, camera 30.2° | — |
| 10° | **69.3°** (60 Hz: 69.1°) | 10° |
| 30° | **208°**, net displacement 16.2 m (25.7 m when the camera is held) | 30° |
| 90° (sideways) | **618°** — runs round a ~2.4 m-radius circle, 5.5 m net displacement | — |

### 5.4 Car transitions
Enter: `camYaw` jump 90°, camera moves 6.66, 0.63, 0.28, 0.10 m in the first frames, dip depth 0.62. Exit: boom 5.40→5.02→4.66→4.50→4.40 m,
camera moves 0.79, 0.57, 0.33 m — smooth.

## 6. Routing check (offline, no browser) **[verified]**
`work/qa_mapctl/node/route_check.js` runs main's `86_map.js` NAV/route code on `kifisia_map.json`, 400 random pairs of road vertices within 900 m of Platanos
(walk), plus every pair of named places:
- `Float64Array` (main now): **390 routed, 10 null** (→ straight-line fallback); all 35 named pairs route (e.g. junction→station 571 m / 19 pts).
- `Float32Array` (before 2026-12-04 22:10): **2 routed, 398 null**; all 35 named pairs null.
The work copy's turn list (`node work/game/tests/node/nav.js`) gives sensible instructions, e.g. junction→station: "Turn left onto Kifisias @163 m,
Turn right onto Irodou Attikou @178 m, Turn right onto Grigoriou Lampraki @472 m, Turn left @543 m". Routes follow road centrelines (also for walking).

---

## 7. Unintegrated work in `work/game/gk3` vs main (diffed 2026-12-05)

Game-owned files that differ (changed lines): `86_map.js` 144, `85_hud.js` 36, `88_menu.js` 35, `index.html` 57, `90_main.js` 12, `87_missions.js` 9, `80_player.js` 4.
`work/game/snap2` is byte-identical to `work/game/gk3` for all of these. Nothing of it has been in main since 2026-11-21 18:42 (except the Float64 one-liner).
**Do not copy** the other differing files — they are OLDER than main and belong to other bots: `20_ground.js`, `35_interiors.js`, `45_trees.js`, `50_props.js`,
`89a_lm_junction.js`, `89b_lm_starbucks.js`, `89g_lm_kassaveti.js`, `interiors/c1.jpg`, `interiors/n1.jpg`.

| piece | files | verdict | problems found |
|---|---|---|---|
| **Quick map**: radar/M open a floating panel over the dimmed game (`MENU.quick`, `#menu.qm`, `#menuBack`), big gold ✕ `#mapX` (54 px), "MENU" → full menu (`menuFull`) | 88_menu, 90_main, index.html | **KEEP, fix first** | (a) full menu's "✕ RESUME" (pause ☰, or MENU) is **still unbound** — tap → stays open **[verified C6, C7]**; the CSS even adds a ✕ to it (`index.html` `#menuClose::before`) — a big ✕ that does nothing; (b) "outside" = 10 px band **[verified C4]**; (c) map tap still sets a waypoint **[verified C3]**; (d) radar still in the stick zone **[verified C1]**; (e) ✕ covers the map's North arrow (drawn at W−22,26) |
| **Phone Back**: `history.pushState` on open, `history.back()` on close + `MENU.skipPop`, `popstate` closes | 88_menu, 90_main | **REDESIGN** | close→reopen→close in quick succession sends the page to **about:blank** **[verified E1]** (the pending `back()` pops the new entry, the next close goes back past the game). Use one permanent guard entry instead: `pushState` once at game start; on every `popstate` close the open menu/sheet (or open the pause menu) and `pushState` again; never call `history.back()` |
| Esc/M/Backspace close; M opens the quick map | 90_main | KEEP | — |
| **Route card** (destination, distance, walk/drive ETA, "via <street>", CLEAR, GO) | 88_menu, index.html | KEEP | — |
| **Turn-by-turn**: `route()` returns `rs[]`, `navManeuvers/navText/gpsNext`, HUD banner `#nav` (icon, metres to the turn, "Turn right onto Kifisias", destination · distance · minutes), turn rings on the map | 86_map, 85_hud, index.html | **KEEP** (exactly G3 "navigate") | verified offline only (nav.js); needs an on-device screenshot check of the banner vs. the objective box in portrait |
| `bigMapFit` (search frames the whole route), fling inertia on the map, search highlight ring | 86_map, 88_menu | KEEP | — |
| **STREET map style** (light, Google-Maps-like) default + NIGHT toggle (map button + Settings) | 86_map, 88_menu, index.html | KEEP | outside-playable-area mask renders as a grey wedge in the light style (`work3_C6_full_menu_after_resume.png`); consider a lighter mask |
| Label collision for missions/places/shops | 86_map | KEEP | — |
| Radar "MAP" tag | index.html | KEEP | makes the radar look even more like a button — fix M5 first |
| Indoor minimap floor plan (walls + gold/blue dots) | 85_hud | KEEP | depends on `IN.alive.segs` of the CURRENT 35_interiors (re-test on main) |
| `useTarget` = nearest option (mission step first; "Leave" beats "Order" at a door) | 87_missions | KEEP | — |
| Camera look-ahead pivot clamped out of walls | 80_player | KEEP | — |
| `xactBuild/xactKey` (buttons for `registerAction`) + `#xact` CSS | 85_hud, 90_main, index.html | optional | no module calls `registerAction` today (weapons built its own `#wPad`); harmless |

**Integration procedure caveats.** `90_main.js` and `index.html` are shared: hand-merge the hunks into MAIN's current versions (boot() differs only by other
bots' lines; work/game/tools/build_main.py assembles 90_main from `src/90_head.js` + main's boot()). Only the game-owned js files may go through
`tools/integrate.sh`. The last gate run of this copy (`work/game/tmp/h1.log`, 2026-12-04 22:28, on `work/game/snap`) shows **4 of 6 missions STUCK** in the
scripted playthrough (gyro step 1 "Go into Mythos Plus and order", stranger step 1, isa "fence: null", valet step 0) — on MAIN the same script gets 1/6 (§8 G1) — the gate is red before any integration.

---

## 8. What has to change (priority order) and how to test it

**P0 — G3 exit (do these first, they are small):**
1. Bind `#menuClose` once at load: `click` → `closeMenu()` (title: back to the title). Size ≥ 48×48 px. Test with a real `page.touchscreen.tap` (not `evaluate(closeMenu)`).
2. Phone Back = close (guard-entry design above). Test: open/close/reopen/close in one task, then Back twice → the page must still be the game.
3. Real "outside": landscape panel ≤ ~80 % of the width (≥ 60–80 px of visible game left and right), portrait ≥ 60 px top/bottom; tap on the dimmed game closes.
   Also: tapping the radar again (it stays visible above the dim) closes.
4. A single tap on the map must not set a route: tap = select (show the place's card with "Route ›"), long-press = drop a pin; the card's GO/✕ close.
5. Radar: open on `touchend` only if the finger moved < 10 px and was down < 350 ms, and exclude the radar rectangle (+12 px) from the stick zone
   (`moveSide`) — or move the stick zone below `radarBottom + 12`.
6. Make `#skip` `pointer-events:none` except `body.cine.skippable #skip` (one CSS line). Re-run the audit: JUMP/BRAKE 100 %.

**P1 — D2 control feel:**
7. Stick → speed: e.g. a linear map from the dead zone to full deflection with walk below ~45 % and run above ~65 % plus hysteresis; R 60–64 px on phones;
   target the run speed at a comfortable 70–75 % deflection, not 100 %.
8. Kill the circle-running: lock the input basis while the stick direction is held (re-capture `camYaw` only when the stick angle changes by > ~20° or is
   released), and auto-follow only when the stick is within ~±30° of forward, gain × cos(angle). Acceptance: 10° stick for 6 s turns ≤ 15°.
9. Fling: drop it, or cap at ~2.5 rad/s and require a real flick (lift < 40 ms after a > 1.5 rad/s move).
10. Enter car: keep `camYaw` and let the car follow-camera swing round (sdamp 0.35 s), or dip to 100 % for the snap; add the door walk/animation (chars).
    Shop: `player.frozen` during the fade, 0.3–0.4 s per side.

**P1 — G3 navigate:** integrate the turn-by-turn banner + route card + map fit (after P0); ensure the route draws on sidewalks/centrelines without
straight-line fallback (log the 10/400 null cases: snap with `maxD`, connect islands).

**G1:** run `work/game/tests/missions.js` on MAIN after every integration. **Baseline on MAIN today [verified, 2026-12-05 02:3x]**
(`work/qa_mapctl/missions_main2.log`, run through `work/qa_mapctl/missions_wrap.js` because the plain script's `page.click('#play')` timed out
after 30 s under machine load (`missions_main.log`); the wrapper only starts the game with an in-page click, the playthrough code is unchanged):

| mission | MAIN result | bot's h1 run on the work snap (2026-12-04) |
|---|---|---|
| gyro | STUCK step 1 "Go into Mythos Plus and order at the counter", `useTarget()` = null at (76.7, 51.8) | STUCK step 1 |
| stranger | STUCK step 1 "Buy a pita gyro at Mythos Plus…", `useTarget()` = null at the same spot | STUCK step 1 |
| train | STUCK step 2 "Wait on the platform…", `useTarget()` = "Board the train" offered but the step never advances | completed |
| school | **completed** (7 goto steps, paid) | completed |
| isa | STUCK step 1 "climb over the fence", `useTarget()` at the fence = null (`fence: null` ×N) | STUCK step 1 |
| valet | STUCK step 0 "Get into Mrs. Alexiou's Supermini", `useTarget()` = null next to the car | STUCK step 0 |
| fail → Retry | works (`over:true` → after Retry `i:1, over:false`) | — |

So the scripted gate is **not green on MAIN either (1/6)**, before any map/controls change. Every stuck case is the script's `useTarget()/use()` path
returning nothing where the mission expects an action (or, for the train, an action that does not advance the step) — the step objects on MAIN also
have no `type` field (`type=undefined`), which the script uses to decide when to press USE. I did **not** establish whether these are game regressions
or script/API drift (not in this track); what matters for G1 here: the map/controls fixes in §8 must not change this table (same 1/6 + fail/retry OK),
and someone owning missions must make the script green before it can gate anything.

**Acceptance script to reuse:** `work/qa_mapctl/mc3.js` (A–E sections) — every number in §0/§3/§4/§5 comes from it; a fix is real when its line changes.

---

## 9. Evidence files
- `work/qa_mapctl/mc3.js` — the verification script (touch phone page 844×390 → 390×844; read-only). Logs: `work/qa_mapctl/main3.log` (MAIN `gk3/`),
  `work/qa_mapctl/work3.log` (`work/game/snap2` = the work copy). Screenshots `work/qa_mapctl/shots/main3_*`, `work3_*`:
  `main3_C5_after_resume.png` (map still open after tapping RESUME), `main3_A_title_settings_after_back.png` (title Settings after tapping BACK),
  `work3_C6_full_menu_after_resume.png` (work copy: "✕ RESUME" tapped, still open), `main3_B3_car_p.png` (portrait car HUD), `main3_C9_map_p.png`.
- `work/qa_mapctl/node/route_check.js` — offline routing success rate (Float64 vs Float32).
- `work/qa_mapctl/missions_wrap.js` + `missions_main2.log` — G1 playthrough on MAIN (`missions_main.log` = the plain run that timed out on `#play`).
- Earlier run of the same role (2026-12-04 22:2x, same numbers): `work/qa_mapctl/main.log`, `work.log`, `mc.js`, `mc2.js`.
- Game bot: `work/game/PROGRESS.md`, `work/game/tests/map3.js`, `work/game/tests/node/nav.js`, `work/game/tmp/h1.log`, `work/game/tmp/m3a.log` (died after the Esc step).

## 10. Not verified / open
- Real-device behaviour (iOS Safari edge-swipe Back, Android gesture Back) — only `history.back()` was tested.
- The work copy's turn-by-turn banner on screen (the bot's own map3 run died before that step); only the offline instruction list was checked.
- Whether the 5 stuck missions on MAIN (§8 G1 table) are game regressions or test-script/API drift — measured, not diagnosed (missions track).
