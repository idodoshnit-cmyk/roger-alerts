# lm-platanos — landmark bot (OWNER_BRIEF items 14, 18, 19)
Read docs/tasks/lm-common.md FIRST (mechanism, owned files, method, honesty) and docs/MASTER_CHECKLIST.md (line B1 is yours; also A3, A4 for
your buildings). The owner: "make a bot for every serious building in central Kifisia, responsible for making it a copy-paste of the real one."

## Your landmark
The BUILDINGS that frame Platanos square (the square itself, trees and paving belong to lm-park): National Bank of Greece on Kifisias Ave at Platanos (-46,-63.3), the Kifisias Ave frontage facing the square, the cafes and shops round the square, the corner buildings at Kassaveti/Kifisias that lm-kassaveti does NOT own, and the buildings on the west/north sides. Excludes the Mela arcade / KFC (lm-kfc).
Where: MAP.key.platanos (-70.2,38.8); places "Platanos Square" (-66,5).
Register LM id "platanos_ring" (lm-park already uses "platanos" for the square). Your file: gk3/js/89i_lm_platanos.js (stub, already loaded by index.html before 90_main.js). Private copy: work/lm-platanos/gk3.

## Ownership — do not collide with other lm bots
Before registering, run `node shots/probe.js work/lm-platanos/gk3` (prints OWNED: building ids per landmark) and read docs/research/lm/OWNERSHIP.md.
Choose `at` points only inside buildings NOBODY owns yet; add your building ids to docs/research/lm/OWNERSHIP.md (append a line
"lm-platanos: w…, w…"). If you need a building another bot owns, write it in docs/ORDERS.md to that bot instead of taking it.
You must still draw every MAP.pois shop bay on your buildings (real names, positions, widths) — 0 missing.

## Done means
match_<n>.jpg side-by-sides for every reference photo, the differences list in docs/research/lm/platanos.md shrinking to nothing visible at
street level, integrated into main, main boots with no errors.
