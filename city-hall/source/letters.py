"""One-line lettering for City Hall Jerusalem. Letter height 100, top y=0, baseline y=100. Words are laid out right to left."""
import math
def tangent(px, py, cx, cy, r, side):
    d = math.hypot(px - cx, py - cy); a = math.atan2(py - cy, px - cx); b = math.acos(r / d) * side
    return cx + r * math.cos(a + b), cy + r * math.sin(a + b)
sx, sy = tangent(44, 0, 32, 68, 32, -1)
G = {  # width, path, (left gap class, right gap class) : r = round, s = straight, o = open
 'ס': (100, 'M50 0A50 50 0 1 1 49.99 0Z', 'rr'),
 'י': (13, 'M0 0H3A10 10 0 0 1 13 10V45', 'os'),
 'ו': (13, 'M0 0H3A10 10 0 0 1 13 10V100', 'os'),
 'ט': (94, 'M0 0V53A47 47 0 0 0 94 53V45A45 45 0 0 0 49 0', 'sr'),
 'ה': (80, 'M0 0H56A24 24 0 0 1 80 24V100M8 40V100', 'ss'),
 'ל': (68, 'M0 -62V0H46A22 22 0 0 1 68 22C68 58 48 86 20 100', 'so'),
 'ב': (80, 'M6 0H44A24 24 0 0 1 68 24V100M0 100H80', 'os'),
 'ר': (64, 'M0 0H36A28 28 0 0 1 64 28V100', 'os'),
 'מ': (92, 'M0 0L22 36M10 100L22 36C28 13 42 0 58 0C80 0 92 16 92 38V100H50', 'os'),
 'צ': (76, 'M4 0L66 68A19 19 0 0 1 52 100H0M76 0V10C76 31 64 43 44 43.8', 'or'),
 'ח': (82, 'M8 100V0M0 0H58A24 24 0 0 1 82 24V100', 'ss'),
 'נ': (42, 'M12 0H26A16 16 0 0 1 42 16V100H0', 'os'),
 'ת': (92, 'M0 100H4A16 16 0 0 0 20 84V0M10 0H68A24 24 0 0 1 92 24V100', 'os'),
 'ף': (70, 'M20 40H0V16A16 16 0 0 1 16 0H46A24 24 0 0 1 70 24V134', 'ss'),
 'ק': (78, 'M0 0H54A24 24 0 0 1 78 24C78 58 64 80 42 94M9 38V134', 'oo'),
 'ש': (100, 'M0 0V50A50 50 0 0 0 100 50V0M50 0V14C50 40 34 58 3 66', 'ss'),
 'ם': (82, 'M0 100V0H58A24 24 0 0 1 82 24V100Z', 'ss'),
 '0': (70, 'M35 0C56 0 70 20 70 50S56 100 35 100S0 80 0 50S14 0 35 0Z', 'rr'),
 '1': (24, 'M0 20L24 0V100', 'os'),
 '2': (62, 'M2 29.5A29.5 29.5 0 0 1 61 29.5C61 43.5 53 53.5 44 61.5L0 100H62', 'oo'),
 '3': (53, 'M3 18A23.6 23.6 0 1 1 25.6 47.2H21M25.6 47.2H26.4A26.4 26.4 0 1 1 .6 79', 'or'),
 '5': (62, 'M54 0H14L8 44.6A32 32 0 1 1 0 79.6', 'or'),
 '6': (64, f'M44 0L{sx:.2f} {sy:.2f}M32 36A32 32 0 1 1 31.99 36Z', 'rr'),
 '7': (58, 'M0 0H58L18 100', 'oo'),
 '8': (58, 'M29 0A23.5 23.5 0 1 1 28.99 0ZM29 47A26.5 26.5 0 1 1 28.99 47Z', 'rr'),
 '9': (64, f'M{64-44} 100L{64-sx:.2f} {100-sy:.2f}M32 0A32 32 0 1 1 31.99 0Z', 'rr'),
 '+': (42, 'M21 35V77M0 56H42', 'oo'),
 '-': (24, 'M0 54H24', 'oo'),
 '₪': (88, 'M0 100V0H36A24 24 0 0 1 60 24V66M28 34V100H64A24 24 0 0 0 88 76V0', 'ss'),
 '$': (57, 'M0 100V35H23.4A15.6 15.6 0 0 1 39 50.6V78M18.2 57.1V100H41.6A15.6 15.6 0 0 0 57.2 84.4V35', 'ss'),  # small shekel sign
 ',': (6, 'M6 92V100L0 116', 'oo')}
GAP = {'ss': 34, 'sr': 27, 'rs': 27, 'rr': 20, 'os': 29, 'so': 29, 'or': 23, 'ro': 23, 'oo': 24}
KERN = {('ו', 'ו'): 2, ('ל', 'ו'): -6, ('ו', 'ה'): 0, ('י', 'ט'): -2, ('ט', 'י'): 0, ('ל', 'י'): -6, ('ק', 'ש'): -2, ('ר', 'ב'): -4, ('9', '7'): -9, ('7', '2'): -13, ('9', '3'): -8, ('5', '2'): -4, ('3', '0'): 4, ('6', '0'): 2, ('0', '9'): 2, ('0', '0'): 3, ('+', '9'): -4, ('2', '-'): -4, ('-', '8'): -4, ('5', ','): -11, (',', '0'): -5, ('1', '3'): -2, ('י', 'צ'): -7, ('ו', 'צ'): -4, ('ר', 'ש'): -4, ('ת', 'ר'): -4, ('ר', 'י'): -4}
def lay(word, ltr=False, space=58, track=0):
    """returns [(glyph, x)], width; the list goes left to right"""
    seq = list(word) if ltr else list(word)[::-1]; x = 0; out = []; prev = None
    for c in seq:
        if c == ' ': x += space; prev = None; continue
        w, p, cl = G[c]
        if prev is not None: x += GAP[G[prev][2][1] + cl[0]] + KERN.get((prev, c) if ltr else (prev, c), 0) + track
        out.append((c, x)); x += w; prev = c
    return out, x
def shift(p, dx):
    """absolute path moved right by dx (only the commands used above)"""
    import re
    o = []; 
    for cmd, arg in re.findall(r'([MLHVCSAZ])([^MLHVCSAZ]*)', p):
        n = [float(q) for q in re.findall(r'-?\d*\.?\d+', arg)]
        if cmd in 'MLCS': n = [v + dx if i % 2 == 0 else v for i, v in enumerate(n)]
        elif cmd == 'H': n = [v + dx for v in n]
        elif cmd == 'A': n = [v + dx if i % 7 == 5 else v for i, v in enumerate(n)]
        o.append(cmd + ' '.join(f'{v:.2f}'.rstrip('0').rstrip('.') for v in n))
    return ''.join(o)
def path(word, **k):
    l, w = lay(word, **k); return ''.join(shift(G[c][1], x) for c, x in l), w
