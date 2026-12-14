"""BOT CHECK (user 12-08: check dozens of times, before and during trading, that every bot does what it should). READ ONLY: changes no bot.
Runs inside the lab after every 10-min cycle (and by hand). Usage: bot_check.py DAY_DIR [--now HH:MM]  ->  DAY_DIR/bot_check.csv (append) + bot_check_last.txt
Checks: 1 every bot in bot_numbers.csv has a board row; 2 feeds alive (candidates/heartbeat, bars, quotes, outputs fresh);
3 trade sanity per bot (taken cap, entry time inside the session and not in the future, entry = entry-bar range or previous close,
stop/target on the right side, result matches the exit); 4 DIPCH emails = bot 44 taken rows after 10:32."""
import csv, glob, json, os, sys, time
import pandas as pd
D = sys.argv[1].rstrip("/"); HERE = os.path.dirname(os.path.abspath(__file__)); day = os.path.basename(os.path.realpath(D))[-10:]
ET = "America/New_York"
now = pd.Timestamp.now(tz=ET)
if "--now" in sys.argv: now = pd.Timestamp(f"{day} {sys.argv[sys.argv.index('--now') + 1]}", tz=ET)
hm = now.strftime("%H:%M"); session = "09:35" <= hm <= "16:15"; eod = hm >= "16:10"
P = lambda f: os.path.join(D, f)
res = []
def add(item, ok, detail=""): res.append([now.strftime("%Y-%m-%dT%H:%M"), item, "OK" if ok else "FAIL", str(detail)[:300]])
def age_min(f):
    return (time.time() - os.path.getmtime(f)) / 60 if os.path.exists(f) else 1e9
# 1 every bot has a board row
nums = {}
for r in csv.DictReader(open(os.path.join(HERE, "bot_numbers.csv"))): nums[int(r["num"])] = r["code"]
# 12-09: tuned clones (334-345, tuned_clones_334.csv) live in tuned_board, not batch_board; batches = 209-333 and 346+
_tcf = os.path.join(HERE, "tuned_clones_334.csv")
TCAP = {int(r["num"]): int(r["cap"]) for r in csv.DictReader(open(_tcf))} if os.path.exists(_tcf) else {n: 3 for n in range(334, 346)}
FAM = {"strat": range(33, 45), "combo": range(45, 146), "guide": range(146, 184), "candle": range(184, 209),
       "batch": set(range(209, 10000)) - set(TCAP) - set(range(354, 359)), "tuned": set(TCAP), "committee": set(range(354, 359))}  # 12-09 committee
boards = {}
for fam in FAM:
    f = P(f"{fam}_board.csv")
    if os.path.exists(f):
        b = pd.read_csv(f); boards[fam] = set(b.brain.astype(str).str.extract(r"^B(\d+)")[0].dropna().astype(int))
for fam, rng in FAM.items():
    want = [n for n in nums if n in rng]
    if not want: continue
    if hm < "09:40" and not eod: continue
    have = boards.get(fam, set()); miss = [n for n in want if n not in have]
    add(f"board_rows_{fam}", not miss, f"{len(want) - len(miss)}/{len(want)}" + (f" missing {miss[:15]}" if miss else ""))
extra = sorted(set().union(*boards.values()) - set(nums)) if boards else []
add("board_unknown_bots", not extra, extra[:15])
# 2 feeds alive (only meaningful when run inside the lab during the session)
if session and "--now" not in sys.argv:
    add("roger_shadow_live(heartbeat)", age_min(P("heartbeat.txt")) < 12 or hm > "15:35", f"{age_min(P('heartbeat.txt')):.0f} min")  # candidates.csv only appears with the first setup
    add("collector(quotes.csv)", age_min(P("quotes.csv")) < 6 or hm >= "16:00", f"{age_min(P('quotes.csv')):.0f} min")
    for fam in FAM:
        if hm >= "09:50": add(f"fresh_{fam}_trades", age_min(P(f"{fam}_trades.csv")) < 25, f"{age_min(P(f'{fam}_trades.csv')):.0f} min")
    bars = glob.glob(P("strat_live/bars/*.csv"))
    add("bars_files", len(bars) > 0, len(bars))
    if bars and hm >= "09:45":
        last = []
        for f in bars[:400]:
            try: last.append(pd.read_csv(f, usecols=[0]).iloc[-1, 0])
            except Exception: pass
        lt = pd.to_datetime(pd.Series(last), utc=True).dt.tz_convert(ET)
        fresh = (lt >= now - pd.Timedelta(minutes=25)).mean() if len(lt) else 0
        newest = lt.max() if len(lt) else None  # feed alive = newest bar recent; thin names may not trade for 30+ min midday
        add("bars_feed_alive", (newest is not None and newest >= now - pd.Timedelta(minutes=15) and fresh > 0.15) or hm > "16:00",
            f"newest bar {newest:%H:%M}, {fresh:.0%} of {len(lt)} tickers have a bar in the last 25 min" if newest is not None else "no bars")
# 3 trade sanity
bar_cache = {}
def bars(tk):
    if tk not in bar_cache:
        f = P(f"strat_live/bars/{tk}.csv")
        if not os.path.exists(f): f = P(f"bars/{tk}.csv")
        try:
            b = pd.read_csv(f, index_col=0); b.index = pd.to_datetime(b.index, utc=True).tz_convert(ET); b = b[b.index.strftime("%Y-%m-%d") == day]
            bar_cache[tk] = b.set_axis(b.index.strftime("%H:%M"))
        except Exception: bar_cache[tk] = None
    return bar_cache[tk]
LIVEPRICE = ("ROGER", "RSCORE", "NOTEXT", "PLAYBOOK", "REGIME", "J1", "J2", "J3", "J4", "J5")
for fam in FAM:
    f = P(f"{fam}_trades.csv")
    if not os.path.exists(f): continue
    T = pd.read_csv(f)
    if not len(T): continue
    t = T[T.taken == 1].copy(); probs = []
    num = t.bot.astype(str).str.extract(r"^(\d+)")[0].astype(int)
    cap = t.groupby("bot").size()
    over = [b for b, c in cap.items() if c > (4 if any(k in b for k in ("PLAYBOOK", "J1", "J2", "J3", "J4", "J5")) else TCAP.get(int(str(b).split(" ")[0]), 2) if fam == "tuned" else 2)]
    if over: probs.append(f"over cap {over[:5]}")
    et = t.entry_time.astype(str)
    if ((et < "09:30") | (et > "15:50")).any(): probs.append(f"entry outside session {t[(et < '09:30') | (et > '15:50')].bot.tolist()[:5]}")
    if not eod and (pd.to_datetime(day + " " + et).dt.tz_localize(ET) + pd.Timedelta(minutes=5) > now + pd.Timedelta(minutes=1)).any():
        probs.append("entry bar in the future")
    side = t["side"] if "side" in t else pd.Series("L", index=t.index)
    e, s = pd.to_numeric(t.entry), pd.to_numeric(t.stop); g = pd.to_numeric(t.target, errors="coerce")
    wrong = ((side == "L") & ((s >= e) | (g <= e))) | ((side == "S") & ((s <= e) | (g >= e)))
    if wrong.any(): probs.append(f"stop/target wrong side {t[wrong].bot.tolist()[:5]}")
    r = pd.to_numeric(t.result_pct)
    # a target hit nets >= -fee (tiny 2R targets can net 0 after the 0.2% fee); trailing/break-even stops (guide/batch exit flags) may end >0
    badx = ((t.exit == "target") & (r < -0.25)) | ((t.exit == "stop") & (r > 0.25) & (fam in ("strat", "combo", "candle")))
    if badx.any(): probs.append(f"result vs exit {t[badx].bot.tolist()[:5]}")
    if not eod and (t.exit.astype(str) == "open").sum() and hm < "09:35": probs.append("open before session")
    if eod and (t.exit.astype(str) == "open").any(): probs.append(f"still open after close {t[t.exit == 'open'].bot.tolist()[:5]}")
    offbar = []
    for _, x in t.iterrows():
        if any(k in str(x.bot) for k in LIVEPRICE): continue
        b = bars(x.ticker)
        if b is None or x.entry_time not in b.index: continue
        k = b.index.get_loc(x.entry_time); row = b.iloc[k]; pc = b.iloc[k - 1].Close if k > 0 else None
        okp = row.Low * 0.998 <= x.entry <= row.High * 1.002 or (pc is not None and abs(x.entry / pc - 1) < 0.002)
        if not okp: offbar.append(f"{x.bot}:{x.ticker}")
    if offbar: probs.append(f"entry price not in bar/prev close {offbar[:5]}")
    add(f"trades_{fam}", not probs, f"{len(t)} taken; " + "; ".join(probs))
# 4 DIPCH emails
if hm >= "10:40" and os.path.exists(P("strat_trades.csv")):
    S = pd.read_csv(P("strat_trades.csv")); s44 = S[(S.bot.astype(str).str.startswith("44")) & (S.taken == 1)]
    sent = set(open(P("dipch_sent.txt")).read().split()) if os.path.exists(P("dipch_sent.txt")) else set()
    want = set(s44.ticker) if "2026-12-08" <= day < "2026-12-09" else set()  # bot 44 emails paused from 12-09 (user: only top 3 + Roger)
    if day >= "2026-12-09":  # top_mail bots: every taken signal >= 15 min old must have an email (top_sent.txt / dipch_sent.txt)
        import re as _re
        _tb = _re.search(r'^BOTS = (\[.*\])', open(os.path.join(HERE, "top_mail.py")).read(), _re.M) if os.path.exists(os.path.join(HERE, "top_mail.py")) else None
        TB = set(json.loads(_tb.group(1))) if _tb else set()
        sent |= set(open(P("top_sent.txt")).read().split()) if os.path.exists(P("top_sent.txt")) else set()
        if os.path.exists(P("top_skipped.csv")): sent |= set(pd.read_csv(P("top_skipped.csv")).ticker.astype(str))  # SKIP_THIN = handled
        _all = pd.concat([pd.read_csv(P(f)) for f in ("strat_trades.csv", "combo_trades.csv", "batch_trades.csv") if os.path.exists(P(f))])
        _all = _all[_all.bot.astype(str).str.extract(r"^(\d+)")[0].isin(TB) & (_all.taken == 1)]
        _cut = (now - pd.Timedelta(minutes=15)).strftime("%H:%M")
        _w = set(_all[(_all.entry_time.astype(str) <= _cut) & (_all.entry_time.astype(str) <= "15:30")].ticker)
        if os.path.exists(P("decision_log.csv")):  # audit A73 (12-14 TAOX): skip live=0 = trade already closed when first logged (top_mail sends only open trades)
            _dl = pd.read_csv(P("decision_log.csv"), dtype=str)
            _dl = _dl[_dl.num.isin(TB) & (_dl.event == "NEW") & (_dl.status == "TAKEN")]
            _closed = set(_dl.groupby("ticker").exit_at_log.agg(lambda s: (s != "open").all()).pipe(lambda z: z[z].index))
            _w -= _closed
        want |= _w
    add("lab_emails", want <= sent or not want, f"taken {sorted(want)} sent {sorted(sent & want)} missing {sorted(want - sent)}")
with open(P("bot_check.csv"), "a", newline="") as f:
    w = csv.writer(f)
    if f.tell() == 0: w.writerow(["check_et", "item", "status", "detail"])
    w.writerows(res)
fails = [x for x in res if x[2] == "FAIL"]
line = f"{now:%H:%M} ET bot_check: {len(res) - len(fails)}/{len(res)} OK" + ("" if not fails else " | FAIL: " + " | ".join(f"{x[1]}: {x[3]}" for x in fails))
open(P("bot_check_last.txt"), "w").write(line + "\n"); print(line)
