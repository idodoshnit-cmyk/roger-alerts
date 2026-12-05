# Driving analysis: why the car is "very, very, very broken"

**Role:** QA code analyst, DRIVING track (E1 smooth and comfortable driving, E2 traffic never blocks the road for more than 5 s, E3 at least 4 drivable exotic cars).
**Game tested:** main `gk3/` (72_driving.js, 80_player.js, 90_main.js and index.html are byte-identical in `work/cars/gk3`).
**Method:** code reading, plus deterministic probes. The probes patch `performance.now` to a simulated clock and call the game's own `step(dt)`/`driveCar(dt)`, so every number below is game time, not wall-clock time. All browser runs used `GK_PRIO=1 GK_DIR=<dir>`, and no game file was changed. Probe scripts are in `work/qa_drive_analyst/` (an_lib.js, an_phys.js, probe2.js, probe3.js, probe4.js, plot_route.py). Raw results and pictures are in `docs/qa/drive_analysis/` (A, B, C, C2, D, E and F `.json` files and the PNGs).

## 0. Verdict

**On a phone, the steering finger is also full throttle, and nothing limits the speed.** The streets around the spawn are 3 to 6 m wide, and parked cars stand across the middle of the narrowest ones.
* Holding the stick at full lock, the hatch reaches 46 km/h in 2 s and its turning radius grows from 4.6 m to 31.8 m within 3 s. The Ferrari is at 50 km/h after 9 m.
* So the car runs wide at every corner and hits walls, posts and parked cars.
* On a real 1 km route through Kifisia, an autopilot with perfect steering, using the controls the way the game intends (finger down), **never arrives**: 31 crashes and 10 teleports, ending with a wrecked car. With the speed held near 30 km/h, the same physics drives the whole route with no wall contact and only 2 light scrapes against parked cars.

**Every mistake is then amplified.**
* Crashes cost hit points; about 4-5 hard hits leave a "wrecked" car that crawls.
* A car pushing against something is teleported and turned after 2 s.
* Holding BRAKE turns into reverse, and the camera then flips.
* **An invisible cutscene "Skip" button covers the BRAKE button**: the centre of BRAKE does nothing in portrait, and its lower quarter does nothing in landscape.
* EXIT sits 8 px from GAS, and 43 % of the pad area rotates the camera.

**Traffic in main is mostly standing still.** At noon, 84 % of active traffic cars are stopped on average; some stay stopped for the whole 150 s. A traffic car the player hits becomes a permanent roadblock. The cars bot's unintegrated traffic v2 is better designed, but it deadlocks at a dead end in its first soak.

**Not the problem** (measured below and fine): steering latency, frame rate, the physics step and the camera lag.

**E3 is met:** five drivable exotics, three of them within 120 m of the spawn.

---

## 1. How driving works today (main)

### 1.1 Update order (one frame)

`90_main.js:96 frame(now)` computes `dt=min(0.05, real frame time)` and calls `step(dt,now)` (`90_main.js:89`) in this order:

1. `updateSky`
2. `inputTick(dt)`
3. `updatePlayer(dt)` (80_player.js:62). In a car this runs `readStick()` and then `driveCar(dt,jx,jy)`.
4. `updateTraffic(dt,px,pz,t)` (76_traffic.js:56)
5. `updatePeople`, `updateTrain`, `missionTick`, `interactions`, FRAME_HOOKS, ambience
6. `updateCamera(dt)` (80_player.js:134)
7. `flushCars` (70_vehicles; uses its own wall-clock dt for the loose-car physics `updateLoose`)
8. `updateChunkVis` (every 0.35 s), `hudUpdate`

The player's car is therefore simulated before traffic, and the camera reads the new car pose in the same frame. There is no one-frame camera lag.

### 1.2 Input path (phone)

| Step | Code | What happens |
|---|---|---|
| Touch lands on `#touch` (z-index 4) | 90_main.js:26 | It becomes the steering finger only if `moveSide(x,y)`: left half of the screen **and** below the top 28 % (`y>innerHeight*0.28`, 90_main.js:10). Any other touch on `#touch` becomes LOOK (camera drag), which sets `lastDrag` and pauses the camera auto-follow for 1.5 s. |
| Finger moves | `joySet` 90_main.js:15-20 | In a car only the sideways distance counts: `input.jx=clamp(dx/(R*1.15))` with `JOY.R=52`, so **full lock at 60 px**. `input.jy=0`. The base follows the thumb once it is more than `R*1.35=70 px` away (floating centre). |
| Buttons | `bind()` 90_main.js:52-58 | GAS sets `input.gas` (`jy=-1` in readStick), BRAKE sets `input.rev` (`jy=+1`), H-BRAKE sets `input.brake`, EXIT runs `carBtn()`, HORN runs `act()`. |
| `readStick(car)` | 80_player.js:46 | Merges the keys; returns `x=input.jx`, `z=jy`. |
| `driveIntent(jy)` | 72_driving.js:26-28 | `brk=jy>0.05`, `thr=jy<-0.05`, and **`if(!thr&&!brk&&DRV.auto&&touch) thr=1`**: the finger being down (`JOY.id!==null`) means full throttle. `DRV.auto` defaults to on (localStorage `gk_autogas`). |
| Conditioning | 72_driving.js:31-33 | 8 % dead zone, curve `0.45x+0.55x²`, low-pass τ 0.09 s (0.05 s back to centre). |

Measured mapping of thumb travel to the final steering command (probe A `input`): 10 px gives 4.8 %, 20 px 16.7 %, 30 px 32 %, 40 px 51 %, 50 px 74 %, 60 px 100 %.

### 1.3 Physics (`driveCar`, 72_driving.js:29-92)

* **Sub-stepping:** the frame is sub-stepped at about 90 Hz (`DRV.h=1/90`, `steps=ceil(dt/h)`).
* **Longitudinal (lines 40-50):**
  * Throttle: `a=d.acc*thr*(0.45+0.55*(1-(v/vmax)^2.2))`, with automatic gears.
  * Brake button: `d.brake*(0.55+0.45*brk)`.
  * Reverse: **after 0.22 s stopped with BRAKE still held the car reverses** at `-0.6*acc`, down to −7.5 m/s (−27 km/h).
  * Coast with the finger lifted: `dec=2.6+0.012*v` m/s² on a touch device (1.3 otherwise). The comment at line 44 calls this "firm"; it is 0.27 g.
  * Drag `0.00028*v|v|`, plus slope gravity.
* **Steering (lines 52-53):**
  * `maxSt=d.steer*lerp(1,0.24,v/36)`.
  * Turn-in rate 3.4 to 1.7 rad/s (speed-dependent), 6.5 rad/s turning away, 7.5 rad/s back to centre.
* **Yaw (lines 55-57):**
  * `rdes=-v*tan(steer)/wb`, capped at `rcap=g*grip*1.05/max(3,v)`.
  * Yaw rate follows with rate 12 to 7 per second.
  * No lateral slip below 60 km/h (`assistV 16.7`).
* **Collisions:**
  * `carWorldCollide` (105-113) uses 3 circles of r=0.98·W/2, so the corners are not covered.
  * It removes only the velocity going into the wall, plus 25 % friction, and on a glancing hit turns the nose 8 % toward the wall direction per step.
  * `carHit` (116-119) when impact > 3 m/s: `hp-=imp*1.6`. At hp 0 the car is **wrecked** (`acc×0.2`, grip ×0.75, "it will only crawl now"). An impact over 16 m/s also hurts the player.
* **Car to car (`carCarCollide`, 121-133):** restitution 0.22. **Line 130: a traffic car hit at more than 3 m/s becomes `mode='free'` with hazards on and is removed from the traffic pool for good.**
* **Unstuck (line 77, `unstuckCar` 99-103):** after 2 s of "pushing" (throttle or brake) with less than 1.2 m of progress, the car is teleported to the nearest free spot (up to 8 m away) and turned by up to 180°. The fallback is `yaw+=π` in place.

### 1.4 Timing / dt

The physics is frame-rate independent. The same 10 s scripted drive at dt 1/120, 1/60, 1/30, 1/20 and 0.05 ends within 0.5 m over 240 m. With random 16-50 ms frames it ends within 2.5 m (probe A `fps_hatch` and `fps_ferrari`).

The wall-clock pieces are:
* `dt` is clamped at 0.05, so below 20 fps the whole game runs in slow motion. That is uniform, so it is not a feel bug.
* `flushCars`/`updateLoose` use their own wall-clock dt.
* The camera's "idle" timer for auto-follow uses `performance.now()-lastDrag`.

**Frame rate is not a root cause.**

### 1.5 Camera (`updateCamera` car branch, 80_player.js:133-171)

* **Auto-follow:** it runs once the player has not dragged for 1.5 s. Yaw smoothing time is lerp(0.6, 0.24 s) by speed. A 90° turn at 30 km/h gives up to 18.4° of lag (hatch) and 16.7° (Ferrari), which recovers in about 1 s. **That is acceptable.**
* **Reversing:** after reversing for 0.6 s the heading flips by π, so the camera swings to look backwards and left/right on screen are inverted.
* **Distance and field of view:**
  * Boom `(5.4+min(4.2,0.11·v))·(1+0.28·portrait)`: 4.7 m at rest, 8.2 m at 100 km/h.
  * FOV `58+16·portrait+min(22,0.72·v)`: 60° to 77°.
  * Camera height is about 3 m.
* **Collision:** `camRay` tests only building segments ('b') and pulls in fast.

### 1.6 Driving HUD (index.html, landscape 844×390)

`#touch` has z-index 4. `#hud` has z-index 5 with `pointer-events:none`, and its buttons have `auto`. `.pad` is a 210×150 box at the bottom right:

| Button | Size | Position |
|---|---|---|
| GAS | 70 px | x 658-728, y 312-382 |
| BRAKE | 96 px | x 738-834, y 284-380 |
| EXIT | 54 px | x 654-708, y 250-304 |
| HORN | 54 px | x 718-772, y 222-276 |
| H-BRAKE | 54 px | x 782-836, y 220-274 |

Hit map (probe A `ui_landscape`, screenshot `drive_analysis/A_ui_land.png`):
* **STEER is 35 % of the screen and LOOK (camera rotation) is 54 %.**
* **42.8 % of the pad box rotates the camera instead of pressing a button.**
* Gaps: GAS to EXIT 8 px, GAS to BRAKE 10 px.
* Thumb probes:
  * 16 px above GAS is **EXIT**, which while moving starts "Stopping…" and then exits the car.
  * 8 px above GAS, between GAS and BRAKE, and 10 px left of GAS are all LOOK.
* Portrait 390×844 is the same layout: 33 % of the pad box rotates the camera (`A_ui_port.png`).

**An invisible button sits on top of BRAKE (verified with real CDP touches, probe D, `drive_analysis/D.json`).**

The cutscene `<button id="skip">` lives in `#cine`, which is `position:fixed; z-index:9; pointer-events:none` (index.html:132). The button itself has **`pointer-events:auto` at all times** (index.html:141) and is only made transparent (`opacity:0`) outside cutscenes. It is placed at `right:14px; bottom:calc(6vh - 17px)`, which is exactly over the BRAKE button. In 90_main.js:59 its handler is `if(cutSkip)cutSkip()`, which does nothing while driving.

| Viewport | Skip rect (invisible) | Share of the BRAKE circle that goes to Skip | Real touch at BRAKE centre | 24 px below centre | 24 px left/right of centre |
|---|---|---|---|---|---|
| landscape 844×390 | x 758-830, y 350-384 | **23.7 %** (the lower part) | brakes | **nothing** | brakes |
| portrait 390×844 | x 304-376, y 776-810 | **32.7 %, including the centre** | **nothing** | **nothing** | **nothing** |

On a phone held upright, the middle of the BRAKE button (exactly where a child presses) does nothing at all. In landscape, the lower quarter of it does nothing. Pressing BRAKE and still crashing is then guaranteed. The GAS button is not affected.

A screenshot of the pad shows no visible element over BRAKE (`D_portrait_pad.png`).

Also, the first-drive hint says "… Car to get out." (72_driving.js:153), but in the car the button is labelled **EXIT** (index.html:333).

### 1.7 Traffic in main (76_traffic.js, 110 lines)

* **Pool:** 26 cars (18 on low quality, 34 on high). Density is 0.85 at noon, and 16 cars are placed at boot 25-220 m from the player.
* **Spawn and despawn:**
  * Spawns happen out of view, at least 60 m away.
  * Despawn happens only when far (more than fog + 40 m) or when over density, more than 90 m away and out of view.
  * **No car ever despawns because it is stuck.**
* **Following and blocking (`trfDrive`, line 70):**
  * Every car within 34 m ahead in its lane is an obstacle, unless it is `mode==='parked'&&!o.dbl`. **So the player's car, any 'free' car (crashed or exited) and double-parked cars all block** (line 80).
  * The deadlock breaker only fires when the blocker is itself a traffic car: `if(c.wait>7&&c.blocker&&c.blocker.mode==='traffic')` (line 96).
  * Nothing removes 'free' cars.
* **Pedestrian player:** a traffic car stops for the player on foot within 1.7 m of its heading line, up to 34 m ahead (line 84).
* **Junctions:**
  * Stop signs need a full stop before the car may go (lines 90-91).
  * A road with no onward link is a dead end (`c.deadEnd`, lines 72 and 78), with a turn-round planned at lines 104-105.
  * Section 4 shows that both of these lock up.

---

## 2. Measurements (deterministic, game time)

All runs are on a flat open test field (no buildings) unless stated. "Thumb" means the steering finger is down, which gives full throttle.

### 2.1 What the auto-throttle does

| Car | to 30 km/h | to 50 km/h | to 100 km/h | speed after 25 m | after 40 m | after 60 m | top speed |
|---|---|---|---|---|---|---|---|
| hatch | 1.3 s / 5.5 m | 2.27 s / 16.5 m | 4.77 s / 69.5 m | 63 km/h | 78 | 94 | 176 |
| SUV | 1.4 s | 2.43 s / 17.5 m | 5.2 s | 60 | 74 | 91 | 184 |
| Ferrari | 0.77 s / 3.3 m | 1.3 s / 9.4 m | 2.67 s / 38 m | 81 | 104 | 124 | 330 |

The median distance between junctions near the spawn is 55 m (map data, 96 road pieces within 350 m). A teenager holding the steering thumb on the hatch arrives at the next junction at about 80-90 km/h, and on the Ferrari at about 120 km/h.

### 2.2 Stopping

| From | Lift the finger (hatch) | BRAKE button (hatch) | BRAKE (Ferrari) |
|---|---|---|---|
| 30 km/h | 3.13 s / 12.9 m | 0.93 s / 3.1 m | 0.8 s / 2.6 m |
| 50 km/h | 5.13 s / 35.2 m | 1.43 s / 8.7 m | 1.2 s / 7.1 m |

* Lifting the thumb is the only "slow down" a one-finger player has. From 50 km/h it needs 35 m, which is more than half a block.
* Keeping BRAKE held after the stop: the car reverses and reaches −25 km/h about 3 s later (`stop_hatch.brakeHeld4s_from30`, and `wall_hatch_react` "brake" ends at −25 km/h).

### 2.3 Turning

**Turning radius at constant speed, full stick:**

| Car | 10 km/h | 20 | 30 | 40 | 50 | 70 |
|---|---|---|---|---|---|---|
| hatch | 3.7 m | 4.1 | 6.8 | 12.1 | 18.8 | 36.8 |

**Turning radius with the thumb held at full lock from rest** (so the car accelerates while turning):

| Car | after 1 s | 2 s | 3 s | 4 s | 5 s |
|---|---|---|---|---|---|
| hatch | 4.6 m @ 23 km/h | 14.9 m @ 46 | 31.8 m @ 66 | 53 m @ 85 | 80 m @ 105 |
| Ferrari | 8.2 m @ 39 | 30.6 m @ 75 | 68.9 m @ 112 | 116.6 m @ 145 | 171 m @ 175 |

A 90° turn from a 3-6 m street into another needs a radius of about 5-8 m. With the thumb held, the hatch only manages that during the first ~1.3 s after starting from rest; after that the car is physically unable to make the corner.

**Steering response is fine.**
* Steering step to 90 % takes 0.27-0.37 s, and release to 10 % takes 0.27-0.40 s at 15-80 km/h (`stepSteer_*`).
* Half stick (jx 0.4) at 30 km/h gives only 6.5° of wheel angle and 0.38 rad/s, because of the squared curve plus the speed scaling of `maxSt`.

### 2.4 Hitting things (thumb held, stick straight)

**Wall, approached at 30 km/h** (the car keeps accelerating; `wall_hatch`):

| Wall angle | Hits | hp lost | Car turned | Unstuck teleport | Afterwards |
|---|---|---|---|---|---|
| 10° | 0 | 0 | 10° | no | slides and accelerates to 121 km/h |
| 25° | 1 | 10 | 25° | no | — |
| 45° | 2 | 21 | 45° | no | slides and accelerates away |
| 90° | 1 (13.9 m/s) | 22 | 92° | **yes, after 2.0 s** (moved 28.5 m) | — |

Reactions to the 45° wall (`wall_hatch_react`):
* Lifting the thumb avoids the hit.
* Pressing BRAKE avoids it too, then the car reverses at −25 km/h.

**Lamp post or tree** (0.15 m or 0.32 m box) placed 20 m ahead (`post_hatch`):
* The car starts at 30 km/h but the auto-throttle gets it to about 60 km/h by the post.
* Head-on: impact 16.6 m/s, the car is stopped, its heading is knocked 29°, hp −27, and an unstuck teleport follows.
* Offset 0.9 m: a graze.

**Lamp posts and trees are rigid, but bollards have no collision at all.**

**Damage:** about 4 hard hits wreck the car. The cars bot's own run (work/cars/shots/pt1.log) shows the same:
* hatch: hp 100→76→53 in its first two crashes, within 2.5 s of driving;
* Ferrari: 0→95 km/h in 2.5 s and a crash, hp 53→14.

### 2.5 Camera

* 90° turn at 30 km/h: maximum lag 18.4° (hatch) and 16.7° (Ferrari), recovered in about 1 s.
* Boom 4.7→8.2 m and FOV 60→77° at 102 km/h.

This is within normal third-person-game values. **The camera is not the main cause.** The secondary camera issues are the reverse flip and the LOOK zones (see 1.5 and 1.6).

### 2.6 A real route: junction → Platanos → station (probe B on main, `drive_analysis/B.json`, `B_routes.png`)

**The route.** It comes from the game's own GPS routing, `route(...,'drive')` (86_map.js:106), between `MAP.key.junction`, `platanos` and `station`, resampled every 1 m: 1003 m with 5 turns sharper than 57°. In order it follows Κυριαζή (3 m, one-way), Λεβίδου (3.8 m, one-way), Παπαδιαμάντη (5 m, one-way), Κηφισίας (7 m), Πλατεία Πλατάνου (6.5 m), Αδριανού (6 m) and Γρηγορίου Λαμπράκη (6.5 m).

**Free width across the route line** (every 2 m, between buildings, walls, fences, props, trees and parked cars):
* p05 5.8 m, p10 6.5 m, median 14.1 m; 14 samples are under 3 m.
* **On Λεβίδου, 12 of 85 samples of the route line lie inside a parked car** (free width 0).

**The autopilot.** It is a stand-in for an ideal thumb. Steering is pure pursuit, inverted through the game's own dead zone, curve and `maxSt`, so the stick command is always exactly right. It knows the route but is **blind to parked cars**. Its speed plan allows 5 m/s² lateral and 5 m/s² braking. Policies:
* "thumb": finger always down and never brakes. This is what a one-finger player does.
* "lift": lifts the finger when too fast (and so cannot steer meanwhile).
* "brake": keeps the finger down and presses BRAKE when too fast. This is a perfect two-thumb driver.
* "brake cap 30": the same, also holding 30 km/h at most.

| Car / policy | Reached end | Distance / time | Max km/h | Crashes ≥3 m/s (≥8) | Unstuck teleports | Wall/prop contact | hp left | Max off-route |
|---|---|---|---|---|---|---|---|---|
| hatch / thumb | **no** | 676 m / 114 s | 84 | **31 (9)** | **10** | 16 s | **0** | 22 m |
| hatch / lift | **no** | 182 m / 39 s | 119 | 8 (4) | 6 | 13 s | 0 | 65 m |
| hatch / brake | yes | 1000 m / 79 s | 113 | 8 (5), all parked cars | 0 | 0 s | 0 | 5 m |
| hatch / brake, cap 30 | yes | 1000 m / 121 s | 33 | 2 (0), parked cars, 3.1 and 3.2 m/s | 0 | 0 s | 76 | 3 m |
| Ferrari / thumb | **no** | 574 m / 61 s | 200 | 11 (6), one at 34.5 m/s | 3 | 6 s | 0 | 13 m |
| Ferrari / brake | yes | 1000 m / 82 s | 166 | 11 (4) | 4 | 6 s | 0 | 7 m |
| hatch / brake + traffic | yes | 1000 m / 67 s | 136 | 6 (3), up to 25 m/s | 1 | 0 s | 0 | 5 m |

**What this shows:**

* With the controls as designed for a phone (thumb down = drive), **even perfect steering cannot drive this kilometre**.
  * The hatch never arrives, crashes 31 times, is teleported 10 times and ends wrecked.
  * The Ferrari reaches 200 km/h in town and crashes at 34.5 m/s.
* "Lift to slow down" is even worse: lifting also releases the steering, so the car leaves the route at 108 km/h.
* Only when the speed is managed with the BRAKE button does the same physics follow every corner with **zero** wall contact. **The car physics can drive these streets. The speed control is what fails.**
* At 30 km/h the hatch arrives with 2 light scrapes. Even then it touches parked cars, because of the next point.

**Parked cars sit across the centre of narrow streets** (map data checked offline, and confirmed in game by the corridor samples above).
* All 444 `MAP.parked` slot centres lie inside the mapped carriageway, and 78 of them put the car body across the road centreline.
* Offsets from the centreline:

  | Street | Carriageway | Parked-car centre offset |
  |---|---|---|
  | Κυριαζή | 3.0 m | 0.33-0.44 m (the car stands in the middle of the street) |
  | Λεβίδου | 3.8 m | 0.71-0.87 m (the Ferrari exotic is one of these, at (100, 49)) |
  | Παπαδιαμάντη | 5 m | 1.40-1.48 m |
  | Αδριανού | 6 m | 1.84-1.98 m |

* The route line, and the v1 traffic lane (`laneOff` 0.46 m on Λεβίδου), run through or beside these cars. A human has to steer round them onto the pavement, in a car that is accelerating.
* `B_route_portrait.png` shows parked cars filling half of Αδριανού ahead of the player.

---

## 3. Root causes, ranked

Each item gives the code location, the wrong assumption behind it, and the evidence.

1. **The steering finger is the accelerator, and there is no speed governor** (blocker, E1).
   * Code: `driveIntent`, 72_driving.js:27: `if(!thr&&!brk&&DRV.auto&&touch)thr=1`.
   * Wrong assumption: "finger down = drive" is simple. In fact every steering correction is also full throttle, so the car is always speeding up while the player is trying to turn.
   * Nothing limits the speed to the street: the hatch reaches 63 km/h after 25 m and 94 km/h after 60 m; the Ferrari reaches 81 and 124 km/h (2.1).
   * The streets near the spawn are 3-6 m wide (45 % of carriageways are 4.5 m or less, and 71 % are one-way). Junctions are 55 m apart (median).

2. **Turning ability collapses as speed rises, and (1) makes speed rise exactly while turning** (blocker, E1).
   * Code: 72_driving.js:52 `maxSt=d.steer*lerp(1,0.24,v/36)` and line 55 `rcap=g*grip*1.05/v`, plus the kinematic radius `wb/tan(steer)`.
   * Full lock with the thumb held: the turning radius goes from 4.6 m to 14.9 m to 31.8 m in 1, 2 and 3 s (Ferrari 8.2 m to 30.6 m) (2.3).
   * A right-angle turn between 3-6 m streets needs about 5-8 m.
   * Result: the car runs wide at every junction and into the far wall, a parked car or a lamp post.
   * Steering latency is **not** the cause: 90 % of the step response arrives in 0.27-0.37 s.

3. **One finger cannot slow down and steer at the same time, and lifting barely slows the car** (blocker, E1).
   * Code: lifting the finger calls `joyEnd()` (90_main.js:24), which also zeroes steering. The coast deceleration is only `2.6+0.012v` m/s² (72_driving.js:45, commented "firm").
   * Stopping from 50 km/h by lifting takes 5.1 s and 35 m.
   * The alternative is a second thumb on BRAKE, which in portrait does nothing when pressed in the middle (item 5).

4. **BRAKE turns into reverse, and the camera then flips** (major, E1).
   * Code: 72_driving.js:40. Once the car has been stopped for 0.22 s with BRAKE still held, it reverses, down to −27 km/h (reached −25 km/h about 3 s later). After 0.6 s of reversing, `updateCamera` (80_player.js:140) swings the camera round by π, so left and right on the screen swap.
   * A child holding BRAKE "to stay stopped" at a junction reverses into whatever is behind.

5. **Invisible Skip button over BRAKE** (blocker on portrait, major on landscape, E1).
   * Code: index.html:141 `#skip{…pointer-events:auto;opacity:0}` inside `#cine` (z-index 9).
   * It takes 23.7 % (landscape) and 32.7 % (portrait) of the BRAKE circle, **including its centre in portrait**. Verified with real touches (section 1.6).

6. **Pad and screen layout traps** (major, E1).
   * EXIT sits 8 px above GAS: a thumb 16 px high on GAS hits EXIT, which while moving starts an automatic stop and then gets out.
   * 42.8 % of the pad box (33 % in portrait) is camera-drag. Missing a button by a few px rotates the camera and pauses auto-follow for 1.5 s; a 30 px slide turns the view 9.5°.
   * Only 35 % of the screen steers. A first touch in the top 28 % of the left half also rotates the camera.

7. **Floating stick centre and a short, curved throw** (major, E1).
   * Code: `joySet`, 90_main.js:15-18.
   * Full lock is at 60 px, but the base starts following the thumb at 70 px. After one hard turn the centre has moved. Returning the thumb to where it started then **steers the other way** (measured: thumb dragged 120 px right, then back to 20 px right of where it started: raw jx −0.5, that is 32 % LEFT lock after the curve).
   * Together with the curve `0.45x+0.55x²`, the first 20 px give only 0-17 % and 40→60 px goes 51→100 %. Small corrections do nothing, then the car darts.

8. **Mistakes are punished and then made worse** (major, E1).
   * Damage: `carHit` (72_driving.js:116) takes `hp-=1.6*impact`. About 4 hard hits leave a "wrecked" car (`acc×0.2`) that "will only crawl".
   * Rigid posts and trees: a 60 km/h lamp post stops the car dead (hp −27), while bollards have no collision at all, which is inconsistent.
   * Unstuck teleport: `unstuckCar` (72_driving.js:99) moves the car up to 8 m and rotates it by up to 180° after 2 s of pushing, measured 28.5 m and 92° against a 90° wall. The fallback is a 180° spin in place. Players read this as "the car jumps around / is broken".
   * Hitbox: 3 circles leave the corners about 0.37 m inside walls (visual clipping).

9. **Main's traffic (v1) gets stuck by its own rules** (blocker, E2). See section 4.
   * Stop signs never release (76_traffic.js:90-91 against the `minGap` of line 97).
   * Dead ends never release (line 78 against lines 104-105).
   * Player, 'free' and double-parked blockers are never resolved (lines 80 and 96).
   * A crash turns a traffic car into a permanent 'free' obstacle (72_driving.js:130).
   * Result: 84 % of traffic cars are stopped on average at noon.

10. **Parked cars stand across the centre of the narrowest streets** (major, E1).
    * Cause: `MAP.parked` slot centres are inside the carriageway; on Κυριαζή (3 m) and Λεβίδου (3.8 m) the car body crosses the centreline (section 2.6). Placement: 90_main.js:135 places every `MAP.parked` slot as is with `addCar(...)` (no kerb offset), and 70_vehicles.js:486 `initExotics` reuses the same slots.
    * The streets the player starts in are therefore 1-2 m wide between parked cars on one side and the kerb on the other. A one-thumb player in an accelerating car hits them; even a perfect 30 km/h line-follower scrapes them.

Not root causes (measured and cleared):
* frame rate and dt (1.4);
* physics sub-stepping;
* steering latency;
* camera lag (18° peak, about 1 s recovery).

---

## 4. E2 traffic

**E2 fails in main.** Main uses the v1 traffic in `gk3/js/76_traffic.js`. The setup for every soak: noon, fresh start, the player standing on foot at the spawn, deterministic 1/30 s steps.
* Probe E (`drive_analysis/E.json`): all 4 scenarios.
* Probe F (`F.json`): a 120 s soak that classifies every stopped car once per second using v1's own rules.

| Scenario (v1, main) | Active traffic cars (avg) | Stopped (avg) | Stops longer than 5 s that ended | Cars stopped longer than 5 s at the end (longest) |
|---|---|---|---|---|
| on foot, 150 s | 21.8 | **18.3 (84 %)** | 207 | 14 (141.5 s) |
| "crash" at 10 s, 90 s | 22.0 | **21.9** | 153 | 13 (90 s). The probe found **no traffic car moving faster than 2 m/s** to crash into. |
| player's car stopped in the Kifisias Ave lane, 60 s | 24.8 | 22.0 | 91 | 15; car 555 waits behind the player's car for 26.9 s and is still waiting at the end |
| empty car left in the same lane, 60 s | 25.0 | 24.4 | 104 | 15; car 555 waits behind the empty 'free' car for the whole 60 s (about 87 s in all) |

**Why v1 cars are stopped** (probe F, share of all stopped-car samples): 49.5 % are queued behind another stopped traffic car, 35.1 % are at a dead end, 14.0 % are at a stop sign and 1.4 % are at a red light. The cars stopped longest:
* 5 cars at dead ends for 110-115 s;
* 3 cars at stop signs for 98-112 s, including one on Κυριαζή 11 m from the spawn.

These map to four code faults:

1. **Stop signs never release.**
   * 76_traffic.js:90-91: the stop counter only runs when `dl<1` (`dl=trfRemain(c)-5`). But the stop-sign gap is `dl`, and line 97 sets `vT=sqrt(2·3.2·(gap−minGap))` with `minGap=2.2`, so the car comes to rest at `dl≈2.2` and never reaches `dl<1`.
   * Every car that stops cleanly at a stop sign waits for ever, and the cars behind it queue.
2. **Dead ends never release.**
   * Line 78 brakes the car to a stop 4 m before the end of a road with no onward link (`c.deadEnd`).
   * The "turn round out of sight" code at lines 104-105 only runs once `c.s` passes the road end, which the car never reaches.
   * Despawn (lines 61-63) needs the car to be more than 90 m away and out of view and over density, or more than 200 m away (the far limit is fog + 40 m). So a dead-ended car near the player stays for ever.
3. **Non-traffic blockers are never resolved.**
   * Line 80 counts the player's car, 'free' cars (crashed or exited) and double-parked cars as obstacles.
   * The deadlock breaker at line 96 only acts when `blocker.mode==='traffic'`.
   * Verified: a traffic car waited 87 s behind the player's car and then behind the empty car.
4. **A crash creates a permanent obstacle.**
   * 72_driving.js:130 turns a traffic car the player hits at more than 3 m/s into `mode='free'` (hazards on) and removes it from the pool with `trafficLost`.
   * Nothing in main ever hides or recycles 'free' cars, so with fault 3 it blocks its lane for the rest of the session.
   * I could not emulate the crash in E, because no traffic car was moving. The code path is direct.

Not observed as a cause:
* Probe B saw a car stopped 6 m from the player at the spawn, but probe F classifies the car at that spot (Κυριαζή, (93, 67)) as waiting at a stop sign, not waiting for the pedestrian. I am not claiming that the pedestrian rule (line 84, the player within 1.7 m of a car's heading line up to 34 m ahead) blocked anyone.
* Traffic cars also ignore parked cars that the player shoved into the lane (they stay `mode='parked'`, which line 80 skips). This causes overlap, not blocking.

**v2 (unintegrated) compared under the same conditions** (`C.json`):
* stopped on average 12.6 of 21.8 (58 %, against 84 % for v1);
* stops longer than 5 s that ended: 8 (v1: 207);
* but 15 cars were still stopped at the end, 12 of them behind one dead-end car on Γεωργίου Δροσίνη for up to 147 s, in view (section 6).

**v2 with the player's car stopped in the Kifisias Ave lane** (re-run `C2.json`; the first run C did not place the car because of a road-name bug in my probe, now fixed):
* stopped on average 5.3 of 24.3;
* v2 overtook 7 times;
* but at the end car 539 had waited 16.3 s behind the player's car (`why='player'`), and 3 more cars near it had been `blocked` for 12-24 s.

The "empty car left in the lane" scenario could not be run on v2: `enterCar` picked another car, a probe artefact.

So v2 is a large step towards E2, but it does not yet meet "never blocks for more than 5 s".

---

## 5. E3 exotic cars

**E3 passes on structure (verified).** Five exotic types are defined with their own dynamics, and one of each is placed in the world (`initExotics`, `EXOTIC_SPOTS` in 70_vehicles.js).

Probe D walked up to each car, called `enterCar()` and drove for 2 s with the thumb down. All five were the nearest car, all five could be entered, and all five drove:

| Type | Name in game | Position | Distance from respawn (92, 57) | Top speed (dyn) | Moved in 2 s |
|---|---|---|---|---|---|
| ferrari | Ferrari 458 Italia (model `models/ferrari.json`) | (100, 49) | 24 m | 324 km/h | 12.6 m |
| cabrio | Riviera Spider | (−13, 91) | 102 m | 274 km/h | 10.9 m |
| wedge | Furia V12 | (195, 109) | 119 m | 331 km/h | 13.2 m |
| coupe | Cobalto RS | (696, −179) | 655 m | 306 km/h | 6.9 m |
| offroad | Titan 4x4 | (758, −263) | 734 m | 220 km/h | 11.0 m |

So 4 or more drivable exotics exist, and 3 of them are within 120 m of the spawn.

**But the exotics make E1 worse.** With auto-throttle the Ferrari is at 50 km/h after 9 m and 100 km/h after 38 m. Its full-lock turning radius with the thumb held is 30.6 m after 2 s. The wedge (acc 11.5) and coupe (10.2) have similar power; they were not measured separately. They are the cars the owner wants to drive, and they are the least drivable in 3-6 m streets. Whatever fixes E1 (a speed governor in narrow streets, see section 7) must apply to exotics first.

Not checked: how the exotics look (out of scope for this analysis).

---

## 6. Unintegrated work in `work/cars/gk3` compared with main

I compared every file in `work/cars/gk3/js` and `index.html` with `gk3/` (`cmp`, then `diff`) on 5 Dec around 02:35 UTC.

| File | State | Driving-relevant? | Recommendation |
|---|---|---|---|
| `72_driving.js`, `80_player.js`, `90_main.js`, `index.html` | **identical to main** | yes | **There is no unintegrated driving work.** The E1 plan in work/cars/PROGRESS.md (lines 57-58: road-follow assist, auto-brake before walls, analog pedals, drive-loop test) exists only as a plan. |
| `76_traffic.js` | copy is **v2** (246 lines, 4 Dec) against main **v1** (110 lines, 21 Nov) | yes (E2) | **Keep as the base for E2, but do not integrate it as it is** (see below). |
| `70_vehicles.js` | copy is newer (24 Nov): re-profiled hatch/sedan/exec/SUV bodies, rounded mirrors, grille slats, fog lamps, LOD cuts (24→20 stations, far ring 17→11), 16-segment wheels, taxi colour `#f0c810`, plus **`initTaxiRanks()`** (6 parked taxis on the Kassaveti north kerb x −58..−26 and 3 at the station) | no (visual), except that the taxi ranks add parked cars beside a narrow street near the spawn | Keep it, after a viewer check. Check the 6 Kassaveti taxis are fully on the kerb or parking strip: parked cars that stick into a 3-6 m lane are both a crash cause (E1) and invisible to traffic (both v1 and v2 skip `mode==='parked'` cars). |
| `85_hud_missions.js` | exists only in the copy, and neither index.html loads it | no | Ignore it. It is an old HUD/missions file, not cars work. |
| `00_core`, `10_atlas`, `20_ground`, `35_interiors`, `45_trees`, `50_props`, `82_sky`, `86_map`, `89a_lm_junction`, `89b_lm_starbucks`, `89g_lm_kassaveti` | **older** than main (other teams changed main since) | no | **Must not be copied over main.** A blanket "sync copy to main" would revert other teams' work. Integrate only the cars-owned files by name. |
| `work/cars/exp/js/70_vehicles.js` | experiment: `leanEnds()` shear of front and rear fascias, crossover re-profile; PROGRESS says it was never viewed | no | Visual only; decide after a viewer check. It is irrelevant to the owner's driving complaint. |

**Traffic v2 (`work/cars/gk3/js/76_traffic.js`), what it adds:**
* a lane profile that clears parked cars;
* IDM car-following on path samples;
* cubic Bézier junction paths with a reservation box (`trfGate`/`trfCommit`) and fairness;
* overtaking of static obstacles (`trfTryPass`) when the free corridor allows;
* despawn of a car stuck for more than 5 s, but **only when out of view** (line 134);
* recycling of driverless 'free' cars after 10 s, when out of view and more than 80 m away;
* spawning at least 55 m away and never on the road ahead of the player's car;
* `trfStats()`.

Its own soak log (work/cars/qa/diag/soak.log) is empty: **it was never run**.

I ran it twice: C, and C2 after fixing my probe's road lookup. Both used `GK_DIR=work/qa_drive_analyst/gk3_v2`, which is main plus the v2 traffic file only; results are in `drive_analysis/C.json` and `C2.json`. Player on foot at the spawn, 150 s, noon:

* On average **12.6 of 21.8 active traffic cars were stopped** (C2: 13.2). v1 under the same conditions: 18.3 (E).
* 15 cars had been stopped for more than 5 s at the end; the longest stop that did end lasted 35 s.
* The jam is on **Γεωργίου Δροσίνη**. Its head car has `why='deadend'` (it reached a road end with no onward link). The 12 cars behind it were `blocked` for 108-147 s, 105-166 m from the player, **all in view**, so the "stuck >5 s" despawn never fires.
* Code cause:
  * line 238: `if(!c.next){if(!trfVisible(...)){trfHide(c,'deadend');return}c.vf=0}`: a visible car at a dead end waits for ever;
  * line 134: the stuck despawn requires `!trfVisible`.
* C2 reproduced the same jam. It was still there 90 s later in the crash scenario. It cleared only once the player was moved to Kifisias Ave and the queue was out of view (`hideStuck` 38 → 67).

v2 also tests `o.moved` (never set anywhere) and `mode==='row'` (never persists: `addCar` turns 'row' into 'parked', 70_vehicles.js:508), so a parked car the player shoves into the lane is still invisible to traffic. v1 has the same issue.

Verdict on v2: the architecture is right for E2, but it fails E2 in the very first soak. It needs:
* a dead-end rule (U-turn, or never route into a dead end, or hide even when visible after N s once off-screen behind the camera);
* a "stuck in view" rule (for example, a car blocked for more than 5 s by a stopped car may reverse or U-turn, or the queue may pass it);
* then a re-run of the soak before integration.

---

## 7. Fix hints (in the order that will change the owner's experience most)

1. **One-line CSS fix for the invisible Skip button.**
   * Change: `#skip{pointer-events:none}` and `body.cine.skippable #skip{opacity:1;pointer-events:auto}` (index.html:141-142).
   * Check: probe D `brake_centre` in portrait must say `brakeOn:true`, and `notBrakePct` must be about 0.

2. **Make auto-throttle a cruise control, not full throttle** (72_driving.js `driveIntent` and the longitudinal block).
   * Finger down should mean "drive at a target speed" and **brake actively** toward it:
     * the target is about 25-30 km/h in streets narrower than 7 m and 45-50 km/h on avenues (`roadProj(...).r.w`/`ty`);
     * the target falls with steering, e.g. `vT*=1-0.55*|jx|`, so turning slows the car by itself;
     * the target falls before a junction or a sharp bend (`trfRemain`-like look-ahead on the road graph).
   * The GAS button becomes the "boost" above cruise. This is what "much, much simpler" means for a one-thumb player.
   * Apply it to exotics too: their power then shows on avenues and with GAS, not in 3 m alleys.
   * Acceptance: the route drive with the plain "thumb" policy (section 2.6) reaches the end with no crash at 3 m/s or more and no teleport.

3. **Speed-independent turning at town speeds.**
   * Below about 40 km/h, drop the `lerp(1,0.24,v/36)` steering reduction, or command yaw rate directly: `yawRate = jx·min(maxYaw, aLat/v)` with `aLat≈0.8-0.9 g`, so a full stick always gives the tightest radius grip allows.
   * With (2) in place, full lock gives a radius of about 5-6 m at the cruise speed.

4. **Lifting the finger should stop the car firmly.** Use 5-6 m/s² when auto mode is on (as the comment at 72_driving.js:44 intends), instead of 2.6.

5. **BRAKE must never turn into reverse by itself.**
   * Reverse needs a separate gesture: release BRAKE and press it again while stopped, or a small "R" button.
   * Show an "R" indicator while reversing.
   * Do not flip the camera while reversing (or only after about 2 s of reversing). The flip inverts the screen-relative steering.

6. **Pad layout.**
   * Move EXIT away from GAS (top of the pad, beside H-BRAKE) and make it a long-press while moving.
   * Make the whole pad box a dead zone for LOOK: route a touch in the pad to the nearest button, or ignore `#touch` touches inside the pad rectangle.
   * Make GAS and BRAKE about 90-100 px.
   * Let a first touch anywhere in the left half steer while driving (drop the 28 % top band in a car).

7. **Steering stick.**
   * In a car, keep the base fixed horizontally (no floating centre), or re-centre it only when the finger is lifted.
   * Use a longer throw (full lock at about 85-90 px), a dead zone of about 4 %, and a gentler curve (e.g. `0.7x+0.3x²`).

8. **Forgiving collisions.**
   * No hp loss below about 8 m/s impact. Remove the "wrecked, crawls" state outside missions.
   * Make posts and trees deflect on anything that is not dead centre (bollards already have no collision; pick one consistent rule).
   * Unstuck: first try an automatic reverse of 1-2 m with the wheels straight, and teleport only after about 4 s. Never rotate the car by more than about 30°.
   * Cover the corners in `carCircles`: 4-5 circles, or circles plus corner points.

9. **Traffic (E2), smallest fixes in v1** (76_traffic.js).
   * **Stop sign:** start the stop timer when `dl<minGap+0.5` (or make the stop-sign gap `dl+minGap`). This is a one-line fix and clears about 14 % of stopped cars plus their queues.
   * **Dead end:** do not brake to a stop at `rem-4` (line 78). Let the car reach the end so the existing turn-round at lines 104-105 runs. Better still, do a 3-point turn or U-turn in view, or never route into a road with no exit (`trfChooseNext` returning null should be handled before the car commits to that road).
   * **Non-traffic blockers** (the player's car, 'free', double-parked): drive round them when the opposite lane is free (lateral offset). Otherwise wait at most 3-5 s, then reverse/U-turn, or despawn once out of view.
   * **Stuck cars:** add "stuck for more than 5 s and out of view, then hide" (v2 has it).
   * **Crashes:** in `carCarCollide` (72_driving.js:130), do not turn a hit traffic car into a permanent 'free' car. Let it stop for 2-3 s with hazards on and then continue (it stays in the pool), or recycle 'free' cars with `occ` after 10 s out of view (v2 has this).
   * **Or integrate v2**, but only after fixing its dead-end deadlock and its in-view rule (section 6), then re-run the 4 soaks in probe2 `traffic` and probe4.

10. **Parked cars out of the lane.**
    * Push `MAP.parked` slots to the kerb when the parked car is placed: offset = carriageway/2 − W/2 − 0.1, or onto the pavement edge for carriageways under 5 m. Alternatively, drop slots that would leave less than 2.8 m of lane.
    * Start with Κυριαζή and Λεβίδου, which are next to the spawn.
    * Move the Ferrari exotic spot off the Λεβίδου centreline.

11. **Regression gate.** Keep `probe2.js` sections `phys`, `route` and `traffic` and `probe3.js` as the acceptance test for E1 and E2:
    * route drives with "thumb", "lift" and "brake" reach the end with no crash at 3 m/s or more and no teleport;
    * no traffic car is stopped for more than 5 s unless it is at a red light;
    * BRAKE responds at its centre in both orientations.

---

## 8. Reproduce

Every browser run used `GK_PRIO=1` and `GK_DIR`. Scripts are in `work/qa_drive_analyst/`, and output goes to `docs/qa/drive_analysis/<prefix>.json` (+ PNG).

```
cd work/qa_drive_analyst
GK_PRIO=1 GK_DIR=$ROOT/gk3 ONLY=ui,input,phys,cam node probe2.js A        # UI hit map, input curve, accel/stop/turn/steer/fps/wall/post/stuck/camera
GK_PRIO=1 GK_DIR=$ROOT/gk3 ONLY=route,corr,shots,traffic node probe2.js B # autopilot route drives + traffic soaks on main (v1)
GK_PRIO=1 GK_DIR=$ROOT/work/qa_drive_analyst/gk3_v2 ONLY=traffic node probe2.js C   # traffic soaks with the cars-bot v2 traffic
GK_PRIO=1 GK_DIR=$ROOT/gk3 node probe3.js D                               # real CDP touches on BRAKE/GAS + enter every exotic
GK_PRIO=1 GK_DIR=$ROOT/gk3 ONLY=traffic node probe2.js E                  # v1 traffic soaks at noon from a fresh start (fair comparison with C)
GK_PRIO=1 GK_DIR=$ROOT/gk3 node probe4.js F                               # why v1 traffic cars are stopped (dead end / stop sign / queue / light)
GK_PRIO=1 GK_DIR=$ROOT/work/qa_drive_analyst/gk3_v2 ONLY=traffic node probe2.js C2  # v2 again, with the player-car-in-lane scenario working
python3 plot_route.py $ROOT/docs/qa/drive_analysis/B.json $ROOT/docs/qa/drive_analysis/B_routepts.json $ROOT/docs/qa/drive_analysis/B_routes.png
```

* `an_lib.js` (`window.__A`) provides the simulated clock and `step`, an open test field far outside the map (patches `groundY`/`terr`/`lvl` and adds a play polygon, all restored afterwards), test walls through `addSeg`, and a phone-like control frame. That frame is `{touch,jx,gas,brk,hand}`: `touch` sets `JOY.id`, which is what turns on the auto-throttle.
* `an_phys.js` (`window.__P`) holds the measurement routines.
* B ran its traffic soaks after about 10 minutes of route driving, so game time was night and some 'free' cars left by the drives were in the world. Use E (noon, fresh start) for the v1 traffic numbers; B's traffic numbers are not quoted above.
* Known artefacts in A:
  * the Ferrari accel run ends at 0 km/h at 20 s;
  * the Ferrari "brake held" trace drops to 0 at 3 s, because a cached test car sat in the open field.

  Both happen after the reported values were taken; the hatch runs are clean.
