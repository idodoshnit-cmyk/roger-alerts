"""George 12-08 (user 18:52Z: bots should gain far more experience before Friday's overhaul). READ ONLY on the bot outputs, changes no rule.
Every lab family already logs every signal (one per ticker per bot per day); only the first N per day count officially.
This writes, per day: lab_all_trades.csv = every trade of every bot 0-343 with cap_taken (1 = counts officially, same rows as the boards)
and board_all.csv = per bot: n_cap/wins_cap/avg_cap (official) next to n_all/wins_all/avg_all (uncapped). Open trades are excluded from stats.
B0-B32 use the live grid stop10/tp20/delay0 (board_trades.csv), every row counts (as board.csv / bot_report); meeting_tally's cap-2 view is separate. Usage: uncapped.py DAY_DIR"""
import os, sys
import pandas as pd
D = sys.argv[1].rstrip("/"); day = os.path.basename(os.path.realpath(D))[-10:]
P = lambda f: os.path.join(D, f); rows = []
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
A.to_csv(P("lab_all_trades.csv"), index=False)
c = A[A.exit.astype(str) != "open"].copy(); c["win"] = (pd.to_numeric(c.result_pct) > 0).astype(int)
def st(g): return pd.Series({"n": len(g), "wins": int(g.win.sum()), "avg_pct": round(pd.to_numeric(g.result_pct).mean(), 3) if len(g) else None,
                             "sum_pct": round(pd.to_numeric(g.result_pct).sum(), 2)})
allb = c.groupby(["family", "num", "bot"]).apply(st, include_groups=False).add_suffix("_all")
capb = c[c.cap_taken == 1].groupby(["family", "num", "bot"]).apply(st, include_groups=False).add_suffix("_cap")
Bd = capb.join(allb, how="outer").reset_index(); Bd.insert(0, "date", day)
for k in ("n_cap", "wins_cap", "n_all", "wins_all"): Bd[k] = Bd[k].fillna(0).astype(int)
Bd.sort_values("num").to_csv(P("board_all.csv"), index=False)
print(day, "trades", len(A), "capped", int(A.cap_taken.sum()), "bots", Bd.num.nunique())
# 12-09: committee bots 354-358 (Hans O2) read lab_all_trades.csv -> run right after it is written (every lab cycle + EOD)
_cm = os.path.join(os.path.dirname(os.path.abspath(__file__)), "committee.py")
if os.environ.get("GITHUB_WORKSPACE"):  # refresh from main every cycle (a lab run started before 12-09 15:15Z does not pick these up itself)
    import subprocess
    for _f in ("committee.py", "committee_methods.csv"):
        _g = subprocess.run(["git", "-C", os.environ["GITHUB_WORKSPACE"], "show", f"origin/main:shadow_lab/{_f}"], capture_output=True)
        if _g.returncode == 0: open(os.path.join(os.path.dirname(os.path.abspath(__file__)), _f), "wb").write(_g.stdout)
if os.path.exists(_cm):
    import subprocess; _r = subprocess.run([sys.executable, _cm, D], capture_output=True, text=True, timeout=300)
    print(_r.stdout.strip()[-200:] or ("committee FAILED " + _r.stderr[-300:]))
