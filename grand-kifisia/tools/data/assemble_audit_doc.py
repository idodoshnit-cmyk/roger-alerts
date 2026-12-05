#!/usr/bin/env python3
"""Assemble docs/research/PLACEMENT_AUDIT_DATA.md (team:data) from: work/data/audit/sectionBC.md (prose B+C), the per-shop table (shop_table.py) and the street tables (placement_audit.py)."""
import subprocess, sys
R = '/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad'
MAP = sys.argv[1] if len(sys.argv) > 1 else R + '/gk3/kifisia_map.json'
subprocess.run(['python3', R + '/tools/data/shop_table.py', MAP, R + '/work/data/audit/sectionD.md'], check=True)
subprocess.run(['python3', R + '/tools/data/barber_audit.py', MAP, R + '/work/data/audit/sectionF.md'], check=True)
head = ('# Placement audit — data pipeline and measured game (team:data)\n\nCompanion of docs/research/PLACEMENT_AUDIT.md (research-census). Section B: game vs OSM measured before/after; '
        'C: the placement rules now in build_map3.py; D: per-shop verification table (every business on the core streets, built or not); then street-by-street game order vs OSM order.\n')
bc = open(R + '/work/data/audit/sectionBC.md').read() + open(R + '/work/data/audit/sectionC3.md').read(); d = open(R + '/work/data/audit/sectionD.md').read()
f = open(R + '/work/data/audit/sectionF.md').read()
t = open(R + '/work/data/audit/A3_r7b.md').read().replace('## AFTER r7b (runtime signs)', '## E. Street tables: game order next to OSM order (map r7b, signs as the running game draws them)\n\n'
    'Note: the delta in this section is measured to the STREET facade of the building that contains the OSM point. Since r7b (rule 21) surveyed shops inside arcades / facing '
    'courtyards stand on the wall next to their survey point instead, so by this metric they count as "> 10 m" although their sign is 0.3–3 m from the OSM node '
    '(map metric, sign facade point vs OSM point: median 2.8 m, > 4 m 104 of 343). Tables made by tools/data/placement_audit.py from the runtime dump work/data/audit/ra_copy_r7b.json.', 1)
open(R + '/docs/research/PLACEMENT_AUDIT_DATA.md', 'w').write(head + bc + '\n' + d + '\n' + t + '\n\n' + f)
print('written')
