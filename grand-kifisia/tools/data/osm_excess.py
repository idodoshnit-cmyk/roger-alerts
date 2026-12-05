#!/usr/bin/env python3
"""team:data — OSM-surveyed shop signs: distance from the OSM point to the sign facade point vs to the NEAREST wall of its building (excess = how far the sign was
pushed beyond the unavoidable distance to a wall). Usage: osm_excess.py map.json [--list N]"""
import json, math, sys
from shapely.geometry import Point, LineString
M = json.load(open(sys.argv[1])); P = M['pois']; B = M['buildings']
rows = []
for p in P:
    if p['src'] != 'osm' or p.get('bay') != 'shop' or p.get('fx') is None or not p['focus']: continue
    c = B[p['b']][10]; pts = [(c[i] / 10, c[i + 1] / 10) for i in range(0, len(c), 2)]; pt = (p['x'], p['z'])
    dch = math.dist(pt, (p['fx'], p['fz'])); dmin = min(LineString([pts[i], pts[(i + 1) % len(pts)]]).distance(Point(pt)) for i in range(len(pts)))
    rows.append((round(dch - dmin, 1), round(dch, 1), round(dmin, 1), p['name'], p['b'], p['e'], p['id']))
rows.sort(reverse=True); ex = sorted(r[0] for r in rows); ch = sorted(r[1] for r in rows)
print('OSM shop signs in focus %d | sign->OSM point median %.1f p90 %.1f >4 m %d | excess over nearest wall median %.1f p90 %.1f >2 m %d >4 m %d' % (
    len(rows), ch[len(ch) // 2], ch[int(len(ch) * .9)], sum(x > 4 for x in ch), ex[len(ex) // 2], ex[int(len(ex) * .9)], sum(x > 2 for x in ex), sum(x > 4 for x in ex)))
if '--list' in sys.argv:
    for r in rows[:int(sys.argv[sys.argv.index('--list') + 1])]: print('  excess %5.1f sign %5.1f wall %4.1f  %s b%d e%d %s' % r)
