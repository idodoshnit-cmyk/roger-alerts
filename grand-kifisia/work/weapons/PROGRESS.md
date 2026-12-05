# weapons PROGRESS

## Session 1 (start 2026-11-21 ~13:00)
- Read: OWNER_BRIEF, ARCHITECTURE, tasks/weapons.md, ORDERS (weapons: start now; add own hooks if missing), GAMEPLAY.md, CHARACTERS.md, INTERIORS.md.
- Findings: main has registerAction/XACT, setAimMode (CAMS.aim camera), aimRay, weaponsAllowed, hudWeapon, FRAME_HOOKS, onGame/gameEvent('buy' returns data -> can set d.eat=false).
  MISSING in main: xactBuild (no touch buttons are built for XACT), no XACT key dispatch, no reticle CSS. -> 81_weapons.js builds its own buttons/reticle/wheel/CSS.
  chars' aim/hold poses, marker props, handWorld, aimPitch, npcReact/npcTargets are in work/chars (unintegrated at 13:00) -> feature-detect, fallback.
- Decisions:
  * Shops: Imaginarium (toy store, Levidou 2, door ~114,55 — 30 m from spawn) sells water blaster / paint pistol / paint refills; "Fun Ocean Outdoors" (sporting goods, Kifisias 228, door ~-93,106) sells rifle + paintballs. Via INTERIORS[key].menu (ordering inside) with fallback INTER at the door. Tags 'w:*'.
  * Range + match: Alsos Kifisias western round clearing, centre ~(-336,-56) (computed free space from lm-park PARK_LAYOUT: work/weapons/free.py). 55 m from the station. Pop-up stall only.
  * Guard = 'guard' avatar, "Municipal Police", protected, fines €40.
- Next: write js/81_weapons.js v1 (core: wheel, aim, projectiles, splats, rules, NPC reactions) -> test -> integrate + index.html script tag.
- 13:20 v1 (paintball) written: work/weapons/81_paint_v1.js (backup). Test tests/t1.js queued (browser slots full).
- 13:22 NEW ORDER (OWNER_BRIEF 16, ORDERS 13:00, tasks/weapons.md owner update): realistic-looking pistol/SMG/rifle replace paintball; no blood; hit = knockdown → get up → flee; ISA zone, shop holster, protected flags stay; wanted level OK.
- 13:30 converted with work/weapons/guns_patch.py (+ guns_frag.js models, guns_frag2.js fx/hitscan) -> gk3/js/81_weapons.js now: Pistol/SMG/Rifle hitscan (tracers, flash, casings, bullet holes, dust, sparks, knockdown, panic, wanted stars + police fine), paint marker kept only as the Alsos Paintball match loaner; shop = Fun Ocean Outdoors (Kifisias 228) only; range uses own gun or loaner pistol.
- docs/WEAPONS.md v1 written (paintball wording) -> must be rewritten for guns.
- Next: t1 results -> fix -> integrate (integrate.sh weapons js/81_weapons.js + one-line script tag in MAIN index.html) -> ORDERS_DONE.

## Session 2 (resumed 17:48)
- Main unchanged since ~13:52; synced copy (syncwork weapons js/81_weapons.js docs). chars integrated npcReact/isProtected/setCarry/aim poses/handWorld/'down'+'getup' states in main.
- Added 81_weapons.js script tag to COPY index.html. Wrote tests/t2.js (t1 adapted to guns). Running t2 (log work/weapons/t2.log).
- 18:05 FOUND: file never loaded — global collisions `_wv` (70_vehicles), `_wp` (72_driving), `PAINT` (35_interiors). Renamed all `_w*` temporaries to `_W*`, PAINT->W_PAINT. Check: concat all scripts (work/weapons/all.js) + `node --check` = no lexical redeclarations.
- 18:00 guns v2: side-profile ExtrudeGeometry models (pistol frame w/ trigger-guard hole + finger grooves, slide, sights; SMG ring sight/curved mag/tropical handguard; rifle AR-style lower/upper/curved PMAG/collapsible stock/red dot, tan furniture). backup of box version: work/weapons/81_guns_v1_boxes.js. New: tests/gunview.js (standalone close-up render, same slot lock).
- Added npcReact(n,'aimed') when the reticle rests on a valid person.
- Running gunview + t2 in sequence (gv.log, t2.log).

## Session 3 (resumed 22:49)
- t2 never ran (process cut). gunview gv.png: shapes OK but materials wrong: vertex colours were used as linear (legacy colour mgmt) -> all guns light grey/cream; bump maps aliased into noise.
  FIX: wMerge converts vertex colours sRGB->linear; bump maps removed (metal r.42 m.7, polymer r.62).
- synced copy from main (syncwork weapons js/81_weapons.js), re-added script tag to copy index.html, concat node --check OK, no duplicate function names.
- running gunview (gv2.png) then t2 (t2.log) in background.

## Session 4 (resumed 2026-11-24 13:12)
- gv2 renders OK (dark metal/polymer, tan rifle furniture). Main untouched since 11-21 22:50; synced copy (89c, index.html), re-added script tag in copy, concat check OK.
- NOT YET INTEGRATED. Running t2 (t2.log). Plan: fix whatever t2 shows -> integrate.sh weapons js/81_weapons.js + script tag in MAIN index.html -> harness on main -> ORDERS_DONE.
- 14:20 browser queue ~10 deep (t2 timed out after 40 min; now looping via tests/retry.sh). Node load check (tests/nodeload.js): top-level + gun meshes + wInitMeshes OK.
  INTEGRATED v1 into MAIN: integrate.sh weapons js/81_weapons.js + script tag after 80_player.js in MAIN index.html (main+weapons concat node --check OK). Synced copy (32_facades etc).
- Next: t2 results -> fixes -> reintegrate; harness run on main; ORDERS_DONE entry.

## Session 5 (resumed 2026-12-04 22:00) — ORDER 12-04: G4 "guns accessible" (MASTER_CHECKLIST G4)
- main == my copy (v1 integrated 11-24, never seen in a browser). Synced copy (13 files).
- Implemented G4 in copy: starter pistol for everybody (wStarter; old saves too), GUN button #wDraw in #hud (touch: left of the Sprint button; kb: above key list; tap = draw/holster, hold = wheel),
  pulse until first draw, keys G (draw/holster) + X (wheel), ONB onboarding step 'gun' spliced into 85_hud ONB after move/look, tutorial card #wTut on first draw (touch/kb texts, SAVE.flags.wpnTut),
  fixed bug: 'rifle' sound went to the paintball 'pop' branch; new 'holster' sound. Patches: work/weapons/patches/{g4,snd,ui}.py. Backup of integrated v1: work/weapons/81_v1_integrated.js
- tests/wlib.js (game's own step() + virtual timers), tests/t3.js (G4 acceptance, 844x390 touch + 390x844 portrait). Running t3 -> work/weapons/t3.log, shots work/weapons/shots/t3_*.png
