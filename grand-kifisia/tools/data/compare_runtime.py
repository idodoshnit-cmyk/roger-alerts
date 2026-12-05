#!/usr/bin/env python3
"""team:data — compare what the renderer actually built (BLD.shops dump from dump_and_shoot.js) with the map bays (MAP.pois bay:'shop').
Usage: compare_runtime.py kifisia_map.json signs_runtime.json [out.md]
Reports every map shop bay whose rendered sign centre is moved > 0.3 m or whose width differs > 0.3 m, and bays the renderer did not build."""
import json, math, sys
M = json.load(open(sys.argv[1])); D = json.load(open(sys.argv[2])); out = sys.argv[3] if len(sys.argv) > 3 else None
bays = [p for p in M['pois'] if p.get('bay') == 'shop']
run = [s for s in D.get('signs', []) if s.get('kind', 'shop') != 'building']
byid = {}
for s in run: byid.setdefault(s.get('id') or '', []).append(s)
moved, wdiff, missing, ok = [], [], [], 0
lm = {p['id'] for p in D.get('landmarkPois', [])}
for p in bays:
    c = byid.get(p['id'], [])
    if not c:
        missing.append((p, 'landmark module (building handed to 89_landmarks)' if p['id'] in lm else 'not in BLD.shops')); continue
    s = min(c, key=lambda s: math.hypot(s['x'] - p['fx'], s['z'] - p['fz']))
    d = math.hypot(s['x'] - p['fx'], s['z'] - p['fz']); dw = s['w'] - p['w']
    if d > 0.3: moved.append((p, s, d))
    elif abs(dw) > 0.3: wdiff.append((p, s, dw))
    else: ok += 1
L = [f"map shop bays: {len(bays)}; rendered shop signs: {len(run)}; runtime errors: {len(D.get('errors', []))}",
     f"exact (centre <= 0.3 m, width +-0.3 m): {ok}; moved > 0.3 m: {len(moved)}; width changed: {len(wdiff)}; not built by 30_buildings: {len(missing)}"]
if moved:
    L.append('\n| sign | building | map bay centre | rendered centre | moved m |\n|---|---|---|---|---|')
    for p, s, d in sorted(moved, key=lambda r: -r[2]): L.append(f"| {p['name']} | b{p['b']} e{p['e']} | {p['fx']:.1f}, {p['fz']:.1f} | {s['x']:.1f}, {s['z']:.1f} | {d:.2f} |")
if wdiff:
    L.append('\n| sign | building | map width | rendered width |\n|---|---|---|---|')
    for p, s, dw in wdiff: L.append(f"| {p['name']} | b{p['b']} | {p['w']:.2f} | {s['w']:.2f} |")
if missing:
    L.append('\n| sign | building | reason |\n|---|---|---|')
    for p, why in missing: L.append(f"| {p['name']} | b{p['b']} | {why} |")
txt = '\n'.join(L); print(txt)
if out: open(out, 'w').write(txt + '\n')

# ---- --all: MASTER_CHECKLIST A3 "every MAP.pois bay drawn" (shop / plate / directory / building), from tools/data/runtime_audit.js output ----
# drawn = the POI id is in BLD.shops (renderer or a landmark module), or PLACED has a 'poi' entry with that id / that name within 40 m,
#         or BLD.plates has that name on that building
if '--all' in sys.argv and 'placedPoi' in D:
    ids = {s.get('id') for s in D.get('signs', []) if s.get('id')}
    pl_src = {p[3] for p in D['placedPoi'] if p[3]}
    pl_name = collections_dd = {}
    for x, z, nm, src in D['placedPoi']: pl_name.setdefault(nm, []).append((x, z))
    plates = {(p['name'], p.get('b')) for p in D.get('plates', [])}
    sig_name = {}
    for s in D.get('signs', []): sig_name.setdefault(s['name'], []).append((s['x'], s['z']))
    lmids = {p['id'] for p in D.get('landmarkPois', [])}
    miss = []; tot = 0; byk = {}
    for p in M['pois']:
        if p.get('bay') not in ('shop', 'plate', 'directory', 'building'): continue
        tot += 1; byk.setdefault(p['bay'], [0, 0]); byk[p['bay']][0] += 1
        ok_ = p['id'] in ids or p['id'] in pl_src or (p['name'], p.get('b')) in plates
        if not ok_:
            for (x, z) in pl_name.get(p['name'], []) + sig_name.get(p['name'], []):
                if math.hypot(x - (p.get('fx') or p['x']), z - (p.get('fz') or p['z'])) < 40: ok_ = True; break
        if ok_: byk[p['bay']][1] += 1
        else: miss.append(p)
    L2 = ['\n## every MAP.pois bay (A3): %d of %d drawn; missing %d' % (tot - len(miss), tot, len(miss)),
          'per bay kind (total, drawn): ' + ', '.join('%s %d/%d' % (k, v[1], v[0]) for k, v in byk.items())]
    if miss:
        L2.append('\n| POI | bay | building | landmark building? | source | x, z |\n|---|---|---|---|---|---|')
        for p in sorted(miss, key=lambda p: (p.get('b') or -1, p['name'])):
            L2.append('| %s | %s | b%s | %s | %s | %.1f, %.1f |' % (p['name'], p['bay'], p.get('b'), 'yes' if p['id'] in lmids else '', p['src'], p.get('fx') or p['x'], p.get('fz') or p['z']))
    t2 = '\n'.join(L2); print(t2)
    if out: open(out, 'a').write(t2 + '\n')
