"""exit_v2 walk (James ruling 12-12 research/james_entrybar_ruling_1212.md + Amendment 2; audit known-answer set exitv2_kas v3).
SCORING ONLY: every lab walk keeps its old column unchanged and adds exit_v2 columns from this one function (shared code = one rule).
Rules (long only; shorts -> not scored):
- Entry bar, 1m bars available (rule 1): walk the 1m bars from the minute AFTER the fill minute to the end of the entry 5m bucket.
  Open decides first: Open >= target -> target at Open; Open <= stop -> stop at Open. Else both touched -> stop at the level;
  stop only -> min(stop, Open); target only -> max(target, Open).
- Entry bar, no 1m (rule 2): Low <= stop -> stop at stop (both touched -> stop); else High >= target -> target at target (fill = entry-bar
  Open, no gap, C4).
- Later 5m bars (up to the 15:50 bar): same as rule 1 on 5m bars (Open decides first, both -> stop, fills min/max with the Open).
- No touch: close of the last bar <= 15:50 (C5). Own exits (guide xf / SHANNON vwap) after the touch checks of a bar, as in the old walks.
- Touch = equality counts (C6), with a relative tolerance EPS = 1e-6 (audit A60: Yahoo float32 Low 3.2100000381 vs stop 3.21).
- 1m used only when the 1m bars cover the fill: first 1m row <= fill minute and last 1m row >= the end of the entry bucket (or the day's
  last 5m bar). Else rule 2 for the whole entry bar.
"""
import math

EPS = 1e-6


def _mins(t):
    return int(t[:2]) * 60 + int(t[3:5])


def _hm(m):
    return f"{m // 60:02d}:{m % 60:02d}"


def fill_minute(T5, i, e, m1, eps=EPS):
    """fill minute for an entry at price e in 5m bar i: the bar start when e equals its Open (at-open / next-bar-open entries), else the
    first 1m bar of the bucket whose range holds e (stop-type breakout entries); None if not found (-> rule 2)."""
    b0 = _mins(T5[i])
    if m1 is None:
        return T5[i]
    T, O, H, L = m1["T"], m1["O"], m1["H"], m1["L"]
    for k, t in enumerate(T):
        m = _mins(t)
        if m < b0: continue
        if m >= b0 + 5: break
        if m == b0 and abs(O[k] - e) <= eps * max(abs(e), 1e-12): return t
        if L[k] * (1 - eps) <= e <= H[k] * (1 + eps): return t
    return None


def covers(m1, fill_min, T5, i):
    if m1 is None or not len(m1["T"]) or fill_min is None: return False
    T = m1["T"]; end = min(_mins(T5[i]) + 4, _mins(T5[-1]))
    return _mins(T[0]) <= _mins(fill_min) and _mins(T[-1]) >= end


def walk_v2(T5, o, h, l, c, i, e, st, tg, n=None, m1=None, fill_min=None, xf=None, eps=EPS):
    """-> (fill_price, kind, bar 'HH:MM', path) or (None, 'none', '', '') when i >= n.
    T5 = 5m bar starts 'HH:MM' (regular session), o/h/l/c arrays, i = entry bar index, e = fill price, st = stop, tg = target (None/NaN =
    no target), n = number of bars <= 15:50 (default from T5), m1 = {'T': ['HH:MM'], 'O','H','L','C': arrays} 1m bars of the day or None,
    fill_min = fill minute 'HH:MM' (default fill_minute()), xf = own-exit flags per 5m bar (True -> exit at the close of bar j > i)."""
    if n is None: n = len([x for x in T5 if x <= "15:50"])
    if i >= n: return None, "none", "", ""
    tg = None if (tg is None or (isinstance(tg, float) and math.isnan(tg))) else float(tg)
    st = float(st)
    S = st * (1 + eps) if st > 0 else st + eps; G = None if tg is None else tg * (1 - eps)
    if m1 is not None and fill_min is None: fill_min = fill_minute(T5, i, e, m1, eps)
    use1 = covers(m1, fill_min, T5, i)
    if use1:
        b0 = _mins(T5[i]); fm = _mins(fill_min)
        for k, t in enumerate(m1["T"]):
            m = _mins(t)
            if m <= fm: continue
            if m >= b0 + 5: break
            O, Hh, Ll = float(m1["O"][k]), float(m1["H"][k]), float(m1["L"][k])
            hs = Ll <= S; ht = G is not None and Hh >= G
            if ht and O >= G: return max(O, tg), "target", t, "1m_open"
            if hs and O <= S: return min(O, st), "stop", t, "1m_open"
            if hs and ht: return st, "stop", t, "1m_both"
            if hs: return min(st, O), "stop", t, "1m"
            if ht: return max(tg, O), "target", t, "1m"
    else:
        if l[i] <= S: return st, "stop", T5[i], "5m_entry"
        if G is not None and h[i] >= G: return tg, "target", T5[i], "5m_entry"
    for j in range(i + 1, n):
        O = float(o[j]); hs = l[j] <= S; ht = G is not None and h[j] >= G
        if ht and O >= G: return max(O, tg), "target", T5[j], "5m_open"
        if hs and O <= S: return min(O, st), "stop", T5[j], "5m_open"
        if hs and ht: return st, "stop", T5[j], "5m_both"
        if hs: return min(st, O), "stop", T5[j], "5m"
        if ht: return max(tg, O), "target", T5[j], "5m"
        if xf is not None and xf[j]: return float(c[j]), "own_exit", T5[j], "own"
    return float(c[n - 1]), "close", T5[n - 1], "eod"


def load_1m(path, day=None):
    """1m day file (Yahoo csv: index ts with tz, Open/High/Low/Close) -> m1 dict for regular-session minutes, or None."""
    import os
    import pandas as pd
    if not path or not os.path.exists(path): return None
    try:
        b = pd.read_csv(path)
        if b.empty: return None
        if "et" in b.columns and "o" in b.columns:  # data/bars_1m/<date>/<ticker>.csv format: et HH:MM, o,h,l,c,v (ET minutes of `day`)
            b = b.dropna(subset=["o", "h", "l", "c"]); et = b.et.astype(str).str[:5]
            mm = et.str[:2].astype(int) * 60 + et.str[3:5].astype(int); b = b[(mm >= 570) & (mm < 960)]; et = b.et.astype(str).str[:5]
            if b.empty: return None
            return {"T": list(et), "O": b.o.values.astype(float), "H": b.h.values.astype(float), "L": b.l.values.astype(float), "C": b.c.values.astype(float)}
        b = b.set_index(b.columns[0])
        ts = pd.to_datetime(b.index.astype(str), utc=True).tz_convert("America/New_York")
        b.index = ts
        if day: b = b[b.index.strftime("%Y-%m-%d") == day]
        mm = b.index.hour * 60 + b.index.minute
        b = b[(mm >= 570) & (mm < 960)].dropna(subset=["Open", "High", "Low", "Close"])
        if b.empty: return None
        return {"T": [x.strftime("%H:%M") for x in b.index], "O": b.Open.values, "H": b.High.values, "L": b.Low.values, "C": b.Close.values}
    except Exception:
        return None


def find_1m(ticker, day, day_dir=None, roots=("/mnt/project-files/trading-bot/data/bars_1m",)):
    """1m source (Amendment 12-12): data/bars_1m/<date>/<ticker>.csv, else <day_dir>/bars1m/<ticker>.csv; None if absent."""
    import os
    for r in roots:
        p = os.path.join(r, day, f"{ticker}.csv")
        if os.path.exists(p): return load_1m(p, day)
    if day_dir:
        p = os.path.join(day_dir, "bars1m", f"{ticker}.csv")
        if os.path.exists(p): return load_1m(p, day)
    return None
