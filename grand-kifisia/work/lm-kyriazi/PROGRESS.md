# lm-kyriazi PROGRESS
## 2026-12-04 start
- done: created work copy work/lm-kyriazi/gk3
- next: probe ownership, read 89_landmarks.js + a reference lm module (kassaveti), research Kyriazi block
## 22:20 milestone 1 — design + v1 module written (not yet tested/integrated)
- Ownership: claimed 11 Kyriazi buildings in docs/research/lm/OWNERSHIP.md (b389 b390 b391 b392 b393 b395 b394 b285 b282 b283 b284).
  Sephora b432 was already claimed by lm-levidou (it is on Levidou 8) -> NOT registered by me (rule: never take an owned building).
- Research: Commons has no Kyriazi photo (search + geosearch 2026-12-04). Only refs: kotsovolos_01/_02 REFONLY (newmoney.gr). Specs: buildings_spec.json, PLACEMENT_AUDIT.md Kyriazi table.
- Code: gk3/js/89o_lm_kyriazi.js is ASSEMBLED by tools/lm/kyriazi/assemble.py from work/lm-kyriazi/src/{head.js,tail.js (forked from 89g_lm_kassaveti.js), cat.js (my SH/BLD/AT), extra.js (retail style, block K, slotPois, DECO)}.
  EDIT src/*.js then run: python3 tools/lm/kyriazi/assemble.py work/lm-kyriazi
- Test: ROOTH=$R GK_DIR=work/lm-kyriazi/gk3 GK_SHOTS=work/lm-kyriazi/shots node tools/lm/kyriazi/kshot.js <prefix> tools/lm/kyriazi/views1.json
- next: look at v1 shots, fix, integrate (integrate.sh lm-kyriazi js/89o_lm_kyriazi.js), then refine b391 vs photo, docs/research/lm/kyriazi.md
