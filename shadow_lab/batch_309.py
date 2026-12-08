"""Pre-open meeting E (12-08 ~12:55Z), the last of 5: bots 309-333. MAX-CONFIRMATION bots (user 11:04Z): 3-4-condition combos built around the
best live families (DIPCH 10:30 setup, Roger-like momentum with no-chase), VOTE bots (enter when >= N of 5 independent condition families agree
on the same bar), afternoon-only combos, and exits not used before (2.5R, +15%, 5% trailing close, chandelier, VWAP trail).
Entry = buy at the close of the first bar where ALL conditions hold (entry bar k+1 at price c[k]). Condition sets differ from 259-308.
Pre-registered before any run; LIVE judgment only. George copies VERBATIM (uses batch_common, conds_259, batch_284.extra_conds)."""
import numpy as np, pandas as pd
from batch_common import prep, Book
from conds_259 import cond_arrays, _atr
from batch_284 import extra_conds

# stop: low3 | pct10 | pct7 | vwap | atr2 ; exit: R2 | R25 | tp15 | tp20 | tp30 | trail5 (exit at a close 5% under the highest close since entry) | chand (close < max high - 3 ATR) | vwaptrail (close < VWAP)
BOTS_DEF = {
    309: ('E_DIPCH_LOWWICK', ['DIPCH_SETUP', 'LOWWICK40'], 'pct10', 'tp30', 'DIPCH 10:25 setup (price < $2, close in the bottom 30% of 09:30-10:25) + the 10:25 bar has a lower wick >= 40% of its range; 10/30'),
    310: ('E_DIPCH_CMF', ['DIPCH_SETUP', 'CMF_POS'], 'pct10', 'tp30', 'DIPCH setup + positive money flow at 10:25'),
    311: ('E_DIPCH_BELOW1SD_GREEN', ['DIPCH_SETUP', 'BELOW_VWAP_1SD', 'GREEN'], 'pct10', 'tp30', 'DIPCH setup + below VWAP-1sd + green 10:25 bar'),
    312: ('E_DIPCH_GAP15_UPVOL50', ['DIPCH_SETUP', 'GAP15', 'UPVOL_50'], 'pct10', 'tp30', 'DIPCH setup + gap 15%+ + at least half of the last-6-bar volume on green bars'),
    313: ('E_DIPCH_4CONF', ['DIPCH_SETUP', 'GREEN', 'CLOSE_TOP25', 'AD_RISING6'], 'pct10', 'tp30', '4-confirm: DIPCH setup + green + strong close + rising A/D'),
    314: ('E_DIPCH_HL_TRAIL', ['DIPCH_SETUP', 'HIGHER_LOW'], 'pct10', 'trail5', 'DIPCH setup + higher low (lows firming); 5% trailing close exit'),
    315: ('E_DIPCH_FAILBD_CHAND', ['DIPCH_SETUP', 'FAILED_BREAKDOWN'], 'pct10', 'chand', 'DIPCH setup after a bear trap; chandelier exit'),
    316: ('E_MOMO_NOCHASE_VOL', ['NEW_HOD', 'ABOVE_VWAP', 'NOT_STRETCHED4', 'VOL_SPIKE2'], 'pct10', 'tp20', 'Roger-like momentum: new HOD + above VWAP but <= 4% above it (no chase) + 2x volume; 10/20'),
    317: ('E_MOMO_NOCHASE_FLOW_EMA', ['NEW_HOD', 'NOT_STRETCHED4', 'CMF_POS', 'EMA_STACK'], 'pct10', 'tp20', '4-confirm momentum: new HOD, not stretched, positive flow, EMA trend'),
    318: ('E_MOMO_PC10_TIGHT_HOD', ['ABOVE_PC10', 'TIGHT3', 'NEW_HOD'], 'low3', 'R25', 'holding 10%+ over prev close, tight 3 bars, then a new HOD; 2.5R'),
    319: ('E_VOTE3', ['VOTE3'], 'low3', 'R2', 'vote: >= 3 of 5 families agree (candle / money flow / level / momentum / volume)'),
    320: ('E_VOTE4', ['VOTE4'], 'low3', 'R2', 'vote: >= 4 of 5 families agree'),
    321: ('E_VOTE5', ['VOTE5'], 'low3', 'R25', 'vote: all 5 families agree; 2.5R'),
    322: ('E_VOTE3_LT2', ['VOTE3', 'PRICE_LT2'], 'pct10', 'tp20', 'vote >= 3 on a stock under $2; 10/20'),
    323: ('E_VOTE3_AFTERNOON', ['VOTE3', 'AFTERNOON'], 'low3', 'R2', 'vote >= 3 after 13:00 only'),
    324: ('E_PM_FLOW_VWAP_HL', ['AFTERNOON', 'UPVOL_65', 'NEAR_VWAP', 'HIGHER_LOW'], 'vwap', 'R2', 'afternoon: buy-volume dominance, back at VWAP, higher low; stop VWAP'),
    325: ('E_PM_NEWHOD_UPVOL', ['AFTERNOON', 'NEW_HOD', 'UPVOL_65'], 'low3', 'vwaptrail', 'afternoon new HOD with buy-volume dominance; exit at close < VWAP'),
    326: ('E_PM_BOTTOM_HAMMER_PC', ['AFTERNOON', 'IN_BOTTOM30', 'HAMMERISH', 'ABOVE_PC10'], 'pct7', 'tp15', 'afternoon: bottom 30% of range, hammer, still 10%+ over prev close; 7/15'),
    327: ('E_PMH_ENGULF_UPVOL', ['NEAR_PMH', 'ENGULFISH', 'UPVOL_65'], 'low3', 'R25', 'bullish engulfing retesting the premarket high with buy-volume dominance; 2.5R'),
    328: ('E_FIB618_CMFX_LT5', ['FIB_618_HOLD', 'CMF_CROSS', 'PRICE_LT5'], 'low3', 'R2', '61.8% retracement + money flow turning positive + price < $5'),
    329: ('E_ORH_UPVOL_NOTSTRETCH', ['ABOVE_ORH', 'UPVOL_65', 'NOT_STRETCHED4'], 'orl', 'tp15', 'opening-range breakout with buy volume, not stretched over VWAP; stop OR low; +15%'),
    330: ('E_RSI_LOW_ENGULF_VOL_LOD', ['RSI_LOW35', 'ENGULFISH', 'VOL_SPIKE2', 'NEAR_LOD3'], 'low3', 'R25', '4-confirm: oversold RSI + engulfing + 2x volume near LOD'),
    331: ('E_GAP15_EARLY_FLOW_PMH', ['GAP15', 'EARLY', 'CMF_POS', 'ABOVE_PMH'], 'low3', 'trail5', '4-confirm: gap 15%+, before 10:30, positive flow, above PMH; 5% trailing exit'),
    332: ('E_STREAK3_UPVOL_NOTSTRETCH', ['GREEN_STREAK3', 'UPVOL_65', 'NOT_STRETCHED4'], 'atr2', 'chand', '3 green bars + buy volume + not stretched; ATR stop, chandelier exit'),
    333: ('E_HL_MFI_PCSUP', ['HIGHER_LOW', 'MFI_HOOK', 'NEAR_PREVCLOSE'], 'pct7', 'tp15', 'higher low + MFI hook at prev-close support; 7/15'),
}
BOTS = {b: (n, ' + '.join(cs), f'{note}; stop={st}; exit={ex}; buy at close') for b, (n, cs, st, ex, note) in BOTS_DEF.items()}

def more_conds(X, C):
    n, tm, c, l, h, vw = X['n'], X['tm'], X['c'], X['l'], X['h'], X['vw']
    E = {}
    k25 = np.where(tm == 625)[0]; d = np.zeros(n, bool)
    if len(k25) and X['price'] < 2:
        k = k25[0]; rh, rl = h[:k + 1].max(), l[:k + 1].min()
        d[k] = rh > rl and c[k] <= rl + 0.3 * (rh - rl)
    E['DIPCH_SETUP'] = d
    E['NOT_STRETCHED4'] = (c > vw) & (c <= vw * 1.04)
    E['AFTERNOON'] = (tm >= 780) & (tm <= 900)
    o, v = X['o'], X['v']; rg = np.maximum(h - l, 1e-12)
    E['LOWWICK40'] = (np.minimum(o, c) - l) >= 0.4 * rg
    g = c > o; up6 = pd.Series(np.where(g, v, 0)).rolling(6).sum().values / np.maximum(pd.Series(v).rolling(6).sum().values, 1)
    E['UPVOL_50'] = np.nan_to_num(up6, nan=0) >= 0.50
    fam = [C['HAMMERISH'] | C['ENGULFISH'],
           C['CMF_POS'] | C['UPVOL_65'] | C['AD_RISING6'],
           C['NEAR_VWAP'] | C['NEAR_PMH'] | C['NEAR_PREVCLOSE'] | C['FIB_ZONE'],
           C['EMA_STACK'] | C['RSI_MID_UP'],
           C['VOL_SPIKE2'] | C['VOLRANK_TOP']]
    votes = np.sum(fam, axis=0)
    E['VOTE3'] = votes >= 3; E['VOTE4'] = votes >= 4; E['VOTE5'] = votes >= 5
    C.update(E); return C

def signals(tk, b, prev_close, avg_vol, now=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None: return {}
    C, orl = extra_conds(X, cond_arrays(X)); C = more_conds(X, C); B = Book(X, {})
    n, h, l, c, vw = X['n'], X['h'], X['l'], X['c'], X['vw']; A = _atr(h, l, c)
    for bot, (name, cs, st_rule, ex, _) in BOTS_DEF.items():
        ok = np.logical_and.reduce([C[c_] for c_ in cs])
        for k in np.where(ok)[0]:
            if k >= n - 1 or k < 1: continue
            e = c[k]; i = k + 1
            st = {'low3': l[max(0, k - 2):k + 1].min(), 'pct10': e * 0.90, 'pct7': e * 0.93, 'vwap': vw[k], 'atr2': e - 2 * A[k], 'orl': orl}[st_rule]
            tg = {'R2': e + 2 * (e - st), 'R25': e + 2.5 * (e - st), 'tp15': e * 1.15, 'tp20': e * 1.2, 'tp30': e * 1.3}.get(ex, np.nan)
            xf = None
            if ex in ('trail5', 'chand', 'vwaptrail'):
                xf = np.zeros(n, bool)
                for j in range(i + 1, n):
                    if ex == 'trail5': xf[j] = c[j] < c[i:j + 1].max() * 0.95
                    elif ex == 'chand': xf[j] = c[j] < h[i:j + 1].max() - 3 * A[j]
                    else: xf[j] = c[j] < vw[j]
            if B.put(bot, i, e, st, tg, xf): break
    return B.S
