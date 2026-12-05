#!/usr/bin/env python3
"""team:data — MASTER_CHECKLIST A2 (street widths at 1:1): measure, on the map the game renders, the kerb-to-kerb carriageway width of every named
street of the focus area and compare it with the road record width (MAP.roads[i][3]), OSM width tags and research streets.json carriagewayM.

The game draws the carriageway as everything between the sidewalk polygons (js/20_ground.js: MAP.sidewalks + MAP.curbs), so the kerb-to-kerb distance
measured here on MAP.sidewalks IS the rendered width.  Samples every 8 m along each way, perpendicular cast +-30 m; samples within 14 m of another
road's centre line (junction mouths), at sidewalk gaps or where buildings close the section are skipped.
Usage: street_widths.py kifisia_map.json [out.json]"""
import json, math, sys, statistics, collections
from shapely.geometry import Polygon, LineString, Point, MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
ROOT = '/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad'
M = json.load(open(sys.argv[1])); OUT = sys.argv[2] if len(sys.argv) > 2 else None
unp = lambda a: [(a[i] / 10, a[i + 1] / 10) for i in range(0, len(a), 2)]
names = M['names']
focus = unary_union([Polygon(unp(r)) for r in M['focus']])
sw = []
for s in M['sidewalks']:
    try:
        rings = [unp(r) for r in s]; p = Polygon(rings[0], [r for r in rings[1:] if len(r) >= 3]).buffer(0)
        if not p.is_empty: sw.append(p)
    except Exception: pass
SW = unary_union(sw)
bl = []
for b in M['buildings']:
    try: bl.append(Polygon(unp(b[10])).buffer(0))
    except Exception: pass
BL = unary_union(bl)
roads = []
for i, r in enumerate(M['roads']):
    pts = unp(r[8:])
    if len(pts) < 2: continue
    roads.append(dict(i=i, ty=r[0], name=names[r[1]] if r[1] >= 0 else '', ow=r[2], w=r[3], foc=r[7], ls=LineString(pts)))
rtree = STRtree([r['ls'] for r in roads])
STJ = {}; SEG = {}       # r7: per-way research segments (segments[].osmWays + carriagewayM) are judged separately
try:
    for s in json.load(open(ROOT + '/gk3/data/streets.json'))['streets']:
        STJ.setdefault(s['name'], s)
        for g in s.get('segments', []) or []:
            for w_ in g.get('osmWays', []) or []: SEG['w' + str(w_)] = dict(g, nameLatin=(s.get('nameLatin') or '') + ' ' + g.get('id', ''))
except Exception: pass
RX = M.get('roadx') or []
res = collections.defaultdict(list)
for r in roads:
    if r['ty'] > 5 or not r['name'] or not r['foc']: continue
    wid_ = RX[r['i']].get('id') if r['i'] < len(RX) else None; key = r['name'] + (' [' + SEG[wid_]['id'] + ']' if wid_ in SEG else '')
    if wid_ in SEG: STJ.setdefault(key, SEG[wid_])
    ls = r['ls']; L = ls.length
    for k in range(1, int(L // 8)):
        t = k * 8.0; c = ls.interpolate(t)
        if not focus.contains(c): continue
        a = ls.interpolate(max(0, t - 1)); b = ls.interpolate(min(L, t + 1))
        dx, dz = b.x - a.x, b.y - a.y; l = math.hypot(dx, dz) or 1; nx, nz = -dz / l, dx / l
        near = False
        for j in rtree.query(c.buffer(14)):
            o = roads[int(j)]
            if o is r or o['ty'] > 6: continue
            if o['ls'].distance(c) < 14 and o['name'] != r['name']: near = True; break
        if near: continue
        def edge(sgn):      # distance from the centre line to the first sidewalk (kerb) on that side; None if a building comes first or nothing within 30 m
            seg = LineString([(c.x + nx * sgn * 0.05, c.y + nz * sgn * 0.05), (c.x + nx * sgn * 30, c.y + nz * sgn * 30)])
            hs = seg.intersection(SW); hb = seg.intersection(BL)
            ds = c.distance(hs) if not hs.is_empty else None; db = c.distance(hb) if not hb.is_empty else None
            if ds is None or (db is not None and db < ds): return None
            return ds
        if SW.contains(c): continue
        e1, e2 = edge(1), edge(-1)
        if e1 is None or e2 is None: continue
        def fac(sgn):
            seg = LineString([(c.x + nx * sgn * 0.05, c.y + nz * sgn * 0.05), (c.x + nx * sgn * 30, c.y + nz * sgn * 30)]); hb = seg.intersection(BL)
            return c.distance(hb) if not hb.is_empty else None
        f1, f2 = fac(1), fac(-1)
        res[key].append(dict(x=round(c.x, 1), z=round(c.y, 1), kerb=round(e1 + e2, 2), off=round((e1 - e2) / 2, 2), w=r['w'], ty=r['ty'], facade=round(f1 + f2, 2) if f1 and f2 else None))
out = []
for n, S in sorted(res.items(), key=lambda kv: -len(kv[1])):
    k = [s['kerb'] for s in S]; w = [s['w'] for s in S]; off = [abs(s['off']) for s in S]
    sj = STJ.get(n) or {}
    out.append(dict(street=n, latin=sj.get('nameLatin'), samples=len(S), kerb_med=round(statistics.median(k), 2), kerb_p10=round(sorted(k)[len(k) // 10], 2), kerb_p90=round(sorted(k)[len(k) * 9 // 10], 2),
                    road_w_med=round(statistics.median(w), 2), centre_off_med=round(statistics.median(off), 2), research_cw=sj.get('carriagewayM'), research_conf=(sj.get('confidence') or '')[:40],
                    d_vs_record=round(statistics.median(k) - statistics.median(w), 2),
                    facade_med=round(statistics.median([s['facade'] for s in S if s['facade']]), 2) if any(s['facade'] for s in S) else None))
print('%-24s %4s %6s %6s %6s %7s %6s %8s %7s  %s' % ('street', 'n', 'kerb', 'p10', 'p90', 'record', 'offC', 'research', 'facade', 'conf'))
for o in out: print('%-24s %4d %6.2f %6.2f %6.2f %7.2f %6.2f %8s %7s  %s' % (o['street'][:24], o['samples'], o['kerb_med'], o['kerb_p10'], o['kerb_p90'], o['road_w_med'], o['centre_off_med'], o['research_cw'], o['facade_med'], o['research_conf']))
if OUT: json.dump(dict(streets=out, samples={k: v for k, v in res.items()}), open(OUT, 'w'), ensure_ascii=False)
