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
def _walk_tol(o, h, l, c, T5, i, e, st, tg, n, eps=1e-6):
    """audit A71/A60 (12-14): same walk as _walk, touch-equal counts with a 1e-6 relative tolerance (Yahoo float32 bars). Email columns only."""
    S = st * (1 + eps); G = tg * (1 - eps)
    if l[i] <= S: return st / e - 1 - 0.002, "stop"
    if h[i] >= G and c[i] >= G: return tg / e - 1 - 0.002, "target"
    for j in range(i + 1, n):
        if o[j] <= S: return min(o[j], st) / e - 1 - 0.002, "stop"
        if l[j] <= S: return st / e - 1 - 0.002, "stop"
        if o[j] >= G: return max(o[j], tg) / e - 1 - 0.002, "target"
        if h[j] >= G: return tg / e - 1 - 0.002, "target"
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
# ---- 12-11 post-close (coordinator OKs 13:49Z / 14:52Z, audit 15:25Z / 17:35Z / 18:35Z): NEW columns only, every old column unchanged ----
# known_time = when the signal could be known: entry_time when the entry equals the entry bar's open or the previous bar's close (at-open /
# on-close entries), else entry_time + 5 (stop-type breakout, known at the bar's end); from 12-10 (decision_log) no earlier than the row's first
# log minute (James 12-11: Friday ranking metric = real_ret_abs_k); levels = frozen first-NEW levels when logged (audit 12-11). real_entry_k = open of the first 5m bar starting
# >= known_time + 10; real_ret_abs_k / real_exit_abs_k = the bot's absolute stop/target walked from there (stop_already/target_already = no trade).
_VAN = []
def _known(r):
    try:
        bb = _bars(r.ticker)
        if bb is None or not isinstance(r.entry_time, str): return ""
        b, T5 = bb
        if r.entry_time not in T5: return ""
        i = T5.index(r.entry_time); e0 = float(r.entry); o = b.Open.values; c = b.Close.values
        tol = 6e-7 + 1e-9 * e0  # trade files keep 6 decimals
        at = abs(e0 - float(o[i])) <= tol or (i > 0 and abs(e0 - float(c[i - 1])) <= tol)
        m = _mins(r.entry_time) + (0 if at else 5)
        fl = str(getattr(r, "first_logged_et", "") or "")  # James 12-11: knowable = bar end or first log, whichever is later
        if len(fl) >= 5 and fl[:2].isdigit():
            h_, mi_, se_ = (int(x) for x in (fl + ":00")[:8].split(":")); m = max(m, h_ * 60 + mi_ + (1 if se_ else 0))
        return f"{m // 60:02d}:{m % 60:02d}"
    except Exception: return ""
def _real_k(r, kt):
    try:
        if str(r.side) == "S" or not kt: return (_np.nan, _np.nan, "")
        bb = _bars(r.ticker)
        if bb is None: return (_np.nan, _np.nan, "nobars")
        b, T5 = bb; tmin = _mins(kt) + 10
        idx = [i for i, t in enumerate(T5) if _mins(t) >= tmin]
        if not idx or T5[idx[0]] > "15:50": return (_np.nan, _np.nan, "none")
        i = idx[0]; o, h, l, c = (b[k].values for k in ("Open", "High", "Low", "Close")); e = float(o[i]); n = len([t for t in T5 if t <= "15:50"])
        # audit 12-11 (a): levels = the FROZEN first-NEW levels when the row was logged (what the user could act on), else the row's own
        S0, G0 = r.stop, r.target
        sf = getattr(r, "stop_frozen", _np.nan)
        if str(sf) not in ("", "nan"): S0, G0 = sf, getattr(r, "target_frozen", _np.nan)
        sa = float(S0) if str(S0) not in ("", "nan") else -1.0; ga = float(G0) if str(G0) not in ("", "nan") else _np.inf
        if e <= sa: return (e, _np.nan, "stop_already")
        if e >= ga: return (e, _np.nan, "target_already")
        ra, xa = _walk(o, h, l, c, T5, i, e, sa, ga, n); return (e, ra, xa)
    except Exception: return (_np.nan, _np.nan, "err")
_M1 = {}
def _real_k_v2(r, kt, e):
    """exit_v2 (James ruling 12-12 + Amendment 2, shared shadow_lab/exitv2.py, 1e-6 tolerant touch) on the _k trade: same fill (Open of the
    first 5m bar >= known_time + 10) and same frozen levels as real_ret_abs_k. SCORING ONLY, new columns."""
    try:
        if str(r.side) == "S" or not kt or e != e: return (_np.nan, "", "")
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import exitv2 as _X2
        b, T5 = _bars(r.ticker); tmin = _mins(kt) + 10
        i = [x for x, t in enumerate(T5) if _mins(t) >= tmin][0]; o, h, l, c = (b[k].values for k in ("Open", "High", "Low", "Close"))
        n = len([t for t in T5 if t <= "15:50"])
        S0, G0 = r.stop, r.target
        sf = getattr(r, "stop_frozen", _np.nan)
        if str(sf) not in ("", "nan"): S0, G0 = sf, getattr(r, "target_frozen", _np.nan)
        sa = float(S0) if str(S0) not in ("", "nan") else -1.0; ga = float(G0) if str(G0) not in ("", "nan") else None
        if r.ticker not in _M1: _M1[r.ticker] = _X2.find_1m(r.ticker, day, D)
        pr, kd, bar, path = _X2.walk_v2(T5, o, h, l, c, i, e, sa, ga, n, m1=_M1[r.ticker], fill_min=T5[i])
        if pr is None: return (_np.nan, "none", "")
        if kd == "close" and T5[n - 1] < "15:50" and day == _now.strftime("%Y-%m-%d") and _hm < "16:00": return (_np.nan, "open", path)
        return (pr / e - 1 - 0.002, kd, path)
    except Exception: return (_np.nan, "err", "")
def _add_k(X):
    kt = [_known(r) for r in X.itertuples()]; rk = [_real_k(r, k) for r, k in zip(X.itertuples(), kt)]
    X["known_time"] = kt; X["real_entry_k"] = [round(x[0], 6) if x[0] == x[0] else _np.nan for x in rk]
    X["real_ret_abs_k"] = [round(x[1] * 100, 2) if x[1] == x[1] else _np.nan for x in rk]; X["real_exit_abs_k"] = [x[2] for x in rk]
    X["_v2"] = [(_np.nan, x[2], "") if x[2] in ("stop_already", "target_already", "nobars", "none", "err", "") else _real_k_v2(r, k, x[0])
                for r, k, x in zip(X.itertuples(), kt, rk)]
try:
    # first_logged_et / first_status = the first NEW row of decision_log (the audit's frozen "taken"); live_univ = the ticker was in_universe in
    # scan_log no later than entry_time + 15 min; live_at_log = first logged <= entry_time + 15 and live_univ and the bot was live that day.
    # cap_taken_first = the bot's daily cap replayed in LOGGING order over live_at_log rows only (backfill / late rows never take a slot);
    # cap N per bot = the lab's own cap (max cap_taken==1 rows per day, floor 1). Empty on days without decision_log (before 12-10).
    A["first_logged_et"] = ""; A["first_status"] = ""; A["live_univ"] = _np.nan; A["live_at_log"] = _np.nan; A["cap_taken_first"] = _np.nan
    if os.path.exists(P("decision_log.csv")):
        _d = pd.read_csv(P("decision_log.csv"), dtype=str).fillna("")
        _d = _d[_d.family != "committee"]
        _n1 = _d[_d.event == "NEW"].drop_duplicates(["family", "num", "ticker", "entry_time"])
        _FL = {(f, n, t, e): (lt, st) for f, n, t, e, lt, st in zip(_n1.family, _n1.num, _n1.ticker, _n1.entry_time, _n1.logged_et, _n1.status)}
        _U = {}
        if os.path.exists(P("scan_log.csv")):
            _s = pd.read_csv(P("scan_log.csv"), usecols=["logged_utc", "ticker", "in_universe"], dtype=str)
            _s = _s[_s.in_universe.isin(["1", "1.0"])]
            _s["et"] = pd.to_datetime(_s.logged_utc, utc=True).dt.tz_convert("America/New_York").dt.strftime("%H:%M:%S")
            _U = _s.groupby("ticker").et.min().to_dict()
        _ky = lambda f, n, t, e: (str(f), str(n), str(t), str(e))
        A["first_logged_et"] = [_FL.get(_ky(f, n, t, e), ("", ""))[0] for f, n, t, e in zip(A.family, A.num, A.ticker, A.entry_time)]
        A["first_status"] = [_FL.get(_ky(f, n, t, e), ("", ""))[1] for f, n, t, e in zip(A.family, A.num, A.ticker, A.entry_time)]
        _lim = lambda e: _mins(e) + 15
        def _lu(t, e): return (_np.nan if not _U and not os.path.exists(P("scan_log.csv")) else int(t in _U and _mins(_U[t][:5]) <= _lim(e)))
        A["live_univ"] = [_lu(t, e) for t, e in zip(A.ticker, A.entry_time)]
        # VANISHED (audit 15:25Z): first-NEW TAKEN rows that are no longer in the lab rows (bar revisions) -> lab_vanished.csv, frozen levels
        _have = set(_ky(f, n, t, e) for f, n, t, e in zip(A.family, A.num, A.ticker, A.entry_time))
        _v = _n1[(_n1.status == "TAKEN") & ~pd.Series([_ky(f, n, t, e) in _have for f, n, t, e in zip(_n1.family, _n1.num, _n1.ticker, _n1.entry_time)], index=_n1.index)]
        if len(_v):
            V = pd.DataFrame({"date": day, "family": _v.family, "num": _v.num.astype(int), "bot": _v.bot, "side": "L", "ticker": _v.ticker,
                              "entry_time": _v.entry_time, "entry": pd.to_numeric(_v.entry), "stop": pd.to_numeric(_v.stop, errors="coerce"),
                              "target": pd.to_numeric(_v.target, errors="coerce"), "vanished": 1, "first_logged_et": _v.logged_et, "first_status": "TAKEN"})
            _RV = [_real(r) for r in V.itertuples()]
            V["real_entry"] = [x[0] for x in _RV]; V["real_ret_abs"] = [round(x[3] * 100, 2) if x[3] == x[3] else _np.nan for x in _RV]; V["real_exit_abs"] = [x[4] for x in _RV]
            _add_k(V); V["live_univ"] = [_lu(t, e) for t, e in zip(V.ticker, V.entry_time)]; _VAN.append(V)
        # cap replay over logged rows (lab rows + vanished rows), logging order, ties by entry_time then ticker (lab tie-break)
        R0 = A[["family", "num", "ticker", "entry_time", "first_logged_et", "first_status", "live_univ"]].copy(); R0["src"] = "A"; R0["ix"] = A.index
        if _VAN: R1 = _VAN[0][["family", "num", "ticker", "entry_time", "first_logged_et", "first_status", "live_univ"]].copy(); R1["src"] = "V"; R1["ix"] = _VAN[0].index; R0 = pd.concat([R0, R1])
        R0 = R0[R0.first_logged_et != ""]
        # cap N per bot = the lab's own rule (guide_bots / strat_bots / combo_bots); fallback = this day's cap_taken count
        _capN = A[A.cap_taken == 1].groupby("num").size().to_dict()
        try:
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import guides_146 as _G
            for _n, _v in _G.GUIDES.items(): _capN[int(_n)] = int(_v[4])
        except Exception as _e: print("guide caps", _e)
        for _n in set(A.num):
            _f = A[A.num == _n].family.iloc[0]
            if _f in ("strat", "combo", "candle"): _capN[int(_n)] = 2
            elif _f == "batch": _capN[int(_n)] = 1 if (346 <= int(_n) <= 353 or 359 <= int(_n) <= 363) else 2
        _tcf = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tuned_clones_334.csv")
        if os.path.exists(_tcf):
            for _r in pd.read_csv(_tcf).itertuples(): _capN[int(_r.num)] = int(_r.cap)
        R0["lal"] = [int(day >= _from(int(n)) and lu == 1 and _mins(fl[:5]) <= _lim(e)) for n, fl, e, lu in zip(R0.num, R0.first_logged_et, R0.entry_time, R0.live_univ)]
        # A76 (12-15): rows logged at the SAME time go in the order live decided them (first NEW TAKEN before NOT_TAKEN_*), then entry_time,
        # ticker. Before, the tie went by ticker only, so 98 on 12-14 got GNLN+NKLR although live took (and emailed) GNLN+TWG.
        R0["_tk"] = (R0.first_status != "TAKEN").astype(int)
        R0 = R0.sort_values(["first_logged_et", "_tk", "entry_time", "ticker"], kind="stable"); used = {}; ctf = []
        for n, f, l in zip(R0.num, R0.family, R0.lal):
            N = 10 ** 6 if f == "board" else max(int(_capN.get(int(n), 1)), 1); k = used.get(int(n), 0)
            if l and k < N: used[int(n)] = k + 1; ctf.append(1)
            else: ctf.append(0)
        R0["ctf"] = ctf
        for src, X in (("A", A), ("V", _VAN[0] if _VAN else None)):
            if X is None: continue
            g = R0[R0.src == src]; X.loc[g.ix.values, "live_at_log"] = g.lal.values; X.loc[g.ix.values, "cap_taken_first"] = g.ctf.values
    _add_k(A)  # after first_logged_et (knowable = max(bar end, first log)); vanished rows got theirs above
    # emailed = this bot+ticker+entry was in a sent lab email (top_sent_levels.csv, written by top_mail from 12-14); email levels as sent,
    # real_ret_abs_email = the emailed (tick-rounded) stop/target walked from real_entry. 12-10/11 emails: back-filled from the GitHub issues.
    A["emailed"] = 0; A["email_stop"] = _np.nan; A["email_target"] = _np.nan; A["real_ret_abs_email"] = _np.nan
    for _lf in (P("top_sent_levels.csv"), P("email_levels_backfill.csv")):
        if not os.path.exists(_lf): continue
        _e = pd.read_csv(_lf, dtype=str); _E = {(str(n), t, e): (s_, g_) for n, t, e, s_, g_ in zip(_e.num, _e.ticker, _e.entry_time, _e.email_stop, _e.email_target)}
        for j, r in zip(A.index, A.itertuples()):
            k = (str(r.num), r.ticker, str(r.entry_time))
            if k not in _E: continue
            s_, g_ = (float(v) if str(v) not in ("", "nan") else _np.nan for v in _E[k]); A.at[j, "emailed"] = 1; A.at[j, "email_stop"] = s_; A.at[j, "email_target"] = g_
            try:
                b, T5 = _bars(r.ticker); o, h, l, c = (b[q].values for q in ("Open", "High", "Low", "Close")); e = r.real_entry
                i = [x for x, t in enumerate(T5) if _mins(t) >= _mins(r.entry_time) + 10][0]; e = float(o[i]); n = len([t for t in T5 if t <= "15:50"])  # same bar as real_entry
                sa = s_ if s_ == s_ else -1.0; ga = g_ if g_ == g_ else _np.inf
                ra = _np.nan if (e <= sa * (1 + 1e-6) or e >= ga * (1 - 1e-6)) else _walk_tol(o, h, l, c, T5, i, e, sa, ga, n)[0]  # A71: email levels, tolerant touch
                A.at[j, "real_ret_abs_email"] = round(ra * 100, 2) if ra == ra else _np.nan
            except Exception: pass
except Exception as _e:
    import traceback; open(P("uncapped_err.txt"), "a").write("live cols\n" + traceback.format_exc()[-2000:] + "\n")
for _X in [A] + _VAN:  # exit_v2 columns LAST (12-14 post-close, James ruling 12-12): old columns unchanged
    if "_v2" not in _X.columns: _X["_v2"] = [(_np.nan, "", "")] * len(_X)
    _X["real_ret_abs_k_v2"] = [round(x[0] * 100, 2) if x[0] == x[0] else _np.nan for x in _X["_v2"]]
    _X["real_exit_abs_k_v2"] = [x[1] for x in _X["_v2"]]; _X["exit_v2_path"] = [x[2] for x in _X["_v2"]]
    _X.drop(columns="_v2", inplace=True)
A.to_csv(P("lab_all_trades.csv"), index=False)
if _VAN: _VAN[0].to_csv(P("lab_vanished.csv"), index=False)
try:  # 12-17 audit A81: append-only vanish_events.csv (lab_vanished.csv is current-state: a row that comes back leaves no trace there)
    _ve = P("vanish_events.csv"); _cur = set()
    if _VAN: _cur = set(zip(_VAN[0].family.astype(str), _VAN[0].num.astype(str), _VAN[0].ticker.astype(str), _VAN[0].entry_time.astype(str)))
    _last = {}
    if os.path.exists(_ve):
        for _r in pd.read_csv(_ve, dtype=str).itertuples(): _last[(_r.family, _r.num, _r.ticker, _r.entry_time)] = _r.event
    _ev = [(k, "VANISH") for k in sorted(_cur) if _last.get(k) != "VANISH"] + [(k, "RETURN") for k, e in sorted(_last.items()) if e == "VANISH" and k not in _cur]
    if _ev:
        _t = pd.Timestamp.now(tz="America/New_York").strftime("%H:%M:%S")
        pd.DataFrame([[day, _t, *k, e] for k, e in _ev], columns=["date", "time_et", "family", "num", "ticker", "entry_time", "event"]).to_csv(
            _ve, mode="a", header=not os.path.exists(_ve), index=False)
except Exception:
    import traceback; open(P("uncapped_err.txt"), "a").write("vanish_events\n" + traceback.format_exc()[-1000:] + "\n")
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
