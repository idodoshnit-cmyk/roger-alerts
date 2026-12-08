"""Condition library for the 12-08 multi-confirmation bots (meetings C-E). George copies VERBATIM.
cond_arrays(X) -> dict name -> boolean array over regular 5m bars; value at k uses only bars <= k (known at the close of bar k).
X = batch_common.prep(...) output."""
import numpy as np, pandas as pd

def _atr(h, l, c, n=14):
    pc = np.r_[c[0], c[:-1]]; tr = np.maximum(h - l, np.maximum(abs(h - pc), abs(l - pc)))
    return pd.Series(tr).ewm(alpha=1 / n, adjust=False).mean().values
def _rsi(c, n=14):
    d = np.diff(c, prepend=c[0]); up = pd.Series(np.maximum(d, 0)).ewm(alpha=1 / n, adjust=False).mean().values
    dn = pd.Series(np.maximum(-d, 0)).ewm(alpha=1 / n, adjust=False).mean().values
    return 100 - 100 / (1 + up / np.maximum(dn, 1e-12))

def cond_arrays(X):
    o, h, l, c, v, n, tm = X['o'], X['h'], X['l'], X['c'], X['v'], X['n'], X['tm']
    vw, hod, lod, pmh, pml, rng, v6, e9, e20, pc, gap = X['vw'], X['hod'], X['lod'], X['pmh'], X['pml'], X['rng'], X['v6'], X['e9'], X['e20'], X['pc'], X['gap']
    S = lambda x: pd.Series(x)
    tp = (h + l + c) / 3; vsd = np.sqrt(np.maximum(np.cumsum(tp ** 2 * v) / np.maximum(np.cumsum(v), 1) - vw ** 2, 0))
    clv = ((c - l) - (h - c)) / rng                      # close location value -1..1
    mfv = clv * v; ad = np.cumsum(mfv)                    # accumulation/distribution line
    cmf = S(mfv).rolling(20, min_periods=10).sum().values / np.maximum(S(v).rolling(20, min_periods=10).sum().values, 1)
    obv = np.cumsum(np.sign(np.diff(c, prepend=c[0])) * v)
    rmf = tp * v; pos = np.where(np.diff(tp, prepend=tp[0]) > 0, rmf, 0); neg = np.where(np.diff(tp, prepend=tp[0]) < 0, rmf, 0)
    mfi = 100 - 100 / (1 + S(pos).rolling(14, min_periods=8).sum().values / np.maximum(S(neg).rolling(14, min_periods=8).sum().values, 1e-9))
    green = c > o; upv6 = S(np.where(green, v, 0)).rolling(6).sum().values / np.maximum(S(v).rolling(6).sum().values, 1)
    A = _atr(h, l, c); r14 = _rsi(c)
    a_open = np.nanmean(A[:6]) if n >= 6 else np.nan
    body = abs(c - o); lw = np.minimum(o, c) - l; uw = h - np.maximum(o, c)
    prevlow12 = S(l).rolling(12, min_periods=6).min().shift(1).values
    lo3 = S(l).rolling(3, min_periods=1).min().values
    # morning move: low before the HOD -> HOD (both so far); retracement depth of the current close
    ih = np.array([int(np.argmax(h[:k + 1])) for k in range(n)]); swl = np.array([l[:ih[k] + 1].min() for k in range(n)])
    leg = hod - swl; retr = np.where(leg > 0, (hod - c) / np.maximum(leg, 1e-12), np.nan)
    sinceh = np.arange(n) - ih
    def lag(x, k, fill):  # x shifted by k bars, safe for short days
        out = np.full(n, fill, dtype=float); out[k:] = x[:n - k] if n > k else out[k:]; return out
    C = {}
    C['CLOSE_TOP25'] = (c - l) >= 0.75 * rng
    C['UPVOL_65'] = upv6 >= 0.65
    C['CMF_POS'] = cmf > 0.10
    C['CMF_CROSS'] = (cmf > 0.05) & (np.r_[np.nan, cmf[:-1]] <= 0.05)
    C['MFI_HOOK'] = (mfi > 25) & (S(mfi).shift(1).rolling(3).min().values < 20)
    C['AD_RISING6'] = ad > lag(ad, 6, np.inf)
    C['AD_NEWHIGH_FIRST'] = (ad >= np.maximum.accumulate(ad)) & (c < hod * 0.98)           # A/D line leads price
    C['OBV_BULL_DIV'] = (l <= S(l).rolling(10).min().values) & (obv > lag(obv, 10, np.inf))
    C['VOL_SPIKE2'] = v >= 2 * np.nan_to_num(v6, nan=np.inf)
    C['VOL_CONTRACT'] = (A < 0.6 * a_open) & (np.arange(n) >= 12)
    C['RANGE_EXPAND'] = (rng >= 2 * np.nan_to_num(X['r6'], nan=np.inf)) & (S(A).shift(1).values < 0.7 * a_open)
    C['ABOVE_VWAP'] = c > vw
    C['NEAR_VWAP'] = abs(c / vw - 1) <= 0.01
    C['BELOW_VWAP_1SD'] = c < vw - vsd
    C['ABOVE_PMH'] = (c > pmh) if pmh == pmh else np.zeros(n, bool)
    C['NEAR_PMH'] = (abs(l / pmh - 1) <= 0.01) & (c > pmh) if pmh == pmh else np.zeros(n, bool)
    C['EARLY'] = tm < 630
    C['MIDDAY'] = (tm >= 660) & (tm <= 840)
    C['FIB_ZONE'] = (retr >= 0.382) & (retr <= 0.618) & (leg / np.maximum(swl, 1e-9) >= 0.08)
    C['FIB_618_HOLD'] = (np.abs(retr - 0.618) <= 0.05) & green & (leg / np.maximum(swl, 1e-9) >= 0.08)
    C['GAP_BREAKAWAY'] = np.full(n, bool(pmh == pmh and X['o'][0] > pmh and gap >= 0.10))
    C['GAP_EXHAUST'] = np.full(n, bool(gap >= 0.30 and c[0] < o[0]))
    C['GAP15'] = np.full(n, bool(gap >= 0.15)); C['PRICE_LT2'] = np.full(n, bool(X['price'] < 2)); C['PRICE_GE5'] = np.full(n, bool(X['price'] >= 5))
    C['HAMMERISH'] = (lw >= 2 * np.maximum(body, 1e-9)) & (uw <= 0.3 * rng)
    C['ENGULFISH'] = green & np.r_[False, (c[:-1] < o[:-1])] & (c >= np.r_[np.inf, o[:-1]]) & (o <= np.r_[-np.inf, c[:-1]])
    C['EMA_STACK'] = (e9 > e20) & (c > e9)
    C['RSI_LOW35'] = r14 < 35
    C['RSI_MID_UP'] = (r14 > 50) & (np.r_[np.nan, r14[:-1]] <= 50)
    C['FAILED_BREAKDOWN'] = (S(l < prevlow12).rolling(3, min_periods=1).max().values > 0) & (c > prevlow12)
    C['HIGHER_LOW'] = (lo3 > lag(lo3, 6, np.inf)) & (lo3 < hod * 0.97)
    C['NEW_HOD'] = h >= hod
    C['PULLED_BACK_6'] = (sinceh >= 6) & (c < hod * 0.97)
    C['IN_BOTTOM30'] = c <= lod + 0.3 * (hod - lod)
    C['ABOVE_PC10'] = c >= pc * 1.10
    C['GREEN'] = green
    for k_, a in C.items(): C[k_] = np.nan_to_num(np.asarray(a, dtype=float), nan=0).astype(bool)
    return C
