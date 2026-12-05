#!/usr/bin/env python3
"""team:data — MASTER_CHECKLIST A3 "0 shops on the wrong building without a written reason".
Reads the research-census placement audit of a map (09_placement_audit.py output) + the map, and writes one markdown row per sign the audit flags
WRONG_BUILDING / WRONG_SIDE / WRONG_STREET / DUPLICATE and per real business it lists as missing, each with the written reason.
Usage: wrong_building_table.py audit.json map.json out.md [label]"""
import json, math, sys, re
AUD, MAPF, OUT = sys.argv[1:4]; LABEL = sys.argv[4] if len(sys.argv) > 4 else MAPF
A = json.load(open(AUD)); M = json.load(open(MAPF)); P = M['pois']; B = M['buildings']
R = '/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad'
OSM_ADDR = {}
try:          # OSM node/way addr:street (to explain a sign that follows its own tag rather than the nearest street)
    import xml.etree.ElementTree as ET
    for ev, el in ET.iterparse(R + '/kif.osm'):
        if el.tag in ('node', 'way'):
            t = {c.get('k'): c.get('v') for c in el if c.tag == 'tag'}
            if 'addr:street' in t and ('shop' in t or 'amenity' in t or 'office' in t or 'craft' in t): OSM_ADDR[el.tag[0] + el.get('id')] = t['addr:street']
            if el.tag == 'way' or not len(el): el.clear()
except Exception as e: print('osm read failed', e)
def btags(bi):
    x = B[bi][11] if len(B[bi]) > 11 and isinstance(B[bi][11], dict) else {}
    return x.get('tags') or {}, x.get('osm') or ''
def bname(bi):
    t, o = btags(bi); n = t.get('name') or B[bi][9] or ''
    a = (t.get('addr:street', '') + ' ' + t.get('addr:housenumber', '')).strip()
    return 'b%d%s%s' % (bi, (' “%s”' % n) if n else '', (' (OSM addr %s)' % a) if a else '')
BADDR = {}
for bi_, b_ in enumerate(B):
    t_, _ = btags(bi_)
    m_ = re.match(r'^(\d+)', str(t_.get('addr:housenumber', '')))
    if t_.get('addr:street') and m_: BADDR.setdefault(t_['addr:street'], []).append((int(m_.group(1)), bi_))
def bracket(street, number):
    m_ = re.match(r'^(\d+)', str(number or ''))
    if not m_ or street not in BADDR: return ''
    n_ = int(m_.group(1)); same = [x for x in BADDR[street] if x[0] % 2 == n_ % 2]
    lo = max([x for x in same if x[0] < n_], default=None); hi = min([x for x in same if x[0] > n_], default=None)
    if lo and hi: return ' It lies between the surveyed No. %d (b%d) and No. %d (b%d).' % (lo[0], lo[1], hi[0], hi[1])
    return ''
SPECIAL_WHY = {
    'starbucks': 'commander ORDER 2026-12-05 08:05 + docs/research/lm/starbucks.md v6 (three photos fitted): the coffee shop is the courtyard pavilion b427 (OSM way 1076768350) '
                 'BEHIND the street address Κασσαβέτη 19; the audit carries the plot address to the nearest street front, which is b425 = the Ralph Lauren villa.',
}
rows = []
for g in A['signs']:
    fl = set(g['flags']) & {'WRONG_BUILDING', 'WRONG_SIDE', 'WRONG_STREET', 'DUPLICATE'}
    if not fl: continue
    p = P[g['qi']]; t = g.get('truth') or {}; tf = g.get('tf') or {}; gm = g['game']
    addr = ' '.join(x for x in (p.get('street') or t.get('street') or '', str(p.get('number') or t.get('number') or '')) if x)
    gb, tb = gm['b'], tf.get('b')
    if p.get('special') in SPECIAL_WHY: why = SPECIAL_WHY[p['special']]
    elif p['src'] == 'osm':
        oid = p['id'][4:]; st = OSM_ADDR.get(oid)
        if st: why = ('OSM-surveyed object tagged addr:street=%s: its sign is on the %s facade of the nearest building (%s, %.1f m from the OSM point); '
                      'the audit takes the nearest facade of ANY street (%s, faces %s).' % (st, st, bname(gb), math.dist((p['x'], p['z']), (gm['fx'], gm['fz'])), bname(tb) if tb is not None else '-', tf.get('faces')))
        else:
            from shapely.geometry import Polygon, Point as _Pt
            def _poly(bi_):
                c_ = B[bi_][10]; return Polygon([(c_[k] / 10, c_[k + 1] / 10) for k in range(0, len(c_), 2)])
            ins = next((bi_ for bi_ in {gb, tb} if bi_ is not None and _poly(bi_).contains(_Pt(p['x'], p['z']))), None)
            why = ('OSM-surveyed point (%s); its sign is on the nearest wall that faces open, walkable ground (courtyard / arcade / passage rule, MAP_DATA r7b/r7g), '
                   '%.1f m from the point; the audit measures to the nearest STREET facade (%s, %.1f m from the point).' % (
                       'inside %s' % bname(ins) if ins is not None else 'in the open between buildings', math.dist((p['x'], p['z']), (gm['fx'], gm['fz'])),
                       bname(tb) if tb is not None else '-', math.dist((p['x'], p['z']), (tf.get('fx', p['x']), tf.get('fz', p['z'])))))
    else:
        bt, _ = btags(gb); own = bt.get('addr:street') and p.get('street') and bt.get('addr:street') == p.get('street') and str(bt.get('addr:housenumber', '')).split('-')[0] == str(p.get('number') or '').split('-')[0]
        dd = math.dist((p['x'], p['z']), (t.get('x', p['x']), t.get('z', p['z'])))
        sj = ' (= shops.json “%s”)' % p['sjName'] if p.get('sjName') else ''
        if own: why = 'its address %s is the surveyed OSM address of the building itself (%s): that building only; the census listing coordinate (audit truth) is %.0f m away.' % (addr, bname(gb), dd)
        elif p.get('est'): why = ('ESTIMATED position (%s). Audit truth = the census listing coordinate (±%s m); the two estimates are %.0f m apart, so neither building is certain; '
                                  'kept on the building at the address-model point (%s).' % (p['est'].split(' -> ')[0], t.get('errM'), dd, p.get('bay')))
        elif re.match(r'^Κηφισίας 238', addr): why = ('Κηφισίας 238(-240) is the KFC / Mela-arcade building b305 (shops.json KFC: “Λεωφόρος Κηφισίας 238-240”, research SHOPS.md); '
                                                     'the census coordinate (audit truth) falls on the next building b290, %.0f m away.' % dd)
        else: why = ('address %s geocoded on the SURVEYED OSM house-number points of its street (map point %.1f, %.1f); the census coordinate (audit truth) is %.0f m away '
                     '(±%s m). Sign on the building at the surveyed-numbering point%s.%s' % (addr, p['x'], p['z'], dd, t.get('errM'), sj, bracket(p.get('street'), p.get('number'))))
        if p.get('bay') == 'directory' and p.get('why'): why += ' Bay: ' + p['why'] + '.'
    rows.append('| %s | %s | %s | %s | %s %s | %s | %s | %.1f | %s |' % (g['name'].replace('|', '/'), addr or '-', p['src'] + (' T' + str(p['tier']) if p.get('tier') else ''), p.get('bay'), bname(gb), '',
                                                              t.get('kind'), bname(tb) if tb is not None else '-', g.get('delta') or 0, ', '.join(sorted(fl)) + ' — ' + why))
MISS_WHY = {
    'Marquise': 'duplicate OSM node (same mapper, same changeset 127426410, 20 m apart); research-census merged both into ONE business (Παπαδιαμάντη 1, 7 sources); '
                'one sign kept at the node with the phone number (b315, 4.4 m from the census address point).',
    'Μπομπονιέρα': 'open-air summer cinema = an OSM AREA (MAP.pois bay "area"): no facade sign; the screen/enclosure is the landmark of lm-cinemas.',
    'Χλόη': 'open-air summer cinema = an OSM AREA (MAP.pois bay "area"): no facade sign; the screen/enclosure is the landmark of lm-cinemas.',
    'Αίγλη': 'one arcade mapped as three OSM ways (w1076768347 building, w1077035729 / w1077035730 mall); merged into ONE whole-building sign on b424 (same name < 60 m).',
    'UÈ! Pizza Bar': 'the same restaurant as the OSM-surveyed “UÉ” (b293, Λεβίδου 1): OSM short name = first word of the listing (r6 dedupe), sign kept at the OSM point.',
}
mrows = []
for m in A['missing']:
    k = next((k_ for k_ in MISS_WHY if k_ in (m['name'] or '')), None)
    mrows.append('| %s | %s | %s | %s | %s |' % (m['name'], m.get('cat'), ' '.join(x for x in (m.get('street') or '', m.get('number') or '') if x) or '-', m['kind'] + ' ' + m['id'], MISS_WHY.get(k, 'NO REASON YET')))
s = A['summary']
import subprocess
try: EXC = subprocess.run(['python3', R + '/tools/data/osm_excess.py', MAPF], capture_output=True, text=True, timeout=300).stdout.strip()
except Exception as e: EXC = 'osm_excess.py failed: %s' % e
out = ['### C4. Every flagged sign with its written reason (MASTER_CHECKLIST A3: “0 shops on the wrong building without a written reason”)', '',
       'Generated by tools/data/wrong_building_table.py from the research-census audit (tools/census/09_placement_audit.py) of %s. ' % LABEL,
       'Audit summary: %d signs, flags %s, OSM median delta %s m, p90 %s m.' % (s['signs'], json.dumps(s['flags'], ensure_ascii=False), s['osmDeltaMedian'], s['osmDeltaP90']), '',
       'Two metrics, two answers: the research-census audit takes as truth the nearest STREET facade of an OSM-surveyed shop, so a sign put on the arcade / courtyard / '
       'passage wall right next to the surveyed point counts as SHIFTED or WRONG_BUILDING there. team:data measures the sign against the surveyed point itself '
       '(tools/data/osm_excess.py): ' + EXC + '.', '',
       'History of WRONG_BUILDING: map v3.2 (main 2026-11-21) 43 → r7c 24 → r7d 23 (public-institution buildings closed to census signs) → r7e 16 '
       '(census second pass never leaves the building at its address; brand-substring link puts Polo Ralph Lauren on its own villa b425) → r7f 20 → r7g 21 '
       '(+112 one-listing tier-B businesses as directory names at ESTIMATED positions; the 4 new flags are such estimates, the audit compares them with their own listing coordinate; r7g: Fama, whose OSM point lies in the passage between b443 and b449, now signs on the passage wall 7 m from its point instead of the Κολοκοτρώνη face 27 m away).', '',
       '| sign | address | source | bay | game building | | audit truth | audit building | Δ m | flag — reason |', '|---|---|---|---|---|---|---|---|---|---|'] + rows + ['',
       'Real businesses the audit lists as having no sign (%d):' % len(A['missing']), '', '| business | category | address | truth | reason |', '|---|---|---|---|---|'] + mrows + ['']
open(OUT, 'w').write('\n'.join(out) + '\n')
print('rows', len(rows), 'missing', len(mrows), 'no reason', sum('NO REASON' in r for r in mrows))
