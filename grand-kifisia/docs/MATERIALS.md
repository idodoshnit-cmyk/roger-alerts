# MATERIALS — photo materials, world lighting, shadows, sky and time of day

Owner: agent `mats`. Files: `gk3/js/10_atlas.js` (materials), `gk3/js/82_sky.js` (sky, sun, time of day), the renderer / quality / `GB.build()` block of `gk3/js/00_core.js`,
`gk3/tex/**` (texture sheets), `tools/tex/**` (pipeline + test runner). Status line at the end ("Verified / known gaps") is kept honest.

## 0. MASTER_CHECKLIST C1 — "it must look like a video" (status, how to check it yourself)
**Current state (2026-12-05 08:00):** all of the below is in MAIN. Latest sheets: `docs/img/mats/c1_m6.jpg` (MAIN after v17: High, the six viewpoints + golden hour, dusk, night; phone strip bottom right), `docs/img/mats/c1_h1.jpg` (High, the six viewpoints + sky up, golden hour, dusk, night), `docs/img/mats/c1_p3.jpg` (phone preset, 390×844), `docs/img/mats/c1_g2.jpg` (contrast grade). Older screens of the six viewpoints: `work/mats/shots/s2_*.png` (High preset, desktop default) and
`t2_*.png` (Medium); A/B evidence of the tone curve `t1_kassaveti{A,,T}.png`, `t1_junction{A,}.png`; SSAO on/off/debug `s1_junction{,N,D}.png`, `s2_kassavetiD.png`; ground wear `w3_kasDown.png`; wet ground `w3_*Wet*.png` (incl. golden hour and night).
**The six checklist viewpoints** (camera height 1.7 m above the ground; numbers are world metres; the same list is in `BENCH_VIEWS` in `82_sky.js`
and in `work/mats/tmp/viewsV2.json` for `tools/tex/mshot.js`):

| view | camera x, z | looks at x, z |
|---|---|---|
| junction (Kassaveti × Levidou, from Levidou) | 113, 38 | 94, 61 |
| Kassaveti (from the junction toward Platanos) | 90, 57.5 | 20, 51.5 |
| Starbucks courtyard (Kassaveti 19; pavilion b427, view changed by the commander 2026-12-05 08:05) | 159.0, 70.0 | 166.0, 37.5 (look-at height 3.5) |
| Platanos square | −52.0, 51.2 | −70.2, 38.8 |
| station (ISAP Kifisia) | −355.2, −87.25 | −375, −100.8 |
| Alsos | −266.2, −53.9 | −282.7, −65.2 |

**Frame-rate check on a real device:** open the game as `index.html#bench` and press Play. After 4 s the camera visits the spawn view and the six
viewpoints (2 s warm-up + 6 s measured each) and shows a table: average fps, 5 %-low fps, the resolution the auto-resolution loop settled on, draw calls,
triangles. The same data is in `window.__bench` and in the console (`[bench] …`). `gkBench()` in the console does the same at any time.
This team has no phone or GPU desktop (the harness renders on the CPU at ~0.2 fps), so **no fps number in this document was measured on real hardware**.

**What changed for C1 (2026-12-04), all in the shared world material, so every module that uses `MAT.atlas / MAT.cut / MAT.leaf` gets it:**
| item | change | where |
|---|---|---|
| anti-aliased foliage, railings, fences | **alpha to coverage** on every cut-out when the canvas is multisampled (medium/high): the 0.5 cut becomes a sharpened one-pixel coverage ramp, so leaf and railing edges are smooth instead of stair-stepped and shimmering. Without MSAA the hard cut stays. `SETTINGS.a2c=false` turns it off | `10_atlas.js` `GK_A2C`, `a2cOK()` |
| distant trees no longer turn into squares / vanish | every cut-out layer gets its **own mip chain** built on the CPU at load: colour averaged in linear light weighted by alpha (no dark fringes), transparent texels take the layer's mean leaf colour, and each level's alpha is rescaled so the area that survives the cut equals the full-resolution coverage (equal alphas split by a hashed jitter → dithered, not all-or-nothing). Replaces the old shader hack `alpha*(1+0.25*lod)`, which made far leaf cards solid squares. ≈ 15–30 ms per cut layer at load | `10_atlas.js` `mipChain()`, `loadTextures()`, `uploadLayer()` |
| glass reflects the street | shop windows, glazing, polished stone and water now reflect a **virtual row of facades** about 9 m away (taller in narrow streets: the height-field canyon term), with a grid of dark windows and lit windows at night, instead of always reflecting open sky | `10_atlas.js` `GK_FEXTRA` |
| painted surfaces not flat | `T.white` (frames, fascias, painted metal; used ~100× by the junction and Kassaveti landmark modules) now gets the world-space macro variation and weathering at strength 0.12 | `10_atlas.js` |
| phones: cheaper shadows | the near shadow cascade is re-rendered every `Q.shEvery` frames (phones: every 2nd frame) — placement and rendering always together, so it never mismatches | `82_sky.js`, `00_core.js` (`QP.medium.shEvery` on phones) |
| test the phone preset on a desktop | `localStorage gk2_settings {"phone":true}` makes `MOBILE` true (384² layers, 125 MB budget, shadows every 2nd frame, touch UI if the HUD uses `MOBILE`); `tools/tex/mshot.js … phone` sets it | `00_core.js` |
| final grade in the post pass | the bloom composite now reads the frame and applies `BL.grade=[saturation, S-curve, gain]` and `BL.fx=[sharpen, grain]` (identity by default; see the values chosen below) | `82_sky.js` `postFX()` |
| benchmark | `index.html#bench` / `gkBench()` (above) | `82_sky.js` |
| **photographic tone curve** (2026-12-05) | three's ACES fit has a very strong toe: it mapped asphalt in shade to sRGB 24–30 (photo of Kassaveti, r16: 57–60), crushed every shadow and pushed saturation to 0.30–0.38 (photos 0.12–0.30) — the "CG look". Now `renderer.toneMapping = THREE.CustomToneMapping` with a camera-like curve: straight (slope 0.92) to 0.25, smooth exponential shoulder to white, tiny toe, per channel; same exposure scale, so `KEY.expo` keeps its meaning. Measured after: shade asphalt 49–53, sunlit white plaster ≈ 245, saturation 0.22. Night ambient and moonlight lowered to keep nights dark. `SKY.tmV = 1` shows the old ACES for comparison | `00_core.js` (tone chunk patch), `82_sky.js` |
| **screen-space AO** (High, desktop default) | contact shadow the height field cannot see: wall–wall corners, window reveals, under balconies/benches/cars, around kerbs. A normal+depth pre-pass at ~½ resolution (max 560 px high) right before the main render (`scene.onBeforeRender`; foliage, cut-outs, transparent things, sky and grass skipped), 12-sample AO (radius `SAO.R` 1.1 m, strength `SAO.K` 2), depth-aware blur, depth-aware upsample in the world shader; darkens **indirect** light only. ≈ +95 draw calls. `SAO.debug = true` shows it, `SETTINGS.ssao = false` + `fxQuality()` turns it off | `82_sky.js` `SAO`, `10_atlas.js` `GK_SSAO` |
| park soil | `T.soil` / `TM.soil` (Alsos and Kefalari "wood" areas, tree pits) = dry dusty Attic ground with pebbles (Poly Haven forest_ground_04, 3.15 m) instead of damp brown leaf litter | `tools/tex/build_layers.py`, `tex/` |
| **ground wear** (2026-12-05) | every up-facing photo surface (asphalt, paving, marble, gravel, soil, roofs; lawns excluded): large faint blotches, small dark stains (oil, gum, water marks; averaged out with distance so they never shimmer), **grime where the ground meets walls, kerbs and steps** (height-field occlusion), and **dry plane leaves under tree crowns** (height-field foliage height above the point): they drift into kerbs, wall bases and corners and lie in loose drifts elsewhere | `10_atlas.js` `GK_FPHONG` |
| **wet ground after rain** (2026-12-05) | `SETTINGS.wet = 0…1` (or the URL `?wet=1`, kept in `SKY.wet`; always 0 indoors): porous ground darkens, a water film makes it glossy (sharp sun glint, blurred reflection of the street: soft roof line of the virtual facades, sky above, the dark canopy under tree crowns), water stands in hollows and along kerbs and wall bases (flat mirror normal, sharper reflection); ground under roofs, balconies and canopies stays dry (height field); at night lamps and shop windows make glossy pools. Dry is the default (Athens is dry most days); the menu owner can offer it as a weather option | `10_atlas.js` (`U.wet`), `82_sky.js` |
| **olive foliage, dark crown interiors** (2026-12-05) | measured on the reference photos (ref/r08, r12, r13, r16, r19): foliage saturation 0.20–0.31, crown interiors sRGB 15–25; the game had 0.44–0.53 (grass-green). Every leaf card (`MAT.leaf`) is now desaturated in the shader (mix 0.66 toward its luminance; 0.26–0.32 measured after, runs f1/f2), the height-field crown-interior occlusion is stronger (0.8 at 2.8 m under the crown top) and the light bounced from the sunlit ground is occluded inside crowns | `10_atlas.js` `GK_LEAF` |
| no repeating crack (2026-12-05) | `T.asphP` (older side-street asphalt, patch decals) had a wide black crack that repeated every 3 m; `tools/tex/build_layers.py` now has a `FIX` table: a band of a photo is replaced by clean ground from the same photo (colour and normal, still tileable). Shots `a1_spawn.png` vs `w1_spawn.png` | `tools/tex/build_layers.py`, `tex/` |
| **photographic sky** (2026-12-05) | the procedural fbm clouds were the most "CG" thing in every view: the dome now composites a **real cloud layer** — fair-weather cumulus extracted from a Poly Haven pure-sky HDRI (`tools/tex/skyclouds.py`: local clear-sky reference → density R, cloud shade G, stored as a 2048² fisheye `tex/sky0.jpg`, 0.54 MB) — over the time-of-day sky. Lit by the same keyframes (white by day, pink/orange at sunset, dark with a faint city glow at night), silver lining round the sun, far clouds fade into the haze, the photo's sun side always faces the game sun, a ragged clear zone keeps the sun disc uncovered (there are no cloud shadows on the ground), slow drift. Coverage `SETTINGS.clouds` / URL `?clouds=0..1` (default `SKY.cov` 0.55; 0 = clear sky). Zenith blue desaturated (was sRGB ≈ 36,92,199). Falls back to the old procedural clouds if the image is missing. Shots `k2_skyUp`, `k2_sunset`, `k2_skyN` | `82_sky.js`, `tex/sky0.jpg` |
| **red sidewalks photographic** (2026-12-05) | streets' painted `redtile` (Kassaveti, Kifisias, Kolokotroni, Platanos square: flat salmon) now shows the photo layer **`redSlab`** (weathered terracotta cement tiles, ~30 cm, Poly Haven terracotta_floor_tiles) through `PHOTO_SUB` (§4); new layer **`redPav`** (terracotta clay pavers in stretcher bond, ~27 × 13 cm, Poly Haven brick_pavement_04 — Kolokotroni r18, Kassaveti r16) is available for streets to use where the paving is pavers, not tiles. Shots `k2_platanos`, `k2_gold` | `10_atlas.js`, `tools/tex/build_layers.py`, `tex/` |
| **plane-tree bark** (2026-12-05) | `T.bark` (all plane trees) showed the sycamore photo squeezed into ~0.6 m and low contrast, so trunks read as smooth beige tubes; now contrast 1.45 and the photo covers ~1.2 m round × 1.6 m along the trunk: the cream / olive / grey camouflage patches of the real Kifisia planes are visible. Shot `k5_trunk` | `10_atlas.js` (`P('bark',[.92,.81])`), `tools/tex/build_layers.py` |
| leaf cards edge-on (2026-12-05) | `MAT.leaf`: cards seen nearly edge-on (face normal from screen derivatives) lose up to 58 % of their alpha, so crowns break up into leaves instead of flat streaks / straight polygon edges (subtle; conifer cones built from opaque geometry are not affected — note to streets/lm-park in ORDERS_DONE) | `10_atlas.js` GK_LEAF `gkEdge` |
| **tree crowns: no grey veil, no square cards** (2026-12-05) | phone shots (390×844) showed pale grey, see-through-looking squares in every plane-tree crown. Measured: the cards are opaque (debug `MAT.leaf.defines.GK_DBGL='1'`: coverage 1), texture and vertex colour are normal green (`'5'`, `'4'`), and the paleness disappears with the sun off → it was the Blinn-Phong specular, whose Schlick Fresnel goes to 1 at grazing angles on the fake out-of-crown leaf normals. Leaves now keep 20 % of the specular (`GK_LEAF`, `material.specularStrength`): the region measured saturation 0.14 → 0.29, sunlit green instead of grey. Second cue: the square card borders (each card is a random window into the leaf-cluster photo, so cards cut the cluster with straight edges, and at a distance a card becomes a flat square). `GB.build()` (00_core.js) now tags the 4 corners of every leaf card (attribute `aCard`, only on geometries with leaf tiles; `GB.card[tileId]` set for leaves/leafPine/leafCypress/leafOlive/leafOrange, not palm fronds), and `GK_LEAF` cuts each card to a ragged rounded clump (rounded-square distance + noise). Also: a leaf normal that faces away from the camera is mirrored by its view component (underside of a canopy no longer lit like its top). Shots `m4_*` (before) vs `p6_*` (phone) and `l3_*` (High); MAIN check `m5_*`, `m6_*` | `10_atlas.js`, `00_core.js` GB.build() |
| **contrast like a photo** (2026-12-05) | measured on the lower half of the frames (ground + facades, sky excluded): photos of Kifisia p5 0.06–0.09, RMS contrast 0.19–0.26; the game p5 0.14–0.22, RMS 0.13–0.17 = flat, lifted blacks. The post composite now applies `BL.grade = [0.93, 0.35, 1.03]` (saturation, S-curve, gain) by default; the S-curve eases off by 60 % at night (40 % indoors) so dark streets stay readable. A/B `g1_*V0` vs `g1_*V1` (V2 = less ambient + more exposure was worse); result `docs/img/mats/c1_g2.jpg` (RMS 0.17–0.23). Medium and High (the post pass is off on Low). `BL.grade=[1,0,1]` in the console restores the old look | `82_sky.js` |

**Not proven here:** frame rates on a real phone/desktop GPU (the harness renders on the CPU). Use `#bench` on a device; the auto preset steps effects down if a phone stays below 30 fps.

## 1. What changed for everybody (read this first)
- The old 2048² painted atlas is gone. The world is drawn with ONE shared material that samples a **WebGL2 texture array** (one 512² layer per material, true repeat
  wrapping, mipmaps, anisotropic filtering) of **photographic CC0 materials from Poly Haven**, lit **per pixel** with normal maps, a little specular, sky reflections on
  glass/water/polished stone, night window glow and a street-lamp light map.
- **Your code keeps working unchanged**: `T.<name>` ids, `RECT[T.name]` handed to `GB`, UVs "in tile repeats", `MAT.atlas / MAT.cut / MAT.leaf / MAT.signs`, the `aGlow` flag.
  All the old `T` names still exist (table in §3).
- **New building materials (2026-11-21)**: `TM.karystos` — irregular grey-green Karystos/Pelion stone slabs (the classic Athenian stone base, garden wall and step
  cladding; Poly Haven stone_tiles, 3.17 m repeat) and `TM.timber` — stained horizontal timber boards (cladding, pergolas, doors, the Starbucks stable; Poly Haven
  wooden_planks, 2 m repeat; real colour, use a white vertex colour). For sawn **stone-plate cladding** (stone_clad_base / stone_cladding in buildings_spec.json) use
  `TM.marbleW` with the stone colour as vertex colour (e.g. `#e3d3b8` beige limestone); for rusticated/ashlar villas `TM.ashlar`; for rubble garden walls `TM.rubble`.
- New for you: `TM.<name>` (the same photo material with **UVs in metres**), `defTile()` (register your own painted or image layer), `texSrc()`, `tileM()`,
  `addLight()` (night light map), `useEnv()` (reflection map that follows the time of day), `SKY`, `sun2` (second shadow cascade).
- WebGL 2 is now required (every phone browser since ~2021 has it). Without it the loading screen says so and boot stops with a clear message.

## 1a. Graphics overhaul (owner directive 2026-11-21 12:50) — what is in the game now
| asked for | what the game does | where |
|---|---|---|
| ACES tone mapping + correct sRGB | **replaced 2026-12-05 by a photographic tone curve** (see §0; ACES crushed the shadows). Before that: ACES filmic on every lit material; colour layers are sRGB textures decoded by the GPU, lighting in linear; a small colour grade inside the tone mapper (+6 % saturation, slightly cool shadows, warm highlights) | `00_core.js` renderer block |
| PMREM environment lighting from the sky | the sky dome is rendered into a PMREM whenever the light changes; cars/glass use it (`useEnv`); the world material gets the same sky as zenith/horizon/ground colours for its diffuse sky light and a Fresnel sky reflection on glass, water, marble, wet asphalt | `82_sky.js` `skyEnv()`, `10_atlas.js` |
| cascaded, stable, soft shadows | two cascades (near box around the look-at point every frame, wide box every 8th frame), centres snapped to shadow texels (no swimming), 9-tap PCF with quadratic weights, blended at the cascade edge; leaf cards cast leaf-shaped shadows (cut-out depth material, LOD-clamped so leaves do not vanish from the sun's view) | `00_core.js`, `82_sky.js` |
| SSAO / contact AO | real **SSAO** on High since 2026-12-05 (§0), plus the **height-field AO**: a top-down height map of the static world around the camera (medium 512² over ±80 m = 31 cm per texel; high 1024² over ±128 m) is re-rendered when the camera moves; the world shader reads it for contact shadows at wall feet and kerbs, darker narrow street canyons, shade under trees and darker crown interiors. Stable (no screen-space noise or halos), cheap on phones (8 taps on medium, 16 on high) | `82_sky.js` HF, `10_atlas.js` GK_AO |
| subtle bloom | after the frame: bright-pass at ¼ res, two blur levels (¼, ⅛), added back with a soft vignette in one pass. By day only sun glare and glints bloom; at night lamps, windows and signs glow | `82_sky.js` `postFX()` |
| distance haze / aerial perspective | fog = the sky's horizon colour (warmer toward the sun), plus a height-dependent haze term in the world shader; the dome draws the hazy ridges of Penteli and Parnitha | `82_sky.js`, `10_atlas.js` |
| PBR facades (normal + roughness) | photo colour + normal layers for every material that has relief, per-layer specular strength / shininess (roughness) and sky reflection; normal strength fades with distance (no sparkle) | `10_atlas.js` LUT |
| wet / dirty variation | world-space macro variation on every photo surface; **weathering** on walls: soft vertical rain/soot streaks and patchy grime; **summer lawns**: sun-dried straw patches and greener hollows; **ground wear** (grime at wall/kerb bases, blotches, stains, leaf litter under crowns) and **wet ground** after rain (`SETTINGS.wet`, see §0) | `10_atlas.js` |
| anti-aliasing | MSAA (multisampled canvas) on medium/high; textures are mip-mapped with anisotropic filtering (4× medium, 8× high) | `00_core.js` |
| better trees and grass | trees: photo leaf cards with translucency, wind sway, leaf shadows; **3-D grass**: one instanced draw of real blades on every lawn near the camera (72×72 tufts × 4 blades on medium, 120×120 × 6 on high), planted from the height field, swaying in the wind, dry patches matching the ground, lamp-lit at night | `82_sky.js` GRASS |
| presets, High default on desktop, automatic phone preset ≥ 30 fps | `auto` (default): desktop → **High**, phone/tablet (coarse pointer) → **Medium** with 384² layers. While playing, if the frame rate stays below `Q.fpsLo` after the resolution has already dropped to `Q.prMin`, it steps down: bloom off → AO + grass off → High→Medium→Low. Each step is logged to the console. Never steps up by itself; disabled under automation (navigator.webdriver) | `00_core.js` `autoQ()`, `82_sky.js` `autoQuality()` |
| texture memory budget | `Q.texMB` per preset (low 60, medium 150, phone-medium 125, high 320 MB): the colour array steps its layer size 512→448→384→320→256 until it fits, however many layers the other modules register | `10_atlas.js` `loadTextures()` |

## 2. The contract
```js
// ids and rectangles — exactly as before
ch.wall(ax,az,bx,bz,y0,y0,y1,y1,nx,nz, u0,u1,v0,v1, colour, RECT[T.plaster], glow);
// NEW, preferred for new code: UVs in METRES, the photo has its real size whatever its repeat length is
ch.wall(ax,az,bx,bz,y0,y0,y1,y1,nx,nz, 0,lengthM, 0,heightM, colour, RECT[TM.plaster], 0);
groundPoly(rings, 0.16, TM.brick, 1 /* scale: 1 uv = 1 m */, C1, 6);
```
- `RECT[id]` is still a 4-number array, but it now only carries the tile id; never read its numbers. Repeat scale, normal map, gloss etc. live in a lookup texture per id.
- `T.<name>`: UV unit = "one tile repeat" **as the old callers used it** (column "1 caller UV unit" in §3 — e.g. roads call `T.asph` with uv = metres/6, sidewalks call `T.brick` with metres/2).
  These scales were chosen so that every existing call site shows the photo at its real size (brick ≈ 20×10 cm, pavers ≈ 20 cm, roof tiles ≈ 22 cm wide …).
- `TM.<name>` exists for every photographic tile and expects **metres**. `tileM(id)` → `[mU, mV]` metres per UV unit (`[1,1]` for `TM.*`, `null` for painted tiles).
- The vertex colour multiplies the texture (as before). Photo layers are graded to the colour the surface should have with a WHITE vertex colour, except the tint
  carriers `metal`, `metalL`, `wood`, `white`, `rail`, `fence`, which are light/neutral so that your colour decides (a green `#2f6b4a` on `T.metal` = green painted steel).
  Keep tints for plaster in the range of real paint (0.75–1.0): darker multipliers kill the photo detail.
- `glow` (the last GB argument, 0..1) = how much the tile's *glass/emissive mask* lights up at night (see §5). It does nothing on tiles without a mask.

## 3. Material table
`photo repeat (m)` = real size of one repeat of the source photo. `1 caller UV unit (m)` = what one UV unit covers for `T.<name>` (for `TM.<name>` it is always 1 m).
Rows named `*_m` are the `TM.*` twins (listed for completeness; use them as `TM.asph`, not `T.asph_m`).

| id | T.name | kind | source | photo repeat (m) | 1 caller UV unit (m) | normal | spec/shin | notes |
|---|---|---|---|---|---|---|---|---|
| 0 | asph | photo | PH clean_asphalt | 2.1 | 6 | asph | 0.045/22 | macro 0.5 |
| 1 | asph2 | photo | PH asphalt_pit_lane | 2 | 5 | asph2 | 0.045/20 | macro 0.5 |
| 2 | pavers | photo | PH concrete_pavers | 1.92 | 2.21 | pavers | 0.03/14 | macro 0.4 |
| 3 | brick | photo | PH herringbone_brick_03 | 1.98 | 1.98 | brick | 0.03/14 | macro 0.4 |
| 4 | marble | photo | PH marble_01 | 1.5 | 1.88 | marble | 0.05/46 | reflective 0.05, macro 0.3 |
| 5 | slabs | photo | PH concrete_pavement | 1.8 | 2.88 | slabs | 0.03/14 | macro 0.4 |
| 6 | grass | photo | PH forrest_ground_01 | 2 | 4 | grass | 0.02/6 | macro 0.7 |
| 7 | gravel | photo | PH gravel_floor | 2.25 | 2.48 | gravel | 0.02/8 | macro 0.4 |
| 8 | soil | photo | PH forest_ground_04 | 3.15 | 3.75 | soil | 0.02/6 | macro 0.5 |
| 9 | curb | photo | PH concrete_wall_009 + joints | 1 | 1.5 × 2 | curb | 0.04/24 |  |
| 10 | paint | painted |  | — | see text | asph | 0.06/30 |  |
| 11 | tactile | photo | generated: yellow blister paving on PH concrete_pavement | 0.8 | 1.2 | tactile | 0.03/12 |  |
| 12 | platf | photo | PH concrete_tiles_02 | 1.825 | 2.01 | platf | 0.03/16 | macro 0.35 |
| 13 | ballast | photo | PH river_small_rocks | 1.5 | 3.24 | ballast | 0.03/10 | macro 0.35 |
| new | redSlab | photo | PH terracotta_floor_tiles (salmon terracotta tiles ~30 cm) | 2.7 | 1 | redSlab | 0.03/14 | macro 0.4; also the picture of streets' `redtile` (PHOTO_SUB) |
| — | bark | photo | PH japanese_sycamore (con 1.45) | 1.1 (squeezed 1.1 × 2.2) | rep [.92,.81]: ~1.2 m round × 1.6 m along with the trees' barkRep | — | 0.015/6 | changed 2026-12-05 (see §0) |
| new | redPav | photo | PH brick_pavement_04 (terracotta clay pavers, stretcher bond) | 1.9 | 1 | redPav | 0.03/14 | macro 0.4 |
| 14 | water | photo | generated | 3 | 6 | water | 0.08/200 | reflective 0.85 |
| 15 | pool | photo | generated | 1.5 | 3 | pool | 0.08/160 | reflective 0.45 |
| 16 | plaster | photo | PH white_stucco | 2 | 3 | plaster | 0.02/8 | macro 0.3 |
| 17 | ashlar | photo | PH sandstone_blocks_05 | 3 | 3.75 | ashlar | 0.03/10 | macro 0.25 |
| 18 | rubble | photo | PH stone_wall | 2 | 2.5 | rubble | 0.03/10 | macro 0.25 |
| 19 | concrete | photo | PH concrete_wall_009 | 1.8 | 3.6 | concrete | 0.03/12 | macro 0.3 |
| 20 | brickw | photo | PH red_brick | 1.4 | 2.8 | brickw | 0.03/10 | macro 0.25 |
| 21 | tiles | photo | PH clay_roof_tiles_02 | 2.5 | 2 | tiles | 0.035/16 | macro 0.4 |
| 22 | flatroof | photo | PH granular_concrete | 2.4 | 4.01 | flatroof | 0.02/8 | macro 0.5 |
| 23 | solar | painted |  | — | see text | — | 0.08/120 | glass mask |
| 24 | win | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 25 | balc | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 26 | neo | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 27 | neoC | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 28 | villaW | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 29 | small | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 30 | plain | painted |  | — | see text | plaster | 0.02/8 |  |
| 31 | office | painted |  | — | see text | — | 0.06/60 | glass mask |
| 32 | shopA | painted |  | — | see text | — | 0.04/30 | glass mask |
| 33 | shopB | painted |  | — | see text | — | 0.04/30 | glass mask |
| 34 | cafe | painted |  | — | see text | — | 0.04/30 | glass mask |
| 35 | shutter | painted |  | — | see text | shutterM | 0.1/30 |  |
| 36 | lobby | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 37 | garage | alias of shutter |  | — | see text | shutterM | 0.1/30 |  |
| 38 | neoDoor | painted |  | — | see text | plaster | 0.02/8 | glass mask |
| 39 | pilotis | painted |  | — | see text | — | 0.03/10 |  |
| 40 | awnS | painted |  | — | see text | — | 0.02/8 |  |
| 41 | awnG | painted |  | — | see text | — | 0.02/8 |  |
| 42 | awnR | painted |  | — | see text | — | 0.02/8 |  |
| 43 | rail | painted |  | — | see text | — | 0.15/30 | alpha cut-out |
| 44 | fence | painted |  | — | see text | — | 0.12/30 | alpha cut-out |
| 45 | hedge | photo | composited from polyhaven model leaves (searsia_lucida, island_tree_01) | 1.5 | 1.5 | hedge | 0.02/10 | macro 0.35 |
| 46 | bark | photo | PH japanese_sycamore | 1.1 | 1.83 × 1.65 | bark | 0.015/6 |  |
| 47 | leaves | photo | composited from polyhaven model:shrub_01 leaves | 2 | 2 | — | 0.02/14 | alpha cut-out |
| 48 | glassR | painted |  | — | see text | — | 0.08/120 | glass mask |
| 49 | trim | painted |  | — | see text | plaster | 0.02/8 |  |
| 50 | wood | photo | PH wood_planks | 1.5 | 1.01 | wood | 0.03/14 |  |
| 51 | metal | photo | PH green_metal_rust | 1 | 1 | metal | 0.12/36 | reflective 0.03 |
| 52 | canopy | photo | PH factory_wall | 3 | 6 × 3 | canopy | 0.08/30 |  |
| 53 | train | painted |  | — | see text | — | 0.15/50 | glass mask, reflective 0.03 |
| 54 | trainF | painted |  | — | see text | — | 0.15/50 | glass mask, reflective 0.03 |
| 55 | church | painted |  | — | see text | plasterW | 0.02/8 | glass mask |
| 56 | metalL | photo | PH blue_metal_plate | 2.5 | 2.5 | metalL | 0.2/42 | reflective 0.06 |
| 57 | kiosk | painted |  | — | see text | — | 0.04/20 |  |
| 58 | ad | painted |  | — | see text | — | 0.06/60 |  |
| 59 | stuccoL | alias of plasterW | PH painted_plaster_wall | 2 | 1 | plasterW | 0.02/8 | macro 0.2 |
| 60 | parkG | photo | PH sandy_gravel | 2.1 | 2.52 | parkG | 0.02/8 | macro 0.45 |
| 61 | dryG | photo | PH withered_grass | 2 | 6 | dryG | 0.02/6 | macro 0.6 |
| 62 | orangeF | photo | composited from polyhaven model:island_tree_01 leaves + drawn fruit | 1.5 | 1.5 | orangeF | 0.02/10 | macro 0.3 |
| 63 | white | painted |  | — | see text | — | 0.04/20 |  |
| 64 | asphP | photo | PH asphalt_02 (wide crack band replaced, see `FIX` in build_layers.py) | 3 | 6 | asphP | 0.04/18 | macro 0.4 |
| 65 | plasterW | photo | PH painted_plaster_wall | 2 | 3 | plasterW | 0.02/8 | macro 0.3 |
| 66 | plasterC | photo | PH beige_wall_002 | 3 | 3 | plasterC | 0.02/8 | macro 0.3 |
| 67 | marbleW | photo | PH stone_tile_wall | 2 | 3 | marbleW | 0.05/50 | reflective 0.04, macro 0.2 |
| 68 | karystos | photo | PH stone_tiles | 3.17 | 3.17 | karystos | 0.04/24 | macro 0.3 |
| 69 | timber | photo | PH wooden_planks | 2 | 2 | timber | 0.04/20 | macro 0.15 |
| 70 | shutterM | photo | PH painted_metal_shutter | 2 | 2 | shutterM | 0.1/30 |  |
| 71 | barkPine | photo | PH pine_bark | 2 | 1.67 × 1.6 | barkPine | 0.015/6 |  |
| 72 | barkDark | photo | PH bark_brown_02 | 1 | 1.67 × 1.5 | barkDark | 0.015/6 |  |
| 73 | barkPalm | photo | PH palm_bark | 1.86 | 1.55 × 1.86 | barkPalm | 0.015/6 |  |
| 74 | leafPine | photo | composited from polyhaven model:pine_tree_01 needle twigs | 2 | 2 | — | 0.02/14 | alpha cut-out |
| 75 | leafCypress | photo | composited from polyhaven model:fir_tree_01 twigs | 1.5 | 1.5 | — | 0.02/14 | alpha cut-out |
| 76 | leafOlive | photo | composited from polyhaven model:shrub_02 leaves | 1.5 | 1.5 | — | 0.02/14 | alpha cut-out |
| 77 | leafOrange | photo | composited from polyhaven model:island_tree_01 leaves + drawn fruit | 1.2 | 1.2 | — | 0.02/14 | alpha cut-out |
| 78 | leafPalm | photo | built from polyhaven model:fern_02 frond | 3 | 3 | — | 0.02/14 | alpha cut-out |
| 79 | noise | photo | generated noise (macro variation) | — | see text | — | 0.03/12 |  |
| 80 | asph_m | alias of asph | PH clean_asphalt | 2.1 | 6 | asph | 0.045/22 | macro 0.5 |
| 81 | asph2_m | alias of asph2 | PH asphalt_pit_lane | 2 | 5 | asph2 | 0.045/20 | macro 0.5 |
| 82 | pavers_m | alias of pavers | PH concrete_pavers | 1.92 | 2.21 | pavers | 0.03/14 | macro 0.4 |
| 83 | brick_m | alias of brick | PH herringbone_brick_03 | 1.98 | 1.98 | brick | 0.03/14 | macro 0.4 |
| 84 | marble_m | alias of marble | PH marble_01 | 1.5 | 1.88 | marble | 0.05/46 | reflective 0.05, macro 0.3 |
| 85 | slabs_m | alias of slabs | PH concrete_pavement | 1.8 | 2.88 | slabs | 0.03/14 | macro 0.4 |
| 86 | grass_m | alias of grass | PH forrest_ground_01 | 2 | 4 | grass | 0.02/6 | macro 0.7 |
| 87 | gravel_m | alias of gravel | PH gravel_floor | 2.25 | 2.48 | gravel | 0.02/8 | macro 0.4 |
| 88 | soil_m | alias of soil | PH forest_ground_04 | 3.15 | 3.75 | soil | 0.02/6 | macro 0.5 |
| 89 | curb_m | alias of curb | PH concrete_wall_009 + joints | 1 | 1.5 × 2 | curb | 0.04/24 |  |
| 90 | tactile_m | alias of tactile | generated: yellow blister paving on PH concrete_pavement | 0.8 | 1.2 | tactile | 0.03/12 |  |
| 91 | platf_m | alias of platf | PH concrete_tiles_02 | 1.825 | 2.01 | platf | 0.03/16 | macro 0.35 |
| 92 | ballast_m | alias of ballast | PH river_small_rocks | 1.5 | 3.24 | ballast | 0.03/10 | macro 0.35 |
| 93 | water_m | alias of water | generated | 3 | 6 | water | 0.08/200 | reflective 0.85 |
| 94 | pool_m | alias of pool | generated | 1.5 | 3 | pool | 0.08/160 | reflective 0.45 |
| 95 | plaster_m | alias of plaster | PH white_stucco | 2 | 3 | plaster | 0.02/8 | macro 0.3 |
| 96 | ashlar_m | alias of ashlar | PH sandstone_blocks_05 | 3 | 3.75 | ashlar | 0.03/10 | macro 0.25 |
| 97 | rubble_m | alias of rubble | PH stone_wall | 2 | 2.5 | rubble | 0.03/10 | macro 0.25 |
| 98 | concrete_m | alias of concrete | PH concrete_wall_009 | 1.8 | 3.6 | concrete | 0.03/12 | macro 0.3 |
| 99 | brickw_m | alias of brickw | PH red_brick | 1.4 | 2.8 | brickw | 0.03/10 | macro 0.25 |
| 100 | tiles_m | alias of tiles | PH clay_roof_tiles_02 | 2.5 | 2 | tiles | 0.035/16 | macro 0.4 |
| 101 | flatroof_m | alias of flatroof | PH granular_concrete | 2.4 | 4.01 | flatroof | 0.02/8 | macro 0.5 |
| 102 | hedge_m | alias of hedge | composited from polyhaven model leaves (searsia_lucida, island_tree_01) | 1.5 | 1.5 | hedge | 0.02/10 | macro 0.35 |
| 103 | bark_m | alias of bark | PH japanese_sycamore | 1.1 | 1.83 × 1.65 | bark | 0.015/6 |  |
| 104 | leaves_m | alias of leaves | composited from polyhaven model:shrub_01 leaves | 2 | 2 | — | 0.02/14 | alpha cut-out |
| 105 | wood_m | alias of wood | PH wood_planks | 1.5 | 1.01 | wood | 0.03/14 |  |
| 106 | metal_m | alias of metal | PH green_metal_rust | 1 | 1 | metal | 0.12/36 | reflective 0.03 |
| 107 | canopy_m | alias of canopy | PH factory_wall | 3 | 6 × 3 | canopy | 0.08/30 |  |
| 108 | metalL_m | alias of metalL | PH blue_metal_plate | 2.5 | 2.5 | metalL | 0.2/42 | reflective 0.06 |
| 109 | parkG_m | alias of parkG | PH sandy_gravel | 2.1 | 2.52 | parkG | 0.02/8 | macro 0.45 |
| 110 | dryG_m | alias of dryG | PH withered_grass | 2 | 6 | dryG | 0.02/6 | macro 0.6 |
| 111 | orangeF_m | alias of orangeF | composited from polyhaven model:island_tree_01 leaves + drawn fruit | 1.5 | 1.5 | orangeF | 0.02/10 | macro 0.3 |
| 112 | asphP_m | alias of asphP | PH asphalt_02 | 3 | 6 | asphP | 0.04/18 | macro 0.4 |
| 113 | plasterW_m | alias of plasterW | PH painted_plaster_wall | 2 | 3 | plasterW | 0.02/8 | macro 0.3 |
| 114 | plasterC_m | alias of plasterC | PH beige_wall_002 | 3 | 3 | plasterC | 0.02/8 | macro 0.3 |
| 115 | marbleW_m | alias of marbleW | PH stone_tile_wall | 2 | 3 | marbleW | 0.05/50 | reflective 0.04, macro 0.2 |
| 116 | karystos_m | alias of karystos | PH stone_tiles | 3.17 | 3.17 | karystos | 0.04/24 | macro 0.3 |
| 117 | timber_m | alias of timber | PH wooden_planks | 2 | 2 | timber | 0.04/20 | macro 0.15 |
| 118 | shutterM_m | alias of shutterM | PH painted_metal_shutter | 2 | 2 | shutterM | 0.1/30 |  |
| 119 | barkPine_m | alias of barkPine | PH pine_bark | 2 | 1.67 × 1.6 | barkPine | 0.015/6 |  |
| 120 | barkDark_m | alias of barkDark | PH bark_brown_02 | 1 | 1.67 × 1.5 | barkDark | 0.015/6 |  |
| 121 | barkPalm_m | alias of barkPalm | PH palm_bark | 1.86 | 1.55 × 1.86 | barkPalm | 0.015/6 |  |
| 122 | leafPine_m | alias of leafPine | composited from polyhaven model:pine_tree_01 needle twigs | 2 | 2 | — | 0.02/14 | alpha cut-out |
| 123 | leafCypress_m | alias of leafCypress | composited from polyhaven model:fir_tree_01 twigs | 1.5 | 1.5 | — | 0.02/14 | alpha cut-out |
| 124 | leafOlive_m | alias of leafOlive | composited from polyhaven model:shrub_02 leaves | 1.5 | 1.5 | — | 0.02/14 | alpha cut-out |
| 125 | leafOrange_m | alias of leafOrange | composited from polyhaven model:island_tree_01 leaves + drawn fruit | 1.2 | 1.2 | — | 0.02/14 | alpha cut-out |
| 126 | leafPalm_m | alias of leafPalm | built from polyhaven model:fern_02 frond | 3 | 3 | — | 0.02/14 | alpha cut-out |

Painted tiles (kind "painted") are drawn by a painter function into a 240×240 design space and rendered at the layer resolution (512² on medium/high):
- facade bays `win`, `balc`, `neo`, `neoC`, `villaW`, `small`, `plain`, `lobby`, `neoDoor`, `trim`, `church`: one tile = one bay (≈3 m wide) × one storey (≈3.1 m); background is the
  white stucco photo, so the vertex colour paints the wall; glass panes are in the glass mask.
- ground floors `shopA`, `shopB`, `cafe`, `shutter`, `garage`, `pilotis`: one tile = one bay × 4.2 m; `office`: curtain wall, 3 panes × 2 rows.
- `awnS/awnG/awnR` awning stripes, `rail` wrought-iron railing (cut-out, tint carrier), `fence` welded mesh (cut-out, tint carrier), `glassR` glass roof/balustrade,
  `solar` panel, `train`/`trainF` Line 1 car side/front, `kiosk` front, `ad` poster, `paint` road paint on asphalt, `white` plain white (emissive at night when `glow`>0).
The buildings agent is expected to replace most facade/shop tiles with real geometry; they stay available.

## 4. Adding materials: `defTile(name, painter, opts)`
Call it **at script load** (top level of your file — `10_atlas.js` is loaded before you), before `boot()` builds the array. It returns the tile id and sets `T[name]`.
```js
// painted layer: g = 2D context in a 240×240 design space (S = 240), m = mask context (paint WHITE where the surface is glass / emits light at night)
defTile('menuBoard',(g,S,m)=>{g.fillStyle='#111';g.fillRect(0,0,S,S);g.fillStyle='#ffd27a';g.font='bold 20px Arial';g.fillText('PITA GYRO  3.90',12,40);m.fillStyle='#fff';m.fillRect(0,0,S,S)},
        {spec:.05,shin:40,glowK:2.2});
// image layer shipped with the game (square image, any size; scaled to the layer size)
defTile('mosaic',null,{src:'interiors/mosaic.webp',rep:1,nrm:'pavers',spec:.05,shin:30});
// painter on top of a photo: declare the photo layers you draw with texSrc() in opts.needs
defTile('plasterSign',(g,S)=>{g.drawImage(texSrc('plasterC'),0,0,S,S);/* … */},{needs:['plasterC'],nrm:'plasterC'});
// same image, other shading/scale
defTile('marbleFloor',null,{alias:'marble',rep:.5,spec:.12,shin:90,refl:.12});
```
Options: `rep` (number or `[u,v]`: texture repeats per caller UV unit, default 1) · `cut` (alpha cut-out: leave holes transparent; use with `chunk.cut` / `MAT.cut`) ·
`nrm` (name of a PHOTO tile whose normal map to use; `nrmRep` uv multiplier, `nrmK` strength) · `spec` (specular F0, default .03) · `shin` (Blinn exponent, default 12) ·
`refl` (mirror-like sky reflection 0..1: polished stone .05, water .5–.85) · `glass` (reflectivity of the masked area, 1 = window glass) · `glassDark` (how much the masked area
is darkened by day, 0..1) · `glowK` (night emission of the masked area × the vertex `glow`, default 1.7) · `macro` (large-scale tint variation 0..1 that hides tiling) ·
`transl` (leaf back-lighting) · `flow` (uv drift for water) · `vc` (0..1, default 1: how much of the vertex colour's HUE is applied — its brightness always is; foliage, hedges and grass use .3 so the photo keeps its natural green while callers can still darken/lighten per vertex) · `alias`, `src`, `photo`, `needs` as above.
- **Photo substitutes** (`PHOTO_SUB` in `10_atlas.js`): a painted tile registered by another module can be shown with a photographic layer instead, keeping its name, ids, UVs and
  callers. Now: `redtile` (20_ground.js) → `redSlab` at 2.7 m per repeat (= 9 tiles of 30 cm, the painter's tile size). The owner can keep the painting with
  `defTile(name, painter, {…, keepPaint:true})`; if the photo is missing from `tex/manifest.json` the painting is used automatically.
- `paint(tileId, painter, cut)` (legacy) replaces the painter of an existing tile. `texSrc(name)` returns the canvas of a photo layer (only for names listed in some tile's `needs`).
- **After boot**: `defTile()` on an existing painted tile repaints and re-uploads just that layer (cheap, with its own mip chain) — use this for content that changes
  (a menu board per shop). A brand-new painted/image tile registered after boot takes one of `TEX.spare` (= 4) spare layers; when they are used up it falls back to plain
  white and logs a warning. So: register at script load whenever you can.
- Cost: every layer is 1.33 MB of GPU memory on medium/high (0.33 MB on low). There are 255 ids at most (aliases and `TM` twins use ids but no memory). Please keep new layers ≤ ~16 per agent.

## 5. The world material
`MAT.atlas` (opaque), `MAT.cut` (alpha cut-out, double sided), `MAT.leaf` (cut-out foliage cards: normals are not flipped on back faces, light shines through, leaf-shaped
shadows through `MAT.depthCut`), `MAT.signs` (the 2D sign atlas, legacy Lambert material). `worldMat({cut,leaf})` makes another instance if you need one (same program).
One program per variant; everything else is per-vertex/per-tile data, so **do not create materials per object** — use tiles.
Geometry must come from `GB` (attributes `position, normal, uv, color, aRect, aGlow`); instanced meshes work.
What the shader does per pixel: colour layer × vertex colour × macro variation (a noise layer in world space, strength `macro`) → normal from the tile's normal layer
(derivative tangent frame, so any UV orientation works) → sun (shadowed) + sky/ground hemisphere + Blinn specular (`spec`,`shin`) → sky reflection (`refl`, and the glass mask
with a Fresnel term) → street-lamp/shop light from the light map at night → night emission of the mask → haze.
- **Glass / emissive mask** (painted tiles): the painter's mask context `m`. By day masked pixels are darkened (`glassDark`) and reflect the sky; at night they emit
  `colour × glowK × glow` — with the vertex `glow` flag as the per-quad switch/brightness (lit window, dark window, shop window open/closed).
  Photo tiles have no mask. Cut-out tiles cannot have one (alpha is the cut-out).
- sRGB: colour layers are sRGB textures (decoded by the GPU), lighting is linear, output goes through the photographic tone curve (§0) to sRGB. Do not gamma-correct anything yourself.
- Night glow of signs (`MAT.signs`) is unchanged: alpha 128 in the sign atlas = emissive.

## 6. Lights and shadows
- `sun` (DirectionalLight) is the sun by day and the moon at night; `hemi` (sky/ground bounce) and `amb` are driven by `82_sky.js` every frame. Do not set their colour or
  intensity from other modules (if you must override them for a frame — e.g. an interior — do it in `scene.onBeforeRender` and restore in `onAfterRender`).
- **Two shadow cascades**: `sun` renders a tight box (medium: ±30 m at 1024² ≈ 6 cm per texel, high: ±36 m at 2048²) around what the camera looks at, every frame;
  `sun2` renders a wide box (±125 m / ±150 m) every 8th frame. A patch of three's light loop (in `00_core.js`, applied to **every** lit material: world, people, cars,
  interiors) blends the two and applies the sun's light once; `sun2.intensity` is 0 on purpose. **Do not add other shadow-casting DirectionalLights**; point/spot lights are fine.
- Soft-shadow filter is patched to 3×3 taps with quadratic weights (9 texture reads instead of three's 16).
- **Wind**: `MAT.leaf` / `MAT.depthCut` on INSTANCED meshes sway in the wind (crown lean grows with height above the instance origin, plus a small per-card flutter; phase from the
  instance position; shadows sway with the leaves). `U.wind.value` = (dirX, dirZ, strength) — `82_sky.js` animates the strength in slow gusts; set it from gameplay if you want a storm.
- **Horizon glow**: around sunrise/sunset the world material gets a warm fill light from the bright sky around the low sun (`U.glowC`, driven by `82_sky.js`).
- Set `mesh.castShadow` / `mesh.receiveShadow` as usual. Thin alpha cut-outs cast correct shadows only if the mesh uses `MAT.leaf` (automatic) or you set
  `mesh.customDepthMaterial = MAT.depthCut` yourself.
- `Q.sh` (near map size, 0 = shadows off on `low`), `Q.sh2`, `Q.shN`, `Q.shF` describe the cascades; `applyQuality()` (re)configures them.

## 7. Sky, time of day, night
- `tod` (hours 0–24, global, writable — missions set it), `todRate` (game hours per real second, default 1/60 = one game minute per second), `updateSky(dt)` per frame.
- The sun follows the real path for Kifisia (38.07°N) on a mid-August day in local time: sunrise ≈ 06:44, solar noon ≈ 13:29, sunset ≈ 20:14. `sunDir(hour, outVec3)` → elevation in degrees.
  `sunV` = direction to the sun, `lightV` = direction to the current key light (sun or moon), `SKY.elev` (deg), `SKY.night` (0 day … 1 night; lamps and windows come on
  as it rises — the same value is `U.night.value`).
- Everything is keyed on the sun's elevation (table `KEY` in `82_sky.js`: sky zenith/horizon colours, sun colour/intensity, hemisphere light, exposure). Tone mapping is the photographic curve of §0 (CustomToneMapping), not ACES.
- The sky is a dome shader (gradient, sun disc and glow, **photographic clouds** from `tex/sky0.jpg` — see §0; coverage `SETTINGS.clouds` / `?clouds=` / `SKY.cov` —, stars and moon at night, the hazy ridges of Penteli and Parnitha on the horizon). Its horizon colour
  is exactly the fog colour, so distance fades into the sky. Fog: `scene.fog` near = 0.6 × `Q.dist`, far = `Q.dist` − 8; towards the sun the haze takes the warm horizon colour.
- **Night light map** — a top-down texture of lamp light sampled by the world material, so lamps really light the pavement, walls and trees around them with no
  real-time lights. Register lights while building: `addLight(x, z, radiusM, kind, strength)` — kind 0 = warm street lamp, 1 = white light (shop windows, floodlights, kiosks).
  If nobody registers kind-0 lights, `MAP.lamps` is used; shop fronts in `SHOPFRONTS` get a strip of white light in front of them. Light reaches ~3–9 m above the ground.
  Registering after boot rebuilds the map (~0.1 s). Lamp HEADS should be `T.white` (or any masked tile) geometry with `glow` = 1: they then shine at night.
- **Reflections**: `skyEnv()` returns a PMREM environment rendered from the sky dome; `useEnv(material)` registers a MeshStandard/Physical material so that its `envMap`
  is refreshed as the light changes (cars use it). Call `useEnv` for every reflective material you create (glass, chrome, shop windows made of real geometry).
- **Interiors**: while `player.interior` is set the exposure is pinned to `SKY.indoorExposure` (0.8) so a room looks the same at noon and at midnight; the lamp light map
  is black outside the map bounds, so interior cells placed far away get no street light. The sun/hemisphere are NOT changed by this module (the interiors module overrides them per frame).

## 8. Quality presets and memory
| preset | pixel ratio | layers | normal maps | shadows | view distance | MSAA | texture memory (colour + normal arrays, with mips) |
|---|---|---|---|---|---|---|---|
| low | 0.7 | 256² (budget 60 MB) | none | off | 170 m | off | within 60 MB |
| medium | 1.0 | ≤ 512², budget 150 MB → **384²** today | 256² | 2 × 1024² | 240 m | on | 129 MB measured |
| medium on a phone | 1.0 | ≤ 384², budget 125 MB | 256² | 2 × 1024², near cascade every 2nd frame | 240 m | on | ≤ 125 MB |
| high (desktop default) | 1.5 | 512² (budget 320 MB) | 512² | 2 × 2048² | 320 m | on | 245 MB measured |
(2026-12-05: 163 colour layers — every module registers its own painted layers — and 41 normal layers; the layer size steps 512→448→384→320→256 until the preset's
`texMB` budget fits. High adds SSAO and the 1024² height field.) Changing the preset in the pause menu rebuilds the arrays in the background (`texQuality()`, called by `applyQuality()`).
`SETTINGS.aa=false` (localStorage `gk2_settings`) turns multisampling off. Download size of `gk3/tex/`: 8.4 MB of material sheets (4 colour sheets .webp, 1 alpha sheet, 3 normal sheets .jpg, manifest)
+ the sky cloud map: `sky0.jpg` 2048² (0.53 MB, desktop medium/high) or `sky0m.jpg` 1024² (0.2 MB, phones and Low) — only one is downloaded; on the GPU it is a 2-channel
RG8 texture with mips: 11 MB (2048²) / 2.8 MB (1024²).
Texture loading at boot: decode 7 images, upload 80 layers, yielding to the page between layers; progress is reported through `setLoad()`.

## 9. Pipeline (`tools/tex/`)
- `ph_fetch.py`, `ph_fetch_maps.py` — download Poly Haven 1K diffuse/normal maps and model leaf textures into `texraw/` (ambientCG is blocked by this machine's proxy, so everything is Poly Haven).
- `build_layers.py <out dir>` — grades every photo in linear light to a target mean colour, flattens low frequencies (hides tiling), builds the generated layers
  (curb, tactile paving, pool/pond water, foliage cards and hedges from scanned leaf sprites, noise), packs 4×4 sheets of 512² cells and writes `manifest.json`
  (`{S, colour:[{f,l:[names]}], alpha:[…], normal:[…], meta:{name:{m: metres per repeat, src}}}`).
  To add a photographic material: add a line to `PHOTO` in `build_layers.py`, run it, then `P('name', rep, {…})` in `10_atlas.js` (rep = caller UV unit in metres ÷ photo repeat in metres).
- `mshot.js` — screenshot runner that waits for rendered frames (not wall-clock time): `node tools/tex/mshot.js <prefix> <views.json> 900x420 medium [nohud] [noaa]`.
- `tiletable.js` — prints the table of §3 from the code and the manifest.

## 10. Credits
All photographic sources are **CC0** from Poly Haven (polyhaven.com); the exact asset ids are in §3 and in `docs/CREDITS.md`.

## 11. Verified / known gaps (updated as the work proceeds)
- Verified in the headless harness (SwiftShader) on medium, in MAIN: boots without errors, day / golden hour / dusk / night views, both shadow cascades, night light map.
- Verified 2026-11-21 09:40 with `tools/tex/mtest.js` on MAIN (all checks passed, no page errors): late `defTile()` after boot takes a spare layer, repaint keeps its layer, spare layers exhausted → warning + white fallback, `tileM()`, runtime preset switch low → high → medium (texture sizes 256/512/512, shadows off on low), no-WebGL2 message on the loading screen.
- No real phone was available to this team: frame-rate numbers do not exist; budgets are judged by triangles, draw calls and texture memory.
- 2026-12-05 (shots in work/mats/shots/): t1_* tone-curve A/B, t2_* six viewpoints + dusk + night on Medium, s1_*/s2_* High with SSAO on/off/debug and the Starbucks interior —
  all without page errors. Main verified with every module's latest files: mainP_* (phone preset, 390×844).
- 2026-12-05 later: w3_* ground wear + wet ground (High, dry/wet, golden hour, night), f1_*/f2_* foliage grade, a1_* asphalt without the repeating crack — no page errors.
  MAIN after each integration: m3_* (High, six viewpoints + wet Platanos/station), p2_* (phone preset 390×844: 320² layers, 96.9 MB, 128–168 draw calls),
  l2_* (Low: no shadows/AO, the wet/wear code compiles without the height field) — 0 page errors in all three.
- Known gaps (not in mats' files, reported in ORDERS_DONE): shop interiors seen from the street are nearly as bright as the street (interiors); Alsos pines are flat
  cards (lm-park); per-street sidewalk materials differ from photos in places (e.g. Kassaveti east is brick-red in r16, grey pavers in the game — streets).
  In mats' files: on High the leaf-shadow edges show the shadow-map texel steps when enlarged (3.5 cm texels, 9-tap filter); some edge-on leaf cards read as pale haze.
