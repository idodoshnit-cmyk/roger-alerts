"""Pre-open meeting D (12-08 ~12:20Z): bots 284-308. MULTI-CONFIRMATION bots (2-4 conditions; user 11:04Z), every condition set different from 259-283,
with NEW conditions (premarket volume, first-bar type, opening-range position, distance to HOD, green streak, volume rank, prev-close support) and
DIFFERENT stop/exit styles per bot (3-bar low, ATR, VWAP, opening-range low, fixed %, 3R, time stop, close-below-EMA9).
Entry = buy at the close of the first bar where ALL conditions hold (entry bar k+1 at price c[k]).
Pre-registered before any run; LIVE judgment only. George copies VERBATIM (uses batch_common.py + conds_259.py)."""
import numpy as np, pandas as pd
from batch_common import prep, Book
from conds_259 import cond_arrays, _atr

# bot: (name, [conditions], stop rule, exit rule, note)
#   stop: low3 | atr2 (entry - 2xATR14) | vwap | orl (09:30-10:00 low) | pct7 | pct10
#   exit: R2 | R3 | tp20 | time12 (exit 12 bars after entry, plus 2R target) | ema9 (exit at close < EMA9, no target) | close (no target)
BOTS_DEF = {
    284: ('D_PMVOL_ORH_VWAP', ['PMVOL_HEAVY', 'ABOVE_ORH', 'ABOVE_VWAP'], 'orl', 'R2', 'heavy opening volume (first 30 min >= 30% of avg daily) + close above the 30-min opening range high + above VWAP'),
    285: ('D_FIRSTBAR_HAMMER_VWAP', ['FIRSTBAR_LONGLOWER', 'ABOVE_VWAP', 'GREEN_STREAK2'], 'low3', 'R2', 'first 5m bar had a long lower wick (buyers at the open) + above VWAP + 2 green bars in a row'),
    286: ('D_PC_SUPPORT_HAMMER', ['NEAR_PREVCLOSE', 'HAMMERISH', 'VOL_SPIKE2'], 'pct7', 'R2', 'low within 2% of the previous close (gap support) + hammer + 2x volume'),
    287: ('D_VOLRANK1_GREEN_TOP', ['VOLRANK_TOP', 'CLOSE_TOP25', 'ABOVE_VWAP'], 'low3', 'R3', 'highest-volume bar of the day so far (after 10:00) closing in its top quarter above VWAP; 3R'),
    288: ('D_HOD_NEAR_TIGHT_UPVOL', ['NEAR_HOD2', 'TIGHT3', 'UPVOL_65'], 'low3', 'R2', 'within 2% of HOD + last 3 bars range < 2.5% + buy-volume dominance (flag at highs)'),
    289: ('D_STREAK3_EMA_CMF', ['GREEN_STREAK3', 'EMA_STACK', 'CMF_POS'], 'atr2', 'ema9', '3 green bars in a row + EMA trend + positive money flow; ATR stop; exit close < EMA9'),
    290: ('D_OR_BOTTOM_FAILBD_LT2', ['OR_BOTTOM', 'FAILED_BREAKDOWN', 'PRICE_LT2'], 'low3', 'tp20', 'cheap stock, back in the bottom 25% of the opening range after a failed breakdown; target +20%'),
    291: ('D_PMVOL_LIGHT_GAP15_HL', ['PMVOL_LIGHT', 'GAP15', 'HIGHER_LOW'], 'low3', 'R2', 'light opening volume (first 30 min < 5% of avg daily) on a 15%+ gap + higher low (unnoticed gap firming up)'),
    292: ('D_ENGULF_VWAP_PMH', ['ENGULFISH', 'NEAR_VWAP', 'ABOVE_PMH'], 'vwap', 'R2', 'bullish engulfing at VWAP while above the premarket high; stop VWAP'),
    293: ('D_FIB_HAMMER_MFI_VOL', ['FIB_ZONE', 'HAMMERISH', 'MFI_HOOK', 'GREEN'], 'low3', 'R3', '4-confirm: 38-62% retracement + hammer + MFI hook + green bar; 3R'),
    294: ('D_DIST_LOD_SMALL_AD_RSI', ['NEAR_LOD3', 'AD_RISING6', 'RSI_MID_UP'], 'low3', 'R2', 'within 3% of LOD + rising A/D + RSI crosses up 50 (quiet accumulation at the lows)'),
    295: ('D_FIRSTBAR_STRONG_PULL_VWAP', ['FIRSTBAR_STRONG', 'NEAR_VWAP', 'GREEN'], 'vwap', 'R2', 'first bar closed in its top 20% with a big body; later green bar back at VWAP'),
    296: ('D_MIDDAY_SQUEEZE_UPVOL_PMH', ['MIDDAY', 'VOL_CONTRACT', 'UPVOL_65', 'ABOVE_PMH'], 'low3', 'close', '4-confirm: midday, contracted volatility, buy-volume dominance, above PMH; hold to the close'),
    297: ('D_EARLY_ORH_VOLRANK', ['EARLY', 'ABOVE_ORH', 'VOLRANK_TOP'], 'orl', 'time12', 'before 10:30, opening-range breakout on the highest-volume bar so far; 1-hour time stop'),
    298: ('D_PC10_TIGHT_EMA', ['ABOVE_PC10', 'TIGHT3', 'EMA_STACK'], 'low3', 'R2', 'holding 10%+ above prev close + tight 3-bar range + EMA trend'),
    299: ('D_BELOW1SD_ENGULF_CMFX', ['BELOW_VWAP_1SD', 'ENGULFISH', 'CMF_CROSS'], 'low3', 'R2', 'below VWAP-1sd + bullish engulfing + money flow crossing positive'),
    300: ('D_GAPBREAK_STREAK2_VOL', ['GAP_BREAKAWAY', 'GREEN_STREAK2', 'VOL_SPIKE2'], 'pct10', 'tp20', 'breakaway gap + 2 green bars + 2x volume; stop 10% / target 20%'),
    301: ('D_NEARHOD_RSI_PMVOL', ['NEAR_HOD2', 'RSI_MID_UP', 'PMVOL_HEAVY'], 'low3', 'R2', 'heavy opening volume + near HOD + RSI momentum turning up'),
    302: ('D_OR_MID_HL_UPVOL_VWAP', ['OR_MIDDLE', 'HIGHER_LOW', 'UPVOL_65', 'ABOVE_VWAP'], 'low3', 'R2', '4-confirm: inside the opening range middle, higher low, buy volume dominance, above VWAP'),
    303: ('D_STREAK3_NEWHOD_EARLY', ['GREEN_STREAK3', 'NEW_HOD', 'EARLY'], 'low3', 'time12', 'before 10:30: 3 green bars ending at a new HOD; 1-hour time stop'),
    304: ('D_PC_SUPPORT_OBV_LT2', ['NEAR_PREVCLOSE', 'OBV_BULL_DIV', 'PRICE_LT2'], 'pct10', 'tp20', 'cheap stock at prev-close support with OBV divergence; 10/20'),
    305: ('D_FIRSTBAR_RED_RECLAIM_ORH', ['FIRSTBAR_RED', 'ABOVE_ORH', 'CMF_POS'], 'orl', 'R2', 'red first bar, later breakout above the opening range high with positive money flow'),
    306: ('D_VOLRANK_HAMMER_LOD', ['VOLRANK_TOP', 'HAMMERISH', 'NEAR_LOD3'], 'low3', 'R3', 'capitulation-style: highest-volume bar of the day so far is a hammer near LOD; 3R'),
    307: ('D_TIGHT_PMH_EMA_CLOSETOP', ['TIGHT3', 'NEAR_PMH', 'EMA_STACK', 'CLOSE_TOP25'], 'low3', 'R2', '4-confirm: tight range retesting the premarket high, EMA trend, strong close'),
    308: ('D_PMVOL_HEAVY_DIP_FIB_LT5', ['PMVOL_HEAVY', 'FIB_618_HOLD', 'PRICE_LT5'], 'atr2', 'R2', 'heavy opening volume, green bar at the 61.8% retracement, price < $5; ATR stop'),
}
BOTS = {b: (n, ' + '.join(cs), f'{note}; stop={st}; exit={ex}; buy at close') for b, (n, cs, st, ex, note) in BOTS_DEF.items()}

def extra_conds(X, C):
    o, h, l, c, v, n, tm = X['o'], X['h'], X['l'], X['c'], X['v'], X['n'], X['tm']
    hod, lod, pc, av = X['hod'], X['lod'], X['pc'], X['av']; rng = X['rng']
    E = {}
    # Yahoo 5m premarket volume is ~0, so 'PMVOL' = volume of the first 30 regular minutes vs avg daily volume (known from bar 6 on)
    ov = v[:6].sum() / av if av and n >= 6 else 0; after6 = np.arange(n) >= 6
    E['PMVOL_HEAVY'] = after6 & (ov >= 0.30); E['PMVOL_LIGHT'] = after6 & (ov < 0.05)
    k6 = min(6, n); orh, orl = h[:k6].max(), l[:k6].min(); after_or = np.arange(n) >= 6
    E['ABOVE_ORH'] = after_or & (c > orh)
    pos = (c - orl) / max(orh - orl, 1e-12)
    E['OR_BOTTOM'] = after_or & (pos >= 0) & (pos <= 0.25); E['OR_MIDDLE'] = after_or & (pos > 0.35) & (pos < 0.65)
    fb_lw = (min(o[0], c[0]) - l[0]) / rng[0]; fb_top = (c[0] - l[0]) / rng[0]; fb_body = abs(c[0] - o[0]) / rng[0]
    E['FIRSTBAR_LONGLOWER'] = np.full(n, fb_lw >= 0.5) & (np.arange(n) >= 1)
    E['FIRSTBAR_STRONG'] = np.full(n, fb_top >= 0.8 and fb_body >= 0.6) & (np.arange(n) >= 1)
    E['FIRSTBAR_RED'] = np.full(n, c[0] < o[0]) & (np.arange(n) >= 1)
    E['NEAR_PREVCLOSE'] = abs(l / pc - 1) <= 0.02
    E['NEAR_HOD2'] = c >= hod * 0.98; E['NEAR_LOD3'] = c <= lod * 1.03
    g = (c > o).astype(int); st = np.zeros(n, int)
    for j in range(n): st[j] = st[j - 1] + 1 if g[j] and j else g[j]
    E['GREEN_STREAK2'] = st >= 2; E['GREEN_STREAK3'] = st >= 3
    E['VOLRANK_TOP'] = (v >= np.maximum.accumulate(v)) & (tm >= 600)
    r3 = pd.Series(h).rolling(3).max().values / pd.Series(l).rolling(3).min().values - 1
    E['TIGHT3'] = np.nan_to_num(r3, nan=1) < 0.025
    E['PRICE_LT5'] = np.full(n, X['price'] < 5)
    C.update({k: np.asarray(a, bool) for k, a in E.items()})
    return C, orl

def signals(tk, b, prev_close, avg_vol, now=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None: return {}
    C, orl = extra_conds(X, cond_arrays(X)); B = Book(X, {})
    n, l, c, vw, e9 = X['n'], X['l'], X['c'], X['vw'], X['e9']; A = _atr(X['h'], l, c); idx = np.arange(n)
    for bot, (name, cs, st_rule, ex, _) in BOTS_DEF.items():
        ok = np.logical_and.reduce([C[c_] for c_ in cs])
        for k in np.where(ok)[0]:
            if k >= n - 1 or k < 1: continue
            e = c[k]
            st = {'low3': l[max(0, k - 2):k + 1].min(), 'atr2': e - 2 * A[k], 'vwap': vw[k], 'orl': orl, 'pct7': e * 0.93, 'pct10': e * 0.90}[st_rule]
            R = {'R2': 2, 'R3': 3, 'time12': 2}.get(ex)
            tg = e * 1.2 if ex == 'tp20' else (e + R * (e - st) if R else np.nan)
            xf = (idx >= k + 1 + 12) if ex == 'time12' else ((c < e9) if ex == 'ema9' else None)
            if B.put(bot, k + 1, e, st, tg, xf): break
    return B.S
