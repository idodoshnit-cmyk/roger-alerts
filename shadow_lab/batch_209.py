"""Pre-open meeting A (12-08 ~10:20Z): bots 209-233, themes = premarket levels, opening structure, range compression, chart patterns, round numbers, time of day.
Pre-registered before any run; LIVE judgment only. George copies VERBATIM (uses batch_common.py)."""
import numpy as np
from batch_common import prep, Book, hm

BOTS = {
    209: ('A_PMH_RETEST', 'premarket', 'after the first close above the premarket high, the first bar whose low comes within 0.5% of PMH (or below) and closes above PMH: buy close; stop = that low; 2R'),
    210: ('A_PML_RECLAIM', 'premarket', 'a bar trades below the premarket low, then the first close back above PML: buy close; stop = session low; target = PMH if > +2%, else 2R'),
    211: ('A_PM_MID_HOLD', 'premarket', 'open above the premarket midpoint; first bar that touches the midpoint and closes above it: buy close; stop = bar low; 2R'),
    212: ('A_GAP_FULLFILL_REV', 'gap', 'price fills the whole gap (low <= prev close), then a close >= prev close x 1.01: buy close; stop = low since fill; 2R'),
    213: ('A_OPEN_FLUSH_RECOVER', 'opening', 'first 3 bars fall >= 5% from the open (low), then the first close above the 09:30 open: buy close; stop = LOD; 2R'),
    214: ('A_FIRSTBAR_INSIDE_BO', 'opening', 'bar 2 is inside bar 1; buy-stop above bar 1 high (valid until 10:30); stop = bar 1 low; 2R'),
    215: ('A_NR4_BO', 'compression', 'from 10:00: bar with the narrowest range of the last 4; buy-stop above its high next bar; stop its low; 2R'),
    216: ('A_NR7_BO', 'compression', 'from 10:00: narrowest range of the last 7; buy-stop above its high next bar; stop its low; 2R'),
    217: ('A_TRIPLE_INSIDE_BO', 'compression', '3 consecutive inside bars (each inside the previous); buy-stop above the mother bar high (valid 3 bars); stop mother low; 2R'),
    218: ('A_WRB_FOLLOW', 'range expansion', 'bar range >= 3x avg of previous 6, green, closes in its top 20%: buy-stop above its high next bar; stop its midpoint; 2R'),
    219: ('A_VOL_DRYUP_BO', 'volume', 'from 10:00: 3 bars each with volume < 50% of avg6 and combined range < 3%: buy-stop above their high (valid 2 bars); stop their low; 2R'),
    220: ('A_CLIMAX_REV', 'volume', 'from bar 4: highest-volume bar of the last 12 (excluding bar 1), >= 2x the previous 6 bars\' avg, red, makes the LOD and has lower wick >= 40% of range: buy-stop above its high (valid 3 bars); stop its low; 2R'),
    221: ('A_SECOND_WIND', 'time of day', '11:00-14:30: a new high of day on a bar with volume >= the average 09:30-10:30 bar volume: buy close; stop = low of last 3 bars; 2R'),
    222: ('A_LUNCH_RANGE_BO', 'time of day', 'range of the 12:00-12:55 bars; from 13:00 the first break above it: buy-stop at the range high; stop = range low; 2R'),
    223: ('A_THREE_PUSH_LOW', 'exhaustion', 'three successive swing lows each lower, with falling volume at each low; buy-stop above the third low bar\'s high (valid 2 bars); stop third low; 2R'),
    224: ('A_DOUBLE_TOP_BREAK', 'chart pattern', 'two highs within 0.5% of each other (>= 4 bars apart, both = HOD at the time); buy-stop 0.1% above the higher one; stop = lowest low between; 2R'),
    225: ('A_DOUBLE_BOTTOM_W', 'chart pattern', 'two lows within 1% (>= 4 bars apart, first = LOD); buy-stop above the highest high between them; stop = lower low; 2R'),
    226: ('A_INV_HEAD_SHOULDERS', 'chart pattern', 'three swing lows L1 > L2 < L3 with L1, L3 within 2% and above L2; buy-stop above the neckline (highest high between L1 and L3); stop L3; 2R'),
    227: ('A_CUP_HANDLE', 'chart pattern', 'HOD (cup left lip), dip 5-25%, recovery to within 1% of the lip, then a 1-4 bar handle holding the upper half; buy-stop above the lip; stop handle low; 2R'),
    228: ('A_ROUND_RECLAIM', 'round number', 'a bar dips below a whole or half dollar (x.00 / x.50) and closes back above it: buy close; stop = bar low; 2R (price >= $2 only)'),
    229: ('A_ROUND_BREAK_VOL', 'round number', 'first close above the nearest whole/half dollar above the open with volume >= 1.5x avg6: buy close; stop = 3% below the level; 2R (price >= $2)'),
    230: ('A_PM_DIP_ABOVE_PC', 'time of day', 'at 14:00 the close is in the bottom 20% of the day range but still >= prev close x 1.03: buy at 14:00; stop 7%; target = 50% of the day range'),
    231: ('A_STRONG_1500', 'time of day', 'at 15:00 the close is within 2% of HOD and above VWAP: buy at 15:00; stop = VWAP (cap 5%); hold to the 15:55 price'),
    232: ('A_THREE_GREEN_OPEN', 'opening', 'the first 3 bars are all green with higher closes: buy at the 3rd close; stop = bar 1 low; 2R'),
    233: ('A_THREE_RED_REV', 'opening', 'the first 3 bars are all red, the 4th closes above the 3rd bar high: buy close; stop = LOD; 2R'),
}
WIN = {214: ('09:40', '10:30'), 230: ('14:00', '14:10'), 231: ('15:00', '15:10'), 221: ('11:00', '14:30'), 222: ('13:00', '15:30')}

def swings_low(l, k, w=2):
    return [i for i in range(w, k - w + 1) if l[i] == min(l[i - w:i + w + 1])]
def swings_high(h, k, w=2):
    return [i for i in range(w, k - w + 1) if h[i] == max(h[i - w:i + w + 1])]

def signals(tk, b, prev_close, avg_vol, now=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None: return {}
    o, h, l, c, v, n, tm = X['o'], X['h'], X['l'], X['c'], X['v'], X['n'], X['tm']
    vw, hod, lod, pmh, pml, rng, v6, r6, pc = X['vw'], X['hod'], X['lod'], X['pmh'], X['pml'], X['rng'], X['v6'], X['r6'], X['pc']
    B = Book(X, WIN)
    # 209
    if pmh == pmh:
        brk = next((i for i in range(n) if c[i] > pmh), None)
        if brk is not None:
            for k in range(brk + 1, n - 1):
                if l[k] <= pmh * 1.005 and c[k] > pmh and B.close(209, k, l[k], R=2): break
    # 210
    if pml == pml:
        below = next((i for i in range(n) if l[i] < pml), None)
        if below is not None:
            for k in range(below, n - 1):
                if c[k] > pml and k > below or (k == below and c[k] > pml):
                    st = lod[k]; tg = pmh if pmh == pmh and pmh > c[k] * 1.02 else np.nan
                    B.close(210, k, st, tg, R=None if tg == tg else 2); break
    # 211
    if pmh == pmh and pml == pml:
        mid = (pmh + pml) / 2
        if o[0] > mid:
            for k in range(n - 1):
                if l[k] <= mid and c[k] > mid and B.close(211, k, l[k], R=2): break
    # 212
    f = next((i for i in range(n) if l[i] <= pc), None)
    if f is not None:
        for k in range(f, n - 1):
            if c[k] >= pc * 1.01 and B.close(212, k, l[f:k + 1].min(), R=2): break
    # 213
    if n > 4 and l[:3].min() <= o[0] * 0.95:
        for k in range(3, n - 1):
            if c[k] > o[0] and B.close(213, k, lod[k], R=2): break
    # 214
    if n > 2 and h[1] <= h[0] and l[1] >= l[0]:
        for i in range(2, n):
            if tm[i] > hm('10:30'): break
            if h[i] > h[0]: B.put(214, i, max(h[0], o[i]), max(l[0], max(h[0], o[i]) * 0.9), max(h[0], o[i]) + 2 * (max(h[0], o[i]) - max(l[0], max(h[0], o[i]) * 0.9))); break
    # 215 / 216
    for k in range(7, n - 1):
        if tm[k] < hm('10:00'): continue
        if 215 not in B.S and rng[k] == min(rng[k - 3:k + 1]): B.stop_buy(215, k, h[k], l[k])
        if 216 not in B.S and rng[k] == min(rng[k - 6:k + 1]): B.stop_buy(216, k, h[k], l[k])
    # 217
    for k in range(3, n - 1):
        if all(h[k - j] <= h[k - j - 1] and l[k - j] >= l[k - j - 1] for j in range(3)):
            m = k - 3
            if B.stop_buy(217, k, h[m], l[m], valid=3): break
    # 218
    for k in range(6, n - 1):
        if rng[k] >= 3 * r6[k] and c[k] > o[k] and (h[k] - c[k]) <= 0.2 * rng[k] and B.stop_buy(218, k, h[k], (h[k] + l[k]) / 2): break
    # 219
    for k in range(8, n - 1):
        if tm[k] < hm('10:00'): continue
        w = slice(k - 2, k + 1)
        if (v[w] < 0.5 * v6[k - 2]).all() and (h[w].max() / l[w].min() - 1) < 0.03 and B.stop_buy(219, k, h[w].max(), l[w].min(), valid=2): break
    # 220
    for k in range(1, n - 1):
        if k >= 3 and v[k] == v[max(1, k - 11):k + 1].max() and v[k] >= 2 * np.nanmean(v[max(1, k - 6):k]) and c[k] < o[k] and l[k] <= lod[k] and (min(o[k], c[k]) - l[k]) >= 0.4 * rng[k]:
            if B.stop_buy(220, k, h[k], l[k], valid=3): break
    # 221
    mv = v[(tm >= 570) & (tm < 630)].mean() if (tm < 630).any() else np.nan
    for k in range(1, n - 1):
        if hm('10:55') <= tm[k] <= hm('14:25') and h[k] > hod[k - 1] and mv == mv and v[k] >= mv:
            if B.close(221, k, l[max(0, k - 2):k + 1].min(), R=2): break
    # 222
    lw = (tm >= 720) & (tm <= 775)
    if lw.sum() >= 10:
        lh, ll = h[lw].max(), l[lw].min(); k0 = int(np.where(lw)[0][-1])
        for i in range(k0 + 1, n):
            if h[i] > lh: e = max(lh, o[i]); B.put(222, i, e, ll, e + 2 * (e - ll)); break
    # 223
    for k in range(8, n - 1):
        sw = swings_low(l, k - 1)
        if len(sw) >= 3:
            a, b_, c_ = sw[-3:]
            if l[a] > l[b_] > l[c_] and v[a] > v[b_] > v[c_] and k - c_ <= 3:
                if B.stop_buy(223, k, h[c_], l[c_], valid=2): break
    # 224
    for k in range(6, n - 1):
        sh = [i for i in swings_high(h, k - 1) if h[i] >= hod[i] * 0.999]
        if len(sh) >= 2 and sh[-1] - sh[-2] >= 4 and abs(h[sh[-1]] / h[sh[-2]] - 1) <= 0.005:
            top = max(h[sh[-1]], h[sh[-2]]); st = l[sh[-2]:sh[-1] + 1].min()
            if c[k] < top and B.stop_buy(224, k, top * 1.001, st, valid=3): break
    # 225
    for k in range(6, n - 1):
        sl = swings_low(l, k - 1)
        if len(sl) >= 2 and sl[-1] - sl[-2] >= 4 and l[sl[-2]] <= lod[sl[-2]] and abs(l[sl[-1]] / l[sl[-2]] - 1) <= 0.01:
            pk = h[sl[-2]:sl[-1] + 1].max()
            if c[k] < pk and B.stop_buy(225, k, pk, min(l[sl[-1]], l[sl[-2]]), valid=3): break
    # 226
    for k in range(10, n - 1):
        sl = swings_low(l, k - 1)
        if len(sl) >= 3:
            a, b_, c_ = sl[-3:]
            if l[b_] < l[a] and l[b_] < l[c_] and abs(l[a] / l[c_] - 1) <= 0.02:
                neck = h[a:c_ + 1].max()
                if c[k] < neck and B.stop_buy(226, k, neck, l[c_], valid=3): break
    # 227
    for k in range(8, n - 1):
        ip = int(np.argmax(h[:k - 3])) if k > 4 else 0; lip = h[ip]; seg = l[ip:k + 1]; dip = seg.min() / lip - 1
        if -0.25 <= dip <= -0.05:
            ib = ip + int(np.argmin(seg)); rec = [j for j in range(ib + 1, k + 1) if h[j] >= lip * 0.99]
            if rec:
                j = rec[0]; hd = l[j:k + 1]
                if 1 <= k - j + 1 <= 4 and hd.min() >= (lip + seg.min()) / 2 and h[j:k + 1].max() <= lip * 1.001:
                    if B.stop_buy(227, k, lip, hd.min(), valid=2): break
    # 228 / 229
    if X['price'] >= 2:
        for k in range(1, n - 1):
            lv = np.floor(h[k] * 2) / 2
            if 228 not in B.S and l[k] < lv < c[k] and lv > 0: B.close(228, k, l[k], R=2)
        lv0 = np.ceil(o[0] * 2) / 2 + (0.5 if np.ceil(o[0] * 2) / 2 == o[0] else 0)
        for k in range(1, n - 1):
            if c[k] > lv0 and v6[k] == v6[k] and v[k] >= 1.5 * v6[k]:
                B.close(229, k, lv0 * 0.97, R=2); break
    # 230
    k = next((i for i in range(n) if tm[i] == hm('13:55')), None)
    if k is not None and k + 1 < n:
        rg = hod[k] - lod[k]
        if rg > 0 and c[k] <= lod[k] + 0.2 * rg and c[k] >= pc * 1.03: B.close(230, k, c[k] * 0.93, c[k] + 0.5 * rg)
    # 231
    k = next((i for i in range(n) if tm[i] == hm('14:55')), None)
    if k is not None and k + 1 < n and c[k] >= hod[k] * 0.98 and c[k] > vw[k]:
        B.close(231, k, max(vw[k], c[k] * 0.95))
    # 232 / 233
    if n > 3 and all(c[j] > o[j] for j in range(3)) and c[2] > c[1] > c[0]: B.close(232, 2, l[0], R=2)
    if n > 4 and all(c[j] < o[j] for j in range(3)) and c[3] > h[2]: B.close(233, 3, lod[3], R=2)
    return B.S
