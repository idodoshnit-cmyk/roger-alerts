"""COMMITTEE bots 354-358 (overhaul meeting O2, user 12-09 14:16Z "Roger manages a team"; Hans spec shadow/specs/committee_354.md,
method map committee_methods.csv md5 888c723b). LOG ONLY, sends nothing. New family; reads the lab's uncapped signals, changes nothing.
Input: DAY/lab_all_trades.csv (uncapped.py output: every long row of all families, cap_taken or not; shorts out).
Vote: signals in entry_time order; per ticker count distinct voters (354 = bots, 355-357 = methods); the ticker passes at the signal that
brings the count to 2 -> entry = that signal's time + price; one per ticker, first `cap` passing tickers per day.
358: a B0 LIVE (Roger) signal where >= 1 other method signalled the same ticker at or before Roger's entry_time; Roger's entry, cap 2.
Exit: pct stop/target from entry, else the 15:50 close (guides_146.guide_walk = lab walk), 0.2% fee, 'open' while the day runs.
Usage: committee.py DAY_DIR [--live]  ->  committee_trades.csv / committee_board.csv (W, copied up to D when --live). Run after uncapped.py."""
import csv, os, shutil, sys
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guides_146 as G
D = sys.argv[1].rstrip("/"); LIVE = "--live" in sys.argv
day = os.path.basename(os.path.realpath(D))[-10:]; FEE = 0.002
W = os.path.join(D, "strat_live") if LIVE else D
TODAY = day == pd.Timestamp.now(tz="America/New_York").strftime("%Y-%m-%d")  # called by uncapped.py every lab cycle: today = live bars + real clock
now = min(pd.Timestamp.now(tz="America/New_York"), pd.Timestamp(f"{day} 23:59", tz="America/New_York"))
over = now >= pd.Timestamp(f"{day} 16:00", tz="America/New_York")
BOTS = {354: ("COMM2_BOTS_C1", "bots", 1, 10, 20), 355: ("COMM2_METHODS_C1", "methods", 1, 10, 20),
        356: ("COMM2_METHODS_C1_S7T15", "methods", 1, 7, 15), 357: ("COMM2_METHODS_C2", "methods", 2, 10, 20),
        358: ("COMM_ROGER_CHAIR", "roger", 2, 10, 20)}
HERE = os.path.dirname(os.path.abspath(__file__))
_mf = [f for f in (os.path.join(HERE, "committee_methods.csv"), os.path.join(HERE, "specs", "committee_methods.csv")) if os.path.exists(f)]
MAP = {int(r["bot"]): str(r["method"]) for r in csv.DictReader(open(_mf[0]))} if _mf else {}
src = os.path.join(D, "lab_all_trades.csv")
L = pd.read_csv(src, dtype={"entry_time": str}) if os.path.exists(src) else pd.DataFrame(columns=["family", "num", "ticker", "entry_time", "entry", "side"])
L = L[(L.side.fillna("L") != "S") & L.entry_time.notna()].copy()
L = L[L.num.astype(int) < 354]  # voters FROZEN at registration (bots 0-353): later lab bots must not change the committee
L["num"] = L.num.astype(int); L["voter_bot"] = L.family.astype(str) + ":" + L.num.astype(str)
L["voter_m"] = L.num.map(lambda n: MAP.get(n, str(n)))
L = L.sort_values(["entry_time", "family", "num", "ticker"], kind="stable")
BC = {}
def bars(tk):
    if tk not in BC:
        BC[tk] = None
        _dirs = [os.path.join(D, "strat_live", "bars"), os.path.join(D, "bars")]
        for f in [os.path.join(x, tk + ".csv") for x in (_dirs if TODAY else _dirs[::-1])]:
            if not os.path.exists(f): continue
            b = pd.read_csv(f, index_col=0); b = b[pd.to_numeric(b.Close, errors="coerce").notna()].astype(float)
            b.index = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York"); b = b[b.index.strftime("%Y-%m-%d") == day]
            b = b[(b.index.minute % 5 == 0) & (b.index.second == 0)]  # 12-11 audit A8: drop off-grid bars
            if TODAY: b = b[b.index + pd.Timedelta(minutes=5) <= pd.Timestamp(os.path.getmtime(f), unit="s", tz="UTC")]  # 12-11 A8: partial when fetched
            b = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]; b = b[b.index + pd.Timedelta(minutes=5) <= now]
            if len(b): BC[tk] = b; break
    return BC[tk]
picks = []  # (num, ticker, entry_time, entry)
for num, (nm, kind, cap, sp, tp) in BOTS.items():
    if kind == "roger":
        for x in L[(L.family == "board") & (L.num == 0)].drop_duplicates("ticker").itertuples():
            prior = L[(L.ticker == x.ticker) & (L.entry_time <= x.entry_time) & (L.num != 0)]
            if len(prior): picks.append((num, x.ticker, x.entry_time, float(x.entry)))
        continue
    col = "voter_bot" if kind == "bots" else "voter_m"; seen = {}; done = set()
    for x in L.itertuples():
        if x.ticker in done: continue
        v = seen.setdefault(x.ticker, set()); v.add(getattr(x, col))
        if len(v) >= 2: done.add(x.ticker); picks.append((num, x.ticker, x.entry_time, float(x.entry)))
rows = []
for num, tk, te, e in picks:
    nm, kind, cap, sp, tp = BOTS[num]; b = bars(tk)
    st, tg = e * (1 - sp / 100), e * (1 + tp / 100); ret, ex_ = None, "nobars"
    if b is not None:
        T5 = [t.strftime("%H:%M") for t in b.index]
        if te in T5:
            o, h, l, c = [b[k].values.astype(float) for k in ["Open", "High", "Low", "Close"]]
            ret, ex_ = G.guide_walk(T5, o, h, l, c, T5.index(te), e, st, tg, None)
            if ex_ == "close" and not ((T5 and T5[-1] >= "15:50") or over): ex_ = "open"
    rows.append({"bot": f"{num} {nm}", "num": num, "ticker": tk, "entry_time": te, "entry": round(e, 6), "stop": round(st, 6),
                 "target": round(tg, 6), "result_pct": round((ret - FEE) * 100, 2) if ret is not None else np.nan, "exit": ex_ if ret is not None else "open"})
Tr = pd.DataFrame(rows, columns=["bot", "num", "ticker", "entry_time", "entry", "stop", "target", "result_pct", "exit"]).sort_values(["entry_time", "ticker"], kind="stable")
Tr["taken"] = (Tr.groupby("bot").cumcount() < Tr.num.map({n: v[2] for n, v in BOTS.items()})).astype(int) if len(Tr) else []
# 12-09 (audit): live column. 354-357 = first-seen ledger (row logged by the running lab while still open), from 12-10.
# 358 is built at EOD from B0 rows (themselves from live-logged candidates) -> date rule only (live from 12-10).
_fs = os.path.join(D, "committee_first_seen.csv")
_led = pd.read_csv(_fs, dtype=str) if os.path.exists(_fs) else pd.DataFrame(columns=["key", "first_seen", "exit_first"])
Tr["key"] = Tr.num.astype(str) + "|" + Tr.ticker.astype(str) + "|" + Tr.entry_time.astype(str) if len(Tr) else []
_hm = pd.Timestamp.now(tz="America/New_York").strftime("%H:%M")
if TODAY and "09:30" <= _hm <= "16:15" and len(Tr):
    _new = Tr[~Tr.key.isin(set(_led.key))]
    if len(_new):
        _led = pd.concat([_led, pd.DataFrame({"key": _new.key, "first_seen": _hm, "exit_first": _new.exit.astype(str)})], ignore_index=True); _led.to_csv(_fs, index=False)
_ok = set(_led[_led.exit_first == "open"].key)
Tr["live"] = [int(day >= "2026-12-10" and (n == 358 or k in _ok)) for n, k in zip(Tr.num, Tr.key)] if len(Tr) else []
Tr = Tr.drop(columns=["key"])
Tr.to_csv(os.path.join(W, "committee_trades.csv"), index=False); board = []
for n0, v in BOTS.items():
    g = Tr[(Tr.num == n0) & (Tr.taken == 1) & (Tr.exit != "open")]; n = len(g); w = int((g.result_pct > 0).sum())
    board.append({"date": day, "brain": f"B{n0} {v[0]}", "stop": v[3] / 100, "tp": v[4] / 100, "delay": 0, "n": n, "wins": w,
                  "win_pct": round(100 * w / n, 1) if n else "", "avg_pct": round(g.result_pct.mean(), 3) if n else "",
                  "sum_pct": round(g.result_pct.sum(), 2), "signals_all": int((Tr.num == n0).sum()) if len(Tr) else 0,
                  "open": int(((Tr.num == n0) & (Tr.taken == 1) & (Tr.exit == "open")).sum()) if len(Tr) else 0,
                  "tickers": " ".join(Tr[(Tr.num == n0) & (Tr.taken == 1)].ticker),
                  "n_live": int(g.live.sum()) if n else 0, "avg_pct_live": round(g[g.live == 1].result_pct.mean(), 3) if n and g.live.sum() else ""})
pd.DataFrame(board).to_csv(os.path.join(W, "committee_board.csv"), index=False)
if LIVE and W != D:
    for fn in ("committee_trades.csv", "committee_board.csv"): shutil.copy(os.path.join(W, fn), os.path.join(D, fn))
print("committee", len(Tr), "rows,", int(Tr.taken.sum()) if len(Tr) else 0, "taken")
