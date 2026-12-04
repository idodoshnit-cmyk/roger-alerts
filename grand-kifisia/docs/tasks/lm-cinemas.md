# lm-cinemas — landmark bot (OWNER_BRIEF items 14, 18, 19)
Read docs/tasks/lm-common.md FIRST (mechanism, owned files, method, honesty) and docs/MASTER_CHECKLIST.md (line B1 is yours; also A3, A4 for
your buildings). The owner: "make a bot for every serious building in central Kifisia, responsible for making it a copy-paste of the real one."

## Your landmark
The two historic open-air summer cinemas: Chloe (Kassaveti, (148.7,51.5) — check it does not overlap lm-starbucks/lm-ralphlauren, agree in docs/research/lm/kassaveti19_site.md) and Bomboniera (Papadiamanti 12, (129.1,-83.6)): walls, entrance, ticket booth, screen, rows of chairs, plants, string lights.
Where: places Chloe (148.7,51.5), Bomboniera (129.1,-83.6).
Your file: gk3/js/89p_lm_cinemas.js (stub, already loaded by index.html before 90_main.js). Private copy: work/lm-cinemas/gk3.

## Ownership — do not collide with other lm bots
Before registering, run `node shots/probe.js work/lm-cinemas/gk3` (prints OWNED: building ids per landmark) and read docs/research/lm/OWNERSHIP.md.
Choose `at` points only inside buildings NOBODY owns yet; add your building ids to docs/research/lm/OWNERSHIP.md (append a line
"lm-cinemas: w…, w…"). If you need a building another bot owns, write it in docs/ORDERS.md to that bot instead of taking it.
You must still draw every MAP.pois shop bay on your buildings (real names, positions, widths) — 0 missing.

## Done means
match_<n>.jpg side-by-sides for every reference photo, the differences list in docs/research/lm/cinemas.md shrinking to nothing visible at
street level, integrated into main, main boots with no errors.
