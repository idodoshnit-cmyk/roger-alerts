"""Pre-open meeting B (12-08 ~11:00Z): bots 234-258. Themes = multi-timeframe, Heikin-Ashi, Ichimoku, channels (Keltner/Donchian/ATR),
VWAP bands and anchored VWAP, momentum acceleration, z-score reversion, and NEW EXIT STYLES (chandelier trail, time stop, break-even close, VWAP-trail)
on top of entries already in the lab. Pre-registered before any run; LIVE judgment only. George copies VERBATIM (uses batch_common.py)."""
import numpy as np, pandas as pd
from batch_common import prep, Book, hm

BOTS = {
    234: ('B_MTF15_PULLBACK', 'multi-timeframe', '15m bars (3x5m, aligned to 09:30): last 2 closed 15m bars green and above 15m EMA9; a 5m bar pulls back to the 5m EMA20 and closes above it: buy close; stop = that 5m low; 2R'),
    235: ('B_MTF30_BREAK', 'multi-timeframe', 'first close of a 5m bar above the high of the first 30m bar (09:30-10:00) while the 30m bar was green and the day is above VWAP: buy close; stop = 30m bar midpoint; 2R'),
    236: ('B_MTF15_INSIDE', 'multi-timeframe', 'a closed 15m bar is inside the previous 15m bar; buy-stop above the mother 15m high (valid 3 5m bars); stop = mother low; 2R'),
    237: ('B_HA_FLIP', 'Heikin-Ashi', 'Heikin-Ashi on 5m: first green HA bar with no lower wick after >= 3 red HA bars: buy close; stop = low of the last 3 bars; exit at the first red HA bar'),
    238: ('B_HA_TREND_RIDE', 'Heikin-Ashi', 'from 10:00: 3 consecutive green HA bars with no lower wick and close > VWAP: buy close; stop = 3-bar low; exit at the first red HA bar'),
    239: ('B_ICHI_TK_CROSS', 'Ichimoku', 'Ichimoku (9/26/52 on 5m, no displacement of the cloud used for entry): tenkan crosses above kijun with close above both: buy close; stop = kijun (cap 10%); exit close < kijun'),
    240: ('B_ICHI_KIJUN_BOUNCE', 'Ichimoku', 'tenkan > kijun; a bar\'s low touches kijun (within 0.3%) and closes above it: buy close; stop = 1% below kijun; 2R'),
    241: ('B_KELTNER_BREAK', 'channel', 'close above the upper Keltner band (EMA20 + 2 x ATR14) for the first time today after 10:00: buy close; stop = EMA20; exit close < EMA20'),
    242: ('B_KELTNER_LOW_REV', 'channel', 'close below the lower Keltner band (EMA20 - 2 x ATR14), then the next close back inside: buy close; stop = low of the two; target = EMA20'),
    243: ('B_DONCHIAN12_BO', 'channel', 'from 10:30: 12-bar (1h) Donchian breakout (high > highest high of previous 12): buy-stop at that level; stop = lowest low of previous 12 (cap 10%); exit at a close below the 6-bar low'),
    244: ('B_ATR_CHANNEL_SQUEEZE', 'channel', 'ATR14 at its lowest of the day (after 10:30) and below 60% of the 09:30-10:30 average bar range; buy-stop above the 3-bar high; stop = 3-bar low; 3R'),
    245: ('B_VWAP_1SD_PULL', 'VWAP bands', 'in an uptrend (close above VWAP+1sd for >= 3 of the last 6 bars), the first bar that touches VWAP+1sd from above and closes above it: buy close; stop = VWAP; 2R'),
    246: ('B_VWAP_3SD_REV', 'VWAP bands', 'a close below VWAP - 3 sd, then the first green bar: buy close; stop = its low (cap 10%); target = VWAP - 1 sd'),
    247: ('B_AVWAP_LOD_RECLAIM', 'anchored VWAP', 'VWAP anchored at the low-of-day bar (once the LOD is >= 6 bars old); first close above the HOD-anchored VWAP while above the LOD-anchored VWAP: buy close; stop = LOD-anchored VWAP; 2R'),
    248: ('B_AVWAP_HOD_BREAK', 'anchored VWAP', 'VWAP anchored at the high-of-day bar; after >= 6 bars below it, the first close above the HOD-anchored VWAP: buy close; stop = low of last 3 bars; target = HOD'),
    249: ('B_ROC_ACCEL', 'momentum acceleration', 'ROC(3) > 0, ROC(3) rising for 3 bars in a row, volume rising for 3 bars, close > VWAP: buy close; stop = 3-bar low; 2R'),
    250: ('B_ZSCORE_REV', 'z-score', 'z = (close - SMA20)/std20 below -2.5, then the first bar with z back above -2: buy close; stop = lowest low of last 3 (cap 10%); target = SMA20'),
    251: ('B_ZSCORE_MOM', 'z-score', 'from 10:30: z crosses above +2 for the first time with volume >= 1.5x avg6: buy close; stop = SMA20; exit when z < 0'),
    252: ('B_DIPCH_CHANDELIER', 'exit style', 'bot 44 DIPCH entry (price < $2, 10:25 close in the bottom 30% of the 09:30-10:30 range, buy at 10:30), stop 10%, no target, chandelier exit: close < highest high since entry - 3 x ATR14'),
    253: ('B_DIPCH_TIMESTOP', 'exit style', 'DIPCH entry, stop 10%, target 30%, time stop: exit at the close 12 bars (1 hour) after entry if not stopped/targeted'),
    254: ('B_DIPCH_BE', 'exit style', 'DIPCH entry, stop 10%, target 30%, break-even rule: after any close >= +8%, exit at the first close below entry'),
    255: ('B_DIPCH_VWAPTRAIL', 'exit style', 'DIPCH entry, stop 10%, no target, exit at the first close below VWAP after a close above VWAP'),
    256: ('B_ROGERLIKE_CHANDELIER', 'exit style', 'first 5m close above VWAP that is a new HOD after 09:45 with volume >= 1.5x avg6 (momentum entry), stop 10%, chandelier exit 3 x ATR14'),
    257: ('B_GAP_RATIO_STRONG', 'relative strength', 'at 10:00: close / open >= 1 + gap/2 (stock gains at least half its gap again after the open) and close above VWAP: buy at 10:00; stop = VWAP (cap 10%); 2R'),
    258: ('B_PM_RS_HOLD', 'relative strength', 'at 10:00: the 09:30-10:00 low never went below the premarket high (pre-market breakout held) and close > PMH x 1.02: buy at 10:00; stop = PMH; 2R'),
}
WIN = {257: ('10:00', '10:10'), 258: ('10:00', '10:10'), 252: ('10:30', '10:40'), 253: ('10:30', '10:40'), 254: ('10:30', '10:40'), 255: ('10:30', '10:40')}

def atr(h, l, c, n=14):
    pc = np.r_[c[0], c[:-1]]; tr = np.maximum(h - l, np.maximum(abs(h - pc), abs(l - pc)))
    return pd.Series(tr).ewm(alpha=1 / n, adjust=False).mean().values

def signals(tk, b, prev_close, avg_vol, now=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None: return {}
    o, h, l, c, v, n, tm = X['o'], X['h'], X['l'], X['c'], X['v'], X['n'], X['tm']
    vw, hod, lod, pmh, rng, v6, e9, e20, gap = X['vw'], X['hod'], X['lod'], X['pmh'], X['rng'], X['v6'], X['e9'], X['e20'], X['gap']
    B = Book(X, WIN); A14 = atr(h, l, c)
    tp = (h + l + c) / 3; vsd = np.sqrt(np.maximum(np.cumsum(tp ** 2 * v) / np.maximum(np.cumsum(v), 1) - vw ** 2, 0))
    idx = np.arange(n)
    def flags_from(i, fn):  # exit flags that depend on the entry bar i
        f = np.zeros(n, bool)
        for j in range(i + 1, n): f[j] = fn(i, j)
        return f
    # 15m / 30m bars
    m15 = [(j, min(j + 2, n - 1)) for j in range(0, n, 3) if j + 2 < n]
    H15 = np.array([h[a:z + 1].max() for a, z in m15]); L15 = np.array([l[a:z + 1].min() for a, z in m15]); C15 = np.array([c[z] for a, z in m15]); O15 = np.array([o[a] for a, z in m15])
    E15 = pd.Series(C15).ewm(span=9, adjust=False).mean().values if len(C15) else C15
    # 234
    for k in range(6, n - 1):
        q = (k + 1) // 3 - 1  # last fully closed 15m bar index
        if q >= 1 and m15[q][1] <= k and all(C15[q - j] > O15[q - j] and C15[q - j] > E15[q - j] for j in range(2)):
            if l[k] <= e20[k] * 1.002 and c[k] > e20[k] and B.close(234, k, l[k], R=2): break
    # 235
    if n > 7 and c[5] > o[0]:
        h30, l30 = h[:6].max(), l[:6].min()
        for k in range(6, n - 1):
            if c[k] > h30 and c[k] > vw[k]: B.close(235, k, (h30 + l30) / 2, R=2); break
    # 236
    for q in range(1, len(m15)):
        if H15[q] <= H15[q - 1] and L15[q] >= L15[q - 1]:
            if B.stop_buy(236, m15[q][1], H15[q - 1], L15[q - 1], valid=3): break
    # Heikin-Ashi
    hc = (o + h + l + c) / 4; ho = np.empty(n); ho[0] = (o[0] + c[0]) / 2
    for j in range(1, n): ho[j] = (ho[j - 1] + hc[j - 1]) / 2
    hh = np.maximum(h, np.maximum(ho, hc)); hl = np.minimum(l, np.minimum(ho, hc)); hg = hc > ho; nolw = np.isclose(np.minimum(ho, hc), hl)
    redha = ~hg
    for k in range(3, n - 1):
        if hg[k] and nolw[k] and redha[k - 3:k].all() and B.close(237, k, l[k - 2:k + 1].min(), np.nan, redha): break
    for k in range(3, n - 1):
        if tm[k] >= hm('10:00') and hg[k - 2:k + 1].all() and nolw[k - 2:k + 1].all() and c[k] > vw[k] and not (hg[k - 3] and nolw[k - 3]):
            if B.close(238, k, l[k - 2:k + 1].min(), np.nan, redha): break
    # Ichimoku
    mid = lambda p: (pd.Series(h).rolling(p).max() + pd.Series(l).rolling(p).min()).values / 2
    tk_, kj = mid(9), mid(26)
    for k in range(27, n - 1):
        if tk_[k] > kj[k] and tk_[k - 1] <= kj[k - 1] and c[k] > max(tk_[k], kj[k]):
            if B.close(239, k, max(kj[k], c[k] * 0.9), np.nan, c < kj): break
    for k in range(27, n - 1):
        if tk_[k] > kj[k] and l[k] <= kj[k] * 1.003 and c[k] > kj[k] and B.close(240, k, kj[k] * 0.99, R=2): break
    # Keltner
    ku, kl = e20 + 2 * A14, e20 - 2 * A14
    for k in range(20, n - 1):
        if tm[k] >= hm('10:00') and c[k] > ku[k] and not (c[:k] > ku[:k]).any():
            if B.close(241, k, e20[k], np.nan, c < e20): break
    for k in range(21, n - 1):
        if c[k - 1] < kl[k - 1] and c[k] > kl[k] and B.close(242, k, min(l[k - 1], l[k]), e20[k]): break
    # Donchian 12
    lo6 = pd.Series(l).rolling(6).min().shift(1).values
    for k in range(12, n):
        if tm[k] < hm('10:30'): continue
        hi = h[k - 12:k].max()
        if h[k] > hi:
            e = max(hi, o[k]); st = max(l[k - 12:k].min(), e * 0.9)
            B.put(243, k, e, st, np.nan, c < lo6); break
    # ATR squeeze
    ar0 = rng[:12].mean() if n > 12 else np.nan
    for k in range(13, n - 1):
        if tm[k] >= hm('10:30') and A14[k] <= A14[12:k + 1].min() and A14[k] < 0.6 * ar0:
            if B.stop_buy(244, k, h[k - 2:k + 1].max(), l[k - 2:k + 1].min(), R=3): break
    # VWAP bands
    u1 = vw + vsd
    for k in range(6, n - 1):
        if (c[k - 6:k] > u1[k - 6:k]).sum() >= 3 and l[k] <= u1[k] and c[k] > u1[k] and B.close(245, k, vw[k], R=2): break
    seen3 = False
    for k in range(3, n - 1):
        if c[k - 1] < vw[k - 1] - 3 * vsd[k - 1]: seen3 = True
        if seen3 and c[k] > o[k] and B.close(246, k, max(l[k], c[k] * 0.9), vw[k] - vsd[k]): break
    # anchored VWAPs
    def avwap(a):
        out = np.full(n, np.nan); cv = np.cumsum((tp * v)[a:]); vv = np.cumsum(v[a:]); out[a:] = cv / np.maximum(vv, 1); return out
    for k in range(8, n - 1):
        il = int(np.argmin(l[:k + 1])); ih = int(np.argmax(h[:k + 1]))
        if 247 not in B.S and k - il >= 6 and ih < k:
            al, ah = avwap(il), avwap(ih)
            if c[k] > ah[k] and c[k - 1] <= ah[k - 1] and c[k] > al[k]: B.close(247, k, al[k], R=2)
        if 248 not in B.S and k - ih >= 6:
            ah = avwap(ih)
            if (c[k - 6:k] < ah[k - 6:k]).all() and c[k] > ah[k] and hod[k] > c[k] * 1.01: B.close(248, k, l[k - 2:k + 1].min(), hod[k])
    # ROC acceleration
    roc = np.r_[np.zeros(3), c[3:] / c[:-3] - 1]
    for k in range(6, n - 1):
        if roc[k] > 0 and roc[k] > roc[k - 1] > roc[k - 2] > roc[k - 3] and v[k] > v[k - 1] > v[k - 2] and c[k] > vw[k]:
            if B.close(249, k, l[k - 2:k + 1].min(), R=2): break
    # z-score
    s20 = pd.Series(c).rolling(20).mean().values; d20 = pd.Series(c).rolling(20).std(ddof=0).values; z = (c - s20) / np.where(d20 > 0, d20, np.nan)
    low25 = False
    for k in range(20, n - 1):
        if z[k - 1] < -2.5: low25 = True
        if low25 and z[k] > -2 and B.close(250, k, max(l[k - 2:k + 1].min(), c[k] * 0.9), s20[k]): break
    for k in range(21, n - 1):
        if tm[k] >= hm('10:30') and z[k] > 2 and z[k - 1] <= 2 and v6[k] == v6[k] and v[k] >= 1.5 * v6[k] and not (z[20:k] > 2).any():
            if B.close(251, k, s20[k], np.nan, z < 0): break
    # DIPCH entry with new exits
    k25 = next((j for j in range(n) if tm[j] == hm('10:25')), None)
    if k25 is not None and k25 + 1 < n and X['price'] < 2:
        rh, rl = h[:k25 + 1].max(), l[:k25 + 1].min()
        if rh > rl and c[k25] <= rl + 0.3 * (rh - rl):
            i = k25 + 1; e = c[k25]
            B.put(252, i, e, e * 0.9, np.nan, flags_from(i, lambda i, j: c[j] < h[i:j + 1].max() - 3 * A14[j]))
            B.put(253, i, e, e * 0.9, e * 1.3, idx >= i + 12)
            B.put(254, i, e, e * 0.9, e * 1.3, flags_from(i, lambda i, j: (c[i:j] >= e * 1.08).any() and c[j] < e))
            B.put(255, i, e, e * 0.9, np.nan, flags_from(i, lambda i, j: (c[i:j] > vw[i:j]).any() and c[j] < vw[j]))
    # 256 momentum entry + chandelier
    for k in range(3, n - 1):
        if tm[k] >= hm('09:45') and c[k] > vw[k] and h[k] >= hod[k] and h[k] > hod[k - 1] and v6[k] == v6[k] and v[k] >= 1.5 * v6[k]:
            i = k + 1
            if B.put(256, i, c[k], c[k] * 0.9, np.nan, flags_from(i, lambda i, j: c[j] < h[i:j + 1].max() - 3 * A14[j])): break
    # 257 / 258 at 10:00
    k0 = next((j for j in range(n) if tm[j] == hm('09:55')), None)
    if k0 is not None and k0 + 1 < n:
        if c[k0] / o[0] >= 1 + gap / 2 and c[k0] > vw[k0]: B.close(257, k0, max(vw[k0], c[k0] * 0.9), R=2)
        if pmh == pmh and l[:k0 + 1].min() >= pmh and c[k0] > pmh * 1.02: B.close(258, k0, pmh, R=2)
    return B.S
