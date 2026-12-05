# lm-levidou PROGRESS
## 2026-12-04 start
- done: read OWNER_BRIEF, ARCHITECTURE, task brief, lm-common, ORDERS; created work copy.
- next: read 89_landmarks.js + 89g_lm_kassaveti.js (pattern), probe ownership, research Levidou buildings.
- (step 1) ownership: claimed b299 b306 b431 b432(Sephora, kyriazi agreed) b430 b469 b320 b322 in docs/research/lm/OWNERSHIP.md (b308/b309 -> cinemas, b33 Phoenix mall -> kolokotroni).
  ortho overlay docs/research/img/lm/levidou/ortho_levidou_REFONLY.jpg (b430 big tiled hip roof; b469 octagon flat w/ central lantern; b320 chapel tiled; b432/b431 flat+tiled part).
  Plan: fork the kassaveti framework (89g) into 89n with own config; reuse kv* tiles when present.
- next: openverse/commons photo search, then write 89n v1, run harness, integrate.

## step 2 — 89n v1 assembled (parts in tools/lm/levidou/parts, assemble.py)
- done: 89n_lm_levidou.js v1 (67 KB) on the lm-kassaveti framework: 8 buildings (b299 b306 b320 b322 b430 b431 b432 b469), all 10 MAP.pois shop
  bays on them drawn at their real positions + 6 census tier-B listings (Levidou 5/10) with appended POIs; TO LET / closed / lobby / window units
  where nothing is known; chapel + house + octagon lantern builders; only 3 new atlas tiles (lvSign0..2).
- node smoke test (tools/lm/levidou/smoke.js, stubbed engine): 8 built, 0 warnings, 10 POIs patched, 16 registry entries.
- decision: Kazakos octagon gets its sign on e2 and e4 but only the e4 unit owns the POI (opt sec:1).
- decision: no Alpha Bank / Tsantilis (data team removed them); tier-B drawn but marked unverified in levidou.md.
- next: browser run a (11 views), fix, integrate, levidou.md.
