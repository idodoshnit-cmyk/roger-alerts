"""Batch S, bots 421-434 (renumbered from 417-430 on 12-11: Hans used 415-420): "SKILL BOTS" (user 12-11 evening: find the most talked-about trading skills online, download them,
one lab bot per skill, live in the lab from the next trading day). LOG ONLY, no emails. George copies VERBATIM.
Sources (downloaded 12-11 as DATA; none of their code was run):
  DTS = github.com/Jakeschincariol/day-trader-skill (11 Claude skills, ~10-12k stars, the most-starred day-trading skill pack)
        trader-scanner / trader-entry / trader-exit / trader-risk / trader-news. Bots 415/416 (sim2/dts) already cover its
        default ORB15 or-mid stop with 2R / 1R; 421-426 are the pack's OTHER documented options.
  TM  = github.com/tradermonty/claude-trading-skills (78 skills, ~9k stars, second most-starred): vcp-intraday-entry,
        breakout-trade-planner, stockbee-episodic-pivot-analyzer, stockbee-momentum-burst-screener,
        stockbee-exhaustion-hammer-screener, exit-manager. These are DAILY/swing skills; the bots are INTRADAY ports onto our
        gapper universe (marked I# below). Short-only (parabolic-short), long-term (CANSLIM, dividends, VCP daily screen) and
        market-wide skills were not turned into bots: they have no mechanical intraday long entry.
Common: batch_common.prep universe (5%+ gap, $1-20, avg vol >= 100k), closed 5m bars, first signal per bot per stock,
max 2/day by entry time (board), skip risk > 10% or < 0.5%, entries 09:45-15:30, empty target = hold to the 15:55 exit.
signals(tk, b, prev_close, avg_vol, now=None, ctx=None): ctx news as in batch_364 (an item counts only if first_seen <= bar end
and published within 24h before today's 00:00 ET); ctx missing -> news bots fail closed.
Interpretations: I1 VCP pivot = premarket high (frozen before the open; a daily VCP pivot needs daily history the lab
signal does not get). I2 "same-slot 20-session" RVOL -> median volume of the preceding 20 intraday bars. I3 EP "3x+ average
volume" by the close -> cumulative volume >= 1x the average DAILY volume by the signal bar. I4 Stockbee daily candles ->
5-minute candles; the 3-5 day swing hold -> flat by 15:55 (2R target where the skill names an R target, else hold).
I5 exit-manager trailing stop is omitted (Blink has no trailing stops)."""
import numpy as np, pandas as pd
from batch_common import prep, Book
from conds_259 import _atr

W = ('09:45', '15:30')
BOTS = {
    421: ('S_DTS_ORB15_VOL', 'day-trader-skill trader-entry ORB15 + --min-volume-x 1.5', 'stop OR mid; target 2R'),
    422: ('S_DTS_ORB15_ORLOW', 'day-trader-skill ORB15, trader-exit --stop or-low', 'stop OR low; target 2R'),
    423: ('S_DTS_ORB15_ATR', 'day-trader-skill ORB15, trader-exit --stop atr:1.5 (14-bar ATR)', 'stop entry - 1.5 ATR; target 2R'),
    424: ('S_DTS_ORB15_1.5R', 'day-trader-skill ORB15, trader-exit --target 1.5R', 'stop OR mid; target 1.5R'),
    425: ('S_DTS_ORB15_NEWS', 'day-trader-skill ORB15 + trader-news: a fresh headline seen by the trigger', 'stop OR mid; target 2R'),
    426: ('S_DTS_ORB30', 'day-trader-skill ORB with --or-minutes 30', 'stop OR mid; target 2R'),
    427: ('S_TM_VCP_INTRADAY', 'tradermonty vcp-intraday-entry: close > pivot (premarket high), upper 40% of bar, vol >= 1.5x median20, chase <= 2%', 'stop 1% under the 6-bar low (max 8%); target 2R'),
    428: ('S_TM_BREAKOUT_PREPLACE', 'tradermonty breakout-trade-planner pre_place: buy-stop at pivot +0.1%, worst entry pivot +2%', 'stop 1% under the 6-bar low (max 8%); target 2R'),
    429: ('S_SB_EP_DAY1', 'Stockbee episodic pivot Day 1: news catalyst before the open + volume shock + close in top 30% of day range', 'stop = day low; hold to close'),
    430: ('S_SB_EP_DAY1_2R', 'Stockbee episodic pivot Day 1 (as 429)', 'stop = day low; target 2R'),
    431: ('S_SB_MOMENTUM_BURST', 'Stockbee momentum burst (5m): range > prior 3 ranges, vol up, close in top 25%, prior bar narrow or red', 'stop = trigger bar low; target 2R'),
    432: ('S_SB_EXHAUSTION_HAMMER', 'Stockbee exhaustion hammer (5m): >= 8% off the high, undercut + reclaim of the prior low, long lower wick', 'stop 0.5% under the hammer low; target 2R'),
    433: ('S_TM_EXITMGR_MODERATE', 'day-trader-skill ORB15 entry + tradermonty exit-manager MODERATE', 'stop 3%; target +6%'),
    434: ('S_TM_EXITMGR_AGGRESSIVE', 'day-trader-skill ORB15 entry + tradermonty exit-manager AGGRESSIVE', 'stop 5%; target +10%'),
}

def _fl(x): return np.floor(x * 100) / 100 if x >= 1 else np.floor(x * 10000) / 10000          # stop rounded DOWN (trader-exit)

def _news_seen(X, now, ctx, cutoff_min=None):
    """per bar: a headline first seen by bar end; cutoff_min = also first seen before that minute of the day (e.g. 570 = open)."""
    n = X['n']; out = np.zeros(n, bool)
    if ctx is None or now is None: return out
    items = ctx.get('news') or []
    if not items: return out
    d = pd.Timestamp(now).tz_convert('America/New_York').date() if pd.Timestamp(now).tzinfo else pd.Timestamp(now).date()
    day0 = pd.Timestamp(f'{d} 00:00', tz='America/New_York').tz_convert('UTC') - pd.Timedelta(hours=24)
    lim = pd.Timestamp(f'{d} 00:00', tz='America/New_York').tz_convert('UTC') + pd.Timedelta(minutes=cutoff_min) if cutoff_min else None
    for k in range(n):
        be = pd.Timestamp(f'{d} {X["T"][k]}', tz='America/New_York').tz_convert('UTC') + pd.Timedelta(minutes=5)
        out[k] = any(s <= be and p >= day0 and (lim is None or s <= lim) for p, s in items)
    return out

def _orb(X, B, minutes, specs):
    """day-trader-skill ORB: OR = bars before 09:30+minutes; trigger = FIRST bar after the range that CLOSES above OR high."""
    o, h, l, c, v, tm = X['o'], X['h'], X['l'], X['c'], X['v'], X['tm']
    m_end = 570 + minutes; inr = tm < m_end
    if inr.sum() < minutes // 5: return None                     # every range bar present
    orh, orl = h[inr].max(), l[inr].min(); mid = (orh + orl) / 2
    for k in np.where(~inr)[0]:
        if tm[k] < m_end: continue
        if c[k] > orh:
            ok = np.all(np.diff(tm[:k + 1]) == 5)                     # usable chart: no missing bar up to the trigger
            return dict(k=k, orh=orh, orl=orl, mid=mid, rvol=v[k] / max(v[inr].mean(), 1), ok=ok)
    return None

def signals(tk, b, prev_close, avg_vol, now=None, ctx=None):
    X = prep(tk, b, prev_close, avg_vol, now)
    if X is None: return {}
    o, h, l, c, v, n, tm = X['o'], X['h'], X['l'], X['c'], X['v'], X['n'], X['tm']
    B = Book(X, {bot: W for bot in BOTS})
    A = _atr(h, l, c)
    news_any = _news_seen(X, now, ctx)
    # ---------------- day-trader-skill ORB family ----------------
    for minutes, bots in ((15, (421, 422, 423, 424, 425, 433, 434)), (30, (426,))):
        t = _orb(X, B, minutes, None)
        if t is None or not t['ok']: continue
        k, e = t['k'], c[t['k']]
        for bot in bots:
            if bot == 421 and not t['rvol'] >= 1.5: continue
            if bot == 425 and not news_any[k]: continue
            if bot == 422: st = _fl(t['orl'])
            elif bot == 423: st = _fl(e - 1.5 * A[k])
            elif bot == 433: st = e * 0.97
            elif bot == 434: st = e * 0.95
            else: st = _fl(t['mid'])
            R = e - st
            if R <= 0 or R < 0.0005 * e: continue
            tg = {424: e + 1.5 * R, 433: e * 1.06, 434: e * 1.10}.get(bot, e + 2 * R)
            B.put(bot, k + 1, e, st, tg)
    # ---------------- tradermonty VCP intraday entry / breakout planner (I1, I2) ----------------
    piv = X['pmh']
    if piv == piv and piv > 0:
        med20 = pd.Series(v).rolling(20, min_periods=6).median().shift(1).values
        for k in range(1, n):
            if tm[k] < 585: continue
            prev_ok = c[k - 1] <= piv
            if not (prev_ok and c[k] > piv): continue
            rng = h[k] - l[k]
            if not (rng > 0 and c[k] >= l[k] + 0.6 * rng and med20[k] == med20[k] and v[k] >= 1.5 * med20[k] and c[k] <= piv * 1.02): continue
            st = _fl(l[max(0, k - 5):k + 1].min() * 0.99)
            if st < c[k] and (c[k] - st) / c[k] <= 0.08: B.put(427, k + 1, c[k], st, c[k] + 2 * (c[k] - st))
            break
        lvl = piv * 1.001
        if o[0] <= piv:
            for i in range(1, n):
                if tm[i] < 585: continue
                if h[i] > lvl:
                    e = max(lvl, o[i])
                    if e <= piv * 1.02:
                        st = _fl(l[max(0, i - 6):i].min() * 0.99)
                        if st < e and (e - st) / e <= 0.08: B.put(428, i, e, st, e + 2 * (e - st))
                    break
    # ---------------- Stockbee episodic pivot Day 1 (I3) ----------------
    pre_news = _news_seen(X, now, ctx, cutoff_min=570)
    if n and pre_news[0]:
        cumv = np.cumsum(v)
        for k in range(n):
            if tm[k] < 600: continue                                       # from 10:00 (after the first 30 min)
            lo, hi = X['lod'][k], X['hod'][k]
            if not (hi > lo and c[k] >= lo + 0.7 * (hi - lo) and cumv[k] >= X['av']): continue
            st = _fl(lo)
            if st < c[k] and (c[k] - st) / c[k] <= 0.10:
                B.put(429, k + 1, c[k], st, np.nan)
                B.put(430, k + 1, c[k], st, c[k] + 2 * (c[k] - st))
                break
    # ---------------- Stockbee momentum burst, 5m port (I4) ----------------
    rng = np.maximum(h - l, 1e-12)
    for k in range(4, n):
        if tm[k] < 585: continue
        if not (rng[k] > rng[k - 1] and rng[k] > rng[k - 2] and rng[k] > rng[k - 3]): continue
        if not (v[k] > v[k - 1] and X['v6'][k] == X['v6'][k] and v[k] > X['v6'][k]): continue
        if not (c[k] >= l[k] + 0.75 * rng[k] and c[k] > o[k]): continue
        if not (rng[k - 1] < X['r6'][k - 1] or c[k - 1] < o[k - 1]): continue      # prior bar narrow or red (contraction)
        if c[k - 4] > 0 and c[k - 1] / c[k - 4] - 1 > 0.10: continue                 # not already up a lot in the last 3 bars
        st = _fl(l[k])
        if B.put(431, k + 1, c[k], st, c[k] + 2 * (c[k] - st)): break
    # ---------------- Stockbee exhaustion hammer, 5m port (I4) ----------------
    body = np.abs(c - o); lw = np.minimum(o, c) - l
    for k in range(4, n):
        if tm[k] < 600: continue
        prior_low = l[3:k].min() if k > 3 else np.nan                      # short-term low after the first 15 min
        hod = X['hod'][k - 1]
        if not (prior_low == prior_low and hod > 0 and l[k] <= hod * 0.92): continue
        if not (l[k] < prior_low and c[k] > prior_low): continue          # undercut + reclaim
        if not (lw[k] >= 2 * max(body[k], 1e-9) and c[k] >= l[k] + 0.67 * rng[k]): continue
        if not (X['v6'][k] == X['v6'][k] and v[k] >= X['v6'][k]): continue
        st = _fl(l[k] * 0.995)
        if B.put(432, k + 1, c[k], st, c[k] + 2 * (c[k] - st)): break
    return B.S
