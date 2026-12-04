# lm-kefalari — landmark bot (OWNER_BRIEF items 14, 18, 19)
Read docs/tasks/lm-common.md FIRST (mechanism, owned files, method, honesty) and docs/MASTER_CHECKLIST.md (line B1 is yours; also A3, A4 for
your buildings). The owner: "make a bot for every serious building in central Kifisia, responsible for making it a copy-paste of the real one."

## Your landmark
Kefalari square surroundings (the grove itself belongs to lm-park): the buildings round the square, cafes, and the historic hotels Theoxenia Palace (643,-166.5), Semiramis (782,-204, modern, colourful), Pentelikon (900.7,-248.6, belle-epoque).
Where: MAP.key.kefalari (701.7,-222); places.
Register LM id "kefalari_town" (lm-park already uses "kefalari" for the grove). Your file: gk3/js/89r_lm_kefalari.js (stub, already loaded by index.html before 90_main.js). Private copy: work/lm-kefalari/gk3.

## Ownership — do not collide with other lm bots
Before registering, run `node shots/probe.js work/lm-kefalari/gk3` (prints OWNED: building ids per landmark) and read docs/research/lm/OWNERSHIP.md.
Choose `at` points only inside buildings NOBODY owns yet; add your building ids to docs/research/lm/OWNERSHIP.md (append a line
"lm-kefalari: w…, w…"). If you need a building another bot owns, write it in docs/ORDERS.md to that bot instead of taking it.
You must still draw every MAP.pois shop bay on your buildings (real names, positions, widths) — 0 missing.

## Done means
match_<n>.jpg side-by-sides for every reference photo, the differences list in docs/research/lm/kefalari.md shrinking to nothing visible at
street level, integrated into main, main boots with no errors.
