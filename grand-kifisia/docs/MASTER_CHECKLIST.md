# MASTER CHECKLIST — every owner complaint since day one (2026-11-20 … 2026-12-04)

The owner: "don't you dare come back to me until every single thing is 100%, the best there is" (OWNER_BRIEF item 19).
Each line = the owner's complaint (source item in OWNER_BRIEF) → the ACCEPTANCE TEST that proves it is fixed → owning bot(s).
The commander scores every line 0–10 each round in docs/CHECKLIST_STATUS.md with evidence (screenshot path, JSON, measurement).
A line passes only at ≥ 9/10 with evidence. Bots: before you finish, re-read your lines here and make sure they pass.

## A. Map, streets, places — 1:1 (items 2, 9, 10, 11, 15, 18)
- A1 "Every street exactly where it is; go over them a hundred times." TEST: tools/streets verify script renders a top-down
  game-vs-OSM overlay for EVERY named street of the play area; centreline deviation ≤ 0.5 m, carriageway width within 0.5 m of
  OSM/measured width, correct lanes, one-way arrows, kerbs, sidewalks (width), crossings, medians, roundabouts, bends and junction
  shapes. docs/STREETS_VERIFY.md has ≥ 100 logged verification passes (street × check) with the numbers and the overlay image path.
  Owner: streets (+ research-streets).
- A2 1:1 scale everywhere (1 unit = 1 m) and the real ground surface (slopes, steps, height differences). TEST: scale audit table
  (door 2.1 m, floor 3 m, car 4.5 m, person 1.75 m, street widths) and terrain-vs-DEM error ≤ 0.5 m in the centre. Owner: streets, data.
- A3 "Every shop and restaurant exactly where it is — I made a mess of where each shop is." TEST: docs/research/PLACEMENT_AUDIT.md
  per-shop verification table complete for the core streets; 0 shops on the wrong building without a written reason; Travel Plan,
  Fondazione, Kessaris restored; every MAP.pois bay drawn (0 missing, incl. the 23 on landmark buildings); every real business has a sign.
  Owner: data, research-census, every lm-* bot for its buildings.
- A4 "Every bench, every thing exactly where it is." TEST: every OSM street-furniture node (bench, kiosk, bus stop, bin, bollard,
  lamp, fountain, tree, bike rack, phone box, post box) in the play area is placed within 1 m. Owner: streets.
- A5 "The barber shop exactly as on the map." TEST: every hairdresser/barber in shops.json is on its verified address. Owner: data.
- A6 Homeless man next to Sephora, sympathetic (give coin / buy food). TEST: present at Sephora (MAP.special.sephora), dialogue works,
  can never be targeted. Owner: chars/game.

## B. Architecture — every building like reality (items 11, 12, 14, 17, 18)
- B1 Every serious building in central Kifisia is a hand-made 3D model that is a "copy-paste" of the real one: one bot per building
  (lm-*). TEST per landmark: docs/research/img/lm/<id>/match_<n>.jpg side-by-side ref|game from the same viewpoint for every reference
  photo; the commander would recognise the building instantly; every facade element (openings, rhythm, balconies, cornices, roof,
  materials, colours, shopfronts with real names) present. Landmarks: junction (Mythos/AB/PAUL), kassaveti, starbucks, ralphlauren
  (+ the passage between them), kfc (Mela arcade), isa, park (Alsos + Kefalari grove + Platanos square), station, platanos (buildings
  round Platanos square incl. National Bank), church (Agios Dimitrios), drosinis (museum/library), agora (Kolokotroni arcade),
  kolokotroni (street block), levidou (street block), kyriazi (street block incl. Sephora), cinemas (Chloe + Bomboniera),
  goulandris (museum), kefalari (square + hotels).
- B2 Every other building varied by its real look (buildings_spec.json style classes); central area highest detail. Owner: buildings.

## C. Realism — "like a video", "as if I am really walking in the street" (items 3, 10, 15, 16, 17, 18)
- C1 TEST: at 6 fixed viewpoints (junction, Kassaveti, Starbucks courtyard, Platanos, station, Alsos) a screenshot is hard to tell from a
  photo at phone size: PBR materials with normal/roughness detail, correct sun + sky + soft shadows, ambient occlusion, bloom, tone
  mapping + colour grade, AA, wind in trees, wet/dirt/wear detail, glass reflections, depth haze; no flat colours, no stretched textures,
  no z-fighting, no floating objects. Phone preset ≥ 30 fps, desktop ≥ 60 fps. Owner: mats (+ every bot for its own part).

## D. Animation and control (items 3, 4, 10, 11, 15, 17, 18)
- D1 "Animations 100%." TEST: motion-captured locomotion with blending (idle→walk→jog→run), start/stop/turn-in-place, foot planting
  (no sliding), head look-at, idle variations, NPC variety; enter/exit car and shop with animation + smooth fade. A recorded 10 s clip
  (frame strip) shows no pops or sliding. Owner: chars (+ game for transitions).
- D2 "Comfortable control of the player." TEST: touch joystick + camera drag + buttons on a 390×844 phone viewport feel direct and
  smooth (acceleration curves, no jitter, camera collision), keyboard/mouse too. Owner: game.

## E. Driving (items 7, 15, 17, 18)
- E1 "Driving is still stiff and hard" → simple, smooth, comfortable. TEST: a scripted drive along Kifisias Ave and through the centre
  with only "accelerate + steer" never gets stuck on kerbs/walls, auto-centres, speed-sensitive steering, soft collisions, smooth chase
  camera with look-ahead; any phone user can drive the loop junction→Platanos→station without crashing. Owner: cars.
- E2 "The cars block the road." TEST: in a 5-minute traffic soak no road is blocked > 5 s: traffic keeps lanes, never stops in the
  middle, gives way, goes round or despawns when stuck, never spawns on the player's path or in junctions; the player is never boxed in.
  Owner: cars.
- E3 Ferrari and crazy exotic cars to drive. TEST: at least 4 drivable exotic cars, realistic models (no logos). Owner: cars.

## F. Shops and interiors (items 5, 10, 15, 17, 18)
- F1 "The Starbucks inside looks terrible." TEST: Starbucks (Kassaveti 19) interior rebuilt like a real modern specialty coffee shop of
  that building (period house: plaster, half-timber, wood floor, counter with pastry case, menu boards, espresso machines, warm lighting,
  furniture, people); side-by-side with references. Owner: interiors.
- F2 Mythos interior from docs/research/img/shops/mythos_01..10. Owner: interiors.
- F3 Every shop can be entered, ordering at the counter. TEST: every drawn shop bay has an enterable interior of its kind, order menu works.
  Owner: interiors.

## G. Gameplay, UI (items 1, 3, 5, 6, 10, 12, 16, 18)
- G1 Missions real and good, pay money: gyro at Mythos, ISA basketball, train (board at the station), + more. TEST: each completes end-to-end
  in a scripted run. Owner: game.
- G2 GTA-style (style only) intro, menu, map — more realistic. Owner: game.
- G3 "Close the map comfortably, and navigate." TEST: map closes with a big ✕, tap outside, back/Esc/M; tap-to-set waypoint, search a
  shop/place by name → GPS route line along real streets on the map and minimap + on-screen direction arrow + distance; clears on arrival.
  Owner: game.
- G4 "Guns, accessible." TEST: within 30 s of starting the player can draw a realistic-looking gun with one obvious on-screen button
  (and keys); weapon wheel; aim assist on touch; ammo/reload; rule of item 16 enforced. Owner: weapons.
- G5 ISA IB Student NPCs with a floating label, talk only about how hard IB is (3: ISA gate, Starbucks with laptop, station). Owner: chars.
- G6 ~49 random NPCs that all look different; friend characters (CAST) easy to add. Owner: chars.
- G7 Everything in English; smooth on phones; loads reliably. Owner: game, mats.
