# MAP + PLAYER CONTROLS: final spec (design judge, 2026-12-05)

Lines covered: MASTER_CHECKLIST **G3** (close the map comfortably, and navigate), **D2** (comfortable player control), **G2** (a proper menu and map). **G1** (missions) must keep working.
The owner (2026-12-04): *"From the moment I enter the map it is hard to get out"*, *"make it possible to exit the map comfortably, and to navigate"*. Earlier, repeatedly: *"improve the control of the player"*, *"smoother movement and transitions (start/stop/turn, enter/exit car, enter/exit shop)"*, *"a proper menu and a better map"*.

**What this spec is for**
- The implementer builds exactly this.
- Scripts and playtesters check it against the numbered targets in §11.
- Every target says how to measure it. A line passes only with the script output or screenshot named in §11.

**Inputs read**
- docs/qa/mapctl_ANALYSIS.md, plus the two diagnose reports (code and playtest) and their screenshots.
- The three designs, and the main code (`gk3/js` 80, 85, 86, 87, 87b, 88 and 90, plus `index.html`).
- Designer 3's in-game layout mock (`work/designer3_mapctl/shots/mock_*`, `layout_mock.json`, `measure.json`).

---

## 0. Verdict on the three designs

Each criterion is scored 1–10. For risk, 10 means the lowest implementation risk in this codebase.

| criterion | Designer 1 | Designer 2 | Designer 3 |
|---|---|---|---|
| Simple and obvious for a teenager on a phone | 7 | **9** | 7 |
| Smooth feel | **9** | 7 | 8 |
| Fixes every problem found (completeness) | **9** | 8 | 8 |
| Robust: never stuck or trapped | 8 | **9** | 8 |
| Implementation risk (10 = lowest) | 7 | 6 | 7 |
| **Total** | **40** | 39 | 38 |

**Designer 1 (base of this spec).**
- Strengths:
  - Routing takes two taps (tap a place, then GO), with a dashed preview of the route before you commit.
  - Run speed is flat once running, so thumb wobble cannot change it.
  - Covers the whole problem list: search over every enterable door, aliases, route framing, arrival at the door tied to the USE label, indoor handling, Back, the invisible Skip button and transitions. Every item has a measurable test.
  - Its direction-lock rule was the best of the three in my re-run with realistic thumb sweeps (below).
- Weaknesses:
  - The landscape map leaves an "outside" strip only on the left. In portrait the strip is only at the top, out of thumb reach on a tall phone.
  - The ✕ sits inside the panel.
  - Map taps wait 250 ms (to allow a double-tap).
  - The ground ribbon adds render cost and was not measured.
  - The layout was never rendered.

**Designer 2 (overlay and exit system grafted in).**
- Strengths:
  - The strongest anti-trap system:
    - one ✕ spot, which is also the ☰ spot, for every overlay;
    - five equal exits;
    - an outside area on both sides in landscape and a thumb-reachable bottom strip in portrait;
    - "one Back = playing" (no overlay stacking);
    - a clean resume (the closing touch never reaches the game).
  - An always-visible EXIT button indoors.
  - The dialogue "close as" rule. I confirmed this one in the code: Gyro Run's last step completes only when "Kali orexi!" is picked (`87b_mission_data.js`, `m.data.eat=1`), but Esc calls `dlgClose()`, which ends the dialogue without picking, so the mission would stall.
  - The Back guard was proven on Designer 2's own prototype page (their result, not re-run by me).
  - The layout was checked on 4 viewports, including 360 px phones and safe areas.
- Weaknesses:
  - Three taps to route, and a hidden long-press for pins.
  - Auto-sprint by pushing the thumb past the ring (surprising).
  - It keeps a look fling.
  - It rewrites the main loop as a full fixed timestep (highest risk).
  - CloseWatcher and the history guard form two parallel Back paths.

**Designer 3 (HUD cluster, camera and transition details grafted in).**
- Strengths:
  - The only layout rendered inside the real game, with a 7×7 hit audit: 100 % reachable.
  - The gap between walk and run speeds is justified by the measured walk/run animation switch (2.40 m/s up, 2.11 m/s down).
  - Portrait camera framing.
  - Exit-point probing.
  - Car-door walk with a capped camera swing.
- Weaknesses:
  - Its 40° re-latch gated on camera rate gave up to 50° of heading wobble in my sweep test.
  - The ✕ sits in a different place in each orientation.
  - Hidden mechanics: double-tap recentre, door magnet, corner assist.
  - Three taps to route.
  - Run speed varies from 3.6 to 4.4 m/s inside the run band, so thumb wobble changes it.

**My own check: `work/judge_mapctl/latch_sim.py`, `latch_thr.py`, `latch_sim.log`**
- It is an offline model of the heading and auto-follow formulas from `80_player.js`, not the game.
- All three designs verified their direction lock only with *instant* thumb jumps. I re-ran the "corner" case (up 2 s, sweep to 90° right, hold 3 s, sweep back to up) with 0.12–0.4 s sweeps and ±4° tremor, at 60 Hz and at a random 1/60–1/20 s frame time.
- Designer 1's rule (re-latch when the stick angle moves > 25°):
  - largest heading wobble on the return sweep 34° (median 22°);
  - final heading within 1.6° of the intended one;
  - straightness 0.997 under tremor plus ±8° wander.
- Threshold sweep:
  - at 15° or 20°, tremor causes re-latches and the circling comes back (straightness 0.89 and 0.93);
  - 30° gave a 56° final error in one case;
  - **25° is the value to use**.
- Designer 3's rule: wobble up to 50°.
- My own "travel-coupled" alternative: its heading drifted 6–13° during the hold and ended 3–10° off the intended direction. Rejected.
- Today's game: circles (heading change after 0.6 s: 56° at 10°, 169° at 30°, 147° at 90°).

---

## 1. The design in twelve rules

1. **One ✕, in one place, for everything.**
   - The ☰ pause button sits in the top-right corner. While any overlay is open, the same square turns into a gold ✕.
   - The button that opened the menu is the button that closes it.
2. **Five ways out, all of them one action back to playing:**
   - ✕;
   - a tap on the dimmed game outside the panel;
   - a tap on the radar (it reads "✕ CLOSE");
   - phone Back;
   - Esc, and the key that opened it (M or P/Tab).
3. **Overlays never stack** (only a small confirm dialog can sit on top). So one exit always means "playing again".
4. **Nothing opens by accident.**
   - Radar, ☰, USE, CAR/EXIT and the weapon slot act on a *tap*: the finger lifts on the button, within 350 ms, having moved under 10 px.
   - A drag that starts on them turns the camera instead.
   - The stick zone starts below the radar.
   - Mission beams no longer pop up a pausing card.
5. **A tap on the map selects; it never routes.**
   - The card shows distance and time, plus a dashed preview route.
   - **GO ›** sets the route and closes the map.
   - Two taps in total.
6. **Search finds every place a teenager would type:**
   - every enterable shop;
   - "isa", "gyro", "pharmacy", "station", "coffee", Greek or Latin;
   - category chips.
7. **Guidance follows the street, not the crow-flies line:**
   - a turn banner;
   - an arrow that points 15–40 m ahead along the route;
   - "Arrived" exactly when USE says "Enter …".
8. **No more running in circles.**
   - The stick's reference direction is locked while the thumb holds a direction. It is re-taken from the camera only when the thumb swings more than 25° or lifts.
   - The camera may swing behind without bending the path.
9. **Two clear speeds.** Walk (0.9–1.6 m/s) up to 32 px of thumb travel; run (a flat 4.4 m/s) from 40 px. In between, the current gait is kept.
10. **No camera judder.** The camera springs run in fixed sub-steps of 1/120 s or less, and there is no fling after the finger lifts.
11. **Smooth, honest transitions.**
    - Car: walk to the door, a full black dip, no camera snap.
    - Shop: input frozen during the fades; an EXIT button is always there; walking out of the doorway leaves; the exit spot is always free and connected to the street.
12. **Clean return to play.** The touch that closes an overlay never makes the character jump, walk or turn.

---

## 2. Phone HUD layout

Units are CSS px.
- Round buttons are given by their box offsets from the **safe bottom-right corner**, as CSS `right` and `bottom` (= `env(safe-area-inset-*)` + value). Absolute values are listed for 844×390 and 390×844 with no insets (the harness has none).
- Hit area = the visible circle + 4 px.
- Landscape and portrait use the **same offsets**, except AIM, RELOAD and the USE height.
- Left-handed mode mirrors x for the stick zone and the cluster. The ✕/☰ spot always stays top-right.
- Source: Designer 3's layout, rendered in the real game with a hit audit. I recomputed every gap below by hand.

### 2.1 On foot

| element (id) | box offset [right, bottom] | size | landscape 844×390, centre | portrait 390×844, centre | acts on |
|---|---|---|---|---|---|
| JUMP `#bJump` | [16, 18] | Ø76 | (790, 334) | (336, 788) | press |
| SPRINT `#bSprint` (toggle) | [114, 8] | Ø60 | (700, 352) | (246, 806) | press |
| ACTION slot: PUNCH `#bAct` / FIRE `#wFire` when armed | [18, 120] / [14, 116] | Ø64 / Ø72 | (794, 238) | (340, 690) | press (FIRE: hold) |
| CAR `#bCar` → becomes **EXIT** indoors (door icon) | [108, 98] | Ø60 | (706, 262) | (252, 714) | **tap** |
| AIM `#wAimB` (armed only) | landscape [194, 68]; portrait [112, 186] | Ø52 | (624, 296) | (252, 632) | press |
| RELOAD `#wRel` (armed only) | landscape [208, 8]; portrait [26, 210] | Ø48 | (612, 358) | (340, 610) | press |
| USE pill `#bUse` | right 10; bottom: landscape 196, portrait 272 | height 48; width 120 to min(300, W/2 − 20); portrait text 14 px, may wrap to 2 lines | y 146–194 | y 524–572 | **tap** |
| Radar `#radar` + "MAP" chip on its bottom edge | left 10, top 10 | landscape 118×118, portrait 108×108 | — | — | **tap** |
| ☰ / ✕ spot `#pauseBtn` | right 10, top 10 | 52×52 visual, 64×64 hit | box 782–834 × 10–62 | box 328–380 × 10–62 | **tap** |
| Cash, clock, weapon slot `#wslot` | right-aligned at right 74 (clear of the ☰) | weapon slot hit area ≥ 44 px tall | — | — | slot: **tap** (opens the wheel) |

**Gaps, checked for both orientations** (circle to circle; USE uses its rectangle):

| pair | gap |
|---|---|
| JUMP–FIRE | 22 |
| JUMP–SPRINT | 24 |
| CAR–PUNCH | 29 |
| CAR–SPRINT | 30 |
| CAR–JUMP | 42 |
| AIM–CAR | 33 |
| AIM–SPRINT | 38 |
| RELOAD–SPRINT | 34 |
| RELOAD–AIM | 13 |
| USE–PUNCH (landscape) | 12 |
| USE–FIRE (landscape) | 8 (the only pair below 12; allowed for the FIRE pad) |
| portrait USE–RELOAD | 14 |

At 360×740 portrait, CAR is 12 px and SPRINT 6 px right of the stick zone. Neither is inside it.

### 2.2 In a car (the driving track owns this pad; this track requires only the following)

- **EXIT takes the CAR slot** ([108, 98], Ø60): you get in and out from the same spot. Today EXIT sits 8 px above GAS.
- In the car, HORN calls the same `act()` as PUNCH. Recommended: put it in the ACTION slot. The driving track may then move H-BRAKE.
- Slot principle (recommended to the driving track): JUMP's spot becomes BRAKE Ø96 and SPRINT's spot becomes GAS.
- The final pad must pass target C1 (100 % hit, gaps ≥ 8 px in the car, no button in the stick zone).

### 2.3 Touch zones

- **Stick zone:** x < W/2 (mirrored when left-handed), and y ≥ max(radar bottom + 24, 0.40·H in portrait).
  - Landscape 844×390: **x 0–421, y 152–390**.
  - Portrait 390×844: **x 0–194, y 338–844**.
  - Today the zone starts at y 109, which overlaps the radar (y 10–128).
- **Look:** every other touch that no button takes.
- **Tap rule.** Applies to radar, ☰/✕, USE, CAR/EXIT, the weapon slot and every overlay button. The action fires on `touchend` only if:
  - the finger lifts within the element + 8 px;
  - ≤ 350 ms after `touchstart`;
  - having moved < 10 px.
  - If the touch moves ≥ 10 px first, it is **handed to LOOK** (it turns the camera) and never fires.
- **Press rule:** JUMP, PUNCH/FIRE, SPRINT, AIM, RELOAD, GAS, BRAKE, H-BRAKE and HORN act on `touchstart` (zero latency).
- **`#skip`:** `pointer-events:none` except under `body.cine.skippable`. The rule must win the cascade: same stylesheet as line 141, or `!important`. Designer 3 found that a later `<head>` rule lost to it. Today the invisible Skip steals 38–68 % of JUMP and 22–32 % of BRAKE.
- **No instant reopen:** for 300 ms after any overlay closes, opener taps are ignored.

### 2.4 Text lanes (never over a button)

- **Landscape:**
  - objective: top centre, max-width 44vw;
  - turn banner: directly under it, height 52, max-width 420, between the radar (right edge 128) and the cash;
  - subtitle / onboarding hint: bottom centre at x 422, bottom 10, max-width 320.
- **Portrait:**
  - objective: full width (10–380) at top 166;
  - turn banner: under it (y 206–258);
  - subtitle / hint lane: top 268, at most 2 lines.
- **Queueing:** subtitle and hint never show at the same time. Banners (mission complete, etc.) wait for title cards.
- The waypoint distance label is clamped inside the safe area. Today it sits at x = −13 in portrait.

---

## 3. Overlay system (map, pause menu, title Settings/Credits, shop sheet, mission brief, mission-failed card, weapon wheel, dialogue)

### 3.1 Geometry

**Scrim**
- Full screen rgba(5,7,10,.55) at z 21. Every panel sits in the **frame** at z 22.
- The radar and the ✕ spot are lifted to z 23 and stay live.
- The game behind is frozen, not cleared. If a device shows black under the scrim, render at 2 fps instead.

**Frame**
| orientation | frame | at the reference size | outside area |
|---|---|---|---|
| Landscape | x from sL+136 to W−sR−82, y from sT+8 to H−sB−8 | **x 136–762, y 8–382** (626×374) at 844×390 | left strip 0–135 (holds the radar); right strip 763–844 (holds the ✕ at its top; every other point closes) |
| Portrait | x from sL+8 to W−sR−8, y from sT+132 to H−sB−88 | **x 8–382, y 132–756** (374×624) at 390×844 | top strip 0–131 (radar + ✕); bottom strip 757–844 (88 px, under the thumb) |

**✕ spot.** The ☰ square (box 782–834 × 10–62 landscape; 328–380 × 10–62 portrait):
- dark panel with white bars during play;
- gold #ffc832 with a black ✕ (22 px, 3.5 px stroke) while any overlay is open;
- 120 ms morph between the two;
- during a skippable cinematic: a visible "SKIP ▸" pill, 96×44, at the same spot.

**Radar while an overlay is open:** dimmed map with a big ✕ and "CLOSE" under it (as in Designer 3's mock, `mock_L_qmap.png`).

**Caption:** in the outside strip, "Tap outside to return" (12 px, 60 % white), shown the first 3 times the map opens.

**What fills the frame**
- The map and the pause menu fill it.
- Shop sheet, mission brief, mission-failed card and confirm dialogs are centred in it, at most 540 px wide.
- The dialogue is a bottom panel (as today), not framed.

**Animation:** the map grows out of the radar in 160 ms and shrinks back in 120 ms; there is no animation with `prefers-reduced-motion`. Animations are cosmetic: state changes at once (§3.4).

### 3.2 What "close" means for each overlay (every exit does the same)

| overlay | opened by | close means | world |
|---|---|---|---|
| Map | radar tap, M, MAP in the pause menu, [GPS ›] buttons | back to the game. An active route stays; an unconfirmed selection is dropped | paused |
| Pause menu (and its pages) | ☰ tap, P/Tab, Esc or Back with nothing open | back to the game from any page. Settings save as they change | paused |
| Title Settings / Credits | title buttons | back to the title with PLAY visible and tappable. The scrim is opaque (#0b0e12 at .97), so the title no longer bleeds through | — |
| Shop sheet | USE "Order …" | no purchase; you are still inside. The footer's old "Leave" becomes **Close**, and a real **Leave shop** button is added | paused |
| Mission brief | only from Pause → Missions | mission not started | paused |
| Mission-failed card | 1.7 s after the fail banner | = Quit, plus a toast "<Mission> ended: start again at the gold beam". **RETRY** stays the gold button | paused |
| Weapon wheel (weapons track) | weapon slot tap, Q | keep the current weapon | as the weapons track decides |
| Dialogue | USE "Talk to …", missions | **close as**: if text is still typing, the first tap completes it (✕ closes at once). Close picks: the only choice when there is one; otherwise the last choice whose `f` is null; otherwise a plain `dlgClose()`. This keeps Gyro Run's "Kali orexi!" (sets `m.data.eat`) and never spends money in the Stranger mission | player frozen, world runs |
| Confirm (New game, buy) | inside another overlay | ✕ closes everything; outside tap, Back or Esc = Cancel | — |

**Depth rule**
- Only a confirm stacks.
- MAP chosen from the pause menu *replaces* the menu, with a "‹ MENU" chip at the frame's top-left.
- Back, ✕ and outside taps always go straight to the game.

### 3.3 Exits

| exit | how it works |
|---|---|
| **✕ tap** | tap rule |
| **Outside tap** | on the scrim, lifted within 24 px and 600 ms. A pan that slides off the map never closes it |
| **Radar tap** | while open |
| **Opener again** | M for the map, P/Tab for the pause menu |
| **Esc** | in the map's search box, Esc first clears and blurs the box |
| **Backspace** | when not typing |
| **Phone Back** | §3.5 |

All of them call one `uiClose(how)` and are wired once at load. A test asserts that every close control has a listener (CDP `getEventListeners`).

### 3.4 Clean resume (in the same handler as the close)

- ✕ and scrim call `preventDefault` on `touchstart`/`pointerdown` and act on the release. There are no compat mouse events and no ghost clicks.
- On close:
  1. `running = true`; `last = performance.now()` (no dt spike);
  2. `MENU.open = false`;
  3. `input.jx = input.jy = 0`; end JOY and LOOK;
  4. `lastDrag = now`, so auto-follow waits its 1.0 s.
- Touches that began before the close are ignored until they lift. HUD button presses are ignored for 250 ms.

### 3.5 Phone Back (one guard entry; never `history.back()`)

1. Inside the PLAY tap: `history.pushState({gk:'guard'}, '')`.
2. `ensureGuard()` runs at the start of every tap handler on a game control. If `history.state?.gk !== 'guard'`, it pushes the guard. It is cheap and it runs inside a user gesture.
3. `popstate`:
   - **An overlay is open:** `uiClose('back')`, then `ensureGuard()`.
   - **Nothing is open:** open the pause menu with the toast "Press Back again to leave Grand Kifisia". Arm "quit" for 2.5 s and **do not** re-push the guard. A second Back within 2.5 s therefore really leaves (`pagehide` → `saveGame` already exists). A tap in the meantime re-pushes the guard and disarms quit; so does a 2.5 s timer.
   - **Pause menu open (not armed):** resume.
4. Known browser behaviour, accepted: Chrome may skip a history entry pushed without a user gesture. So two Backs with no tap between them can leave the game. That is treated as "quit", and the save is kept.
5. iOS Safari's left-edge swipe also fires `popstate` and is handled the same way.
6. CloseWatcher is **not** used: it would be a second Back path.

### 3.6 Pause menu (G2, crime-game style, style only)

- **Frame layout:**
  - Left column: **▶ RESUME** (gold), MAP, MISSIONS, STATS, SETTINGS, CREDITS. Bebas 32 px, 56 px rows, slanted gold highlight.
  - Right panel: cash, missions passed, current objective with a **[GPS ›]** button, clock.
  - Portrait: the list on top, the status below. All six rows are visible without scrolling in both orientations. Today the tab bar scrolls, and CREDITS hides MAP.
- **☰ opens the menu's home page** (list plus status), never the map. Today ☰ opens on the MAP tab.
- **MISSIONS page:** each mission has [GPS ›], which routes to its beam, and the existing BRIEF/START (unchanged, for G1).
- **SETTINGS additions:**
  - stick size S/M/L (R 52/60/68 px);
  - look sensitivity (as now);
  - left-handed;
  - "Camera follows me" on/off;
  - map style Street/Night;
  - QUIT TO TITLE (with a confirm).

---

## 4. Map screen (G3, G2)

### 4.1 Layout inside the frame

| element | landscape (frame 136–762 × 8–382) | portrait (frame 8–382 × 132–756) |
|---|---|---|
| Search box | 148, 18, 300×44 | 20, 142, 294×44 |
| KEY / legend button (shows a north arrow icon; the map is north-up) | 702, 18, 48×48 | 322, 142, 48×48 |
| Category chips (Missions · Food · Café · Shops · Pharmacy · Transport), scroll sideways | y 70–102, x 148–690 | y 196–230, x 20–370 |
| Zoom column: + / − / ◎ YOU, 48×48, 8 px gaps | x 702–750; y 110, 166, 222 | x 324–372; y 460, 516, 572 |
| Place / route card | 148, 278, 430×96 | 20, 632, 350×112 |
| Scale bar | bottom right of the frame (600–700, 362) | above the card (20, 616) |
| "‹ MENU" chip | frame top-left, only when opened from the pause menu (the search box then moves right by its width) | same |

- Nothing inside the frame is called ✕.
- The north arrow is no longer drawn at W−22,26, where the old ✕ covered it.

### 4.2 Gestures

| gesture | effect |
|---|---|
| One finger | pans. A fling coasts at up to 3000 px/s and decays as e^(−5t) |
| Pinch | zooms about the midpoint. Range: "whole playable area" to 8 px/m. Mouse wheel zooms too |
| Double-tap | ×2 at that point. The first tap's selection stays |
| Two-finger tap | ×0.5 |
| **Single tap** (≤ 10 px, ≤ 300 ms) | **selects at once, never routes** (details below) |

**Selecting**
- **Hit radius** 24 px. Priority: mission > landmark > the famous five (Mythos Plus, AB, PAUL, Starbucks, KFC) > other shops > street point.
- **Empty spot:** "Pin · <nearest street>".
- **Selection shows:**
  - a dashed blue preview route;
  - the card: name and category icon; street and number; "350 m · ≈2 min on foot · ≈1 min by car" (route lengths; foot at 3.0 m/s, car at 7 m/s);
  - **GO ›** (gold, 52 px tall, ≥ 120 px wide) and **Cancel** (48 px).
- If the selection is the current route, the buttons are **GO ›** and **Clear route**.
- **GO ›:** sets the route, calls `uiClose('go')`, starts guidance.
- Opening the map with a route active shows that route's card at once.

**View on open**
- Centred on the player at the last-used zoom (default 1.4 px/m).
- With an active route: fit the player and the destination, 48 px padding, at most 3 px/m. Kept clear of the search box, chips, card and zoom column.

**Performance:** during pan/pinch, transform a cached bitmap. Redraw sharp after 120 ms without movement.

### 4.3 Search (index built at boot)

**Index**
- every interiors-registry door (≈432: name, category, street, door USE point);
- `gk3/data/shops.json` (392);
- `places.json` (28);
- map shop signs;
- missions (title and mission giver);
- street names.

**Matching and ranking**
- Accents are folded; Greek↔Latin transliteration works both ways.
- Ranking: exact > prefix > word-prefix > alias > category > substring, then a famous-five boost, then distance.
- Mythos Plus must beat `Grill "Μύθος"` for "mythos" and "Μύθος".

**Aliases**

| query | finds |
|---|---|
| isa, school, international school, ib | the ISA gate |
| gyro, gyros, souvlaki, pita | Mythos Plus first, then other fast food |
| coffee, cafe, café, kafe | cafés, nearest first |
| pharmacy, farmakeio, chemist | pharmacies (in the data they are named "ΦΑΡΜΑΚΕΙΟ") |
| train, metro, isap, line 1, station, mall | Kifisia station |
| basketball, court | the ISA court |
| supermarket, groceries, ab | AB Vasilopoulos |
| bank, atm | banks |
| burger | fast food |
| barber, haircut | hairdressers |
| bakery, bread | bakeries |
| park, alsos | Alsos |
| church | Agios Dimitrios |
| cinema | Chloe / Bomboniera |

**States**
- **Focused, empty:** "Recent" (last 3) and "Missions near you" (3).
- **No match:** "Nothing called 'x'. Try coffee, gyro, pharmacy, station, ISA."
- **Keyboard up:** results fit inside `visualViewport`, as 44 px rows: 3 in landscape, up to 6 in portrait. The keyboard's Search key picks the first result.
- **Picking a result:** selects it, shows the card and **fits the whole route** (player, route, destination) inside the frame minus UI, with 24 px padding. Today it zooms to the destination at scale 3.6 and the route is off-screen.

### 4.4 Labels and style

- **Collision placement**, in priority order: player (a reserved 40 px circle) > selection > waypoint > active mission > missions > landmarks > famous five > streets > shops.
  - Each label tries right, left, above, below, and is dropped if none fits.
  - Search box, chips, KEY, zoom column, card and the ‹ MENU chip count as occupied, with 4 px padding.
  - Minimum text size 12 px.
- **Shop display by zoom:**
  - dots from 1.5 px/m;
  - icons from 2.6 px/m;
  - names from 3.4 px/m, or 2.4 px/m when a category chip is on.
  - Missions, landmarks and the famous five are always labelled.
- **Style:**
  - the light "Street" style from the work copy is the default; Night is in Settings;
  - outside the playable area: a 50 % white veil with a dashed edge, not the grey wedge;
  - routes: blue 6 px with a 2 px white edge; mission routes gold; preview dashed.
- Radar zoom smoothing uses `1−exp(−k·dt)`; today it uses 0.04 per frame.

---

## 5. Navigation in the game (G3)

### 5.1 Routes

- **Modes:** walking uses all streets and paths. Driving uses roads and respects one-way streets.
- **Mode switch:** walk/drive switches at once on entering or leaving a car.
- **Start point:** snapped to the nearest edge within 60 m that is reachable with no building in between.
- **End point:** the destination door's **USE point** (door + 0.85 m outward).
- **No route found:**
  - retry with the 3 nearest edges at each end;
  - still none: draw **no** straight line through buildings. The banner reads "No street route: follow the arrow", and the arrow points straight at the target.
  - Today 10/400 random pairs fall back to a straight line.
- **Reroute:** after 1.0 s more than 12 m off the route on foot, or 20 m by car.

### 5.2 Turn instructions and banner

- **When a turn is announced:**
  - a heading change > 35° at a node with ≥ 3 roads; or
  - a street-name change with a bend > 20°;
  - turns less than 15 m apart are merged.
- **Wording:**
  - "Turn left / right onto <street>", "Keep …", "Continue onto …";
  - on foot, also "Cross <street>" (main roads only);
  - at the end, "Arrive at <dest> on your left/right" (side from the door position).
- **Distances:**
  - rounded to 5 m under 30 m, 10 m under 200 m, otherwise 50 m;
  - "Now" at 8 m on foot, 20 m by car.
  - The text changes at most every 0.5 s.
- **Banner:** 40 px turn icon, distance (Bebas 26 px), instruction (16 px) and "Starbucks · 350 m · 2 min".
  - Shown from 60 m before the turn on foot, 120 m by car. In between it reads "Straight on <street> · <remaining>".
  - During a mission it becomes a compact line under the objective.
  - Position: §2.4.

### 5.3 3D pointer `#wpt`

- **Target:** the route point *L* metres ahead along the route, where L = clamp(speed × 2.5 s, 15, 40) m on foot and clamp(speed × 2.5 s, 25, 45) m by car.
- **On foot,** that point is offset onto the pavement on the player's side: road half-width + half the sidewalk width. It switches sides only at junction crossings.
- **Label:** the **remaining route distance**, rounded to 5 m under 100 m and 10 m above.
- **Near the end:** when the lookahead reaches the route's end, the pointer switches to the destination diamond, with the name shown under 60 m.

### 5.4 Arrival

**On foot**
- Fires when **either**:
  - USE shows the destination's own option ("Enter …" / "Order …"); or
  - the player is within 2.5 m of its USE point.
- Never fires more than 3.0 m out. Today it fires at 9 m, 8.5 m short of the Starbucks door.
- Effect: toast "Arrived: <dest>", a 2 s ring flash and a chime.
- The route clears on entering, after 20 s, or after walking 25 m away.

**By car**
- Within 12 m and below 3 m/s: "Arrived: get out here".
- After getting out, guidance continues on foot to the door.

### 5.5 Indoors and missions

- **Indoors:**
  - the line on the radar, the pointer and the ribbon are hidden;
  - the banner reads "Leave <shop> to continue";
  - the indoor radar floor plan marks the Leave spot;
  - on exit, the route is recalculated from the exit spot. Today it shows 4,824 m computed from interior coordinates.
- **Mission vs. own route:**
  - the HUD guides to whichever was confirmed last;
  - a mission takes over again when its step changes or the player's route is cleared or reached;
  - the other target stays as a marker on the map and radar.

### 5.6 Optional (P2, not gated)

A ground ribbon: 60 m ahead on foot (0.45 m wide, on the pavement) and 150 m by car (1.2 m), with chevrons scrolling at 1.2 m/s, rebuilt every 0.3 s, about 256 triangles. Ship it only if it costs ≤ 1 draw call and ≤ 0.5 ms per frame on the "medium" preset.

---

## 6. Player controls on foot (D2)

### 6.1 Floating stick

| property | value |
|---|---|
| Radius | R = 60 px (52 today; Settings S/M/L = 52/60/68) |
| Base | ring Ø132, knob Ø56; a thin **run ring** at 40 px radius that turns gold while running |
| Neutral point | where the thumb lands. The drawn base is clamped on screen, but deflection is measured from the landing point |
| Base follow | the base follows a thumb that drifts beyond 1.35 R (as now) |
| Ghost stick | 25 % opacity at the zone's resting spot (landscape (110, 290), portrait (100, 694)), until the player has moved 10 m with the stick in this save |

### 6.2 Stick to speed (replaces the cliff)

c = min(1, d/R); dead zone 0.12 (7.2 px); m = c ≤ 0.12 ? 0 : (c − 0.12)/0.88. The `^1.2` curve is removed.

```
running = running ? (m > 0.48) : (m >= 0.62)      // run on at 40 px, off below 32.5 px
target  = m == 0 ? 0
        : running ? 4.4
        : 0.9 + 0.7 * min(1, m / 0.48)             // walk 0.9 -> 1.6 m/s over 7-32.5 px, then held at 1.6
sprint (SPRINT toggle or Shift) && m > 0.48  ->  6.5 m/s
indoors, aiming: cap 2.6 m/s;   keyboard walk key (hold X): cap 1.6 m/s
```

| thumb distance (px) | 8 | 16 | 24 | 32 | 36 (rising) | 40+ | 36 (falling, from a run) | 30 (falling) |
|---|---|---|---|---|---|---|---|---|
| settled speed (m/s) | 0.92 | 1.14 | 1.36 | 1.58 | 1.60 | **4.40** | 4.40 | 1.53 |

No walking speed lies between 1.6 and 4.4 m/s. That matches the animation's walk/run switch at 2.40 m/s up and 2.11 m/s down (Designer 3, measured in the game), so the animation no longer flickers between gaits.

**Speed spring and turning: unchanged.** QA measured them as good and frame-rate independent:
- start 0.2 s (0.32 s to sprint);
- stop 0.13–0.18 s;
- pivot ≤ 10.5 rad/s;
- running turn cap 13 → 6.5 rad/s.

Sprint toggle: auto-off 0.7 s after the stick is released (unchanged).

### 6.3 Direction lock (the fix for running in circles)

```
each on-foot frame (touch stick or keyboard), a = stick angle on screen (0 = up, + = right):
  if m == 0: relT += dt;  if relT > 0.12 s: latched = false
  else:
    relT = 0
    if !latched:                         B = camYaw; aRef = a; latched = true
    else if |wrap(a - aRef)| > 25 deg:   B = camYaw; aRef = a
    world move direction = B + a         (same sign convention as readStick today)
on every camera drag dYaw (touch LOOK or mouse): camYaw += dYaw; if latched: B += dYaw
while aiming: no latch (direction relative to camYaw, as now)
in a car: not used
```

- **Keyboard:** the WASD/arrow vector is the stick, so a key change of ≥ 45° re-latches by the same rule.
- **Keyboard auto-follow is off on foot:** desktop players steer the camera with the mouse.

### 6.4 Camera auto-follow (touch, on foot)

- **Active only when all hold:**
  - ≥ 1.0 s since the last drag;
  - not touching to look;
  - `player.mv` > 1.0 m/s;
  - not frozen and not aiming;
  - the Settings switch "Camera follows me" is on.
- **Algorithm:**
  - d = wrap(player.hdg − camYaw); weight w = 1 − smoothstep(100°, 135°, |d|).
  - The weight is zero when running towards the camera, so the camera never whips round.
  - The offset eases to 0 with `sdamp`, smoothing time 0.8 s, times w, capped at 70°/s.
  - Pitch eases to 0.20 rad at 0.5·w per second.
- **Model result** (`latch_sim.log`): camera within 15° of behind 1.45–1.72 s after a 90° turn.

### 6.5 Look

| property | value |
|---|---|
| Sensitivity | 31.8° per 100 px at 844 px wide (as now); pitch 0.6× |
| Fling | **none**. Delete the `CAMS.lvx`/`lvy` lift inertia. Today a flick adds up to +64° |
| Mouse | hold a button and drag; the wheel zooms the boom from 2.4 to 8.5 m |
| C key | puts the camera behind the player |

### 6.6 Camera

**Sub-steps.**
- In `updateCamera`, every spring runs in n = ceil(dt / (1/120)) equal sub-steps: pivot XZ/Y, look-ahead, car and foot yaw follow, pitch, boom, FOV, roll, rise and shoulder.
- The pivot target is interpolated linearly from last frame's player/car position to this frame's.
- `camRay` runs once per frame.
- Today the springs run once per variable frame. At a 60/40/30/20 Hz mix, camera jerk is 25× worse than at a fixed 60 Hz.

**Portrait framing on foot** (when `camera.aspect` < 1):
- boom 4.9 m;
- vertical FOV 72° (78° sprinting), indoors 74°;
- the player's hips at 52–60 % of the screen height.
- Today the horizontal FOV is 29.9°; at 72° it is 37°. Portrait renders a narrower frustum than landscape, so the triangle budget is unaffected.

**Collision and never hiding the player (P2)**
- Rays also test garden walls ('w') and fences ('f').
- Tree trunks ('t', r 0.3 m) count only while the player has been under 1.0 m/s for 0.3 s or more. That avoids boom pumping along tree-lined streets while running, and still fixes the "trunk covers the player" shots, which happen when standing.
- When the boom is < 1.4 m, the pivot rises by up to 0.6 m and the pitch by up to +0.2 rad. The character is hidden only below a 0.6 m boom (0.8 m today).
- Indoors, rays test the room walls before placing the camera. `clampCam` (35_interiors) stays only as a safety net.

---

## 7. Transitions

### 7.1 Getting into a car (CAR tap within 3.6 m)

1. Input is frozen.
2. The character turns to the driver door (≤ 0.12 s) and walks to it at 2.4 m/s for at most 0.6 s. The walk is skipped if blocked or if the player is already within 0.6 m. Meanwhile `camYaw` eases towards the car's heading (sdamp 0.45 s, capped at 240°/s).
3. `carDoor(c)` (70_vehicles.js) opens the door.
4. Dip to **1.0** black in 0.15 s. At ≥ 0.97: hide the character, set `player.car`, move the pivot to the car. **No `camYaw = c.yaw` snap** (72_driving.js:149, cars track). Hold 0.06 s.
5. Dip out in 0.3 s. Driving control returns as the dip-out starts. The boom eases from 4.4 to 5.4 m over 0.5 s.

Today: a 90° and 6.66 m camera jump in one frame under a 62 % dip.

### 7.2 Getting out of a car

- As today: brake to a stop first above 4 m/s; boom 5.4 → 4.4 m, already smooth.
- New: the player is placed on a validated free side, facing along the car.

### 7.3 Entering a shop (USE "Enter …", 35_interiors, interiors track)

1. Input is frozen from the USE tap.
2. The character faces the door and walks 0.6 m into it at 1.4 m/s during a 0.25 s fade-out.
3. At black, build the room; if that takes more than 250 ms, show the shop name.
4. Place the player 1.2 m inside facing in, with the camera behind and the boom solved against the room.
5. Fade in over 0.3 s. Control returns at 40 % of the fade-in, but the stick is ignored until the thumb lifts or 0.3 s pass, so you don't walk straight back out.

### 7.4 Leaving a shop (never trapped)

**Three ways out, all with the same fades:**
- the **EXIT** button (the CAR slot shows EXIT whenever `player.interior` is set): one tap;
- **USE "Leave …"**: Leave wins whenever the player is within 1.2 m of the Leave spot, so the doormat belongs to Leave. Otherwise the nearest option wins; Talk is the only "low" option;
- **walk-out:** within 1.2 m of the inside door line, moving outward at ≥ 0.6 m/s, facing within 45° of outward, for 0.25 s.

**Exit spot (`IN.ret`), validated for every interior:**
- **Candidates:** door + outward × {1.2, 1.5, 1.8, 2.2} m, each with lateral offsets {0, ±0.5, ±1.0} m.
- **Accept the first that is both:**
  - collision-free (`collide(p, 0.45)` false); and
  - connected: a BFS on a 0.5 m free grid reaches a road-graph node within 30 m.
- **Otherwise:** the nearest free, connected point within 4 m along the frontage.
- **Orientation:** the player faces away from the door, with the camera behind at full boom, checked against collision.

**Supporting rules**
- The till/counter stays ≥ 2.9 m from the Leave spot in **every** interior template (`plan()`); today the rule covers only minimarkets and supermarkets.
- Mythos terrace: open the fence segment (76.04, 52)–(78.41, 52.26) at the walkway (junction landmark bot, 89a).
- No "Enter <same shop>" prompt until the player has moved 1.5 m or 2.5 s have passed.

### 7.5 Mission offers (87_missions)

- **In a beam** (≤ 1.7 m): nothing pauses. A non-modal 300×64 card shows at the top centre (title, one-line goal, reward, "Replay · half pay"). The USE pill reads **"▶ START GYRO RUN"**, and a USE tap starts the mission (`startMission`, unchanged).
- **Leaving:** the card hides beyond 2.5 m.
- **Briefs:** the modal brief exists only in Pause → Missions.
- **Placement:** beams sit ≥ 3 m from any door's USE point.
- Today: a pausing card pops up within 1.7 m, and comes back 7 s after "Not now".

---

## 8. Keyboard and mouse

| key | action |
|---|---|
| WASD / arrows | move (same direction lock) |
| Shift (hold) | sprint |
| **X (hold)** | walk. Ctrl is dropped: Ctrl+W closes the browser tab |
| Space | jump |
| E / Enter | USE |
| F | car in/out; EXIT indoors |
| J / H | punch / horn |
| Q | weapon wheel (weapons track) |
| M | toggle the map |
| P / Tab | toggle the pause menu |
| Esc | close the top overlay; with nothing open, pause |
| Backspace | close the top overlay (not while typing) |
| C | camera behind the player |
| Mouse | drag to look; wheel zooms the camera |

**In the map**

| key | action |
|---|---|
| WASD / arrows | pan |
| + / − | zoom |
| C | centre on the player |
| / | focus the search box |
| Enter | GO on the current selection |
| Delete | clear the route |
| Esc / M / Backspace / Tab | close |

---

## 9. Constants (one table)

| constant | value |
|---|---|
| Tap (openers, USE, CAR/EXIT, overlay buttons) | ≤ 350 ms, < 10 px, lift within element + 8 px; a drag is handed to LOOK |
| Outside tap (scrim) | ≤ 600 ms, ≤ 24 px |
| Reopen guard after a close | 300 ms; HUD presses ignored for 250 ms |
| ✕/☰ spot | 52 px visual, 64 px hit, right 10, top 10 |
| Frame, landscape | sL+136 … W−sR−82 × sT+8 … H−sB−8 |
| Frame, portrait | sL+8 … W−sR−8 × sT+132 … H−sB−88 |
| Stick zone | x < W/2; y ≥ max(radar bottom + 24, 0.40·H in portrait) |
| Stick | R 60 px; dead zone 0.12 |
| Walk speed | 0.9 → 1.6 m/s |
| Run on / off | m ≥ 0.62 (40 px) / m ≤ 0.48 (32.5 px) |
| Run / sprint / indoor cap | 4.4 / 6.5 / 2.6 m/s |
| Direction lock | re-latch at > 25° swing; release after 120 ms in the dead zone; drags add to B |
| Auto-follow | delay 1.0 s; above 1.0 m/s; full ≤ 100°, zero at 135°; sdamp 0.8 s; ≤ 70°/s; pitch → 0.20 rad; keyboard off |
| Fling | none |
| Camera sub-step | ≤ 1/120 s |
| Portrait camera (on foot) | boom 4.9 m; FOV 72° / 78° / 74° indoors |
| Car enter | walk ≤ 0.6 s at 2.4 m/s; dip 1.0 in 0.15 s, hold 0.06 s, out 0.3 s; yaw sdamp 0.45 s, ≤ 240°/s |
| Shop | fade out 0.25 s, in 0.3 s; control at 40 % of the fade-in; walk-out 1.2 m / 0.6 m/s / 45° / 0.25 s; Leave radius 1.2 m; re-enter block 1.5 m / 2.5 s |
| Map tap / hit radius / double-tap | 300 ms / 24 px / 300 ms |
| Map zoom | fit-all … 8 px/m; open at 1.4 px/m |
| Route fit | 48 px padding (24 px for search results), ≤ 3 px/m |
| Pointer lookahead | 15–40 m on foot, 25–45 m by car |
| Arrival | USE shows the destination, or ≤ 2.5 m; never > 3.0 m; car 12 m / < 3 m/s |
| Reroute | 12 m on foot / 20 m by car, for 1.0 s |
| Back quit window | 2.5 s |

---

## 10. Build order, files and owners

Run `work/game/tests/missions.js` (through `work/qa_mapctl/missions_wrap.js`) on main **after every phase**. The QA baseline must hold (§11 G1-1).

**P0: unblock the owner (small). Game files 85, 86, 87, 88, 90 and `index.html` unless noted.**
- Overlay system: frame, scrim, ✕ spot, `uiClose`, outside tap, radar-close, depth rule, clean resume.
- Tap rule with LOOK hand-over; stick-zone top; `#skip` CSS; title scrim opaque; Back guard.
- Leave-first and the EXIT button (87 + 35_interiors).
- Validated `IN.ret`, walk-out and till ≥ 2.9 m for every template (interiors track, 35).
- Mythos fence (junction landmark bot, 89a).
- Mission beams through USE; dialogue close-as (87).

**P1: controls.**
- Stick curve, direction lock, auto-follow rule, no fling, camera sub-steps, portrait framing, X walk key (80, 90).
- Car-enter sequence (90 `carBtn`/`tfDip`); the `camYaw` snap removal (72, cars track).
- Shop freeze and fades (35, interiors track).
- Armed button positions (81, weapons track).
- Car pad slot rules (driving track).

**P1: map and navigation.**
- Integrate by hand from `work/game/gk3` what QA marked KEEP:
  - route card, turn-by-turn `navManeuvers`/`gpsNext`, `#nav` banner, `bigMapFit`;
  - label collision, STREET style, nearest-option `useTarget`, indoor floor-plan radar, radar "MAP" tag.
- **Do not take** from it:
  - its `pushState`/`history.back()`/`skipPop` (the about:blank race);
  - its 10 px outside band, tap-to-waypoint and the dead "✕ RESUME";
  - other tracks' files there that are older than main (20, 35, 45, 50, 89a, 89b, 89g, `interiors/*.jpg`).
- Then add:
  - tap-select with preview, card and GO;
  - the search index, aliases and chips;
  - route fit; pointer lookahead; arrival at the door; indoor banner; no straight-line fallback.

**P2.**
- Camera collision kinds and the never-hide rule.
- Optional ground ribbon.
- Stick size setting.

**Read-only debug state the implementer must expose** (in `#debug`, `window.__gk`, so §11 scripts never call `closeMenu()` and the like):

| hook | returns |
|---|---|
| `__gk.ui.top()` | the name of the open overlay, or null |
| `__gk.ui.closers()` | the ids of every close control |
| `__gk.nav` | `{dest, mode, routeLen, remaining, banner, arrowTarget:{x,z}, arrived, fallback}` |
| `__gk.ctl` | `{latched, B, aRef, running, target}` |
| `__gk.hudRects()` | rects of every visible control, plus the stick zone and the frame |

---

## 11. Measurable acceptance targets

**General rules**
- Run every script with `GK_PRIO=1` and `GK_DIR=<game dir>`, via `tools/harness.js` `launch({touch:true, width, height})`.
- Both **844×390** and **390×844** unless a target says otherwise. Layout targets also run at 740×360 and 360×740.
- Input is **real touch**: `page.touchscreen.tap`, or CDP `Input.dispatchTouchEvent` for drags and multi-touch. Never `evaluate(closeMenu)` or anything like it.
- Feel and camera metrics use deterministic stepping (`__gk.DBG.manual = true` + `__gk.step(dt)`) at a fixed 1/60 s and with the seeded random frame sequence from the QA scripts (1/60–1/20 s).
- "Closed in one action" means: after the action's events are dispatched, `__gk.ui.top() === null`, `running === true` (or the title is visible for title overlays), `window.__gk` is present, and `location.href` is unchanged.
- Evidence goes under `work/<implementer>/accept/`: one JSON per section (`A.json`, `B.json`, `C.json`, `D.json`, `G1.json`) holding every target's raw numbers, plus the screenshots named in the tables.

### A. Getting out (G3, G2)

| # | check | pass |
|---|---|---|
| **A1** | Exit matrix. Each overlay in §3.2 (map, pause, title Settings, title Credits, shop sheet, mission brief, mission-failed card, dialogue, weapon wheel) × each exit (✕ tap; outside tap at 2 points: landscape (60, 250) and (800, 250), portrait (195, 60) and (195, 800); radar tap; `page.goBack()`; Esc; the opener key), 3 repetitions, both orientations | 100 % closed in one action. A dialogue closed this way leaves no mission stuck (see G1-3). Evidence `A1.json` |
| **A2** | ✕ geometry: a 7×7 `elementFromPoint` grid over the 52×52 ✕ in every overlay | 49/49 hit the ✕. Its rect is identical (±2 px) across all overlays in one orientation and equal to the ☰ rect. Evidence `A2.json` |
| **A3** | Outside regions: a 10×10 grid over each outside strip (§3.1), excluding the ✕ hit area and the radar | 100 % of points close the overlay with one tap. Strip sizes at least: landscape left 130 / right 76 px; portrait top 125 / bottom 84 px |
| **A4** | Clean resume: 50 outside taps whose points lie over JUMP, PUNCH, CAR, USE or the stick zone | 0 jumps, 0 punches, 0 car entries, 0 USE actions; player displacement 0.00 m; camera yaw change ≤ 0.5°; 0 reopenings within 300 ms |
| **A5** | No accidental opening: 100 drags of ≥ 12 px starting on the radar; 100 starting on ☰; 100 starting on USE (while it shows "Enter …"); 100 stick touches landing anywhere in the stick zone, including its top 10 px; 30 walks through each mission beam | 0 overlays opened, 0 shop entries; each drag rotates the camera; each stick touch engages the stick (`JOY.id` set); 0 pauses from beams |
| **A6** | 50 single taps on the radar; 50 on ☰ | 50/50 open the map; 50/50 open the pause **home** (not the map) |
| **A7** | Back sequence: map → Back; pause → Back; shop sheet → Back; dialogue → Back; with nothing open → Back (expect pause and toast) → tap RESUME → Back → Back within 2.5 s | Each Back closes exactly the top overlay. Never `about:blank` while a tap happened between Backs. Only the final double Back leaves, and `gk2_save` is present afterwards |
| **A8** | Title: SETTINGS → ✕; CREDITS → ✕; SETTINGS → outside tap; SETTINGS → Back; by touch, 5 times each | 20/20 back on the title with PLAY tappable (`elementFromPoint` at PLAY's centre = PLAY). Screenshot `A8_title_settings_{L,P}.png` shows no title text through the scrim |
| **A9** | Listener audit (CDP `DOMDebugger.getEventListeners`) on every id in `__gk.ui.closers()` | 100 % have a listener |
| **A10** | Soak: 10 min random touch (taps, drags, Backs, outside taps) on 844×390, invariant checked every 0.5 s: if not running and not on the title, a hit-testable ✕ is at the ✕ spot | 0 violations; at the end, one ✕ tap returns to play |

### B. Map and navigation (G3, G2)

| # | check | pass |
|---|---|---|
| **B1** | 30 single taps at random map points | `__gk.nav.dest` unchanged 30/30; a card is visible on the next rendered frame 30/30 |
| **B2** | Tap a place, then GO › | Map closed in one action; `__gk.nav.dest` set; within 1.0 s of game time the banner text starts with Turn / Keep / Continue / Cross / Straight / Head / Arrive |
| **B3** | Search, first result: isa, school, gyro, souvlaki, mythos, Μύθος, starbucks, kfc, paul, sephora, ab, supermarket, station, train, metro, mall, basketball, pharmacy, farmakeio, kassaveti, platanos, alsos, church, cinema | 24/24 have the expected place first (a pharmacy for pharmacy/farmakeio; Chloe or Bomboniera for cinema) |
| **B4** | Search: coffee, cafe, bank, atm, bakery, burger | 6/6 have a place of the right category first |
| **B5** | Pick a result, for 10 destinations | The player, the destination and the whole route polyline lie inside the frame minus UI rects with ≥ 24 px padding, 10/10 |
| **B6** | Labels at 1.4, 2.4 and 4 px/m, at spawn and at Platanos, both orientations (12 renders) | 0 overlapping label boxes; 0 labels intersecting UI rects; 0 labels under 12 px; every mission badge labelled. Screenshots `B6_*.png` |
| **B7** | Routing: 400 random walking pairs plus 35 named pairs (`work/qa_mapctl/node/route_check.js` extended) | ≥ 398/400 and 35/35 routed; 0 drawn segments crossing a 'b' segment |
| **B8** | Pointer: walk from the junction to Starbucks, station, ISA gate and KFC; drive Levidou → station; sample 1 Hz | Pointer bearing within 20° of the bearing to the route point 15–45 m ahead in ≥ 90 % of samples on foot and in a car |
| **B9** | Turn banner on the same 4 walks and 1 drive | Every turn > 35° announced ≥ 30 m ahead on foot and ≥ 60 m by car. The banner rect never intersects the radar, objective, buttons or USE (`hudRects`) |
| **B10** | Arrival: walk with the GPS autopilot (steer the stick toward `__gk.nav.arrowTarget`) to Starbucks, Mythos Plus, KFC, PAUL, AB, the station, the ISA gate, Platanos, Sephora and the nearest pharmacy | `arrived` fires at ≤ 3.0 m from the USE point with the USE label naming the destination, 10/10; never more than 3.0 m out; never stuck > 3 s |
| **B11** | Inside any 5 shops with a route active | No route line, pointer or distance; banner "Leave <shop> to continue". After exit, `remaining` ≤ route length + 50 m |
| **B12** | Reroute: leave the route by 15 m for 2 s on foot | New route within 1.5 s of game time after the 1.0 s threshold |
| **B13** | Screenshots: map open (landscape/portrait), card with dashed preview, turn banner on foot and in a car | `B13_*.png`: dimmed game visible in the outside strips (not black), gold ✕ at the ☰ spot, radar shows CLOSE, nothing cut off |

### C. Controls (D2)

| # | check | pass |
|---|---|---|
| **C1** | 7×7 circle-masked `elementFromPoint` audit on every visible control, on foot / armed / in a car / indoors, at 844×390, 390×844, 740×360, 360×740 | 100 % of samples hit their own control; gaps ≥ 12 px (≥ 8 px for USE–FIRE and inside the car pad); no control rect intersects the stick zone; primary controls ≥ 56 px, others ≥ 48 px. Evidence `C1.json` and `C1_{orientation}_{mode}.png` |
| **C2** | `#skip` hit-test outside cinematics | `elementFromPoint` never returns `#skip`; JUMP and BRAKE 100 % reachable |
| **C3** | Stick table: hold the thumb (CDP touch) at 8, 16, 24, 32, 36, 40, 48 and 60 px for 2 s each, rising and then falling | Settled speed within ±0.05 m/s of the §6.2 table; 40–60 px = 4.40 ± 0.02 |
| **C4** | Tremor: ±4 px random thumb noise at 20 px and at 45 px, 5 s each | 0 gait switches; speed range ≤ 0.25 m/s at 20 px, exactly 4.40 at 45 px |
| **C5** | Straight running: stick held at 10°, 30°, 60°, 90° and 135° for 6 s, camera untouched, fixed 1/60 and the random dt sequence | Heading change after 0.6 s ≤ 3°; straightness (net/path) ≥ 0.98. Today: 56°/169°/22°/147°/56° |
| **C6** | Same as C5 with ±4° tremor plus ±8° slow wander | Straightness ≥ 0.98 (model: 0.996–0.998) |
| **C7** | Corner, realistic: up 2 s, sweep to 90° in 0.25 s, hold 3 s, sweep back to up in 0.25 s, hold 3 s, with ±4° tremor | Camera within 15° of behind ≤ 2.0 s after the first sweep; final heading within ±8° of the hold heading; largest heading excursion during the return ≤ 35° (model: 1.6° / 34°) |
| **C8** | Two thumbs: run forward and drag the camera 60° in 0.3 s | Heading within 10° of +60° 0.5 s after the drag |
| **C9** | Feel unchanged at 20, 30 and 60 Hz | 90 % of run speed ≤ 0.45 s; stop ≤ 0.5 s and ≤ 0.6 m; 90° face ≤ 0.2 s; 180° pivot ≤ 0.35 s with ≤ 0.1 m drift |
| **C10** | Look: drag 100 px horizontally in 0.2 s, then lift; and a 200 px flick in 120 ms | 100 px = 31.8° ± 2° (both orientations); yaw change after lift ≤ 0.5° in both cases |
| **C11** | Auto-follow: after a drag, run straight | 0° auto-rotation during the first 1.0 s; running toward the camera (stick down) for 3 s gives ≤ 10° of camera rotation |
| **C12** | Camera smoothness: 10 s run Levidou → Kassaveti with the random dt sequence vs. fixed 1/60 | Player screen jitter ≤ 0.15 px RMS; camera jerk p95 ≤ 3× the fixed-60 Hz value. Today: 25× |
| **C13** | Portrait framing | Horizontal FOV ≥ 35°; player hip height on screen 52–60 % of the height (screenshot `C13_P.png`) |
| **C14** | Keyboard: hold W+D for 4 s; hold D for 4 s | Straightness ≥ 0.98 in both. Today: path 15.8 m, net 1.7 m |
| **C15** (P2) | Camera collision at 30 spots (10 building walls, 10 garden walls/fences, 5 trunks with the player standing, 5 interiors), orbit 360° at each | Camera never inside a building polygon nor within 0.15 m of a b/w/f segment; player visible (not hidden, centre ray unblocked) in ≥ 95 % of frames |

### D. Transitions

| # | check | pass |
|---|---|---|
| **D1** | Car enter, fixed 1/60, from 1 m and from 3.6 m | While the dip is < 0.95: ≤ 6° of camera yaw and ≤ 0.35 m of camera movement per frame. Swap frame at dip ≥ 0.97. Tap → driving control ≤ 0.7 s from 1 m, ≤ 1.4 s from 3.6 m. Today: 90° / 6.66 m at a 0.62 dip |
| **D2** | Car exit at a standstill, 10 cars | Player placed collision-free 10/10; ≤ 0.8 m of camera movement per frame |
| **D3** | Shop enter, 10 shops | Player-controlled displacement after the USE tap = 0 (only the scripted 0.6 m walk-in); first visible frame has the camera inside the room behind the player; stick ignored until lift or 0.3 s |
| **D4** | Static check over **all interiors** (≈432) | Exit spot free and BFS-connected 100 %; "Leave …" is the USE label on 100 % of free cells within 1.0 m of the Leave spot; EXIT button present in 100 %. Today: Alda 0/1243 cells, Mythos 7/451 |
| **D5** | Walk-out, 20 tries in 10 shops (including Mythos, Alda, OPAP Play) | Leaves within 1.0 s of reaching the doormat, 20/20; 2 s of full stick after exit covers ≥ 6 m. Today: Mythos 1.44 m |
| **D6** | Mythos from the street: walk straight at the door from 10 m | "Enter Mythos Plus" shown before stopping, 3/3. Today blocked 3.1 m short |
| **D7** | Re-enter guard | No "Enter <same shop>" within 2.5 s or 1.5 m of leaving |
| **D8** | Screenshot strips: car enter (every 2nd frame at 30 Hz) and shop exit (first 10 frames) | `D8_*.png`: no frame shows a pop; after the shop exit, the camera is behind the player facing the street, with no railing or heater filling the view |

### G1. Missions keep working

| # | check | pass |
|---|---|---|
| **G1-1** | The missions script on main after every phase. It starts missions by USE at the beam; the script owner updates it from `#bGo` | Results ≥ today's QA baseline (school completes; fail → Retry works) |
| **G1-2** | Gyro Run with the GPS autopilot and real USE taps, **no via points** | Completes 3/3 with ≥ 20 s left on the 80 s timer |
| **G1-3** | Gyro Run's final Nikos dialogue closed by ✕, by Back and by Esc (one run each) | The mission still completes (close-as picks "Kali orexi!") 3/3 |
| **G1-4** | Walk through every mission beam | 0 game-pausing cards; USE reads "▶ START <TITLE>"; beams ≥ 3 m from every door's USE point |

### P. Independent playtesters

- At least 5 people who have not played this build, on their own phones, fresh save.
- At least 2 play in landscape and at least 2 in portrait.
- They get no instructions beyond the task.
- An observer records times and what the tester tried first.

| # | task | pass |
|---|---|---|
| **P1** | "Look at the map, then keep playing", 3 times | 100 % back without reloading; median ≤ 2 s; record the first exit tried |
| **P2** | "Find a pharmacy and walk there" | ≥ 80 % arrive within 2 minutes; nobody reports the route going through a building |
| **P3** | "Buy a gyro in Mythos and come back out" | 100 % get out; median ≤ 8 s from deciding to leave; nobody stuck > 5 s |
| **P4** | "Run round Platanos Square with one thumb, without touching the camera" | ≤ 1 unintended loop per tester; ≥ 4 of 5 agree "it goes where I push" |
| **P5** | "Get in the nearest car and drive to the station with the GPS" | ≥ 80 % arrive; nobody reports a camera jump on getting in |
| **P6** | Press the phone's Back button at random moments (Android), and swipe back (iOS) | Always still in the game, unless they pressed Back twice in a row from play |
| **P7** | Rate 1–5: "easy to close", "easy to find places", "control feels direct", "smooth transitions" | Median ≥ 4 on each; nobody ≤ 2 |

**Exit question:** "Was there a moment you didn't know how to get back to the game?" Target: 0 yes.

---

## 12. Not verified (be honest in reports)

- **Real phones.** Android gesture Back with Chrome's history intervention, and iOS swipe-back, are covered only by P6. The headless `page.goBack()` does not reproduce the intervention.
- **The frozen game frame under the scrim.** Browsers normally keep the last presented WebGL frame; this is unchecked on iOS. Fallback: §3.1.
- **Direction lock, auto-follow and camera sub-step numbers** come from offline models of `80_player.js`, mine (`work/judge_mapctl/latch_sim.py`) and Designer 1's (`work/designer1_mapctl/cam_sim.py`). They must be re-measured in the game (C5–C12).
- **Layout.** The cluster positions were rendered in the real game only by Designer 3's CSS mock (`work/designer3_mapctl/shots/mock_*`). The portrait USE at bottom 272 and the 360-px-wide checks are arithmetic, from this spec.
- **The car pad** in §2.2 depends on the driving track. If its own spec moves the pad, C1 still applies.
