"""DIPCH reversal bots 346-353 (user 12-09 08:31Z: "DIPCH just buys a falling stock; make versions that buy the falling
stock only after signs it turns up again, like a liquidity sweep"). Log only, no emails, judged on LIVE data only.
Setup (all bots) = DIPCH: price < $2 and the 10:25 bar closes in the bottom 30% of the 09:30-10:25 range.
Then each bot waits (10:30-12:30) for ITS OWN reversal sign, and buys at the close of that bar (entry bar k+1 at c[k]).
Night finding 12-08: only the FIRST DIPCH trade of the day paid -> these bots are meant to be read at max 1/day.
George copies VERBATIM (uses batch_common, conds_259)."""
import numpy as np, pandas as pd
from batch_common import prep, Book
from conds_259 import _rsi

W = ('10:30', '12:30')
BOTS = {
    346: ('X_DIP_SWEEP', 'liquidity sweep: bar low takes out the day low so far, then closes back above it, green', 'stop = sweep low -0.5%; target +30%'),
    347: ('X_DIP_SWEEP_VOL', 'sweep (as 346) on >= 1.5x the 6-bar average volume', 'stop = sweep low -0.5%; target +30%'),
    348: ('X_DIP_SWEEP_GAP15', 'sweep (as 346) on a 15%+ gap stock', 'stop = sweep low -0.5%; target +30%'),
    349: ('X_DIP_HL_BREAK', 'higher low (3-bar low above the day low) then close above the prior 3-bar high', 'stop = 3-bar low; target 3R'),
    350: ('X_DIP_ENGULF', 'bullish engulfing bar while still in the bottom 40% of the day range', 'stop = engulf low; target +30%'),
    351: ('X_DIP_HAMMER_CONF', 'hammer bar, then the NEXT bar closes above the hammer high (confirmed)', 'stop = hammer low; target +30%'),
    352: ('X_DIP_RSI_DIV', 'new day low with RSI(14) higher than at the previous low (bullish divergence), then a green close', 'stop = day low -0.5%; hold to close'),
    353: ('X_DIP_EMA9_RECLAIM', 'close back above EMA9 with EMA9 rising, after closing below it for 6+ bars', 'stop = 10%; target +30%'),
}

def signals(tk, b, prev_close, avg_vol, now=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None or X['price'] >= 2: return {}
    o, h, l, c, v, n, tm, e9 = X['o'], X['h'], X['l'], X['c'], X['v'], X['n'], X['tm'], X['e9']
    k25 = np.where(tm == 625)[0]
    if not len(k25): return {}
    k0 = k25[0]; rh, rl = h[:k0 + 1].max(), l[:k0 + 1].min()
    if not (rh > rl and c[k0] <= rl + 0.3 * (rh - rl)): return {}       # DIPCH setup
    B = Book(X, {bot: W for bot in BOTS}); rng = np.maximum(h - l, 1e-12); g = c > o
    v6 = X['v6']; lodp = np.r_[np.inf, np.minimum.accumulate(l)[:-1]]      # day low BEFORE bar k
    r14 = _rsi(c); lo3 = pd.Series(l).rolling(3).min().values; hi3p = pd.Series(h).rolling(3).max().shift(1).values
    below = pd.Series((c < e9).astype(int)).rolling(6).sum().shift(1).values
    for k in range(k0 + 1, n - 1):
        sweep = l[k] < lodp[k] and c[k] > lodp[k] and g[k]
        if sweep:
            st = l[k] * 0.995
            B.put(346, k + 1, c[k], st, c[k] * 1.30)
            if v6[k] == v6[k] and v[k] >= 1.5 * v6[k]: B.put(347, k + 1, c[k], st, c[k] * 1.30)
            if X['gap'] >= 0.15: B.put(348, k + 1, c[k], st, c[k] * 1.30)
        lod = lodp[k] if lodp[k] < np.inf else l[k]
        if lo3[k] == lo3[k] and lo3[k] > lod * 1.005 and hi3p[k] == hi3p[k] and c[k] > hi3p[k]:
            e = c[k]; st = lo3[k]; B.put(349, k + 1, e, st, e + 3 * (e - st))
        hod = h[:k + 1].max(); lo_all = min(lod, l[k])
        if g[k] and c[k - 1] < o[k - 1] and c[k] >= o[k - 1] and o[k] <= c[k - 1] and c[k] <= lo_all + 0.4 * (hod - lo_all):
            B.put(350, k + 1, c[k], l[k], c[k] * 1.30)
        j = k - 1; body = abs(c[j] - o[j]); lw = min(o[j], c[j]) - l[j]; uw = h[j] - max(o[j], c[j])
        if j > k0 and lw >= 2 * max(body, 1e-9) and uw <= 0.3 * rng[j] and c[k] > h[j]:
            B.put(351, k + 1, c[k], l[j], c[k] * 1.30)
        if g[k] and k >= 2:
            lows = [i for i in range(k0 - 20 if k0 > 20 else 0, k) if l[i] <= np.min(l[:i + 1])]
            if len(lows) >= 2:
                i2, i1 = lows[-1], lows[-2]
                if i2 - i1 >= 3 and r14[i2] > r14[i1] and k - i2 <= 3:
                    B.put(352, k + 1, c[k], l[:k + 1].min() * 0.995)
        if below[k] == below[k] and below[k] >= 6 and c[k] > e9[k] and e9[k] > e9[k - 1]:
            B.put(353, k + 1, c[k], c[k] * 0.90, c[k] * 1.30)
    return B.S
