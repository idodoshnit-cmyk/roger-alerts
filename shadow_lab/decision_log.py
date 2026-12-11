"""George 12-10 (user 12:05Z, until Fri 12-18): every lab bot records LIVE which stocks it took and which it considered and did not take,
so the audit bots can check that the records were written at decision time. LOGGING ONLY: reads the files the lab already wrote this
cycle, writes only the three files below, never changes a bot, a board or an email. Called by uncapped.py at the end of every lab cycle.

DAY/decision_log.csv  (append-only)  one row per NEW event, stamped with the wall clock at the moment it is written:
    logged_utc, logged_et, run_id, family, num, bot, ticker, entry_time, entry, stop, target, status, exit_at_log, event
    status = TAKEN (counts for the bot, cap_taken=1) | NOT_TAKEN_CAP (bot signalled, but its daily cap was already full)
    event  = NEW (first time this bot+ticker+entry_time is seen) | STATUS (taken/not-taken flipped) | EXIT (exit changed, e.g. open -> stop)
             | VANISHED (12-11: a logged row the bot no longer produces, e.g. after a Yahoo bar revision; logged once)
DAY/scan_log.csv      (append-only)  every ticker every bot family looked at this cycle (same 5m bars + meta all lab bots read):
    logged_utc, run_id, ticker, open0, prev_close, gap, avg_vol20, n_closed_bars, last_closed_bar, in_universe, why_out
    A ticker scanned with in_universe=1 and no TAKEN/NOT_TAKEN row for a bot = that bot looked at it and its rule gave no signal.
    in_universe repeats the lab's universe rule (strat_bots.signals: common stock, gap >= 5%, open $1-20, avg vol 20d >= 100k).
DAY/decision_chain.csv (append-only) one row per cycle: logged_utc, rows_decision, rows_scan, sha256 = sha256(prev_sha + new bytes).
    Re-hashing the two logs in order must give the same chain; the shadow-data git commits (pushed every cycle) are outside timestamps.
Rows are written only during the live session (09:30-16:15 ET on the day itself). Errors go to DAY/decision_log_err.txt and never stop the lab.
12-10 audit controls: decision rows carry code_sha (origin/main this cycle) + run_sha (GITHUB_SHA); scan rows carry bars_fetched_utc
(mtime of the bars file = when the lab fetched it) + code_sha.
DAY/seen_bars.csv.gz (gzip members, 12-10 sim thread): every bar of each ticker that got a decision event this cycle, as the lab read it.
Usage: decision_log.py DAY_DIR"""
import os, sys, csv, glob, hashlib, datetime as dt, traceback
from zoneinfo import ZoneInfo
D = sys.argv[1].rstrip("/"); day = os.path.basename(os.path.realpath(D))[-10:]
P = lambda f: os.path.join(D, f)
NOW = dt.datetime.fromisoformat(os.environ["DL_TEST_NOW"]) if os.environ.get("DL_TEST_NOW") else dt.datetime.now(dt.timezone.utc);  # test hook only
ET = NOW.astimezone(ZoneInfo("America/New_York"))
UTC_S, ET_S = NOW.strftime("%Y-%m-%dT%H:%M:%SZ"), ET.strftime("%H:%M:%S")
RUN = os.environ.get("GITHUB_RUN_ID", "local")
# 12-10 audit control 1: code_sha = TREE sha of origin/main:shadow_lab as fetched by this cycle (changes only when lab code changes, not on Roger log commits) (gh_run refreshes shadow_lab files from it every cycle);
# run_sha = GITHUB_SHA the lab run started on.
def _sha():
    try:
        import subprocess; ws = os.environ.get("GITHUB_WORKSPACE")
        if ws: return subprocess.run(["git", "-C", ws, "rev-parse", "origin/main:shadow_lab"], capture_output=True, text=True, timeout=10).stdout.strip()[:12]
    except Exception: pass
    return "local"
CODE_SHA = _sha(); RUN_SHA = os.environ.get("GITHUB_SHA", "local")[:12]
DEC_COLS = ["logged_utc", "logged_et", "run_id", "family", "num", "bot", "ticker", "entry_time", "entry", "stop", "target", "status", "exit_at_log", "event", "code_sha", "run_sha"]
SCAN_COLS = ["logged_utc", "run_id", "ticker", "open0", "prev_close", "gap", "avg_vol20", "n_closed_bars", "last_closed_bar", "in_universe", "why_out", "bars_fetched_utc", "code_sha"]


def rows_of(f):
    if not os.path.exists(f): return []
    with open(f, newline="") as fh: return list(csv.DictReader(fh))


def append(f, cols, rows):
    """append rows as CSV text; returns the exact bytes written (for the hash chain)"""
    if not rows: return b""
    new = not os.path.exists(f) or os.path.getsize(f) == 0
    import io
    buf = io.StringIO(); w = csv.DictWriter(buf, fieldnames=cols, lineterminator="\n")
    if new: w.writeheader()
    for r in rows: w.writerow({k: r.get(k, "") for k in cols})
    b = buf.getvalue().encode()
    with open(f, "ab") as fh: fh.write(b)
    return b


def decisions():
    cur = {}
    for r in rows_of(P("lab_all_trades.csv")):
        cur[(r["family"], r["num"], r["ticker"], r["entry_time"])] = (r, "TAKEN" if str(r.get("cap_taken")) in ("1", "1.0") else "NOT_TAKEN_CAP")
    for r in rows_of(P("committee_trades.csv")):
        r = dict(r, family="committee")
        cur[("committee", r["num"], r["ticker"], r["entry_time"])] = (r, "TAKEN" if str(r.get("taken")) in ("1", "1.0") else "NOT_TAKEN_CAP")
    last = {}; lastrow = {}
    for r in rows_of(P("decision_log.csv")):
        k = (r["family"], r["num"], r["ticker"], r["entry_time"])
        if r["event"] == "VANISHED": last[k] = ("VANISHED", r["exit_at_log"]); continue
        last[k] = (r["status"], r["exit_at_log"]); lastrow[k] = r
    out = []
    # 12-11 audit: a logged row that is no longer produced by its bot (bar revision moved/removed the signal) gets ONE VANISHED row;
    # if it comes back later it is logged again as STATUS/EXIT against the VANISHED state.
    for k in sorted(set(lastrow) - set(cur)):
        if last[k][0] == "VANISHED": continue
        r = lastrow[k]
        out.append({"logged_utc": UTC_S, "logged_et": ET_S, "run_id": RUN, "family": k[0], "num": k[1], "bot": r.get("bot", ""), "ticker": k[2],
                    "entry_time": k[3], "entry": r.get("entry", ""), "stop": r.get("stop", ""), "target": r.get("target", ""),
                    "status": r.get("status", ""), "exit_at_log": r.get("exit_at_log", ""), "event": "VANISHED", "code_sha": CODE_SHA, "run_sha": RUN_SHA})
    for k, (r, status) in sorted(cur.items()):
        ex = str(r.get("exit", ""))
        ev = "NEW" if k not in last else ("STATUS" if last[k][0] != status else ("EXIT" if last[k][1] != ex else None))
        if ev is None: continue
        out.append({"logged_utc": UTC_S, "logged_et": ET_S, "run_id": RUN, "family": k[0], "num": k[1], "bot": r.get("bot", ""), "ticker": k[2],
                    "entry_time": k[3], "entry": r.get("entry", ""), "stop": r.get("stop", ""), "target": r.get("target", ""),
                    "status": status, "exit_at_log": ex, "event": ev, "code_sha": CODE_SHA, "run_sha": RUN_SHA})
    return out


def scan():
    meta = {r["ticker"]: r for r in rows_of(P("strat_meta.csv"))}
    W = os.path.join(D, "strat_live", "bars")
    if not os.path.isdir(W): W = P("bars")
    out = []
    for f in sorted(glob.glob(os.path.join(W, "*.csv"))):
        tk = os.path.basename(f)[:-4]; o0 = ""; n = 0; lastb = ""
        fu = dt.datetime.fromtimestamp(os.path.getmtime(f), dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")  # audit control 3: when the bars file was written
        try:
            for r in rows_of(f):
                ts = r.get("Datetime") or r.get("Date") or next(iter(r.values()))
                t = dt.datetime.fromisoformat(str(ts)).astimezone(ZoneInfo("America/New_York"))
                if t.strftime("%Y-%m-%d") != day or not (570 <= t.hour * 60 + t.minute < 960): continue
                if t.minute % 5 or t.second: continue  # 12-11 A8: off-grid bar, the bots drop it too
                if t + dt.timedelta(minutes=5) > min(ET, dt.datetime.fromtimestamp(os.path.getmtime(f), dt.timezone.utc)): continue  # closed when fetched, as the bots (12-11)
                if n == 0: o0 = float(r["Open"])
                n += 1; lastb = t.strftime("%H:%M")
        except Exception:
            out.append({"logged_utc": UTC_S, "run_id": RUN, "ticker": tk, "in_universe": 0, "why_out": "bars_unreadable", "bars_fetched_utc": fu, "code_sha": CODE_SHA}); continue
        m = meta.get(tk, {})
        pc = float(m["prev_close"]) if m.get("prev_close") not in (None, "", "nan") else None
        av = float(m["avg_vol20"]) if m.get("avg_vol20") not in (None, "", "nan") else None
        gap = (o0 / pc - 1) if (pc and o0 != "") else None
        why = ("not_common" if ("-" in tk or "." in tk or (len(tk) == 5 and tk[-1] in "WUR")) else
               "few_bars" if n < 2 else ("split_guard_" + m.get("split_chk")) if (pc is None and m.get("split_chk") in ("split", "unchecked", "retry")) else "no_prev_close" if pc is None else "gap_lt_5" if gap < 0.05 else
               "price_out_1_20" if not (1 <= o0 <= 20) else "no_avg_vol" if av is None else "avg_vol_lt_100k" if av < 100000 else "")
        out.append({"logged_utc": UTC_S, "run_id": RUN, "ticker": tk, "open0": o0, "prev_close": "" if pc is None else round(pc, 4),
                    "gap": "" if gap is None else round(gap, 4), "avg_vol20": "" if av is None else int(av), "n_closed_bars": n,
                    "last_closed_bar": lastb, "in_universe": int(why == ""), "why_out": why,
                    "bars_fetched_utc": fu, "code_sha": CODE_SHA})
    return out


try:
    if day == ET.strftime("%Y-%m-%d") and "09:30:00" <= ET_S <= "16:15:59":
        _DEC = decisions()
        b1 = append(P("decision_log.csv"), DEC_COLS, _DEC)
        _SCAN = scan()
        b2 = append(P("scan_log.csv"), SCAN_COLS, _SCAN)
        # 12-10 sim thread (live-match): the exact bars the lab read this cycle -> seen_bars.csv.gz. From 12-14 (coordinator OK 12-11): every
        # in_universe ticker + every ticker with a decision event, but only bars that are NEW or CHANGED since the last logged copy
        # (state in seen_bars_state.json: ticker -> {bar_start: "O|H|L|C|V"}), so the file stays small and every revision is still visible.
        try:
            _SC = [r for r in _SCAN if str(r.get("in_universe")) == "1"]
            _tk = sorted({r["ticker"] for r in _DEC} | {r["ticker"] for r in _SC})
            import json as _json
            _stf = P("seen_bars_state.json")
            try: _ST = _json.load(open(_stf)) if os.path.exists(_stf) else {}
            except Exception: _ST = {}
            W = os.path.join(D, "strat_live", "bars") if os.path.isdir(os.path.join(D, "strat_live", "bars")) else P("bars")
            import gzip, io as _io
            buf = _io.StringIO(); w = csv.writer(buf, lineterminator="\n")
            if not os.path.exists(P("seen_bars.csv.gz")): w.writerow(["logged_utc", "code_sha", "ticker", "bar_start", "Open", "High", "Low", "Close", "Volume", "bars_fetched_utc"])
            for tk in _tk:
                f = os.path.join(W, tk + ".csv")
                if not os.path.exists(f): continue
                fu = dt.datetime.fromtimestamp(os.path.getmtime(f), dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                _s = _ST.setdefault(tk, {})
                for r in rows_of(f):
                    ts = next(iter(r.values()))
                    if str(ts)[:10] != day: continue
                    v = f'{r.get("Open")}|{r.get("High")}|{r.get("Low")}|{r.get("Close")}|{r.get("Volume")}'
                    if _s.get(ts) == v: continue
                    _s[ts] = v
                    w.writerow([UTC_S, CODE_SHA, tk, ts, r.get("Open"), r.get("High"), r.get("Low"), r.get("Close"), r.get("Volume"), fu])
            if buf.tell():
                with gzip.open(P("seen_bars.csv.gz"), "ab") as fh: fh.write(buf.getvalue().encode())
            _json.dump(_ST, open(_stf + ".tmp", "w")); os.replace(_stf + ".tmp", _stf)
        except Exception:
            with open(P("decision_log_err.txt"), "a") as fh: fh.write(UTC_S + " seen_bars\n" + traceback.format_exc()[-1500:] + "\n")
        ch = rows_of(P("decision_chain.csv")); prev = ch[-1]["sha256"] if ch else ""
        sha = hashlib.sha256(prev.encode() + b1 + b2).hexdigest()
        append(P("decision_chain.csv"), ["logged_utc", "run_id", "rows_decision", "rows_scan", "bytes_decision", "bytes_scan", "sha256"],
               [{"logged_utc": UTC_S, "run_id": RUN, "rows_decision": b1.count(b"\n"), "rows_scan": b2.count(b"\n"),
                 "bytes_decision": len(b1), "bytes_scan": len(b2), "sha256": sha}])
        print("decision_log", day, ET_S, "dec bytes", len(b1), "scan bytes", len(b2))
except Exception:
    with open(P("decision_log_err.txt"), "a") as fh: fh.write(UTC_S + "\n" + traceback.format_exc()[-2000:] + "\n")
