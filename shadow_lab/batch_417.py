"""Bots 417-420, 4 more public GitHub day-trading skills (Hans 12-11 20:08Z, sim only until now). USER 12-11 21:36Z: every lab bot runs live
-> log only in the lab from Mon 12-14, no emails. Locked spec sim2/skills4/SPEC_SKILLS4.md (md5 9eaab01b), reference sim code
sim2/skills4/skills4_bot.py (md5 02c02fda). George's lab port, same rules, replayed bar by bar over the closed 5m bars each lab cycle:
- 417 A_VWAP_RECLAIM: session VWAP (typical price x volume); after >= 3 consecutive closes UNDER VWAP the first close ABOVE triggers;
  entry level = trigger close, stop = min(run low, trigger low) cent down; skip (and reset the run) when risk > 2%; target 1.5R; price >= $5.
- 418 A_GAP_GO: 09:30 open >= 2% over prior close; a low under the prior close ends the day; from the 09:40 bar the first close above the
  09:30 high triggers; entry = trigger close, stop = max(09:30 low, prior close) cent down, target 1.5R; price >= $5.
- 419 B_RED_TO_GREEN: opened below the prior close; first close crossing above it (the 09:30 bar counts); entry level = prior close,
  stop = lowest low of the up-to-6 bars ending at the trigger, target 2R; floors prior close >= $2 and prior close x avg vol 20d >= $5M.
- 420 B_HOD_BREAK: >= 7 bars; extreme = highest earlier high; base = the 4 bars before; near (extreme - base high <= 0.25 x (extreme - base low))
  and tight (extreme - base low <= 1% of extreme); trigger = close above extreme; entry level = extreme, stop = base low, target 2R; floors as 419.
Common: first bar must be 09:30; trigger bar must CLOSE in 09:50..15:30 (12:30 on half days); first trigger per bot per stock; risk < max(0.01,
0.05% of price) refused; target rounded half up to the cent; cap 2/day in time order, same-bar ties by dollar volume so far (TIE, as 415/416).
Lab conventions: entry_time = START of the bar after the trigger bar (the trigger is known when it closes); entry = the spec's entry level;
exits guides_146.guide_walk from that bar (stop first, else target, else the 15:55 close), 0.2% fee. Universe = every lab-fetched ticker
(no gap filter, as 415/416); non-common symbols skipped (lab interpretation L1)."""
import math
import numpy as np, pandas as pd

BOTS = {
    417: ('A_VWAP_RECLAIM', 'Nitya85/tradingskill VWAP reclaim: 3+ closes under VWAP, then a close above', 'stop run low (max 2%); target 1.5R'),
    418: ('A_GAP_GO', 'Nitya85/tradingskill gap and go: gap >= 2%, not filled, close above the 09:30 high from 09:40', 'stop max(09:30 low, prior close); target 1.5R'),
    419: ('B_RED_TO_GREEN', 'edgex-relay red to green: opened red, first close above the prior close', 'entry prior close; stop 6-bar low; target 2R'),
    420: ('B_HOD_BREAK', 'edgex-relay range break: tight base near the high of day, close above it', 'entry HOD; stop base low; target 2R'),
}
EARLY = {'2026-11-27', '2026-12-24'}
TIE = {}


def _cd(x): return math.floor(x * 100 + 1e-9) / 100


def _cr(x): return math.floor(x * 100 + 0.5) / 100


def signals(tk, b, prev_close, avg_vol, now=None):
    if '-' in tk or '.' in tk or (len(tk) == 5 and tk[-1] in 'WUR'): return {}
    r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    if now is not None: r = r[r.index + pd.Timedelta(minutes=5) <= now]
    if len(r) < 2: return {}
    tm = [t.hour * 60 + t.minute for t in r.index]; T = [t.strftime('%H:%M') for t in r.index]
    if tm[0] != 570: return {}
    day = r.index[0].strftime('%Y-%m-%d'); cut = 750 if day in EARLY else 930
    O, H, L, C, V = [r[k].values.astype(float) for k in ['Open', 'High', 'Low', 'Close', 'Volume']]
    pc = float(prev_close) if prev_close == prev_close and prev_close else 0.0
    av = float(avg_vol) if avg_vol == avg_vol and avg_vol else 0.0
    liq = pc >= 2 and pc * av >= 5e6
    out, done = {}, set(); run, low, pv, vv, dv = 0, None, 0.0, 0.0, 0.0

    def fin(bot, k, e, s, R):
        done.add(bot)
        if k + 1 >= len(tm) or tm[k + 1] >= 955: return       # entry bar (the trigger close) must exist, not the 15:55 bar
        risk = e - s
        if risk < max(0.01, e * 0.0005): return
        out[bot] = (T[k + 1], float(e), float(s), float(_cr(e + R * risk)), None); TIE[(bot, tk)] = dv

    for k in range(len(tm)):
        if k and tm[k] != tm[k - 1] + 5: pass                    # the sim feed has no missing-bar rule for these bots (spec): keep going
        nm = tm[k] + 5; inwin = 585 <= nm <= cut; e = C[k]; dv += C[k] * V[k]
        # 417 VWAP reclaim
        pv += V[k] * (H[k] + L[k] + C[k]) / 3.0; vv += V[k]; vw = pv / vv if vv > 0 else None
        if 417 not in done and vw is not None:
            if e < vw:
                run += 1; low = L[k] if run == 1 else min(low, L[k])
            else:
                if run >= 3 and inwin and e > vw and e >= 5:
                    s = _cd(min(low, L[k]))
                    if e - s <= e * 0.02: fin(417, k, e, s, 1.5)
                run, low = 0, None
        # 418 gap and go
        if 418 not in done and pc > 0:
            if O[0] / pc - 1 < 0.02 or L[k] < pc: done.add(418)
            elif k >= 2 and inwin and e > H[0] and e >= 5: fin(418, k, e, max(_cd(L[0]), _cd(pc)), 1.5)
        # 419 red to green
        if 419 not in done and pc > 0:
            if not (O[0] < pc) or not liq: done.add(419)
            elif e > pc and (k == 0 or C[k - 1] <= pc):
                if inwin: fin(419, k, pc, min(L[max(0, k - 5):k + 1]), 2.0)
                else: done.add(419)
        # 420 HOD break
        if 420 not in done and liq and k + 1 >= 7 and inwin:
            ext = max(H[:k]); bh, bl = max(H[k - 4:k]), min(L[k - 4:k])
            near = abs(ext - bh) <= 0.25 * max(1e-9, abs(ext - bl)); tight = abs(ext - bl) <= abs(ext) * 0.01
            if near and tight and e > ext: fin(420, k, ext, bl, 2.0)
    return out
