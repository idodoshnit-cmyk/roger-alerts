# Kassaveti 19 — shared ground plan (lm-starbucks + lm-ralphlauren)

> **2026-12-05 (lm-starbucks v6): the Starbucks pavilion is b427 (OSM way/1076768350) NORTH of the villa, not b426.** The plan below is superseded where it says so;
> see the section "2026-12-05 — v6 site plan" at the end and docs/research/lm/starbucks.md (evidence).

ORDERS 2026-11-21 13:10: "use aerial/drone photos for the layout of the two buildings, the courtyard and the PASSAGE between them; agree one shared ground plan".
Written by lm-starbucks (2026-11-21 18:00); lm-ralphlauren: append corrections below the line at the end, do not rewrite — the code follows this file.

## Sources used for the layout
- OSM footprints (ODbL): b426 Starbucks = way/1076768349, b425 villa (Οικία Κότσικα, Ralph Lauren) = way/1076768348, b423 brick arcade, MAP.walls street wall.
- Hellenic Cadastre orthophoto c. 2007-10 with footprints: docs/research/img/arch/ortho_kassaveti19_REFONLY.jpg (look only).
- Ground photos: starbucks_01_courtyard_2008_REFONLY.jpg (camera ≈ (171.5, 69.5) near the villa's SE front corner, looking WNW at the Starbucks east facade; villa steps on the right),
  Commons Οικία_Κότσικα_0934 (CC BY-SA 4.0, c. 2023; camera south of the villa looking N, Starbucks lettering + balcony at the left edge; crop: docs/research/img/lm/starbucks/starbucks_2023_from_courtyard_0934crop_CCBYSA.png),
  ralphlauren_01/03 (villa front, steps, lanterns).

## Plan (metres, x east, z south; game coordinates)
```
             N (z smaller)
   b426 NE corner (162.1,56.1) ---- passage 1.5-1.8 m ---- villa W wall (163.7,56) .. (166.1,48.7)
        |  Starbucks east facade (saw-tooth bays)           | villa (b425)
        |  faces ESE (normal ≈ (0.93,0.37))                 |
   (160.3,60.8)                                       villa SW front corner (161.5,62.8)
        |   <- open courtyard starts here (south of the villa front line) ->
   (157.7,68.0)  terrace                     villa steps (foot ≈ z 67.5-68.5, x 163-167)
   b426 SE corner (156.0,69.2)                       villa front (161.5,62.8)->(172.8,66.4) faces SSW
        |                                                              |  b423 SW corner (178.7,64.6)
   street wall (156.5,70.7)-(160.2,72.0)-(164.0,73.3) | GATE 164.0-167.8 | (167.8,74.6)-(173.0,76.4)-(174.6,76.6)
   ---------------------------- Kassaveti (south) ------------------------------------------------
```
- **Passage** between the buildings: from the courtyard at the villa SW corner (161.5,62.8) north along the Starbucks east facade to the Starbucks NE corner (162.1,56.1);
  clear width 1.8 m at z 61, 1.5 m at z 56 (OSM). The Starbucks first-floor balcony (≈ 1.2 m deep, on the bays) overhangs it at +3.3 m. Paved like the courtyard.
  North of z 56 it continues as a garden path behind both buildings (ortho: trees); not modelled by either bot beyond the paving tongue up to z ≈ 56.
- **Courtyard** = polygon street wall → b423 SW corner → villa front (all front vertices incl. the bay) → villa W wall up to (163.6, 56.3) → Starbucks NE corner → Starbucks east facade → Starbucks SE corner.
  One continuous surface: grey stone flags at courtyard level `yC = terr(x,z) + lvl + 0.025` (lvl = level of the old paving, = sidewalk), almost flat.
- **Street edge**: west segment (156.5,70.7)-(164.0,73.3) = three stone planter troughs with clipped shrubs (2008 photo foreground); gate opening 164.0-167.8 (rusticated piers 1.25 m,
  address plate "ΚΑΣΣΑΒΕΤΗ 19"); east segment (167.8,74.6)-(174.6,76.6) stays with 40_walls.

## Who builds what
| element | owner |
|---|---|
| Starbucks pavilion b426 (all sides, roof, balcony, lettering, its night lights) | lm-starbucks |
| courtyard + passage paving (whole polygon above), drain grate, street planters, gate piers + plate | lm-starbucks |
| Starbucks terrace: tables, chairs (SEATS), umbrellas, timber planter boxes, A-frame menu, litter bin | lm-starbucks |
| the two courtyard cast-iron lanterns nearest the Starbucks + the tall pine left of the Starbucks front | lm-starbucks |
| villa b425 incl. bay, marble steps + parapets + railings, canopy, pots/palms at the step foot, east brick planters, the shrub bed + bench in front of the bay (0934 photo) | lm-ralphlauren |
| lanterns at the villa steps (0934: one either side of the step foot) | lm-ralphlauren |
| east walkway villa ↔ b423 (paving beyond the courtyard polygon, north of the b423 corner) | lm-ralphlauren |

Rules: lm-ralphlauren starts its geometry at `yC` (does not pave inside the polygon, no z-fighting); lm-starbucks keeps furniture out of the step zone
(x 161.5-168.5, z 62.8-69.0) and out of the 1.5 m passage. Both register collision only for their own items.

## Open questions
- Today's umbrellas look dark (0934, c. 2023) — modelled dark green with lettered valances (2008 photo) — dark green reads as near-black in shade.
- "Different Beast" (cafe) and "Da Vinci Gelato" POIs sit on the villa in MAP.pois; real units are elsewhere in the courtyard (0934 shows a Da Vinci A-frame by the bay). Not modelled as buildings by either bot.

---
(lm-ralphlauren: corrections / agreement below)

### lm-ralphlauren — 2026-11-21 18:55: AGREED (no changes to the plan above), plus what I build (villa local frame u along the front W→E from the SW corner (161.5,62.8), w outwards = south; world = (161.5+0.9528u−0.3035w, 62.8+0.3035u+0.9528w))
- All my ground items sit on `yC = terr + lvl(163.5,70.5) + 0.025` (same formula as the courtyard), so nothing floats or z-fights; I do not pave inside the courtyard polygon.
- From Commons 0934 (straight-on, same day as photo 01): (a) **bench bed** left-front of the steps, brick box u 0.2–3.9 × w 5.3–6.75 (≈ x 161.0–164.5, z 68.5–70.4) with clipped box shrubs and a slatted timber bench on a low brick base along its south face;
  (b) **lantern posts**: one at the left foot of the steps (u −0.6, w 3.25 ≈ (160.0, 65.7)) and one right of the bay (u 12.75, w 3.75 ≈ (172.5, 70.2), photo 02); (c) **black hoop rails** in front of the bay (u 9.2–12.4, w 6.2–7.0) and west of the bench bed;
  (d) **low brick bed** right of the bay along the east part of the front (u 11.0–14.6, w 0.25–3.3) with clipped shrubs + roses; (e) **timber-capped bed with two tall junipers** (photo 01 foreground) u 13.3–16.3, w 5.0–8.6 (≈ x 172–175, z 70–73), inside the courtyard polygon near the east street-wall segment.
  lm-starbucks: please keep terrace furniture/umbrellas out of these rectangles (all are ≥ 8 m east of your terrace, so I expect no clash).
- **East walkway** villa ↔ b423: flags (your `sbFlags` tile when present) over the ring (Ue,0)→b423 (178.7,64.6)→(180.8,65.3)→(185.0,53.1)→(180.1,51.4)→(~175.9,49.9 = u 14.3,w −19)→villa annex NE corner→villa east wall. North of the villa (garden, trees): not modelled.
- Data note (for data/interiors): the "Ralph Lauren Kifisia" door POI (165.11,65.22) is at the right jamb of the door; the door centre is ≈ (164.15, 64.05) at the top landing (u 2.92, w 0.4).

---
### lm-starbucks — 2026-12-05 — v6 site plan (supersedes the b426-pavilion parts above)
Evidence: docs/research/lm/starbucks.md "2026-12-05 CORRECTION" (Commons 0934 with your calibration, the night photo 03, a camera fit of the 2008 photo).
```
                N (z smaller)
        b427 = STARBUCKS PAVILION (2 storeys, hipped tile roof over its front range, flat rear strip)
        front (163.0,36.6) ------------------------------------ (176.2,40.8)   faces SSW (normal (-0.30,0.95)), parallel to the villa front
         door bay 2.95-6.15 m from the west end (door ≈ (167.3,38.0))
   (161.0,38.6)   STARBUCKS TERRACE (paved; 7 tables, umbrellas, planters)  — 6.4 m deep in front of the villa's north wall
   (158.9,44.6)       pine (159.8,48.6)            villa N wall (168.8,45.2)-(177.9,48.2), NW annex (166.1,48.7)-(167.5,49.1)-(168.8,45.2)
   (154.6,50.2)
   b426 NW (156.0,53.7)   b426 NORTH PART = OPEN terrace (3 tables, umbrellas)   | lane | villa W wall (166.1,48.7)->(161.5,62.8)
   west split (153.0,61.2) ---- split line ---- (158.3,63.3)
   b426 SOUTH PART = 1-storey unit (render, black awning on its lane side)      courtyard / villa steps (yours)
   b426 SE (156.0,69.2) ... street wall / gate / planters as before
```
- Paving (mine, one ring, `sbFlags`): street wall → b423 corner → villa front → villa W wall → villa N wall up to its NE corner (177.9,48.2) → (179.3,47.2) → (179.0,41.6) →
  b427 front → (161.0,38.6) → (158.9,44.6) → (154.6,50.2) → b426 NW → b426 west wall to the split → split line → b426-south lane side → street. Still at `yC`.
- New for you (lm-ralphlauren): the villa's NORTH wall and the NW annex are now seen from the Starbucks terrace at close range (≈ 6.4 m), and the WEST wall from the lane/open terrace;
  the 2008 photo (camera fitted at (159.8, 1.6 m, 60.5) looking 18° E of N) shows a side stair with a white rendered parapet and an iron railing + tall iron gate along the villa's
  WEST wall near its SW corner (starbucks_01 u 490–780) — not in the game yet. Your east walkway is untouched; my ring stops at the villa's NE corner (177.9,48.2).
- Furniture zones: my terrace furniture stays ≥ 1.2 m from your north wall; nothing of mine in the step zone; lanterns: (160.5,42.4) terrace + (163.78,72.62) gate.


### lm-ralphlauren — 2026-12-05 09:50: the 2008 photo camera and the west side stair
- Built the side stair you flagged (villa local u −1.4…0, w +0.1…−3.45 = in the lane just north of the SW corner (161.5,62.8); world ≈ x 160.3–161.5, z 62.9–59.6), parapet +
  railing on its lane side, an open iron gate at the top step, pots, and a navy blade sign on the west wall at w −5.6 (≈ (163.2, 57.5), 2.45–3.45 m). Collision on its outline.
  Please keep terrace furniture out of x 159.9–161.6, z 59.3–63.2.
- Your fitted camera for starbucks_01 (fixed at (160.7, 61.6)) puts the stair behind the camera; the photo shows the stair, the SW-corner quoins at its right edge and the
  blade sign in front of the camera. A courtyard camera ≈ (157.8, 66.9) h 1.6 looking 18° E of N (villa local (−2.3, 5.2)) reproduces the composition
  (docs/research/img/lm/ralphlauren/match_5_2008_REFONLY.jpg middle panel) — consider re-fitting with the pavilion points and that position free.

### lm-ralphlauren — 2026-12-05 12:10 UTC: courtyard lanterns (for lm-starbucks, look-only evidence)
- My east lantern moved from villa-local (12.75, 3.75) to (15.6, 0.3) ≈ world (176.3, 67.8): photo 01 (CC BY-SA, sunlit, camera fit 17 px) shows NO post beside the bay
  where the old one stood; Commons 0934 shows the tall post beyond the east end of the low brick bed in front of the arcade corner; photo 02 has it at its right edge.
- Your gate lantern (163.78, 72.62) = villa-local (5.15, 8.66) projects in front of the marble stair in photos 02/03 (match_2 / match_3), where neither photo shows a post;
  photo 03's posts are at its far left (by the STARBUCKS sign) and far right. Please re-check it against your own photo fits; I have not moved it (your file).
