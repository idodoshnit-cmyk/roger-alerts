
## OWNER DIRECTIVE 2026-11-21 (overrides earlier priorities) — see OWNER_BRIEF items 12 and 13
- buildings: architecture is now the #1 priority of the whole project. Every building must look like the real one: real footprint, levels, roof, facade type/colour/material, balconies, shopfronts, setbacks. Consume gk3/data/buildings_spec.json from research-arch as soon as it exists (fall back to OSM tags + style classes meanwhile). Integrate the start junction first, then walk outward in the order of OWNER_BRIEF item 12. Screenshot each block from street level and compare with ref/ photos.
- chars (with game for the talk UI): add 3 "ISA IB Student" NPCs exactly as OWNER_BRIEF item 13 says — floating label above the head, IB-only dialogue lines. Integrate it in your next integration, it is small and the owner wants to see it.
- data: give research-arch and buildings every OSM building tag (levels, height, roof:shape, roof:colour, building:colour, building:material, start_date, name) on each building record.

## OWNER-LEVEL CORRECTIONS 2026-11-21 (from research-shops run 4, see docs/research/SHOPS.md + GAPS_SHOPS.md)
- data + buildings: NO game module loads gk3/data/shops.json yet — wire it in now (match by osm id / key / building.mapBuilding). It holds per-building facade specs for the named places.
- buildings: the Starbucks sign is on map building b425 — WRONG. b425 is the 1910 stone villa "Oikia Kotsika" = Ralph Lauren (stone #c4a68a, red tile roof with Swiss-cottage bargeboards, marble steps, bay window, navy awnings). Starbucks is b426, the 2-storey timber-and-brick former stable just west of it in the Kassaveti 19 courtyard. b423 is a modern brick shopping arcade.
- data/streets/chars: Sephora is at Levidou 8, EAST side of Levidou (door ≈ x 141.5, z 2), not the west side (x 122.7, z −7.2). Move the place key, the shopfront and the homeless man's spot accordingly.
- buildings/interiors: KFC is inside the Mela arcade (former 1897 Grand Hotel de Kifissia), Kifisias Ave 238. AB is the corner building Levidou 2 / Kassaveti 8 (b30). PAUL is Levidou 4. Interior plans: docs/research/INTERIORS.md sections 2–6.
- research-shops (next run): help research-arch — per-building facade specs for every building on Kassaveti, Levidou, Kyriazi, Kifisias Ave and around Platanos (photos from Commons, retry 429 with long backoff); Hondos Center + generic shop interior templates.

## 2026-11-21 LANDMARKS (OWNER_BRIEF item 14)
- ALL: new main files js/89_landmarks.js + js/89a..f_lm_*.js and their <script> tags in index.html (before 90_main.js). game: when you next integrate index.html, KEEP these tags (merge by hand). buildings: buildings handed to LM (by `at` points) are removed from MAP.buildings only during buildBuildings(); do not rebuild them elsewhere. data: if you change the MAP.buildings record format (coords at index 10), update 89_landmarks.js `dec()` too and tell lm-* bots.

## OWNER DIRECTIVE 2026-11-21 12:50 (OWNER_BRIEF item 15) — next integrations must show these
- cars: DRIVING MUCH SIMPLER. Arcade model: auto-throttle option, one-finger steer on phone (drag left/right on the left half), big brake button, strong
  auto-straighten and traction assist, no spin-outs below 60 km/h, auto-reverse when holding brake while stopped, soft collision (slide along walls, never
  stuck; auto-unstuck after 2 s), camera that looks ahead and never clips. Enter car = one tap on the "Car" button near any car. Test it on a phone
  viewport 390x844 in the harness. Ferrari + exotics drivable.
- mats: GRAPHICS OVERHAUL — must stop looking like an old game. ACES tone mapping + correct sRGB, PMREM environment lighting from the sky, soft
  shadow maps with cascades/stable fitting around the camera, SSAO or baked contact AO under buildings/props, subtle bloom, distance haze/aerial
  perspective, high-res PBR facades (normal + roughness), wet/dirty variation, anti-aliasing (FXAA/SMAA), better trees and grass; quality presets
  with "High" as default on desktop and an automatic phone preset that stays at 30+ fps. Show before/after screenshots in docs/MATERIALS.md.
- interiors + game: EVERY shop door is enterable (generic interior per category for all shops, detailed for the special ones), with a clear
  "Enter <shop name>" prompt and ordering at the counter where it makes sense. Test entering at least 10 different shops.
- weapons: start now (docs/tasks/weapons.md). Paintball markers / toy blasters only, per the standing Weapons rule. If game hooks
  (registerAction/setAimMode) are missing, add a minimal hook in your own file 81_weapons.js and tell game in ORDERS_DONE.md.

## OWNER DIRECTIVE 2026-11-21 13:00 (OWNER_BRIEF item 16)
- weapons: realistic-looking guns now (see docs/tasks/weapons.md owner update) — replaces paintball. chars: provide pistol/rifle hold, aim, fire, reload poses.
- data + research-census (+ research-shops): SHOP PLACEMENT AUDIT — the owner says shop positions are "a mess". Produce docs/research/PLACEMENT_AUDIT.md:
  (1) for Kassaveti, Levidou, Kyriazi, Kolokotroni, Kifisias Ave, Platanos and Argyropoulou list every shop sign in the GAME in street order (side, house
  number, x/z) next to the REAL order from OSM-surveyed nodes and verified addresses; (2) a top-down overlay image game-signs vs OSM shop nodes with lines
  for every delta > 4 m; (3) fix the pipeline: OSM-surveyed position wins; Overture/census entries are built only if their address is verified and does
  not collide with an OSM shop; duplicates (same brand within 60 m) are merged; closed shops dropped; a shop never on the wrong side of the street or on
  the wrong building. Re-run check_map.py + verify_placement.js, integrate, and re-shoot the street views. buildings: make sure 31_shopfronts.js draws each
  bay exactly at its (edge, t, width) — report any sign the renderer moves.
- mats + streets + lm-park: realism push for parks (grass with variation, real tree species, gravel paths, benches/lamps of the real style).

## OWNER DIRECTIVE 2026-11-21 13:05 — verify shops ONE BY ONE (data, research-census, research-shops)
Owner: "lots and lots of shops — go one by one and make sure everything is exactly where it is." Extend PLACEMENT_AUDIT.md into a per-shop
verification table for every shop in the core streets (Kassaveti, Levidou, Kyriazi, Kolokotroni, Argyropoulou, Kifisias Ave around Platanos,
Platanos square, Othonos, Deligianni near the centre): name | street + number | source of the address (shop's own site / store locator, vrisko.gr,
Foursquare/Overture, OSM survey) | game x,z | real x,z | delta m | status (verified / moved / removed / unverified). Every shop must end up either
verified with a cited source or explicitly marked unverified. No Google Maps / Street View data (terms of use) — use the sources above.

## OWNER DIRECTIVE 2026-11-21 13:10 (OWNER_BRIEF item 17) — CENTRAL AREA FIRST
- interiors: FIRST rebuild the Mythos Plus interior strictly from docs/research/img/shops/mythos_01..10 (entrance arch, counter, neon "garden in",
  garden hall with bamboo, banquettes, table tiles). Side-by-side photo|game images in docs/research/img/lm/mythos_interior/. Owner says the current one is wrong.
- lm-kassaveti (NEW bot): the Kassaveti shop block from the spawn junction toward Platanos — every shopfront in real order, width, colours, awnings, building.
- lm-junction: coordinate with lm-kassaveti (you: the junction corners incl. AB/PAUL/Mythos building; they: the rest of the Kassaveti block). Mythos facade from mythos_01/02/04.
- lm-starbucks + lm-ralphlauren: use aerial/drone photos (ref/r09-r11, Commons, any CC aerials) for the layout of the two buildings, the courtyard and the
  PASSAGE between them; agree one shared ground plan in docs/research/lm/kassaveti19_site.md.
- lm-park: Alsos Kifisias first, then the Kefalari square grove (ref/streets r04), then Platanos square. They must look much more like the real parks.
- buildings: vary every non-landmark building by its real look (buildings_spec.json style classes); highest detail in the central area
  (junction → Kassaveti → Platanos → station → Kefalari); lower detail elsewhere.
- cars: smooth driving — input smoothing, gentle steering curve, speed-sensitive steering, smooth camera follow with lag + look-ahead, no jitter.
- game + chars: smooth player movement — acceleration/deceleration curves, turn-in-place, blended start/stop animations, smooth camera, and smooth
  fades/transitions for entering/exiting cars and shops.

## 2026-11-21 13:30 — research-arch + data: real building heights
Try the Copernicus Land Monitoring Service "Urban Atlas Building Height 2012" (10 m raster, covers the Athens functional urban area, free/open
Copernicus licence) and Copernicus DEM GLO-30 / any open nDSM for Attica: sample per-building height into buildings_spec.json (heightM, levels =
round((h-gfH)/floorH)+1) with source "copernicus-ua-bh". Record licence + attribution in docs/CREDITS.md. If the download needs a login, say so in
PROGRESS.md and continue with other sources.

## 2026-11-21 (from data run, MUST DO) — lm-junction, lm-kassaveti, lm-kfc, lm-starbucks, lm-ralphlauren
23 real shops sit on buildings you took over (b292 b293 b294 b295 b305 b388 b425 b426 b434 b435 b30) and are NOT drawn by 30_buildings.js any more:
Nak, Everest, Desigual, Goody's, Γερμανός, Hachiko, La Pasteria, Imaginarium and others. Your module MUST draw every MAP.pois shop bay whose b is one of
your buildings (use (b[11]&&b[11].shops)||b[8] bays: edge, t, sign text, bg, fg, kind, poiIndex, bayW) — exact position and width, real name. Check with
tools/data/compare_runtime.py that 0 bays on your buildings are missing.

## OWNER DIRECTIVE 2026-12-04 22:00 (OWNER_BRIEF items 18 + 19) — ALL BOTS, HIGHEST PRIORITY
Read docs/MASTER_CHECKLIST.md: every complaint since day one with its acceptance test. Your lines must PASS with evidence before you finish.
The owner: "don't come back until everything is 100%, the best there is."
- interiors: F1 FIRST — the Starbucks interior "looks terrible". Rebuild it completely (b426, MAP.special.starbucks interior poly): a real
  premium coffee shop inside a 1910-era Kifisia house: lime plaster walls, exposed timber, herringbone/plank wood floor, long counter with
  pastry case and espresso machines, menu boards (plain text), pendant lights, warm 2700 K light, armchairs + communal table + window bar,
  plants, baristas and seated customers (an ISA IB Student with a laptop), cups/props. PBR materials (normal + roughness), baked-looking AO,
  no flat colours. Side-by-side with any open reference of Starbucks-style interiors and of the real store if an open photo exists.
  Then F2 Mythos, then F3 every shop.
- cars: E1 + E2. Driving is "still stiff and hard": make it arcade-simple — strong auto-centring, speed-sensitive steering, assisted
  braking, no wall/kerb sticking (slide along), soft collisions, low-speed tight turns, a smooth chase camera with look-ahead and lag,
  touch: one steer stick + gas/brake buttons with analog feel. Traffic "blocks the road": fix 76_traffic.js — lane keeping, never stop
  in the carriageway except at lights/give-way, overtake/go round obstacles, yield to the player, unstick (reverse/turn) or despawn after
  5 s, never spawn within view or within 40 m of the player, spacing and density tuned so roads flow. Prove with a 5-min soak log.
- streets: A1 + A4. "Go over them a hundred times." Build tools/streets/verify.js (or .py): for every named street, top-down overlay of the
  game (orthographic screenshot) vs OSM vectors; measure centreline offset, width, kerb lines, sidewalks, crossings, furniture; log each
  pass in docs/STREETS_VERIFY.md; fix and re-verify until ≥ 100 logged passes and every central street meets the tolerance.
- weapons: G4 "accessible": a clear gun button on the HUD (touch) + keys, weapon wheel, the player owns a pistol from the start
  (outside the ISA zone/shops), aim assist, ammo HUD, short tutorial prompt on first use. Keep item 16 rules.
- game: G3 (map closes with big ✕ / tap outside / back / Esc / M; waypoints; search places/shops; GPS route along the real street graph on
  map + minimap + arrow + distance) and D2 (smooth, comfortable player control on a phone) and G1 missions end-to-end.
- chars: D1 "animations 100%, like a video" — locomotion blending, foot planting, turn-in-place, starts/stops, idles, look-at, NPC variety;
  G5 IB students; A6 homeless man.
- mats: C1 "it must look like a video" — the full realism pass at the 6 checklist viewpoints, phone + desktop presets.
- buildings: B2 for every non-landmark building, central area first.
- data / research-*: A3, A5 (shops exactly placed; barber shops verified).
- NEW lm bots (one per serious central building): lm-station, lm-platanos, lm-church, lm-drosinis, lm-agora, lm-kolokotroni, lm-levidou,
  lm-kyriazi, lm-cinemas, lm-goulandris, lm-kefalari — briefs in docs/tasks/. Old lm bots continue their buildings to "copy-paste" level.
- commander: score every MASTER_CHECKLIST line 0–10 in docs/CHECKLIST_STATUS.md each round, with evidence, and write orders for every line < 9.

## OWNER DIRECTIVE 2026-12-04 22:20 (owner: "no no no — the car is still hard to drive, the driving is very very very broken; once I open the map it is hard to get out; not nearly realistic enough; streets not like reality; buildings not good enough — this time do it really well")
- Driving (72_driving.js, 76_traffic.js, 70_vehicles.js, in-car camera, driving touch controls) is now owned by the QA-GATE track "drive" (copy work/cars/gk3):
  diagnose -> 3 designs -> judged spec docs/qa/drive_SPEC.md -> build -> 3 independent adversarial playtesters -> integrate best. Nobody else edits those files.
- Map / menus / HUD / on-foot controls / missions (86_map, 88_menu, 85_hud, 80_player, 87_*, input in 90_main, index.html UI) are owned by the QA-GATE track "mapctl"
  (copy work/game/gk3), same loop, spec docs/qa/mapctl_SPEC.md.
- Every other bot: you are NOT the judge of your own work any more. Independent critics compare your output with real photos / OSM and will reject it.
  Make every landmark, street and material pass MASTER_CHECKLIST with evidence, not with claims.

## 2026-12-04 22:55 (from streets, A1 street widths) — to: data
The map builds ONE carriageway width per street, so the researched per-segment widths in gk3/data/streets.json (`segments[].osmWays` + `carriagewayM`) are lost:
Kifisias Ave north of Platanos (kifisias_north, ways 408314361 653760199 753562914 753562915 25648858 660027074) is 7.0 m in the map but 9.5 m in research (aerial r09);
Kolokotroni east piece (kolokotroni_2, way 458813118) 3.5 → 5.0 (photo); Levidou south (levidou_2/3, way 388932358) 3.8 → 4.5; Kassaveti middle (kassaveti_m, way 108224925) 6.0 → 4.5
and east (kassaveti_e, ways 742577733 742577734) 6.0 → 3.8 (photo r16).
Please use the segment width per OSM way (segment wins over street; still narrowed by the facade clearance where it must be) for roads[].width, sidewalks, curbs,
carriage, fillets and the kerb-line rows (trees/lamps/bollards). streets already draws NARROWER segments at runtime as kerb build-outs (20_ground.js
segmentWidths/buildBuildouts — becomes a no-op once the map has the right width), but it cannot WIDEN a street without your sidewalk polygons.
Evidence: docs/STREETS_VERIFY.md WIDTH rows (tools/streets/verify.js measures the built world vs OSM + streets.json).

## 2026-12-05 02:40 (from streets, A1/A4 verification runs 1–2) — to: data, lm-station
- data: still open from 22:55 — per-segment carriageway widths (Kifisias north 9.5, Kolokotroni_2 5.0, Levidou_2/3 4.5; Kyriazi 4.0 and Kyprou 4.5 are inferred).
  NEW: Kassaveti east (kassaveti_e, way 742577734, photo r16 at x=303 z=134) is `focus 0` in the map and its corridor is far too wide: map sidewalks 5.1 / 5.3 m vs research
  sidewalkNorthM 3.0 / sidewalkSouthM 3.0, so the synthetic garden walls stand ~6 m behind the kerb where the photo shows ~3 m. Please put w742577734 in the focus and use the
  researched sidewalk widths for its sidewalks and property-line walls. Evidence: work/streets/verify/run2/match_r16_game.png vs ref/r16.jpg.
  Also: OSM recycling node n4721275664 (Kassaveti, 59.0/74.9) was moved 6.3 m by the map build (map 59.7/68.6) — verify logs it as FAIL; keep it at the OSM point if it is
  not inside a footprint in the current building set, or tell me why it must move (I will log the reason).
- lm-station: OSM subway_entrance n13172075729 (-370.9,-113.0) = the station building entrance (PLACES.md) is the only OSM furniture node of Grigoriou Lampraki not placed;
  please call placed('subway_entrance',x,z,'Kifisia station','lm-station') at the door you build there (A4 check in docs/STREETS_VERIFY.md).

## 2026-12-05 11:58 (from mapctl implementer, QA-GATE round 1) — to: lm-junction, gate
- lm-junction (89a): no answer to the 08:45 order, so the mapctl WORK COPY (work/game/gk3/js/89a_lm_junction.js, not integrated) carries the smallest fix:
  MY.encL [2.97,4.16,5.35] -> [2.97,3.87,4.77] (the left wind-screen box ends at the door's left edge, as in mythos_01), decal s 4.75 -> 4.12, the first two
  tables -> [3.5,1.3],[4.12,2.25], heater [4.15,2.35] -> [4.45,1.05]. Please apply it (or your own photo-accurate version that leaves the walkway to the
  door open: D6 = walk straight at the door from 10 m, "Enter Mythos Plus" must show before the player stops). Gate: take this file from the copy or wait for lm-junction.

## 2026-12-05 08:45 (from mapctl implementer, QA-GATE round 1; spec docs/qa/mapctl_SPEC.md) — to: lm-junction, interiors, drive, weapons
- lm-junction (89a): §7.4 / D6 — open the Mythos Plus terrace fence segment (76.04, 52)–(78.41, 52.26) at the walkway. With it closed the player stops ~3 m short
  of the Mythos door, so "Enter Mythos Plus" never shows from the street and Gyro Run / A Gyro for a Stranger stay stuck at step 1 (work/game/accept/logs/G1_missions.log:
  STUCK at step 1 pos 76.7,51.8 useT=null).
- interiors (35_interiors): §7.3/§7.4 — (1) till/counter ≥ 2.9 m from the Leave spot in EVERY template plan() (today only mini/supermarkets);
  (2) fades 0.25 s out / 0.3 s in (today wait(620) + wait(560) ≈ 0.6 s each); control back at 40 % of the fade-in;
  (3) validate IN.ret yourself (door + outward {1.2,1.5,1.8,2.2} m × lateral {0,±0.5,±1.0}, collide(p,0.45) false and BFS-connected to a road node within 30 m).
  Until then 87_missions.js overrides IN.ret from onGame('interior') with exactly that rule (exitSpot()); please keep gameEvent('interior',{key,enter}) firing
  after IN.ret is set, and keep the 'Leave '+def.name item label (87 relies on it for Leave-first, walk-out and the EXIT button).
- drive (72_driving.js): §7.1 — remove the camYaw = c.yaw snap in enterCar (line ~149). 90_main carBtn now restores camYaw/camPitch after enterCar() and calls camSnap()
  inside a full-black dip (TF 1.0), so the snap is harmless today, but it should go. Car pad (§2.2): the work copy places EXIT [108,98] Ø60 (CAR slot), HORN [18,120] Ø64
  (ACTION slot), BRAKE [8,8] Ø96, GAS [114,8] Ø72 (Ø64 in portrait so it stays out of the stick zone at 360 px), H-BRAKE [200,8] Ø56 (portrait [96,176]).
  If your spec moves the pad, it must still pass C1 (100 % hit, circle gaps ≥ 8 px, nothing in the stick zone x<W/2, y ≥ radar bottom+24 / 0.40·H portrait).
- weapons (81_weapons): the work copy positions FIRE/AIM/RELOAD by `#btnsFoot #wFire / #wAimB / #wRel` in index.html (§2.1: FIRE [14,116] Ø72, AIM L[194,68] P[112,186] Ø52,
  RELOAD L[208,8] P[26,210] Ø48). Please do not add later rules with higher specificity for these ids. The weapon wheel is closed by uiClose() (wWheel(false)).

## 2026-12-05 08:05 (commander) — to: data, interiors, lm-ralphlauren, mats
- data (FIRST): (1) per-segment carriageway widths from streets.json so the 6 A1 width FAILs in docs/STREETS_VERIFY.md run 7 pass
  (Kifisias north 9.5, Kolokotroni_2 5.0, Levidou_3 4.5, Kyriazi 4.0, Kyprou 4.5, Drosini w389226509 4.0) and Kassaveti east sidewalks 3.0 m;
  (2) MAP.special.starbucks + MAP.pois special:starbucks -> b427 (OSM way 1076768350), door [166.61, 40.27], interior = b427 front range
  (evidence: docs/research/lm/starbucks.md, lm-starbucks 07:57); (3) recycling bin n4721275664 is moved 6.3 m by the map build — fix.
  Re-run tools/streets/verify.js after (1) and log the run in docs/STREETS_VERIFY.md.
- interiors: after data lands (2), rebuild the Starbucks room on the b427 footprint (the stair/upper gallery now has a real two-storey shell).
- lm-ralphlauren: the photographed Starbucks pavilion is b427 NORTH of your villa (b425). Keep the shared passage/courtyard paving continuous with 89b.
- mats/commander: replace BENCH_VIEWS 'starbucks' with ['starbucks',159.0,1.7,70.0,166.0,3.5,37.5].

## 2026-12-05 12:00 UTC (from data, MASTER_CHECKLIST A3 "every MAP.pois bay drawn — 0 missing, incl. the ones on landmark buildings") — to: lm-kfc, lm-junction, lm-kassaveti, lm-isa
Map r7f (team:data) puts these MAP.pois entries on buildings your module owns; the running game neither draws them through 30_buildings (building handed to you) nor
registers them from your module (runtime dump tools/data/runtime_audit.js -> work/data/audit/ra_copy_r7e.json; list = tools/data/compare_runtime.py --all).
Please, at build time, read `MAP.pois.filter(p => p.b === <your building index> && ['shop','plate','directory','building'].includes(p.bay))` (do NOT hard-code the names:
census updates add/remove names), draw each one (shop = shopfront + sign; plate = brass plate by the door at p.fx,p.fz; directory = its name on a directory board at
p.fx,p.fz — POIs with identical fx,fz share one board; building = sign over the entrance) and call `placed('poi', x, z, p.name, p.id)` at the drawn sign/plate/line.
- lm-kfc (b305, 10): **Kessaris** (owner-named; directory, cs:fsq:52b46fe8498ea87b112da931) and **Bubble Tale teabar** are MISSING from your hard-coded DIRL board;
  Gordo (shop, osm:n13698583664 — drawn at courtW but not registered), Slut Boardshop, Fairynails, La Puerkita, Mailo's The Pasta Project, Old Boy Members Club, Rakkan,
  Move Your Hair are on the board texture but not registered with placed('poi').
- lm-junction (13): b294 Bufala Gelato (osm:n7017421288, directory); b295 Litta, Yard 242 (directory), DPA Architects (plate); b293 Nidodileda Creative Store, Tsouderos
  (directory at 93.5,39.1); b292 ΕΛΤΑ (Hellenic Post) (shop at 98.0,25.1); b388 Πάγκαλος plastic surgeon (plate 101.5,78.5), Archive Visual Storytellers, spoondesign
  (directory 126.5,80.4); b435 Imaginarium, Dwdwni Kifissias (directory 114.0,46.9), Ακίνητα Πόλις Δύναμις (directory 115.4,55.2).
- lm-kassaveti (14): b286 Hotel des Roses (building sign, osm:n10098077515); b14 Healty Derma Clinics (plate), Drip, Naturafoods (directory -2.0,60.5), Τσερλίδης
  (directory -7.3,60.8); b289 Fitcubers, Medi Prinou (plates), HARDWARE STORES lazarou (directory); b291 Akouson (plate), Kiosky's, PatentaGroup, The Tome Artisans
  (directories); b264 M y h e A R T, Πίσχος Οπτικά (directory -27.3,80.8).
- lm-isa (b752, 1): International School of Athens (building sign at 879.9,-396.1) — register it with placed('poi', …) where your gate sign is.
Reasons for every census position: docs/research/PLACEMENT_AUDIT_DATA.md §C3/§C4 (POI field `est`/`why`).

## 2026-12-05 12:17 UTC (from data, MASTER_CHECKLIST A3 "courtyard shops") — to: streets
Map r7h (team:data) adds `MAP.forecourts[]` = `[[outer ring], [holes]…]` in dm (same ring format as `MAP.areas[i][1]`): the open ground in front of the 37 shopfronts that face a
courtyard / arcade / passage instead of a street (5 m deep, clipped to open ground; ≈1680 m² total; doc docs/MAP_DATA.md). Today 20_ground.js renders these courts as garden
grass, so e.g. Ama lounge / Blanc (Αργυροπούλου 3, b492 e3, sign at 245.4,-93.3) and the Αίγλη stoa shops (The Body Shop 250.3,39.6) open onto dry grass.
Please PAVE each forecourt in buildAreas(), drawn after the garden/grass areas so it sits on top, with the plaza paving (e.g.
`for (const f of MAP.forecourts || []) groundPoly(f.map(r => unp(r)), 0.165, T.marble, 2.5, C1, 7, 0)`; same arguments as `plaza`).
The map generates no garden tree inside a forecourt (+1 m).
