"""Japanese-candlestick bots 184-208 (user 12-08 08:52Z: 25 bots, each a different candlestick formula, alone or candle + one condition).
Judged on LIVE lab data only (no history run). Pre-registered 12-08 ~09:00Z by James before any run; George copies VERBATIM.
Same interface as shadow/guides_146.py: signals_candles(tk, bars, prev_close, avg_vol, now) -> {bot: (entry_bar 'HH:MM', entry, stop, target, None)}
and the exit walk = guides_146.guide_walk (stop first, gap-through at open, entry-bar target needs close >= target, else 15:55 price).
Common rules for all 25: universe as bots 33-44 (gap>=5% vs daily prev close, open $1-20, avg_vol>=100k, common shares), long only,
pattern on CLOSED 5m bars, signal bar = the pattern's last bar k (k >= 2, i.e. from the 09:40 bar), entry = BUY-STOP 1 tick-free at the high of bar k,
valid on bar k+1 only (Nison: wait for confirmation; price = max(high_k, open_k+1)); stop = lowest low of the pattern bars; target = entry + 2R;
skip if risk > 10% or < 1%; entries 09:45-15:00 ET; first signal per bot per stock; max 2 trades per bot per day by entry time; 0.2% fee.
Candle terms: body = |c-o|, range = h-l, upper = h-max(o,c), lower = min(o,c)-l, green c>o, red c<o, doji body <= 10% range,
"downtrend" = close of bar k-1 below close of bar k-4 (3-bar decline into the pattern)."""
import numpy as np, pandas as pd

# bot: (name, pattern, extra condition or '')
CANDLES = {
    184: ('C_HAMMER', 'hammer', ''),
    185: ('C_INV_HAMMER', 'inverted hammer', ''),
    186: ('C_ENGULF', 'bullish engulfing', ''),
    187: ('C_PIERCING', 'piercing line', ''),
    188: ('C_MORNING_STAR', 'morning star', ''),
    189: ('C_MORNING_DOJI', 'morning doji star', ''),
    190: ('C_3_SOLDIERS', 'three white soldiers', ''),
    191: ('C_HARAMI', 'bullish harami', ''),
    192: ('C_HARAMI_CROSS', 'bullish harami cross', ''),
    193: ('C_TWEEZER', 'tweezer bottom', ''),
    194: ('C_DRAGONFLY', 'dragonfly doji', ''),
    195: ('C_MARUBOZU', 'bullish marubozu', ''),
    196: ('C_3_INSIDE_UP', 'three inside up', ''),
    197: ('C_3_OUTSIDE_UP', 'three outside up', ''),
    198: ('C_KICKER', 'bullish kicker', ''),
    199: ('C_HAMMER_VWAP', 'hammer', 'low within 1% of VWAP or below it, close above VWAP'),
    200: ('C_ENGULF_VOL', 'bullish engulfing', 'engulfing bar volume >= 2x average of previous 6 bars'),
    201: ('C_HAMMER_DIPCH', 'hammer', 'DIPCH context: price < $2 and bar low in the bottom 30% of the day range so far'),
    202: ('C_ENGULF_LOD', 'bullish engulfing', 'pattern low is the new low of day'),
    203: ('C_MSTAR_VOL', 'morning star', 'third bar volume >= 1.5x average of previous 6 bars'),
    204: ('C_PIERCING_VWAP', 'piercing line', 'pattern low below VWAP, second bar closes above VWAP'),
    205: ('C_HAMMER_GAP15', 'hammer', 'gap >= 15%'),
    206: ('C_ENGULF_EARLY', 'bullish engulfing', 'pattern completes 09:40-10:30 only'),
    207: ('C_ANY_BULL_R10', 'first of: hammer, engulfing, piercing, morning star', 'exit stop 10% / target 20% instead of pattern stop / 2R'),
    208: ('C_DRAGONFLY_SUPPORT', 'dragonfly doji', 'low within 1% of premarket low, prior day close or VWAP (support)'),
}

def signals_candles(tk, b, prev_close, avg_vol, now=None):
    pm = b[b.index.hour * 60 + b.index.minute < 570]; r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    if now is not None: r = r[r.index + pd.Timedelta(minutes=5) <= now]
    if len(r) < 4: return {}
    o, h, l, c, v = [r[k].values.astype(float) for k in ['Open', 'High', 'Low', 'Close', 'Volume']]
    tm = np.array([t.hour * 60 + t.minute for t in r.index]); T = [t.strftime('%H:%M') for t in r.index]; n = len(c)
    pc, av = prev_close, avg_vol; gap = o[0] / pc - 1 if pc == pc and pc else np.nan; price = o[0]
    if '-' in tk or '.' in tk or (len(tk) == 5 and tk[-1] in 'WUR'): return {}
    if not (pc == pc and gap >= 0.05 and 1 <= price <= 20 and av == av and av >= 100000): return {}
    vw = np.cumsum((h + l + c) / 3 * v) / np.maximum(np.cumsum(v), 1)
    hod = np.maximum.accumulate(h); lod = np.minimum.accumulate(l)
    pml = pm.Low.min() if len(pm) else np.nan
    body = abs(c - o); rng = np.maximum(h - l, 1e-12); up = h - np.maximum(o, c); lo = np.minimum(o, c) - l
    G = c > o; R = c < o; doji = body <= 0.10 * rng
    v6 = pd.Series(v).rolling(6).mean().shift(1).values
    dn = lambda k: k >= 4 and c[k - 1] < c[k - 4]
    # pattern detectors: return number of pattern bars (pattern ends at k) or 0
    def hammer(k): return 1 if dn(k) and lo[k] >= 2 * max(body[k], 1e-9) and up[k] <= 0.3 * rng[k] and not doji[k] else 0
    def inv_hammer(k): return 1 if dn(k) and up[k] >= 2 * max(body[k], 1e-9) and lo[k] <= 0.3 * rng[k] and not doji[k] else 0
    def engulf(k): return 2 if dn(k) and R[k - 1] and G[k] and o[k] <= c[k - 1] and c[k] >= o[k - 1] and body[k] > body[k - 1] else 0
    def piercing(k): return 2 if dn(k) and R[k - 1] and body[k - 1] >= 0.6 * rng[k - 1] and G[k] and o[k] <= c[k - 1] and (o[k - 1] + c[k - 1]) / 2 < c[k] < o[k - 1] else 0
    def mstar(k, need_doji=False):
        if k < 2 or not dn(k - 1): return 0
        if not (R[k - 2] and body[k - 2] >= 0.6 * rng[k - 2]): return 0
        small = doji[k - 1] if need_doji else body[k - 1] <= 0.3 * body[k - 2]
        return 3 if small and max(o[k - 1], c[k - 1]) <= c[k - 2] * 1.002 and G[k] and c[k] >= (o[k - 2] + c[k - 2]) / 2 else 0
    def soldiers(k): return 3 if k >= 3 and all(G[k - j] and body[k - j] >= 0.5 * rng[k - j] and up[k - j] <= 0.3 * rng[k - j] for j in range(3)) and c[k] > c[k - 1] > c[k - 2] and o[k - 1] > o[k - 2] and o[k] > o[k - 1] and c[k - 3] < c[k - 2] else 0
    def harami(k, cross=False):
        if not (dn(k) and R[k - 1] and body[k - 1] >= 0.6 * rng[k - 1]): return 0
        inside = max(o[k], c[k]) <= o[k - 1] and min(o[k], c[k]) >= c[k - 1]
        return 2 if inside and ((doji[k]) if cross else (G[k] and not doji[k])) else 0
    def tweezer(k): return 2 if dn(k) and R[k - 1] and G[k] and abs(l[k] - l[k - 1]) <= 0.002 * l[k] else 0
    def dragonfly(k): return 1 if doji[k] and lo[k] >= 0.7 * rng[k] and up[k] <= 0.1 * rng[k] and (dn(k) or l[k] <= lod[k - 1]) else 0
    def marubozu(k): return 1 if G[k] and body[k] >= 0.95 * rng[k] and rng[k] >= 1.5 * np.mean(rng[max(0, k - 6):k]) else 0
    def in3(k): return 3 if harami(k - 1) and c[k] > c[k - 1] and c[k] > o[k - 2] else 0
    def out3(k): return 3 if engulf(k - 1) and G[k] and c[k] > c[k - 1] else 0
    def kicker(k): return 2 if R[k - 1] and G[k] and o[k] >= o[k - 1] and body[k] >= 0.6 * rng[k] and body[k - 1] >= 0.6 * rng[k - 1] else 0
    def anybull(k): return hammer(k) or engulf(k) or piercing(k) or mstar(k)
    S = {}
    def try_bot(bot, k, nb, r10=False):
        if bot in S or nb == 0 or k + 1 >= n or k < 2: return
        i = k + 1
        if tm[i] < 585 or tm[i] > 900 or tm[i] >= 955 or not h[i] > h[k]: return
        e = max(h[k], o[i]); st = l[k - nb + 1:k + 1].min()
        if r10: st, tg = e * 0.90, e * 1.20
        else: tg = e + 2 * (e - st)
        risk = (e - st) / e
        if not (st < e) or risk > 0.1001 or risk < 0.01: return
        S[bot] = (T[i], float(e), float(st), float(tg), None)
    for k in range(2, n - 1):
        hm_, en, pi, ms = hammer(k), engulf(k), piercing(k), mstar(k)
        try_bot(184, k, hm_); try_bot(185, k, inv_hammer(k)); try_bot(186, k, en); try_bot(187, k, pi)
        try_bot(188, k, ms); try_bot(189, k, mstar(k, True)); try_bot(190, k, soldiers(k)); try_bot(191, k, harami(k))
        try_bot(192, k, harami(k, True)); try_bot(193, k, tweezer(k)); dr = dragonfly(k); try_bot(194, k, dr)
        try_bot(195, k, marubozu(k)); try_bot(196, k, in3(k) if k >= 3 else 0); try_bot(197, k, out3(k) if k >= 3 else 0); try_bot(198, k, kicker(k))
        if hm_ and l[k] <= vw[k] * 1.01 and c[k] > vw[k]: try_bot(199, k, hm_)
        if en and v6[k] == v6[k] and v[k] >= 2 * v6[k]: try_bot(200, k, en)
        if hm_ and price < 2 and l[k] <= lod[k] + 0.3 * (hod[k] - lod[k]): try_bot(201, k, hm_)
        if en and min(l[k], l[k - 1]) <= lod[k]: try_bot(202, k, en)
        if ms and v6[k] == v6[k] and v[k] >= 1.5 * v6[k]: try_bot(203, k, ms)
        if pi and min(l[k], l[k - 1]) < vw[k] and c[k] > vw[k]: try_bot(204, k, pi)
        if hm_ and gap >= 0.15: try_bot(205, k, hm_)
        if en and 580 <= tm[k] <= 630: try_bot(206, k, en)
        ab = anybull(k)
        if ab: try_bot(207, k, ab, r10=True)
        if dr and any(x == x and abs(l[k] - x) <= 0.01 * x for x in (pml, pc, vw[k])): try_bot(208, k, dr)
    return S
