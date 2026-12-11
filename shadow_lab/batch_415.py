"""Bots 415-416, "day-trader-skill" opening-range breakout (Hans 12-11 ~20:03Z, user request). LOG ONLY, no emails, live from Mon 12-14.
Locked spec: sim2/dts/SPEC_DTS.md (md5 6bf2edab), reference sim code sim2/dts/dts_bot.py (md5 26cf300d). George's lab port, same rules:
- Opening range = the 09:30, 09:35, 09:40 5m bars (OR high = highest high, OR low = lowest low).
- Trigger = the FIRST completed 5m bar after the range (09:45 or later) that CLOSES above the OR high; one trigger per stock per day.
  Trigger close time must be <= 15:30 (12:30 on half days 11-27 / 12-24), else expired.
- Entry level = the trigger bar's close. Stop = OR midpoint rounded DOWN to the cent. Risk = entry - stop; skip when risk <= 0 or < 0.05% of price.
- Target: 415 = entry + 2R, 416 = entry + 1R, rounded half up to the cent. Flat by the lab's 15:55 close exit. Long only.
- Skip when the trigger close < $5 or any 5m bar from 09:30 to the trigger bar is missing (usable chart).
- Universe: every ticker the lab fetched bars for, NO gap/price/volume filter (Hans: "whole lab universe, no gap filter");
  lab port interpretation L1: non-common symbols (with '-' or '.', or 5 letters ending W/U/R) are skipped as in every lab family.
- Cap 2 per bot per day in time order; same-bar ties go to the highest dollar volume so far (sum close x volume 09:30..trigger):
  exported in TIE {(bot, ticker): dollar volume}, used by guide_bots.run_family before its A-Z ticker tie-break.
Lab conventions (as every batch bot): entry_time = START of the bar after the trigger (= trigger close time); exits by guides_146.guide_walk
from that bar; 0.2% fee. The 0.5%-10% risk window of batch_common.Book does NOT apply (not in the spec)."""
import math
import numpy as np, pandas as pd

BOTS = {
    415: ('DTS_ORB15_2R', 'day-trader-skill ORB: first 5m close above the 09:30-09:45 range high, >= $5', 'stop OR mid (cent down); target 2R'),
    416: ('DTS_ORB15_1R', 'day-trader-skill ORB: first 5m close above the 09:30-09:45 range high, >= $5', 'stop OR mid (cent down); target 1R'),
}
EARLY = {'2026-11-27', '2026-12-24'}
TIE = {}


def signals(tk, b, prev_close, avg_vol, now=None):
    if '-' in tk or '.' in tk or (len(tk) == 5 and tk[-1] in 'WUR'): return {}
    r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    if now is not None: r = r[r.index + pd.Timedelta(minutes=5) <= now]
    if len(r) < 4: return {}
    day = r.index[0].strftime('%Y-%m-%d'); cut = 750 if day in EARLY else 930
    o, h, l, c, v = [r[k].values.astype(float) for k in ['Open', 'High', 'Low', 'Close', 'Volume']]
    tm = [t.hour * 60 + t.minute for t in r.index]; T = [t.strftime('%H:%M') for t in r.index]
    if tm[:3] != [570, 575, 580]: return {}
    orh, orl = max(h[:3]), min(l[:3])
    for k in range(3, len(tm)):
        if tm[k] + 5 > cut: return {}                                   # expired
        if tm[:k + 1] != list(range(570, tm[k] + 1, 5)): return {}       # usable chart: no missing bar up to the trigger
        if not c[k] > orh: continue
        e = float(c[k])                                                  # first close above the range high: one trigger per day
        if e < 5.0: return {}
        stop = math.floor((orh + orl) / 2 * 100 + 1e-9) / 100
        risk = e - stop
        if risk <= 0 or risk < 0.0005 * e: return {}
        if k + 1 >= len(tm) or tm[k + 1] >= 955: return {}               # entry bar (trigger close) must exist, not the 15:55 bar
        dv = float(np.sum(c[:k + 1] * v[:k + 1])); out = {}
        for bot, R in ((415, 2.0), (416, 1.0)):
            tg = math.floor((e + R * risk) * 100 + 0.5) / 100
            out[bot] = (T[k + 1], e, float(stop), float(tg), None); TIE[(bot, tk)] = dv
        return out
    return {}
