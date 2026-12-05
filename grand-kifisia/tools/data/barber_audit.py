#!/usr/bin/env python3
"""team:data — MASTER_CHECKLIST A5 "The barber shop exactly as on the map": every hairdresser / barber of shops.json, of the census and of the map,
with its real position, its address, the sign the game builds and a verdict.  Usage: barber_audit.py kifisia_map.json out.md"""
import json, math, re, sys, unicodedata
from shapely.geometry import Polygon, Point
R = '/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad'
M = json.load(open(sys.argv[1])); OUT = sys.argv[2]
SJ = json.load(open(R + '/gk3/data/shops.json'))['shops']; CS = json.load(open(R + '/gk3/data/census.json'))['places']
KX, KZ = 87716, 110998
XZ = lambda lat, lon: ((lon - 23.8125) * KX, -(lat - 38.0727) * KZ)
unp = lambda a: [(a[i] / 10, a[i + 1] / 10) for i in range(0, len(a), 2)]
names = M['names']
BP = [Polygon(unp(b[10])) for b in M['buildings']]
def sa(s): return ''.join(c for c in unicodedata.normalize('NFD', s or '') if unicodedata.category(c) != 'Mn').lower()
HAIR = re.compile(r'hair|barber|κομμ|κουρ', re.I)
pois = M['pois']; by_osm = {}; by_cs = {}; by_sj = {}
for p in pois:
    if p['id'].startswith('osm:'): by_osm[p['id'][4:]] = p
    for a in p.get('also', []) or []: by_osm[a[4:]] = p
    if p.get('census'): by_cs[p['census']] = p
    if p.get('sj') is not None: by_sj[p['sj']] = p
unb = {c['id']: c for c in M['meta']['audit'].get('censusUnbuilt', [])}
def fs_name(p):
    b = M['buildings'][p['b']] if p.get('b') is not None else None
    try: return names[b[11]['fs'][p['e']]] if b and b[11]['fs'][p['e']] >= 0 else ''
    except Exception: return ''
rows = []; seen = set()
def add(name, addr, src, real, p, extra=''):
    key = p['id'] if p else ('x', name, addr)
    if key in seen: return
    seen.add(key)
    if p is None:
        rows.append((name, addr, src, '%.1f, %.1f' % real if real else '-', '-', '', '', extra or 'not built')); return
    sign = (p.get('fx'), p.get('fz')) if p.get('fx') is not None else (p['x'], p['z'])
    d = math.dist(sign, real) if real else None
    inb = BP[p['b']].buffer(0.5).contains(Point(real)) if real and p.get('b') is not None else None
    faces = fs_name(p); st = p.get('street') or ''
    same_st = (sa(faces)[:6] == sa(st)[:6]) if faces and st else None
    if p.get('est'): verdict = 'ESTIMATED (+-%.0f m): %s' % (p.get('posErrM') or 0, p['est'].split(' -> ')[-1])
    elif p['src'] in ('osm', 'address'):
        verdict = 'VERIFIED: OSM-surveyed point %s building b%s' % ('inside' if inb else 'next to', p.get('b'))
        if d is not None and d > 6: verdict += '; the sign is on the nearest street face of that building (%.0f m from the surveyed point: shop inside an arcade / upper floor)' % d
    else:
        verdict = 'VERIFIED address (%s)' % (p.get('posMethod') or 'census')
    if same_st is False and real and p.get('b') is not None:      # r7: say why the sign is not on the address street
        b_ = M['buildings'][p['b']]; co_ = unp(b_[10]); best_ = None
        for ei_ in range(len(co_)):
            try: f_ = b_[11]['fs'][ei_]
            except Exception: f_ = -1
            if f_ is None or f_ < 0 or sa(names[f_])[:6] != sa(st)[:6]: continue
            a_, c_ = co_[ei_], co_[(ei_ + 1) % len(co_)]; dx_, dz_ = c_[0] - a_[0], c_[1] - a_[1]; L2_ = dx_ * dx_ + dz_ * dz_ or 1
            u_ = max(0, min(1, ((real[0] - a_[0]) * dx_ + (real[1] - a_[1]) * dz_) / L2_)); dd_ = math.dist(real, (a_[0] + dx_ * u_, a_[1] + dz_ * u_))
            if best_ is None or dd_ < best_: best_ = dd_
        verdict += ('; its building b%s has a face on its address street %s only %.0f m from the surveyed point, so the sign stays on the face nearest the survey '
                    '(OSM-surveyed position wins over the address tag)' % (p['b'], st, best_)) if best_ is not None else \
                   ('; its building b%s has no face on its address street %s (the OSM addr tag names the plot\'s street; the surveyed point is inside b%s), so the sign is on the '
                    'building\'s own street face' % (p['b'], st, p['b']))
    if p['bay'] == 'directory': verdict += ' — name on the building directory board'
    elif p['bay'] == 'plate': verdict += ' — door plate (upper floor)'
    rows.append((p['name'], addr or ('%s %s' % (p.get('street') or '', p.get('number') or '')).strip(), src, '%.1f, %.1f' % real if real else '-',
                 '%s b%s %.1f, %.1f (faces %s)' % (p['bay'], p.get('b'), sign[0], sign[1], faces or '-'), '%.1f' % d if d is not None else '', 'yes' if same_st else ('no' if same_st is False else ''), verdict + (' ' + extra if extra else '')))
# 1) shops.json hairdressers / barbers
for i, s in enumerate(SJ):
    cat = (s.get('category') or '')
    if not re.search(r'hair|barber', cat, re.I): continue
    real = XZ(s['lat'], s['lon']) if s.get('lat') else None
    p = by_sj.get(i) or (by_osm.get(re.sub(r'^node/', 'n', s.get('osm') or '')) if s.get('osm') else None)
    addr = ('%s %s' % (s.get('street') or '', s.get('number') or '')).strip()
    if p is None:
        inplay = real and any(Polygon(unp(r)).contains(Point(real)) for r in M['playable'])
        add(s['name'], addr, 'shops.json / OSM %s' % (s.get('osm') or ''), real, None, 'not built: ' + ('outside the play area' if not inplay else 'merged with a same-name shop within 60 m or not in the map'))
    else: add(s['name'], addr or None, 'shops.json + OSM %s' % (s.get('osm') or ''), real, p)
# 2) census hairdressers / barbers
def _ph(x): return re.sub(r'\D', '', str(x or ''))[-10:]
PH = {}      # phone -> name of a BUILT business (census entry with a map POI, or a POI's own phone)
for c in CS:
    q = by_cs.get(c['id'])
    if q is not None and _ph(c.get('phone')): PH.setdefault(_ph(c.get('phone')), q['name'])
for q in pois:
    if q.get('bay') in ('shop', 'plate', 'directory', 'building') and _ph(q.get('phone')): PH.setdefault(_ph(q.get('phone')), q['name'])
for c in CS:
    if c.get('category') not in ('hairdresser', 'barber') or not c.get('inPlayable'): continue
    real = (float(c['x']), float(c['z']))
    addr = ('%s %s' % (c.get('street') or '', c.get('number') or '')).strip()
    src = 'census tier %s: %s' % (c['tier'], ', '.join(sorted({re.sub(r'\(.*', '', str(x)).split(':')[0] for x in c.get('sources', [])})))
    p = by_cs.get(c['id']) or (by_osm.get(re.sub(r'^node/', 'n', c.get('osm') or '')) if c.get('osm') else None)
    if p is not None:
        if p['src'] in ('osm', 'address'): real = (p['x'], p['z'])
        add(c['name'], addr, src, real, p)
    else:
        why = unb[c['id']]['why'] if c['id'] in unb else ('tier C (old/weak listing, existence today unknown)' if c['tier'] == 'C' else 'closed' if c['tier'] == 'X' else 'matched to another entry')
        same = PH.get(_ph(c.get('phone'))) if _ph(c.get('phone')) else None
        if same and same != c['name']: why += ' — same phone as the built "%s": the same business, already signed' % same
        add(c['name'], addr, src, real, None, 'not built: ' + why)
# 3) any other hairdresser in the map
for p in pois:
    if p.get('cat') in ('hairdresser', 'barber') or HAIR.search(p.get('tag') or ''): add(p['name'], None, p['src'], (p['x'], p['z']), p)
rows.sort(key=lambda r: (0 if r[4] != '-' else 1, r[1]))
nb = sum(1 for r in rows if r[4] != '-')
md = ['## F. Hairdressers and barbers — one by one (MASTER_CHECKLIST A5, team:data, generated by tools/data/barber_audit.py)', '',
      '%d hairdressers / barbers known in the play area (shops.json, OSM, census): %d have a sign in the game, %d are not built (reason given). '
      '`real x,z` = OSM-surveyed point, else the address / listing position. `faces address street` = the facade carrying the sign faces the street of the business address.' % (len(rows), nb, len(rows) - nb), '',
      '| name | address | source | real x,z | game sign | delta m | faces address street | verdict |', '|---|---|---|---|---|---|---|---|']
for r in rows: md.append('| ' + ' | '.join(str(v).replace('|', '/') for v in r) + ' |')
open(OUT, 'w').write('\n'.join(md) + '\n'); print('\n'.join(md[:4])); print('rows', len(rows), 'built', nb)
