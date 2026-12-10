"""George 12-08 (user 18:52Z: bots should gain far more experience before Friday's overhaul). READ ONLY on the bot outputs, changes no rule.
Every lab family already logs every signal (one per ticker per bot per day); only the first N per day count officially.
This writes, per day: lab_all_trades.csv = every trade of every bot 0-343 with cap_taken (1 = counts officially, same rows as the boards)
and board_all.csv = per bot: n_cap/wins_cap/avg_cap (official) next to n_all/wins_all/avg_all (uncapped). Open trades are excluded from stats.
B0-B32 use the live grid stop10/tp20/delay0 (board_trades.csv), every row counts (as board.csv / bot_report); meeting_tally's cap-2 view is separate. Usage: uncapped.py DAY_DIR"""
import os, sys, time as _t0m
_T0 = _t0m.time()
import pandas as pd
D = sys.argv[1].rstrip("/"); day = os.path.basename(os.path.realpath(D))[-10:]
P = lambda f: os.path.join(D, f); rows = []
# 12-09: refresh helper files from main FIRST (a lab run started earlier does not pick them up itself)
if os.environ.get("GITHUB_WORKSPACE"):  # refresh from main every cycle (a lab run started before 12-09 15:15Z does not pick these up itself)
    import subprocess
    for _f in ("committee.py", "committee_methods.csv", "bot_live_from.csv", "decision_log.py"):
        _g = subprocess.run(["git", "-C", os.environ["GITHUB_WORKSPACE"], "show", f"origin/main:shadow_lab/{_f}"], capture_output=True)
        if _g.returncode == 0: open(os.path.join(os.path.dirname(os.path.abspath(__file__)), _f), "wb").write(_g.stdout)
# 12-10 (user 12:05Z, until 12-18): live decision log (taken / signalled-not-taken / scanned universe), LOGGING ONLY. Runs at exit of every
# cycle (also when there are no trades yet) after committee; its own errors go to DAY/decision_log_err.txt and never touch the lab.
_DL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "decision_log.py")
def _declog(_dl=_DL):
    if os.path.exists(_dl):
        import subprocess
        try: subprocess.run([sys.executable, _dl, D], capture_output=True, timeout=90)
        except Exception as _e: open(P("decision_log_err.txt"), "a").write(f"uncapped call failed: {_e}\n")
import atexit; atexit.register(_declog)
cols = ["family", "num", "bot", "side", "ticker", "entry_time", "entry", "stop", "target", "result_pct", "exit", "cap_taken"]
for fam in ("strat", "combo", "guide", "candle", "batch", "tuned"):
    f = P(f"{fam}_trades.csv")
    if not os.path.exists(f): continue
    t = pd.read_csv(f)
    if not len(t): continue
    t["family"] = fam; t["num"] = t.bot.astype(str).str.extract(r"^(\d+)")[0].astype(int)
    t["side"] = t["side"] if "side" in t else "L"; t["cap_taken"] = t["taken"]
    rows.append(t.reindex(columns=cols))
if os.path.exists(P("board_trades.csv")):
    b = pd.read_csv(P("board_trades.csv"))
    b = b[(pd.to_numeric(b.stop).round(2) == 0.10) & (pd.to_numeric(b.tp).round(2) == 0.20) & (pd.to_numeric(b.delay) == 0)].copy()
    if len(b):
        b = b.sort_values(["brain", "signal", "ticker"]); b["cap_taken"] = 1  # board.csv (the official daily line) counts every row of this grid
        b["family"] = "board"; b["num"] = b.brain.str.extract(r"^B(\d+)")[0].astype(int); b["bot"] = b.brain; b["side"] = "L"
        b["entry_time"] = b.signal; b["stop"] = b.entry * 0.9; b["target"] = b.entry * 1.2
        rows.append(b.reindex(columns=cols))
if not rows: sys.exit(0)
A = pd.concat(rows, ignore_index=True); A.insert(0, "date", day)
# 12-09 (coordinator, after the audit): live = 1 only if the row was logged by the LIVE lab before its outcome.
# (a) date rule: the bot was running live in the lab from that day's open (bot_live_from.csv); (b) from 12-10 a first-seen ledger
# (first_seen.csv, written by this script every lab cycle during the session) must show the trade still 'open' when first logged.
# Board rows B0-B32 are made at EOD from live-logged candidates -> date rule only. backfill = everything else.
import csv as _csv, datetime as _dt
from zoneinfo import ZoneInfo as _Z
_lf = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bot_live_from.csv")
LF = [(int(r["num_from"]), int(r["num_to"]), r["live_from"]) for r in _csv.DictReader(open(_lf))] if os.path.exists(_lf) else []
def _from(n): return next((d for a, b, d in LF if a <= n <= b), "9999-12-31")
_now = _dt.datetime.now(_Z("America/New_York")); _hm = _now.strftime("%H:%M")
A["key"] = A.family.astype(str) + "|" + A.num.astype(str) + "|" + A.ticker.astype(str) + "|" + A.entry_time.astype(str)
FS = P("first_seen.csv"); led = pd.read_csv(FS, dtype=str) if os.path.exists(FS) else pd.DataFrame(columns=["key", "first_seen", "exit_first"])
if day == _now.strftime("%Y-%m-%d") and "09:30" <= _hm <= "16:15":
    new = A[~A.key.isin(set(led.key))]
    if len(new):
        led = pd.concat([led, pd.DataFrame({"key": new.key, "first_seen": _hm, "exit_first": new.exit.astype(str)})], ignore_index=True)
        led.to_csv(FS, index=False)
# 12-10 audit (live_check): a row first logged > 15 min after its entry bar (ticker joined the list late) is backfill, even if still open
def _mins(x):
    try: h, m = str(x)[:5].split(":"); return int(h) * 60 + int(m)
    except Exception: return 10 ** 6
_et = {k: _mins(k.split("|")[-1]) for k in led.key}
ok_led = set(k for k, fs, ex in zip(led.key, led.first_seen, led.exit_first) if ex == "open" and _mins(fs) <= _et[k] + 15)
# board rows (audit 12-09): live only if Roger's shadow logged that candidate live (candidates.csv backfill==0 for ticker+bar_close)
_cl = set()
if os.path.exists(P("candidates.csv")):
    _c = pd.read_csv(P("candidates.csv"), dtype=str)
    if "backfill" in _c: _cl = set(_c[_c.backfill.astype(str).isin(["0", "0.0", "False"])].ticker + "|" + _c[_c.backfill.astype(str).isin(["0", "0.0", "False"])].bar_close)
    else: _cl = set(_c.ticker + "|" + _c.bar_close)
A["live"] = [int(day >= _from(n) and ((f == "board" and f"{t}|{e}" in _cl) or (f != "board" and (day < "2026-12-10" or k in ok_led))))
             for n, f, k, t, e in zip(A.num, A.family, A.key, A.ticker, A.entry_time)]
A = A.drop(columns="key")
# 12-09 (Hans O3, after the entry audit): real_entry = open of the first 5m bar starting >= signal time + 10 min (what a user reading an email
# could get); real_ret = the row's own stop/target PERCENTS re-walked from that entry on 5m bars (stop first; entry-bar target needs close >= target;
# else the 15:50 close), 0.2% fee. Own-exit flags (trailing / break-even / own_exit) are NOT re-walked: pct stop/target + close only. Longs only.
import numpy as _np
_RB = {}
def _bars(tk):
    if tk not in _RB:
        _RB[tk] = None
        for d_ in ("strat_live/bars", "bars"):
            fp = P(f"{d_}/{tk}.csv")
            if not os.path.exists(fp): continue
            try:
                b = pd.read_csv(fp, index_col=0); b = b[pd.to_numeric(b.Close, errors="coerce").notna()].astype(float)
                b.index = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York"); b = b[b.index.strftime("%Y-%m-%d") == day]
                b = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
                if day == _now.strftime("%Y-%m-%d"): b = b[b.index + pd.Timedelta(minutes=5) <= pd.Timestamp(_now)]
                if len(b): _RB[tk] = (b, [t.strftime("%H:%M") for t in b.index]); break
            except Exception: pass
    return _RB[tk]
def _walk(o, h, l, c, T5, i, e, st, tg, n):
    if l[i] <= st: return st / e - 1 - 0.002, "stop"
    if h[i] >= tg and c[i] >= tg: return tg / e - 1 - 0.002, "target"
    for j in range(i + 1, n):
        if o[j] <= st: return o[j] / e - 1 - 0.002, "stop"
        if l[j] <= st: return st / e - 1 - 0.002, "stop"
        if o[j] >= tg: return o[j] / e - 1 - 0.002, "target"
        if h[j] >= tg: return tg / e - 1 - 0.002, "target"
    if T5[n - 1] < "15:50" and day == _now.strftime("%Y-%m-%d") and _hm < "16:00": return _np.nan, "open"
    return c[n - 1] / e - 1 - 0.002, "close"
NA5 = (_np.nan, _np.nan, "", _np.nan, "")
def _real(r):
    """-> (real_entry, real_ret pct-rewalk, real_exit, real_ret_abs, real_exit_abs). abs = the email's ABSOLUTE stop/target from the later
    entry (audit 12-09 point 8); entry already beyond them = stop_already / target_already (no trade, NaN)."""
    try:
        if str(r.side) == "S" or not isinstance(r.entry_time, str) or len(r.entry_time) < 5: return NA5
        bb = _bars(r.ticker)
        if bb is None: return (_np.nan, _np.nan, "nobars", _np.nan, "nobars")
        b, T5 = bb; e0 = float(r.entry); tmin = int(r.entry_time[:2]) * 60 + int(r.entry_time[3:5]) + 10
        idx = [i for i, t in enumerate(T5) if int(t[:2]) * 60 + int(t[3:5]) >= tmin]
        if not idx or T5[idx[0]] > "15:50": return (_np.nan, _np.nan, "none", _np.nan, "none")
        i = idx[0]; o, h, l, c = (b[k].values for k in ("Open", "High", "Low", "Close")); e = float(o[i])
        n = len([t for t in T5 if t <= "15:50"])
        S0 = float(r.stop) if str(r.stop) not in ("", "nan") else _np.nan; G0 = float(r.target) if str(r.target) not in ("", "nan") else _np.nan
        st = e * S0 / e0 if S0 == S0 else -1.0; tg = e * G0 / e0 if G0 == G0 else _np.inf
        rr, ex = _walk(o, h, l, c, T5, i, e, st, tg, n)
        sa = S0 if S0 == S0 else -1.0; ga = G0 if G0 == G0 else _np.inf
        if e <= sa: ra, xa = _np.nan, "stop_already"
        elif e >= ga: ra, xa = _np.nan, "target_already"
        else: ra, xa = _walk(o, h, l, c, T5, i, e, sa, ga, n)
        return (e, rr, ex, ra, xa)
    except Exception: return (_np.nan, _np.nan, "err", _np.nan, "err")
_R = [_real(r) for r in A.itertuples()]
A["real_entry"] = [round(x[0], 6) if x[0] == x[0] else _np.nan for x in _R]
A["real_ret"] = [round(x[1] * 100, 2) if x[1] == x[1] else _np.nan for x in _R]
A["real_exit"] = [x[2] for x in _R]
A["real_ret_abs"] = [round(x[3] * 100, 2) if x[3] == x[3] else _np.nan for x in _R]
A["real_exit_abs"] = [x[4] for x in _R]
# 12-10 audit: (a) FROZEN levels = entry/stop/target of the first NEW row in decision_log (revised Yahoo bars can move a bot's levels later);
# real_ret_abs_frozen re-walks those frozen absolute levels from the same real entry. (b) halt=1 when a 5m slot is missing between the real entry bar
# and the real entry (halt or no prints); halt=2 = the abs target was reached across such a gap (check by hand, e.g. XHG 12-10). Flags only.
_FZ = {}
if os.path.exists(P("decision_log.csv")):
    try:
        _dl = pd.read_csv(P("decision_log.csv"), dtype=str); _dl = _dl[_dl.event == "NEW"].drop_duplicates(["family", "num", "ticker", "entry_time"])
        _FZ = {(f, n, t, e): (sf, gf) for f, n, t, e, sf, gf in zip(_dl.family, _dl.num, _dl.ticker, _dl.entry_time, _dl.stop, _dl.target)}
    except Exception as _e: print("frozen levels failed", _e)
def _fz(r, x):
    try:
        k = (str(r.family), str(r.num), str(r.ticker), str(r.entry_time))
        if k not in _FZ or x[0] != x[0]: return (_np.nan, "", _np.nan, _np.nan, 0, x[3], x[4])
        sf, gf = (float(v) if str(v) not in ("", "nan") else _np.nan for v in _FZ[k])
        b, T5 = _bars(r.ticker); o, h, l, c = (b[q].values for q in ("Open", "High", "Low", "Close")); e = x[0]
        i = [j for j, t in enumerate(T5) if abs(float(o[j]) - e) < 1e-12 and int(t[:2]) * 60 + int(t[3:5]) >= int(r.entry_time[:2]) * 60 + int(r.entry_time[3:5]) + 10][0]
        n = len([t for t in T5 if t <= "15:50"]); mn = [int(t[:2]) * 60 + int(t[3:5]) for t in T5]
        sa = sf if sf == sf else -1.0; ga = gf if gf == gf else _np.inf
        if e <= sa: rf, xf = _np.nan, "stop_already"
        elif e >= ga: rf, xf = _np.nan, "target_already"
        else: rf, xf = _walk(o, h, l, c, T5, i, e, sa, ga, n)
        # halt: first bar index where the abs target is touched, any missing 5m slot from the entry bar up to it
        ra, xa = x[3], x[4]; halt = int(any(mn[j + 1] - mn[j] > 5 for j in range(max(i - 1, 0), min(n, len(mn)) - 1)))
        if xa == "target":  # flag only (thin stocks also skip 5m slots with no prints): official real_ret_abs unchanged
            G0 = float(r.target); hit = next((j for j in range(i, n) if h[j] >= G0), None)
            if hit is not None and any(mn[j + 1] - mn[j] > 5 for j in range(max(i - 1, 0), hit)): halt = 2
        return (sf, gf, rf, xf, halt, ra, xa)
    except Exception: return (_np.nan, _np.nan, _np.nan, "err", 0, x[3], x[4])
_F = [_fz(r, x) for r, x in zip(A.itertuples(), _R)]
A["stop_frozen"] = [x[0] for x in _F]; A["target_frozen"] = [x[1] for x in _F]
A["real_ret_abs_frozen"] = [round(x[2] * 100, 2) if x[2] == x[2] else _np.nan for x in _F]; A["real_exit_abs_frozen"] = [x[3] for x in _F]
A["halt"] = [x[4] for x in _F]
A.to_csv(P("lab_all_trades.csv"), index=False)
_k = A[(A.cap_taken == 1) & (A.exit.astype(str) != "open") & A.real_ret.notna()]
_k.groupby(["family", "num", "bot"]).agg(n=("real_ret", "size"), avg_real=("real_ret", "mean"), avg_real_abs=("real_ret_abs", "mean"), n_abs=("real_ret_abs", "count"), avg_lab=("result_pct", "mean"), n_stop_already=("real_exit_abs", lambda x: int((x == "stop_already").sum())),
    n_target_already=("real_exit_abs", lambda x: int((x == "target_already").sum())),
    n_live=("live", "sum")).round(3).reset_index().assign(date=day).to_csv(P("real_board.csv"), index=False)
c = A[A.exit.astype(str) != "open"].copy(); c["win"] = (pd.to_numeric(c.result_pct) > 0).astype(int)
def st(g): return pd.Series({"n": len(g), "wins": int(g.win.sum()), "avg_pct": round(pd.to_numeric(g.result_pct).mean(), 3) if len(g) else None,
                             "sum_pct": round(pd.to_numeric(g.result_pct).sum(), 2)})
allb = c.groupby(["family", "num", "bot"]).apply(st, include_groups=False).add_suffix("_all")
capb = c[c.cap_taken == 1].groupby(["family", "num", "bot"]).apply(st, include_groups=False).add_suffix("_cap")
livb = c[(c.cap_taken == 1) & (c.live == 1)].groupby(["family", "num", "bot"]).apply(st, include_groups=False).add_suffix("_cap_live")
livb = livb.reindex(columns=["n_cap_live", "wins_cap_live", "avg_pct_cap_live", "sum_pct_cap_live"])  # empty groupby -> no stat columns (12-09 runner crash)
Bd = capb.join(allb, how="outer").join(livb, how="left").reset_index(); Bd.insert(0, "date", day)
for k in ("n_cap", "wins_cap", "n_all", "wins_all", "n_cap_live", "wins_cap_live"): Bd[k] = Bd[k].fillna(0).astype(int)
Bd.sort_values("num").to_csv(P("board_all.csv"), index=False)
print(day, "trades", len(A), "capped", int(A.cap_taken.sum()), "bots", Bd.num.nunique())
open(P("uncapped_timing.txt"), "w").write(f"{_t0m.strftime('%H:%M:%S')} before committee: {_t0m.time() - _T0:.1f}s\n")
# 12-09: committee bots 354-358 (Hans O2) read lab_all_trades.csv -> run right after it is written (every lab cycle + EOD)
_cm = os.path.join(os.path.dirname(os.path.abspath(__file__)), "committee.py")
if not os.path.exists(_cm): open(P("committee_err.txt"), "w").write("committee.py missing next to uncapped.py: " + _cm)
if os.path.exists(_cm):
    import subprocess; _r = subprocess.run([sys.executable, _cm, D], capture_output=True, text=True, timeout=300)
    print(_r.stdout.strip()[-200:] or ("committee FAILED " + _r.stderr[-300:]))
    if _r.returncode: open(P("committee_err.txt"), "w").write(f"rc={_r.returncode}\n{_r.stderr[-3000:]}")  # 12-09: runner diagnosis
