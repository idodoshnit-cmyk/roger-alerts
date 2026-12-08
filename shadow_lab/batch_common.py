"""Shared helpers for the 12-08 pre-open meeting batches (bots 209+). George copies VERBATIM.
Every batch module defines BOTS = {num: (name, theme, rule text)} and signals(tk, b, prev_close, avg_vol, now) -> {bot: (entry_bar, entry, stop, target, exit_flags)}.
Exit walk = guides_146.guide_walk. Common rules: universe as bots 33-44, long only, closed 5m bars, first signal per bot per stock, max 2 per bot per day by
entry time, skip risk > 10% or < 0.5%, no entry on the 15:55 bar, entries 09:35-15:30 unless the bot says otherwise, 0.2% fee, else exit at the 15:55 price."""
import numpy as np, pandas as pd

def prep(tk, b, prev_close, avg_vol, now=None):
    pm = b[b.index.hour * 60 + b.index.minute < 570]; r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    if now is not None: r = r[r.index + pd.Timedelta(minutes=5) <= now]
    if len(r) < 3: return None
    o, h, l, c, v = [r[k].values.astype(float) for k in ['Open', 'High', 'Low', 'Close', 'Volume']]
    pc, av = prev_close, avg_vol; gap = o[0] / pc - 1 if pc == pc and pc else np.nan; price = o[0]
    if '-' in tk or '.' in tk or (len(tk) == 5 and tk[-1] in 'WUR'): return None
    if not (pc == pc and gap >= 0.05 and 1 <= price <= 20 and av == av and av >= 100000): return None
    X = dict(o=o, h=h, l=l, c=c, v=v, n=len(c), pc=pc, av=av, gap=gap, price=price,
             tm=np.array([t.hour * 60 + t.minute for t in r.index]), T=[t.strftime('%H:%M') for t in r.index])
    X['vw'] = np.cumsum((h + l + c) / 3 * v) / np.maximum(np.cumsum(v), 1)
    X['hod'] = np.maximum.accumulate(h); X['lod'] = np.minimum.accumulate(l)
    X['pmh'] = pm.High.max() if len(pm) else np.nan; X['pml'] = pm.Low.min() if len(pm) else np.nan
    X['pmv'] = float(pm.Volume.sum()) if len(pm) else 0.0
    X['rng'] = np.maximum(h - l, 1e-12); X['body'] = abs(c - o)
    X['v6'] = pd.Series(v).rolling(6).mean().shift(1).values; X['r6'] = pd.Series(h - l).rolling(6).mean().shift(1).values
    X['e9'] = pd.Series(c).ewm(span=9, adjust=False).mean().values; X['e20'] = pd.Series(c).ewm(span=20, adjust=False).mean().values
    return X

def hm(s): return int(s[:2]) * 60 + int(s[3:])

class Book:
    """collects first signal per bot; t0/t1 = allowed entry window."""
    def __init__(self, X, windows): self.X, self.W, self.S = X, windows, {}
    def put(self, bot, i, e, st, tg=np.nan, xf=None):
        X = self.X; n, tm = X['n'], X['tm']
        if bot in self.S or i >= n or i < 0 or tm[i] >= 955: return False
        t0, t1 = self.W.get(bot, ('09:35', '15:30'))
        if not (hm(t0) <= tm[i] <= hm(t1)): return False
        if not (st < e): return False
        risk = (e - st) / e
        if risk > 0.1001 or risk < 0.005: return False
        if tg == tg and not tg > e: return False
        self.S[bot] = (X['T'][i], float(e), float(st), float(tg) if tg == tg else np.nan, xf); return True
    def close(self, bot, k, st, tg=np.nan, xf=None, R=None):
        e = self.X['c'][k]
        if R is not None: tg = e + R * (e - st)
        return self.put(bot, k + 1, e, st, tg, xf)
    def stop_buy(self, bot, k, lvl, st, R=2, tg=np.nan, xf=None, valid=1):
        X = self.X
        for i in range(k + 1, min(X['n'], k + 1 + valid)):
            if X['h'][i] > lvl:
                e = max(lvl, X['o'][i]); t_ = e + R * (e - st) if R else tg
                return self.put(bot, i, e, st, t_, xf)
        return False
