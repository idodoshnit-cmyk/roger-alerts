"""George 12-08 (user 15:49Z via coordinator, practice): live entry emails for the top-3 lab bots by LIVE closed trades since 12-01
(meeting_tally 12-08: 145 PLAYBOOK_V2 +74%, 112 DIPCH_X_FIT +70%, 140 PM_DIP_X_FIT +63%; 138 skipped = same entries as 112 with a gap filter).
Reads combo_trades.csv taken==1 rows (same rows as the lab board). One email per ticker (all chosen bots that took it, each with its own
stop/target); never repeats a ticker already emailed today by bot 44 (dipch_sent.txt) or here (top_sent.txt). Waits 2 min after the
entry bar opens so the signal bar is final (12-07 EXYN lesson). >20 min after entry = marked LATE with the current price. Sends via
dipch_email.yml (issue that mentions the owner). Roger untouched. Usage: top_mail.py DAY_DIR (test hook: TOPMAIL_TEST_HM=minutes ET)"""
import glob, json, os, subprocess, sys
from datetime import datetime
from zoneinfo import ZoneInfo
import pandas as pd
# USER 12-08 15:59Z: the 19 best bots, only profitable on LIVE closed trades since 12-01 (meeting_tally 12-08, ranked by total %)
# (12-08 list of 19: 145 112 138 140 139 49 108 124 44 143 107 103 83 110 87 51 67 46 99)
# USER 12-09 14:09Z (coordinator): today only the TOP 3 by live results since 12-01 (training thread table 12-09): 145, 254, 112 (+ Roger, unchanged)
# USER 12-10 14:08Z (coordinator): today only bots with real LIVE profit and the most live data: live-only rows, capped, real_ret_abs
# (email-style absolute stop/target, entry 10 min after signal), 12-01..09, n>=5, avg>0: 66 (+1.50 n5), 95 (+1.20 n6), 71 (+1.01 n6),
# 37 (+0.66 n6), 84 (+0.57 n6), 44 (+0.30 n7). None passes a luck test; after Blink fees beyond the free orders all are negative. B32 (+4.58 n5) is a
# board brain built at EOD, so it cannot email live.
# USER 12-10 14:10Z: only the TOP 3 with at least 6 live trades (audit live-only real_ret_abs): 95 (+1.20 n6), 71 (+1.01 n6), 37 (+0.66 n6)
# USER 12-10 18:52Z (decision card): lab emails PAUSED from 12-11 until a bot passes James's profit standard (research/james_profit_standard_1210.md).
# USER 12-10 18:53Z: if the simulator is approved overnight, 12-11 emails come from the sim's audited top 4 (SIM_TEST=True, marked as a simulator test).
# 12-10 22:34Z coordinator (user 18:53Z rule): sim2 approved (committee 5), audit-stamped stage-7 top 4 = 66, 173, 297, 245 -> 12-11 emails, marked simulator test.
# 12-11 20:19Z USER (coordinator relay): from Mon 12-14 follow the LIVE top 5 (verified live rows 12-01..10 + 12-11 first-logged TAKEN closed,
# real_ret_abs, >=5 trades): 45 DIPCH+2ND (+6.82 n6), 50 DIPCH+GAP10 (+5.98 n5), 143 DIPCH_NO_OFFERING (+5.64 n6), 90 HOT_HAND (same trades as 143),
# 140 PM_DIP_X_FIT (+5.45 n5, rests on one trade). Small sample, NOT proven (James's standard: 30 trades). One email per ticker names every bot.
BOTS = ["98", "45", "146", "143", "47"]  # USER 12-13 20:34Z: top 5 by live real_ret_abs_k (>=5 trades, 12-01..12-11): 98 +7.43 n7, 45 +5.16 n7, 146 +4.17 n7, 143 +4.15 n7, 47 +4.13 n6
SIM_TEST = False
LIVE_TOP = True  # label: "live top 5, small sample"
FROM_ET = ""   # "HH:MM": a mid-session bot switch emails only signals with entry_time >= this (no catch-up flood of the new bots' earlier trades)
import math
def tick(x): return 0.01 if x >= 1 else 0.0001  # US tick: $1+ = 1 cent, below $1 = 0.0001 (audit 12-11: Blink rejects/rounds off-grid levels)
def stop_up(x): q = tick(x); return round(math.ceil(round(x / q, 6)) * q, 4)    # stop rounded UP (tighter, never looser than the bot)
def tgt_down(x): q = tick(x); return round(math.floor(round(x / q, 6)) * q, 4)  # target rounded DOWN
# 12-15 (user: email follower must get the lab result): prices trade on the tick grid, so the bot's own trigger "Low <= 1.79082" is
# exactly "Low <= 1.79" and "High >= 1.598615" is exactly "High >= 1.60". Stop rounded DOWN, target rounded UP = the same trigger as
# the bot (replay 12-03..12-14, 7,560 live trades: same exit 98.9% vs 97.6% with up/down; the rest are sub-penny prints).
def stop_dn(x): q = tick(x); return round(math.floor(round(x / q, 6)) * q, 4)
def tgt_up(x): q = tick(x); return round(math.ceil(round(x / q, 6)) * q, 4)
def px(x): q = tick(x); return f"{round(round(x / q) * q, 4):.2f}" if q == 0.01 else f"{round(round(x / q) * q, 4):.4f}"
D = sys.argv[1].rstrip("/"); now = datetime.now(ZoneInfo("America/New_York"))
hm = int(os.environ.get("TOPMAIL_TEST_HM", now.hour * 60 + now.minute))
if not BOTS: sys.exit(0)  # paused (user 12-10 18:52Z)
if not (575 <= hm < 950): sys.exit(0)  # 09:35-15:50 ET
# 12-15 EARLY pass (user 12-15: 7.5-min email delay; coordinator OK 07:22Z): early_pass.py runs the frozen strat/combo code on a throwaway
# copy DT of the day where the still-open entry candle is cut to its Open; this run reads trades from DT, everything else (sent list,
# levels, thin check, price) from the real day dir D. Only rows with entry_time = EARLY_BAR; exit/fetch filters do not apply there.
# 12-15 KILL SWITCH for the 10:30:20 fast pass (gh_run.sh sets TOPMAIL_FAST=1 there): top_mail is refreshed from main every cycle, so
# FAST_OFF = True on main turns that pass into a dry run (prints only); the 10:32 early pass then sends as before.
FAST_OFF = False
if os.environ.get("TOPMAIL_FAST") and FAST_OFF: os.environ["TOPMAIL_DRY"] = "1"
EARLY = os.environ.get("TOPMAIL_EARLY", ""); EARLY_BAR = os.environ.get("TOPMAIL_EARLY_BAR", "10:30"); DT = D
if EARLY: D = EARLY.rstrip("/")
p = os.path.join(DT, "combo_trades.csv")
if not os.path.exists(p): sys.exit(0)
t = pd.concat([pd.read_csv(f) for f in [p] + [os.path.join(DT, f"{x}_trades.csv") for x in ("strat", "batch", "guide", "candle", "tuned", "committee")] if os.path.exists(f)], ignore_index=True)  # 12-10: every live lab family
t["num"] = t.bot.astype(str).str.extract(r"^(\d+)")[0]
t = t[t.num.isin(BOTS) & (t.taken == 1) & (t.get("side", "L") != "S")].copy()
mins = lambda s: int(s[:2]) * 60 + int(s[3:5])
t = t[t.entry_time.astype(str).map(mins) + (0 if EARLY else 2) <= hm]
if FROM_ET: t = t[t.entry_time.astype(str).map(mins) >= mins(FROM_ET)]
if EARLY: t = t[t.entry_time.astype(str) == EARLY_BAR]  # early copy: the entry candle is cut to its Open, so the walk has no exit yet
else: t = t[t.exit.astype(str) == "open"]  # a trade that already hit its stop/target is not sent (it is over)
# 12-15 CANCEL (audit request; EXYN 12-07 lesson): the 10:30:20 fast pass decides on a 10:25 candle only 20 s old. In the 10:32 early pass
# (fresh fetch, same frozen code) a ticker the fast pass emailed whose emailed bots ALL no longer take it gets ONE "ביטול" email.
CANCEL_ON = True  # coordinator approved 12-15 13:09Z
if EARLY and not os.environ.get("TOPMAIL_FAST") and CANCEL_ON and os.path.exists(os.path.join(D, "top_sent_levels.csv")):
    _lv = pd.read_csv(os.path.join(D, "top_sent_levels.csv"), dtype=str)
    _lv = _lv[(_lv.entry_time == EARLY_BAR) & (_lv.sent_et.map(mins) < mins(EARLY_BAR) + 2)]  # sent by the fast pass (before the 10:32 pass)
    _cp = os.path.join(D, "top_cancel.txt"); _done = set(open(_cp).read().split()) if os.path.exists(_cp) else set()
    _now_keep = set(zip(t.ticker.astype(str), t.num.astype(str)))
    _lp = os.path.join(D, "top_cancel_log.csv")  # audit 12-15: log every fast-vs-10:32 difference (partial drops and added bots too)
    _logged = set(open(_lp).read().splitlines()[1:]) if os.path.exists(_lp) else set()
    for _tk, _g in _lv.groupby("ticker"):
        _em = set(_g.num.astype(str)); _nw = set(n for k, n in _now_keep if k == _tk)
        _kind = "CANCEL" if not (_em & _nw) else "PARTIAL" if (_em - _nw) else "ADDED" if (_nw - _em) else ""
        if _kind:
            _row = f"{EARLY_BAR},{_tk},{_kind},{'+'.join(sorted(_em, key=int))},{'+'.join(sorted(_nw, key=int))},{'+'.join(sorted(_em - _nw, key=int))},{'+'.join(sorted(_nw - _em, key=int))}"
            if _row not in _logged:
                with open(_lp, "a") as f:
                    if not os.path.exists(_lp) or os.path.getsize(_lp) == 0: f.write("entry_bar,ticker,kind,emailed_bots,bots_at_1032,dropped,added\n")
                    f.write(_row + "\n")
        if _tk in _done or _kind != "CANCEL": continue
        _title = f"❌ ביטול: בוט {'+'.join(sorted(set(_g.num), key=int))} כבר לא קונה {_tk}"
        _body = "\n".join([f"ביטול ההוראה על {_tk} מ-{_g.sent_et.iloc[0]} ניו יורק.",
                           "בבדיקה השנייה (נתוני נר 10:25 סופיים יותר) הבוט כבר לא קונה את המניה.",
                           "אם עוד לא קנית: לא לקנות.", "אם כבר קנית: הבוט לא מנהל את העסקה הזאת. אפשר להשאיר את הסטופ והיעד מהמייל או למכור.",
                           "", "זה תרגול, לא ייעוץ השקעות"])
        if os.environ.get("TOPMAIL_DRY"): print("DRY", _title, "\n" + _body); continue
        _r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-X", "POST",
                             "-H", "Authorization: Bearer " + os.environ.get("DISPATCH_TOKEN", ""), "-H", "Accept: application/vnd.github+json",
                             f"https://api.github.com/repos/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/workflows/dipch_email.yml/dispatches",
                             "-d", json.dumps({"ref": "main", "inputs": {"title": _title, "body": _body}})], capture_output=True, text=True)
        print("top mail CANCEL", _tk, _r.stdout)
        if _r.stdout.strip() == "204":
            with open(_cp, "a") as f: f.write(_tk + "\n")
def bars_fetched_min(tk):  # ET minute when this ticker's bars were last fetched: the signal bar must have been final then
    f = os.path.join(D, "strat_live", "bars", tk + ".csv")
    if not os.path.exists(f): return 10 ** 6 if os.environ.get("TOPMAIL_TEST_HM") else -1
    d = datetime.fromtimestamp(os.path.getmtime(f), ZoneInfo("America/New_York")); return d.hour * 60 + d.minute
# 12-15 EMERGENCY (user 16:02Z "serious errors, fix now"; audit A79 INHD #469 sent 17 min after its entry candle, late universe join):
# a regular-pass email goes out only within MAX_LAG min of the entry candle's open (normal path = entry + 7 min). Older rows are not sent;
# each block is logged once in top_skipped.csv (reason LATE) for the auditors.
MAX_LAG = 6  # 12-15 17:01Z user: "6 min max" (16:35Z it was 8). NOTE: the regular send is entry + 7, so today this blocks every regular-pass email (146)
_spp = os.path.join(D, "top_sent.txt"); sent_pre = set(open(_spp).read().split()) if os.path.exists(_spp) else set()
if not EARLY and len(t):
    _late = t[hm - t.entry_time.astype(str).map(mins) > MAX_LAG]
    if len(_late):
        _sk = os.path.join(D, "top_skipped.csv"); _old = set(open(_sk).read().splitlines()) if os.path.exists(_sk) else set()
        for _tk, _g in _late.groupby("ticker"):
            if _tk in sent_pre: continue
            if not any(l.split(",")[2:4] == [_tk, "LATE"] for l in _old if l.count(",") >= 3):
                _hdr = not os.path.exists(_sk)
                with open(_sk, "a") as f:
                    if _hdr: f.write("date,time_et,ticker,reason,bots,detail\n")
                    f.write(f"{now:%Y-%m-%d},{hm // 60:02d}:{hm % 60:02d},{_tk},LATE,{'+'.join(sorted(set(_g.num)))},\"entry {_g.entry_time.iloc[0]}, {hm - mins(str(_g.entry_time.iloc[0]))} min old (max {MAX_LAG})\"\n")
                print("top mail SKIP_LATE", _tk)
    t = t[hm - t.entry_time.astype(str).map(mins) <= MAX_LAG]
if t.empty: sys.exit(0)  # 12-09: nothing to send (an empty list selector dropped all columns)
if not EARLY: t = t[[bars_fetched_min(x.ticker) >= mins(str(x.entry_time)) + 2 for x in t.itertuples()]]
sp = os.path.join(D, "top_sent.txt")
sent = set(open(sp).read().split()) if os.path.exists(sp) else set()
if os.path.exists(os.path.join(D, "dipch_sent.txt")): sent |= set(open(os.path.join(D, "dipch_sent.txt")).read().split())
def last_price(tk):
    for f in (os.path.join(D, "strat_live", "bars", tk + ".csv"), os.path.join(D, "bars", tk + ".csv")):
        try: return float(pd.read_csv(f).Close.dropna().iloc[-1])
        except Exception: pass
    return None
# SKIP_THIN (coordinator 12-09 16:24Z, same rule as Roger live.py thin_why): the last closed 5-min candle <= 10 min old and >= $20,000 traded
# (volume x close) in the 30 min before now; else no email this cycle (it can still go out on a later cycle, marked late). Every skip is
# logged once per ticker+reason in top_skipped.csv for the auditors.
nowts = pd.Timestamp(now) if not os.environ.get("TOPMAIL_TEST_HM") else None
def thin_why(tk):
    if nowts is None: return ""
    f = os.path.join(D, "strat_live", "bars", tk + ".csv")
    try:
        b = pd.read_csv(f, index_col=0); b = b[pd.to_numeric(b.Close, errors="coerce").notna()].astype(float)
        b.index = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York")
    except Exception: return "no bars"
    b = b[b.index + pd.Timedelta(minutes=5) <= nowts]; b = b[b.index.strftime("%Y-%m-%d") == nowts.strftime("%Y-%m-%d")]
    if not len(b): return "no closed candle"
    age = (nowts - (b.index[-1] + pd.Timedelta(minutes=5))).total_seconds() / 60
    if age > 10: return f"last candle {age:.0f} min old (max 10)"
    w = b[b.index + pd.Timedelta(minutes=5) > nowts - pd.Timedelta(minutes=30)]; dol = float((w.Volume * w.Close).sum())
    return f"only ${dol:,.0f} traded in the last 30 min (min $20,000)" if dol < 20000 else ""
SK = os.path.join(D, "top_skipped.csv")
for tk, g in t.groupby("ticker", sort=False):
    if tk in sent: continue
    why = thin_why(tk)
    if why:
        old = set(open(SK).read().splitlines()) if os.path.exists(SK) else set()
        rs = "STALE" if why.startswith("last") else "THIN" if why.startswith("only") else "NOBARS"; key = f"{tk},{rs}"
        if not any(l.split(",")[2:4] == key.split(",") for l in old if l.count(",") >= 3):
            with open(SK, "a") as f:
                if not old: f.write("date,time_et,ticker,reason,bots,detail\n")
                f.write(f"{nowts:%Y-%m-%d},{nowts:%H:%M},{tk},{rs},{'+'.join(sorted(set(g.num)))},\"{why}\"\n")
        print("top mail SKIP_THIN", tk, why); continue
    g = g.sort_values("num", key=lambda s: s.astype(int)); e = float(g.entry.iloc[0]); et = str(g.entry_time.iloc[0])
    late = hm - mins(et) > 20; cur = last_price(tk)  # 12-10 audit (XHG halt): always check the price at send time
    jump = cur is not None and cur > e * 1.03
    g = g.drop_duplicates("num"); ns = list(g.num); nums = "+".join(ns) if len(ns) <= 6 else "+".join(ns[:6]) + f" ועוד {len(ns) - 6}"
    title = f"🧪 בוט {nums} (לא רוג׳ר): קנה {tk} בסביבות ${px(e)}" + (" | מאוחר" if late else "") + (" | המחיר קפץ" if jump else "") + (" (מבחן סימולטור)" if SIM_TEST else " (5 המובילים בלייב, מדגם קטן)" if LIVE_TOP else " (תרגול)")
    il = lambda hhmm: f"{(mins(hhmm) + 7 * 60) // 60:02d}:{(mins(hhmm) + 7 * 60) % 60:02d}"  # NY -> Israel (+7h in December)
    head = (f"בוטי מעבדה {'+'.join(ns)}: מבחן סימולטור (4 המובילים בסימולטור), לא בוט מוכח, לא רוג׳ר." if SIM_TEST else
            f"בוטי מעבדה {'+'.join(ns)}: מ-5 המובילים במסחר החי, מדגם קטן (6-7 עסקאות), לא בוט מוכח, לא רוג׳ר." if LIVE_TOP else
            f"בוטי מעבדה {'+'.join(ns)}, לא רוג׳ר. תרגול בלבד, לא מוכח.")
    lines = [head, "", f"מניה: {tk}", f"כניסה של הבוט: ${px(e)} (נר {et} ניו יורק = {il(et)} ישראל)", "סכום: 50% מה-$100 = $50"]
    if jump: lines.append(f"⚠️ המחיר כבר קפץ: עכשיו ${px(cur)}, יותר מ-3% מעל הכניסה (אולי עצירת מסחר). עדיף לדלג.")
    if late and not jump: lines.append(f"⚠️ מאוחר: האות היה ב-{et} ניו יורק. מחיר אחרון: " + (f"${px(cur)}" if cur else "לא ידוע") + ". אם המחיר רחוק מהכניסה, עדיף לדלג.")
    lev = []
    for x in g.itertuples():
        xe = float(x.entry); e = xe  # each bot's own entry (bots can enter the same ticker at different bars/prices)
        s_em = stop_dn(float(x.stop)); g_em = tgt_up(float(x.target)) if str(x.target) not in ("", "nan") else None
        tg = f"${px(g_em)} ({(g_em / e - 1) * 100:+.0f}%)" if g_em is not None else "אין, למכור לפני הסגירה"
        lines.append(f"• {x.bot}: כניסה ${px(xe)} ({x.entry_time}) | סטופ ${px(s_em)} ({(s_em / e - 1) * 100:+.0f}%) | יעד {tg}")
        lev.append({"date": now.strftime("%Y-%m-%d"), "sent_et": f"{hm // 60:02d}:{hm % 60:02d}", "ticker": tk, "num": x.num, "bot": x.bot, "entry_time": x.entry_time,
                    "entry": xe, "stop": x.stop, "target": x.target, "email_entry": px(xe), "email_stop": px(s_em), "email_target": "" if g_em is None else px(g_em)})
    small = [x.bot for x in g.itertuples() if str(x.target) not in ("", "nan") and float(x.target) / float(x.entry) - 1 < 0.04]
    lines += ["אם לא נגע בסטופ או ביעד: למכור לפני הסגירה (15:55 ניו יורק = 22:55 ישראל)."]
    lines.append("סטופ ב-Blink הוא פקודת שוק: בקפיצה או אחרי עצירת מסחר הוא יכול להתמלא מתחת למחיר הסטופ.")  # audit 12-15 condition (3)
    if small: lines.append("⚠️ היעד קטן מעמלות Blink (בערך 3.5% הלוך-חזור על $50 אחרי 10 הפקודות החינמיות): גם אם היעד יגיע, העסקה תפסיד.")
    lines += ["⚠️ לא מוכח: אחרי עמלות Blink אף בוט עוד לא רווחי.", "", "זה תרגול, לא ייעוץ השקעות"]
    if os.environ.get("TOPMAIL_DRY"): print("DRY", title, "\n" + "\n".join(lines)); continue
    payload = json.dumps({"ref": "main", "inputs": {"title": title, "body": "\n".join(lines)}})
    if os.environ.get("TOPMAIL_GH"):  # manual bridge from George's session (gh CLI)
        g2 = subprocess.run(["gh", "api", "-X", "POST", f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/dipch_email.yml/dispatches", "--input", "-"],
                            input=payload, capture_output=True, text=True)
        r = type("R", (), {"stdout": "204" if g2.returncode == 0 else g2.stderr[:80]})()
    else: r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-X", "POST",
                        "-H", "Authorization: Bearer " + os.environ.get("DISPATCH_TOKEN", ""), "-H", "Accept: application/vnd.github+json",
                        f"https://api.github.com/repos/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/workflows/dipch_email.yml/dispatches",
                        "-d", json.dumps({"ref": "main", "inputs": {"title": title, "body": "\n".join(lines)}})], capture_output=True, text=True)
    print("top mail", tk, nums, r.stdout)
    if r.stdout.strip() == "204":
        with open(sp, "a") as f: f.write(tk + "\n")
        LV = os.path.join(D, "top_sent_levels.csv")  # 12-11 audit: exact emailed levels per bot (emailed=1 rows; email_stop/target as the user saw them)
        pd.DataFrame(lev).to_csv(LV, mode="a", header=not os.path.exists(LV), index=False)
