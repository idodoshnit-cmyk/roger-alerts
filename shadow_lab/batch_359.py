"""Overhaul O3 bots 359-363 (user 12-09 16:04Z): (a) a committee of 5 slightly different DIPCH members, and
(b) PER-STOCK stop/target instead of a blind +20%. Log only, no emails, judged on LIVE data only. Max 1 a day.
Members at the 10:25 bar (price < $2): m1 close in the bottom 30% of the 09:30-10:25 range (= DIPCH), m2 >= 5% under VWAP,
m3 down >= 10% from the open, m4 RSI(14) < 35, m5 new day low within the last 30 min. Entry = buy at the 10:25 close.
George copies VERBATIM (uses batch_common, conds_259)."""
import numpy as np
from batch_common import prep, Book
from conds_259 import _rsi, _atr

BOTS = {
    359: ('O3_DIP_BAG3', 'committee: >= 3 of 5 DIPCH members agree at 10:25', 'stop 10%; target +30%'),
    360: ('O3_DIP_BAG4', 'committee: >= 4 of 5 DIPCH members agree at 10:25', 'stop 10%; target +30%'),
    361: ('O3_DIP_ATR', 'DIPCH (m1) with a per-stock ATR exit', 'stop = entry - 3 ATR (max 12%); target = entry + 8 ATR'),
    362: ('O3_DIP_VWAPTG', 'DIPCH (m1) with the target = back to VWAP (min +2%)', 'stop 10%; target = VWAP at entry'),
    363: ('O3_DIP_HALFHOD', 'DIPCH (m1) with the target = half way back to the day high (min +2%)', 'stop 10%; target = entry + 0.5 x (HOD - entry)'),
}

def signals(tk, b, prev_close, avg_vol, now=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None or X['price'] >= 2: return {}
    o, h, l, c, tm, vw = X['o'], X['h'], X['l'], X['c'], X['tm'], X['vw']
    k25 = np.where(tm == 625)[0]
    if not len(k25): return {}
    k = k25[0]
    if k + 1 >= X['n'] or k < 7: return {}
    rh, rl = h[:k + 1].max(), l[:k + 1].min(); e = c[k]
    r = _rsi(c); A = _atr(h, l, c)
    m = [rh > rl and e <= rl + 0.3 * (rh - rl), e <= vw[k] * 0.95, e <= o[0] * 0.90, r[k] < 35,
         l[k - 5:k + 1].min() <= l[:k - 5].min()]
    votes = int(sum(bool(x) for x in m))
    B = Book(X, {bot: ('10:30', '10:30') for bot in BOTS}); i = k + 1
    if votes >= 3: B.put(359, i, e, e * 0.90, e * 1.30)
    if votes >= 4: B.put(360, i, e, e * 0.90, e * 1.30)
    if m[0]:
        st = max(e - 3 * A[k], e * 0.88)
        if (e - st) / e > 0.1001: st = e * 0.90          # Book allows max 10% risk
        B.put(361, i, e, st, e + 8 * A[k])
        B.put(362, i, e, e * 0.90, max(vw[k], e * 1.02))
        B.put(363, i, e, e * 0.90, max(e + 0.5 * (rh - e), e * 1.02))
    return B.S
