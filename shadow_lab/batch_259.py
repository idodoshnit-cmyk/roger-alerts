"""Pre-open meeting C (12-08 ~11:40Z): bots 259-283. 10 single NEW themes (order flow from 5m bars, volatility regime, gap taxonomy,
Fibonacci, failure patterns) + 15 MULTI-CONFIRMATION bots (2, 3 or 4 independent conditions at the same bar; user 11:04Z).
Conditions come from conds_259.cond_arrays (each known at the close of bar k). Entry for every bot = buy at the close of the first bar k
where ALL its conditions are true (entry bar k+1 at price c[k]); stop = lowest low of bars k-2..k unless the row says otherwise; target 2R.
Pre-registered before any run; LIVE judgment only. George copies VERBATIM (uses batch_common.py + conds_259.py)."""
import numpy as np
from batch_common import prep, Book
from conds_259 import cond_arrays

# bot: (name, [conditions], stop rule, note)
BOTS_DEF = {
    259: ('C_CMF_CROSS', ['CMF_CROSS', 'GREEN'], 'low3', 'single: Chaikin money flow(20) crosses above +0.05 on a green bar'),
    260: ('C_MFI_HOOK', ['MFI_HOOK'], 'low3', 'single: money flow index(14) was < 20 within 3 bars and hooks above 25'),
    261: ('C_OBV_DIV', ['OBV_BULL_DIV', 'GREEN'], 'low3', 'single: new 10-bar low in price while OBV is higher than 10 bars ago (bullish divergence), green bar'),
    262: ('C_AD_LEADS', ['AD_NEWHIGH_FIRST', 'ABOVE_VWAP'], 'low3', 'single: accumulation/distribution line at a new day high while price is still > 2% under HOD'),
    263: ('C_UPVOL_BURST', ['UPVOL_65', 'VOL_SPIKE2', 'CLOSE_TOP25'], 'low3', 'single order-flow theme: 65%+ of last-6-bar volume on green bars + 2x volume + close in top quarter'),
    264: ('C_SQUEEZE_EXPAND', ['RANGE_EXPAND', 'GREEN', 'CLOSE_TOP25'], 'low3', 'single: volatility regime: ATR contracted < 70% of the opening ATR, then a 2x range expansion bar up'),
    265: ('C_GAP_BREAKAWAY', ['GAP_BREAKAWAY', 'NEAR_PMH'], 'pmh', 'single: breakaway gap (opened above the premarket high, gap >= 10%); first retest of PMH holding; stop 1% under PMH'),
    266: ('C_GAP_EXHAUST_REV', ['GAP_EXHAUST', 'RSI_LOW35', 'HAMMERISH'], 'low3', 'single: exhaustion gap (gap >= 30%, red first bar), oversold RSI and a hammer-like bar'),
    267: ('C_FIB618', ['FIB_618_HOLD'], 'low3', 'single: green bar at the 61.8% retracement (+-5%) of the morning move (move >= 8%)'),
    268: ('C_FAILED_BD', ['FAILED_BREAKDOWN', 'GREEN'], 'low3', 'single: within 3 bars price broke the prior 12-bar low and is back above it (bear trap)'),
    269: ('M2_VWAP_HAMMER_VOL', ['NEAR_VWAP', 'HAMMERISH', 'VOL_SPIKE2'], 'low3', '3-confirm: hammer at VWAP with 2x volume'),
    270: ('M2_FIB_CMF', ['FIB_ZONE', 'CMF_POS', 'GREEN'], 'low3', '2-confirm: green bar in the 38-62% retracement zone with positive money flow'),
    271: ('M3_PMH_UPVOL_EMA', ['ABOVE_PMH', 'UPVOL_65', 'EMA_STACK'], 'low3', '3-confirm: above premarket high + buy volume dominance + EMA9>EMA20 trend'),
    272: ('M3_DIPCH_ORDERFLOW', ['PRICE_LT2', 'IN_BOTTOM30', 'CMF_CROSS'], 'low3', '3-confirm: DIPCH-type cheap stock in the bottom 30% of its range with money flow turning positive (any time)'),
    273: ('M3_HL_AD_VWAP', ['HIGHER_LOW', 'AD_RISING6', 'ABOVE_VWAP'], 'low3', '3-confirm: higher low + rising A/D line + back above VWAP'),
    274: ('M4_GAP15_VWAP_VOL_TOP', ['GAP15', 'ABOVE_VWAP', 'VOL_SPIKE2', 'CLOSE_TOP25'], 'vwap', '4-confirm: gap 15%+, above VWAP, 2x volume, close in the top quarter; stop = VWAP'),
    275: ('M4_FAILBD_ENGULF_VOL_MFI', ['FAILED_BREAKDOWN', 'ENGULFISH', 'VOL_SPIKE2', 'MFI_HOOK'], 'low3', '4-confirm: bear trap + bullish engulfing + 2x volume + MFI hook'),
    276: ('M3_SQUEEZE_PMH_EARLY', ['VOL_CONTRACT', 'ABOVE_PMH', 'NEW_HOD'], 'low3', '3-confirm: contracted volatility, above PMH, breaks to a new HOD'),
    277: ('M2_RSI_MID_UPVOL', ['RSI_MID_UP', 'UPVOL_65'], 'low3', '2-confirm: RSI(14) crosses up through 50 with buy volume dominance'),
    278: ('M3_PULLBACK_FIB_HAMMER', ['PULLED_BACK_6', 'FIB_ZONE', 'HAMMERISH'], 'low3', '3-confirm: >= 6 bars since HOD, in the 38-62% zone, hammer-like bar'),
    279: ('M4_BELOW1SD_OBV_HAMMER_LT2', ['BELOW_VWAP_1SD', 'OBV_BULL_DIV', 'HAMMERISH', 'PRICE_LT2'], 'low3', '4-confirm: cheap stock below VWAP-1sd with OBV divergence and a hammer'),
    280: ('M3_MIDDAY_HOD_VOL', ['MIDDAY', 'NEW_HOD', 'VOL_SPIKE2'], 'low3', '3-confirm: 11:00-14:00 new high of day on 2x volume'),
    281: ('M3_EARLY_PC10_CMF', ['EARLY', 'ABOVE_PC10', 'CMF_POS'], 'low3', '3-confirm: before 10:30, holding 10%+ above the previous close, positive money flow'),
    282: ('M4_PRICE5_EMA_VWAP_UPVOL', ['PRICE_GE5', 'EMA_STACK', 'NEAR_VWAP', 'UPVOL_65'], 'low3', '4-confirm: $5+ stock, EMA trend, pulled back near VWAP, buy volume dominance'),
    283: ('M2_GAPBREAKAWAY_HL', ['GAP_BREAKAWAY', 'HIGHER_LOW'], 'low3', '2-confirm: breakaway gap stock making a higher low'),
}
BOTS = {b: (n, ' + '.join(cs), f'{note}; stop={st}; buy at close; 2R') for b, (n, cs, st, note) in BOTS_DEF.items()}

def signals(tk, b, prev_close, avg_vol, now=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None: return {}
    C = cond_arrays(X); B = Book(X, {}); n, l, vw, pmh = X['n'], X['l'], X['vw'], X['pmh']
    for bot, (name, cs, st_rule, _) in BOTS_DEF.items():
        ok = np.logical_and.reduce([C[c_] for c_ in cs])
        for k in np.where(ok)[0]:
            if k >= n - 1 or k < 2: continue
            st = l[max(0, k - 2):k + 1].min() if st_rule == 'low3' else (vw[k] if st_rule == 'vwap' else pmh * 0.99)
            if B.close(bot, k, st, R=2): break
    return B.S
