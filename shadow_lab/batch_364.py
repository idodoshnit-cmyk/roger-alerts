"""Batch H, bots 364-413 (user 12-10 15:11Z: 50 layered bots; method + buy volume + live news + Japanese candles + chart formula ...).
DEPTH LADDER: 5 chart METHODS x 10 LAYER stacks, so each added layer (= one more independent confirmation) can be compared
pooled across methods. Spec: shadow/specs/batch_364_ladder.md. LOG ONLY from 12-11. George copies VERBATIM.
signals(tk, b, prev_close, avg_vol, now=None, ctx=None) -> {bot: (entry_bar, entry, stop, target, None)}
ctx (George wires it from the day's live files; ONLY information known at `now`):
  ctx['news']  = list of (published_utc, first_seen_utc) pandas Timestamps (UTC) for this ticker from news_log.csv,
                 an item counts only if first_seen_utc <= now (we had actually seen it);
  ctx['float'] = float_best from float.csv (fetched pre-open) or NaN.
If ctx is missing, every layer that needs news/float fails closed (no signal).
Exits: stop 10% below entry, target +20%, else sell 15:55 (the live email plan). Window 09:35-15:30, first signal per bot per stock,
cap 2/day by entry time (board), universe/filters = batch_common.prep."""
import numpy as np, pandas as pd
from batch_common import prep, Book
from conds_259 import _rsi

METHODS = {0: 'DIPREV', 1: 'ORB15', 2: 'VWAPRECL', 3: 'FIRSTPB', 4: 'R2G'}
LAYERS = {0: 'M', 1: 'M+BUYVOL', 2: 'M+BUYVOL+NEWS', 3: 'M+BUYVOL+NEWS60', 4: 'M+BUYVOL+NEWS+CANDLE',
          5: 'M+BUYVOL+NEWS+CANDLE+FORMULA', 6: 'M+BUYVOL+CANDLE+FORMULA', 7: 'L5+RECHECK5',
          8: 'M+BUYVOL+LOWFLOAT', 9: 'L5+RECHECK5+LOWFLOAT'}
BOTS = {364 + 10 * m + L: (f'H_{METHODS[m]}_{LAYERS[L]}', f'method {METHODS[m]}, layer {L}', LAYERS[L]) for m in METHODS for L in LAYERS}

def method_arrays(X):
    o, h, l, c, v, n = X['o'], X['h'], X['l'], X['c'], X['v'], X['n']; tm = X['tm']; vw = X['vw']
    M = np.zeros((5, n), bool)
    for k in range(1, n):
        # DIPREV: by now the close sat in the bottom 30% of the day range earlier, and this bar is a green close above the prior high
        lo_k, hi_k = X['lod'][k - 1], X['hod'][k - 1]
        was_low = (c[k - 1] - lo_k) <= 0.3 * max(hi_k - lo_k, 1e-9)
        M[0, k] = was_low and c[k] > o[k] and c[k] > h[k - 1]
        # ORB15: after 09:45 the first close above the 09:30-09:45 high
        if tm[k] >= 585:
            orh = h[tm < 585].max() if (tm < 585).any() else np.inf
            M[1, k] = c[k] > orh and c[:k].max() <= orh
        # VWAPRECL: previous close below VWAP, this close above VWAP
        M[2, k] = c[k - 1] < vw[k - 1] and c[k] > vw[k]
        # FIRSTPB: a new high of day after at least 2 bars of pullback from the earlier high
        if k >= 3:
            M[3, k] = h[k] > X['hod'][k - 1] and h[k - 1] < X['hod'][k - 2] and h[k - 2] < X['hod'][k - 2] * 1.0001 and c[k] > o[k]
        # R2G: first close above the day's open after trading below it
        M[4, k] = c[k] > o[0] and c[:k].max() <= o[0] and l[:k].min() < o[0]
    return M

def layer_arrays(X, now, ctx):
    o, h, l, c, v, n = X['o'], X['h'], X['l'], X['c'], X['v'], X['n']
    up = (c > o).astype(float)
    buyv = np.zeros(n, bool)
    for k in range(6, n):
        w = slice(k - 5, k + 1); share = (v[w] * up[w]).sum() / max(v[w].sum(), 1)
        buyv[k] = share >= 0.6 and v[k] >= 1.5 * X['v6'][k] if X['v6'][k] == X['v6'][k] else False
    rng = np.maximum(h - l, 1e-12); body = c - o; lw = np.minimum(o, c) - l; uw = h - np.maximum(o, c)
    candle = np.zeros(n, bool)
    for k in range(1, n):
        hammer = lw[k] >= 2 * abs(body[k]) and uw[k] <= abs(body[k]) and c[k] >= o[k]
        engulf = c[k] > o[k] and c[k - 1] < o[k - 1] and c[k] >= o[k - 1] and o[k] <= c[k - 1]
        marub = body[k] >= 0.8 * rng[k] and body[k] > 0
        candle[k] = hammer or engulf or marub
    r = _rsi(c, 14)
    formula = (c > X['vw']) & (X['e9'] > X['e20']) & (r >= 50) & (r <= 75)
    news_any = np.zeros(n, bool); news60 = np.zeros(n, bool); lowfloat = False
    if ctx is not None:
        bar_end = [pd.Timestamp(f'{now.date()} {t}', tz='America/New_York').tz_convert('UTC') + pd.Timedelta(minutes=5) for t in X['T']]
        items = ctx.get('news') or []
        day0 = pd.Timestamp(f'{now.date()} 00:00', tz='America/New_York').tz_convert('UTC') - pd.Timedelta(hours=24)
        for k in range(n):
            seen = [(p, s) for p, s in items if s <= bar_end[k] and p >= day0]
            news_any[k] = len(seen) > 0
            news60[k] = any(p >= bar_end[k] - pd.Timedelta(minutes=60) for p, s in seen)
        fl = ctx.get('float', np.nan)
        lowfloat = fl == fl and fl is not None and 0 < fl < 20e6
    return buyv, news_any, news60, candle, formula, lowfloat

def signals(tk, b, prev_close, avg_vol, now=None, ctx=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None: return {}
    n, c = X['n'], X['c']
    M = method_arrays(X); buyv, nany, n60, cand, form, lowf = layer_arrays(X, now if now is not None else b.index[-1], ctx)
    L5 = lambda k: buyv[k] and nany[k] and cand[k] and form[k]
    bk = Book(X, {})
    for k in range(1, n):
        for m in range(5):
            if not M[m, k]: continue
            base = 364 + 10 * m
            conds = {0: True, 1: buyv[k], 2: buyv[k] and nany[k], 3: buyv[k] and n60[k], 4: buyv[k] and nany[k] and cand[k],
                     5: L5(k), 6: buyv[k] and cand[k] and form[k], 8: buyv[k] and lowf}
            for L, ok in conds.items():
                if ok: bk.put(base + L, k + 1, c[k], c[k] * 0.9, c[k] * 1.2)
            # RECHECK5: the L5 conditions held on the signal bar AND the next bar still closes above the signal close and VWAP
            if L5(k) and k + 1 < n and c[k + 1] >= c[k] and c[k + 1] > X['vw'][k + 1]:
                bk.put(base + 7, k + 2, c[k + 1], c[k + 1] * 0.9, c[k + 1] * 1.2)
                if lowf: bk.put(base + 9, k + 2, c[k + 1], c[k + 1] * 0.9, c[k + 1] * 1.2)
    return bk.S
