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
BOTS = ["100", "138", "46", "103"]  # 12-21 user: top 4 email-capable (fast 10:30) by mean(live b, sim b), sim = mean(NautilusTrader, backtesting.py), b = pct - 3.3 Blink, n>=5, 12-01..12-18 (research/external_sim_1216/bots_1221/rank_live_sim_1221.csv): 100 +5.52 n7, 138 +2.69 n10, 46 +2.58 n11 (= 99, same trades), 103 +2.31 n10. Within luck, not proven.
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
def px(x):  # display at the tick; 12-17 audit: Decimal ROUND_HALF_UP (float/banker's rounding showed 1.245 -> 1.25 but 1.085 -> 1.08)
    from decimal import Decimal, ROUND_HALF_UP
    q = tick(x); return str(Decimal(repr(float(x))).quantize(Decimal("0.01") if q == 0.01 else Decimal("0.0001"), rounding=ROUND_HALF_UP))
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
T_SIG = t[t.num.isin(BOTS) & (t.get("side", "L") != "S")].copy()  # A80: taken or not (a signal row pushed out by the cap)
t = t[t.num.isin(BOTS) & (t.taken == 1) & (t.get("side", "L") != "S")].copy()
T_ALL = t.copy()  # every taken email-bot row (the 10:37 check must also see trades that are already closed)
mins = lambda s: int(s[:2]) * 60 + int(s[3:5])
t = t[t.entry_time.astype(str).map(mins) + (0 if EARLY else 2) <= hm]
if FROM_ET: t = t[t.entry_time.astype(str).map(mins) >= mins(FROM_ET)]
if EARLY: t = t[t.entry_time.astype(str) == EARLY_BAR]  # early copy: the entry candle is cut to its Open, so the walk has no exit yet
else: t = t[t.exit.astype(str) == "open"]  # a trade that already hit its stop/target is not sent (it is over)
# ---- sending (12-16): one helper for every email. The fast pass (TOPMAIL_FAST + TOPMAIL_MAILBOX) drops the email into the "mailbox" branch,
# where a dipch_email.yml run started at 10:29 ("wait" mode) is already polling, so no 20-30 s runner start. If no wait run is alive the
# normal dispatch is used. The wait run writes its ledger (sent/<day>/<key>) BEFORE opening the issue; a later pass sends every mailbox
# email that has no ledger entry once the wait run is gone (dead wait run -> fallback, never a double send).
REPO_ = os.environ.get("GITHUB_REPOSITORY", ""); TOK = os.environ.get("DISPATCH_TOKEN", "")
def _api(method, path, data=None):
    a = ["curl", "-s", "-w", "\n%{http_code}", "-X", method, "-H", "Authorization: Bearer " + TOK, "-H", "Accept: application/vnd.github+json",
         f"https://api.github.com/repos/{REPO_}/{path}"]
    if data is not None: a += ["-d", json.dumps(data)]
    r = subprocess.run(a, capture_output=True, text=True, timeout=20); body, _, code = r.stdout.rpartition("\n")
    return code.strip(), body
def _dispatch(title, body):
    return _api("POST", "actions/workflows/dipch_email.yml/dispatches", {"ref": "main", "inputs": {"title": title, "body": body}})[0]
_ALIVE = None
def _waiter_alive():
    global _ALIVE
    if _ALIVE is None:
        try:
            c, b = _api("GET", "actions/workflows/dipch_email.yml/runs?status=in_progress&per_page=10")
            _ALIVE = c == "200" and any(r.get("display_title") == "mailbox wait" for r in json.loads(b).get("workflow_runs", []))
        except Exception: _ALIVE = False
    return _ALIVE
def _send(title, body, key, meta=None):
    """returns "204" when the email is on its way (dispatched, or in the mailbox of a live wait run)"""
    if os.environ.get("TOPMAIL_MAILBOX") and _waiter_alive():
        import base64
        c, _ = _api("PUT", f"contents/mail/{now:%Y-%m-%d}/{key}.json", {"message": f"mail {key}", "branch": "mailbox",
                    "content": base64.b64encode(json.dumps(dict({"title": title, "body": body}, **(meta or {})), ensure_ascii=False).encode()).decode()})
        if c == "201": return "204"
        print("mailbox put failed", c, "-> dispatch")
    return _dispatch(title, body)
def last_price(tk):  # 12-18: moved up so the 10:32 sweep (_late_mail) can use it
    for f in (os.path.join(D, "strat_live", "bars", tk + ".csv"), os.path.join(D, "bars", tk + ".csv")):
        try: return float(pd.read_csv(f).Close.dropna().iloc[-1])
        except Exception: pass
    return None
def _late_mail(m):
    """12-18 (audit A82): the 10:32 sweep sends a mailbox email the fast path did not deliver. Mark it late: send time (NY + Germany),
    Yahoo price now, and the 3% jump check against the bot's entry (meta written by _send; old mails without meta get the time line only)."""
    try:
        nw = datetime.now(ZoneInfo("America/New_York")); tk, e = m.get("ticker"), m.get("entry"); cur = None
        if tk:
            try:
                import requests
                j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{tk}", timeout=4, params=dict(interval="1m", range="1d"),
                                 headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}).json()
                cur = float(j["chart"]["result"][0]["meta"]["regularMarketPrice"])
            except Exception: cur = None
            if cur is None:  # audit C1: no requests / Yahoo error -> last stored price
                try: cur = last_price(tk)
                except Exception: cur = None
        jump = cur is not None and e and cur > float(e) * 1.03
        ln = (f"⚠️ מאוחר: המייל המהיר נתקע, נשלח ב-{nw:%H:%M:%S} ניו יורק ({(nw.hour + 6) % 24:02d}:{nw:%M:%S} גרמניה). מחיר עכשיו "
              + (f"${px(cur)}" if cur else "לא ידוע") + ("; המחיר כבר קפץ יותר מ-3% מעל הכניסה, עדיף לדלג." if jump else "; אם רחוק מהכניסה, עדיף לדלג."))
        b = m["body"].split("\n"); b.insert(min(5, len(b)), ln)
        t = m["title"]; i = t.rfind(" (")
        add = " | מאוחר" + (" | המחיר קפץ" if jump else "")
        t = t[:i] + add + t[i:] if i > 0 else t + add
        return dict(m, title=t, body="\n".join(b))
    except Exception as ex:
        print("late mail", ex); return m
def _sweep_mailbox():
    """a later pass: mailbox emails without a ledger entry while no wait run is alive -> ledger first, then dispatch (once)"""
    try:
        if _waiter_alive(): return
        c, b = _api("GET", "git/ref/heads/mailbox")  # audit M2: tree by sha, not the (lagging) contents listing
        if c != "200": return
        c, b = _api("GET", f"git/trees/{json.loads(b)['object']['sha']}?recursive=1")
        if c != "200": return
        tr = [x["path"] for x in json.loads(b).get("tree", []) if x["type"] == "blob"]
        pm, ps = f"mail/{now:%Y-%m-%d}/", f"sent/{now:%Y-%m-%d}/"
        done = set(p[len(ps):] for p in tr if p.startswith(ps))
        import base64
        for x in [{"name": p[len(pm):]} for p in tr if p.startswith(pm)]:
            if not x["name"].endswith(".json") or x["name"] in done: continue
            cl, bl = _api("PUT", f"contents/sent/{now:%Y-%m-%d}/{x['name']}", {"message": "ledger", "branch": "mailbox", "content": base64.b64encode(b"fallback").decode()})
            if cl != "201": continue  # someone else wrote the ledger first
            cf, bf = _api("GET", f"contents/mail/{now:%Y-%m-%d}/{x['name']}?ref=mailbox"); m = json.loads(base64.b64decode(json.loads(bf)["content"]))
            m = _late_mail(m)  # 12-18 audit A82: a swept email is late; say so with the time and the price now
            rc = "DRY" if os.environ.get("TOPMAIL_SWEEP_DRY") else _dispatch(m["title"], m["body"])
            if os.environ.get("TOPMAIL_SWEEP_DRY"): print("SWEEP DRY", m["title"], "\n" + m["body"])
            print("mailbox fallback", x["name"], rc)
            if rc not in ("204", "DRY"):  # audit M1: a failed send must not leave a ledger entry behind (else it is never sent)
                print("ledger removed", _api("DELETE", f"contents/sent/{now:%Y-%m-%d}/{x['name']}", {"message": "unledger", "branch": "mailbox", "sha": json.loads(bl)["content"]["sha"]})[0])
    except Exception as e: print("sweep", e)
if not os.environ.get("TOPMAIL_DRY") and not os.environ.get("TOPMAIL_FAST") and 631 <= hm <= 640: _sweep_mailbox()

# ---- checks of early emails (12-15 CANCEL, 12-16 PARTIAL/PRICE; audit A78 + 16:36Z (d); coordinator OK 13:09Z + 16:36Z).
# phase 1032 = the 10:32 early pass (fresh 10:32 bars, same frozen code, stand-ins for missing 10:30 rows): checks what the FAST pass sent.
# phase 1037 = the first regular passes after the lab itself has the 10:30 rows (10:37-10:44): checks everything sent for 10:30 before.
# CANCEL: none of the emailed bots takes the ticker any more -> "ביטול". PARTIAL: some emailed bots dropped it -> "עדכון: רק בוט X".
# PRICE: the real 10:30 Open is >2% from the emailed entry, or its rounded stop/target differs by >= 1 tick and that level was already
# touched -> "עדכון מחיר" with the bot's real levels. ADDED (a bot that was not emailed takes it) is logged only. Ledger top_cancel.txt
# (written BEFORE each send) holds TK (cancel), TK:PARTIAL, TK:PRICE; every difference is logged in top_cancel_log.csv.
CANCEL_ON = True  # coordinator approved 12-15 13:09Z
PHASE = "1032" if (EARLY and not os.environ.get("TOPMAIL_FAST")) else "1037" if (not EARLY and mins(EARLY_BAR) + 7 <= hm <= mins(EARLY_BAR) + 14) else ""
if PHASE and CANCEL_ON and os.path.exists(os.path.join(D, "top_sent_levels.csv")):
    _lv = pd.read_csv(os.path.join(D, "top_sent_levels.csv"), dtype=str)
    _lim = mins(EARLY_BAR) + (2 if PHASE == "1032" else 7)
    _lv = _lv[(_lv.entry_time == EARLY_BAR) & ((_lv.sent_et.map(mins) <= _lim) if PHASE == "1032" else (_lv.sent_et.map(mins) < _lim))]  # audit: 10:32:00 backup
    _T = (t if PHASE == "1032" else T_ALL[T_ALL.entry_time.astype(str) == EARLY_BAR])
    _LATE_BOTS = set()  # audit A80: at 1037 a row that joined after the 10:32 pass (not in its ticker list) can displace an on-time row in the
    if PHASE == "1037":  # lab cap; for such a bot no PARTIAL/CANCEL is sent (logged LATE_DISPLACE), the on-time emails stand
        _ul = os.path.join(D, f"early_standin_{EARLY_BAR.replace(':', '')}_1032.csv")
        if os.path.exists(_ul):
            _ok = set(pd.read_csv(_ul, dtype=str).ticker)
            _LATE_BOTS = set(_T[~_T.ticker.astype(str).isin(_ok)].num.astype(str))
    _cp = os.path.join(D, "top_cancel.txt"); _done = set(open(_cp).read().split()) if os.path.exists(_cp) else set()
    _lp = os.path.join(D, "top_cancel_log.csv")
    _logged = set(open(_lp).read().splitlines()[1:]) if os.path.exists(_lp) else set()
    def _real(tk):  # (real Open, High, Low so far) of the entry candle: lab rows at 1037, the 10:32 bar file at 1032
        try:
            f = os.path.join(D, "strat_live", "bars", tk + ".csv"); bb = pd.read_csv(f, index_col=0)
            bb.index = pd.to_datetime(bb.index, utc=True).tz_convert("America/New_York"); r = bb[bb.index.strftime("%H:%M") == EARLY_BAR]
            return (float(r.Open.iloc[0]), float(r.High.iloc[0]), float(r.Low.iloc[0])) if len(r) else None
        except Exception: return None
    for _tk, _g in _lv.groupby("ticker"):
        _em = set(_g.num.astype(str)); _rows = _T[_T.ticker.astype(str) == _tk]; _nw = set(_rows.num.astype(str))
        _kind = "CANCEL" if not (_em & _nw) else "PARTIAL" if (_em - _nw) else "ADDED" if (_nw - _em) else ""
        _sig = set(T_SIG[(T_SIG.ticker.astype(str) == _tk) & (T_SIG.entry_time.astype(str) == EARLY_BAR)].num.astype(str))
        if _kind in ("CANCEL", "PARTIAL") and (_em - _nw) <= (_LATE_BOTS & _sig):  # every dropped bot: still has the signal + has a late row
            _kind = "LATE_DISPLACE"  # a late row took the slot: log only (A80)
        _pr = ""
        if _kind != "CANCEL":
            rl = _real(_tk); ee = float(_g.entry.iloc[0])
            if rl is not None:
                ro, rh, rlo = rl  # N2: the bot's own stop/target % (as emailed: levels / emailed entry), applied to the real Open
                _sp = float(_g.stop.iloc[0]) / ee; _tp = float(_g.target.iloc[0]) / ee if str(_g.target.iloc[0]) not in ("", "nan") else None
                s_r = stop_dn(ro * _sp); g_r = tgt_up(ro * _tp) if _tp else None
                s_e, g_e = float(_g.email_stop.iloc[0]), (float(_g.email_target.iloc[0]) if str(_g.email_target.iloc[0]) not in ("", "nan") else None)
                far = abs(ro / ee - 1) > 0.02
                tch = (abs(s_r - s_e) >= tick(s_r) - 1e-9 and rlo <= max(s_r, s_e) * (1 + 1e-6)) or \
                      (g_e is not None and g_r is not None and abs(g_r - g_e) >= tick(g_r) - 1e-9 and rh >= min(g_r, g_e) * (1 - 1e-6))
                if far or tch: _pr = f"PRICE real_open={ro} emailed={ee} stop {s_e}->{s_r} target {g_e}->{g_r} far={int(far)} touched={int(tch)}"
        for kd in [k for k in (_kind, "PRICE" if _pr else "") if k]:
            _row = f"{PHASE},{EARLY_BAR},{_tk},{kd},{'+'.join(sorted(_em, key=int))},{'+'.join(sorted(_nw, key=int))},{'+'.join(sorted(_em - _nw, key=int))},{'+'.join(sorted(_nw - _em, key=int))},\"{_pr if kd == 'PRICE' else ''}\""
            if _row not in _logged:
                _new = not os.path.exists(_lp) or os.path.getsize(_lp) == 0
                with open(_lp, "a") as f:
                    if _new: f.write("phase,entry_bar,ticker,kind,emailed_bots,bots_now,dropped,added,detail\n")
                    f.write(_row + "\n")
                _logged.add(_row)
        sends = []
        if _kind == "CANCEL" and _tk not in _done:
            sends.append((_tk, f"❌ ביטול: בוט {'+'.join(sorted(_em, key=int))} כבר לא קונה {_tk}",
                          [f"ביטול ההוראה על {_tk} מ-{_g.sent_et.iloc[0]} ניו יורק.", "בבדיקה עם נתונים סופיים יותר הבוט כבר לא קונה את המניה.",
                           "אם עוד לא קנית: לא לקנות.", "אם כבר קנית: הבוט לא מנהל את העסקה הזאת. אפשר להשאיר את הסטופ והיעד מהמייל או למכור."]))
        if _kind == "PARTIAL" and f"{_tk}:PARTIAL" not in _done:
            _keep = sorted(_em & _nw, key=int); _drop = sorted(_em - _nw, key=int)
            sends.append((f"{_tk}:PARTIAL", f"✏️ עדכון: {_tk} רק בוט {'+'.join(_keep)}",
                          [f"תיקון למייל על {_tk} מ-{_g.sent_et.iloc[0]} ניו יורק: רק בוט {'+'.join(_keep)} קונה אותה.",
                           f"בוט {'+'.join(_drop)} כבר לא (במגבלת העסקאות היומית שלו נכנסו מניות אחרות של אותה דקה).", "ההוראה עצמה בתוקף לבוט " + "+".join(_keep) + "."]))
        if _pr and f"{_tk}:PRICE" not in _done:
            sends.append((f"{_tk}:PRICE", f"✏️ עדכון מחיר: {_tk} כניסה של הבוט ${px(ro)}",
                          [f"תיקון למייל על {_tk}: מחיר הכניסה האמיתי של הבוט (פתיחת נר {EARLY_BAR}) הוא ${px(ro)} ולא ${px(ee)}.",
                           f"הרמות של הבוט לפי המחיר הזה: סטופ ${px(s_r)} | יעד " + (f"${px(g_r)}." if g_r else "אין, למכור לפני הסגירה."), "אם קנית לפי המייל הקודם: עדכן את הסטופ והיעד לרמות האלה, או החלט בעצמך."]))
        for key, title, body in sends:
            body = "\n".join(body + ["", "זה תרגול, לא ייעוץ השקעות"])
            if os.environ.get("TOPMAIL_DRY"): print("DRY", title, "\n" + body); continue
            with open(_cp, "a") as f: f.write(key + "\n")  # ledger BEFORE the send (audit 16:36Z (c)): never a double send
            print("top mail", key, _send(title, body, key.replace(":", "_") + "_fix"))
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
SRC = {}  # 12-16 early copy: entry source per ticker (real candle / rmp stand-in / prev stand-in = ranking only, never emailed)
if EARLY and os.path.exists(os.path.join(DT, "standin.csv")):
    _sd = pd.read_csv(os.path.join(DT, "standin.csv"), dtype=str); SRC = dict(zip(_sd.ticker, _sd.kind))
CUR_RT = {}  # 12-17 retry: latest Yahoo regularMarketPrice per ticker (for the late-send line)
def _emit(tk, g):  # 12-17: one email for ticker tk (rows g); returns ok / fail / noprice / thin / sent / dry
    if tk in sent: return "sent"
    if EARLY and SRC.get(tk) == "prev": print("top mail NOPRICE", tk, "(stand-in for ranking only)", flush=True); return "noprice"
    why = thin_why(tk)
    if why:
        old = set(open(SK).read().splitlines()) if os.path.exists(SK) else set()
        rs = "STALE" if why.startswith("last") else "THIN" if why.startswith("only") else "NOBARS"; key = f"{tk},{rs}"
        if not any(l.split(",")[2:4] == key.split(",") for l in old if l.count(",") >= 3):
            with open(SK, "a") as f:
                if not old: f.write("date,time_et,ticker,reason,bots,detail\n")
                f.write(f"{nowts:%Y-%m-%d},{nowts:%H:%M},{tk},{rs},{'+'.join(sorted(set(g.num)))},\"{why}\"\n")
        print("top mail SKIP_THIN", tk, why); return "thin"
    g = g.sort_values("num", key=lambda s: s.astype(int)); e = float(g.entry.iloc[0]); et = str(g.entry_time.iloc[0])
    late = hm - mins(et) > 20; cur = last_price(tk)  # 12-10 audit (XHG halt): always check the price at send time
    BK = bool(os.environ.get("TOPMAIL_BACKUP"))  # 12-15 17:06Z user: backup sends at 10:31:30/40, 10:32:00 when the fast email did not go out
    if EARLY and os.path.exists(os.path.join(DT, "rmp.csv")):  # fresh Yahoo price from this pass's own fetch
        _rm = pd.read_csv(os.path.join(DT, "rmp.csv")); _rm = _rm[_rm.ticker == tk]
        cur = float(_rm.rmp.iloc[0]) if len(_rm) else (None if BK else cur)  # backup: only a price traded after the decision, else "לא ידוע"
    jump = cur is not None and cur > e * 1.03
    g = g.drop_duplicates("num"); ns = list(g.num); nums = "+".join(ns) if len(ns) <= 6 else "+".join(ns[:6]) + f" ועוד {len(ns) - 6}"
    title = f"🧪 בוט {nums} (לא רוג׳ר): קנה {tk} בסביבות ${px(e)}" + (" | מאוחר" if late else "") + (" | גיבוי, מאוחר" if BK else "") + (" | המחיר קפץ" if jump else "") + (" (מבחן סימולטור)" if SIM_TEST else f" ({len(BOTS)} המובילים סימולטור+לייב, מדגם קטן)" if LIVE_TOP else " (תרגול)")
    il = lambda hhmm, h=7: f"{(mins(hhmm) + h * 60) // 60:02d}:{(mins(hhmm) + h * 60) % 60:02d}"  # NY -> Israel (+7h in December), Germany h=6
    head = (f"בוטי מעבדה {'+'.join(ns)}: מבחן סימולטור (4 המובילים בסימולטור), לא בוט מוכח, לא רוג׳ר." if SIM_TEST else
            f"בוטי מעבדה {'+'.join(ns)}: מ-{len(BOTS)} המובילים בממוצע סימולטור+לייב, מדגם קטן (7-11 עסקאות), לא בוט מוכח, לא רוג׳ר." if LIVE_TOP else
            f"בוטי מעבדה {'+'.join(ns)}, לא רוג׳ר. תרגול בלבד, לא מוכח.")
    lines = [head, "", f"מניה: {tk}", f"כניסה של הבוט: ${px(e)} (נר {et} ניו יורק = {il(et, 6)} גרמניה = {il(et)} ישראל)", "סכום: 50% מה-$100 = $50"]
    if BK: lines.append(f"⚠️ גיבוי: המייל המהיר לא יצא. ההחלטה הייתה ב-{et} ניו יורק, עכשיו {now:%H:%M:%S}. מחיר עכשיו: " + (f"${px(cur)}" if cur else "לא ידוע") + ". אם המחיר רחוק מהכניסה, עדיף לדלג.")
    _nw = datetime.now(ZoneInfo("America/New_York"))
    if EARLY and os.environ.get("TOPMAIL_FAST") and not BK and _nw.hour * 60 + _nw.minute >= mins(et) + 1:  # audit C1 (12-16): a retry send after HH:31:00
        _c = CUR_RT.get(tk) or cur
        lines.append(f"⚠️ נשלח ב-{_nw:%H:%M:%S} ניו יורק ({(_nw.hour + 6) % 24:02d}:{_nw:%M:%S} גרמניה), מחיר עכשיו " + (f"${px(_c)}" if _c else "לא ידוע") + "; אם רחוק מהכניסה, עדיף לדלג.")
    if jump: lines.append(f"⚠️ המחיר כבר קפץ: עכשיו ${px(cur)}, יותר מ-3% מעל הכניסה (אולי עצירת מסחר). עדיף לדלג.")
    if late and not jump: lines.append(f"⚠️ מאוחר: האות היה ב-{et} ניו יורק. מחיר אחרון: " + (f"${px(cur)}" if cur else "לא ידוע") + ". אם המחיר רחוק מהכניסה, עדיף לדלג.")
    lev = []
    for x in g.itertuples():
        xe = float(x.entry); e = xe  # each bot's own entry (bots can enter the same ticker at different bars/prices)
        s_em = stop_dn(float(x.stop)); g_em = tgt_up(float(x.target)) if str(x.target) not in ("", "nan") else None
        tg = f"${px(g_em)} ({(g_em / e - 1) * 100:+.0f}%)" if g_em is not None else "אין, למכור לפני הסגירה"
        lines.append(f"• {x.bot}: כניסה ${px(xe)} ({x.entry_time}) | סטופ ${px(s_em)} ({(s_em / e - 1) * 100:+.0f}%) | יעד {tg}")
        lev.append({"date": now.strftime("%Y-%m-%d"), "sent_et": _hmnow(), "ticker": tk, "num": x.num, "bot": x.bot, "entry_time": x.entry_time,
                    "entry": xe, "stop": x.stop, "target": x.target, "email_entry": px(xe), "email_stop": px(s_em), "email_target": "" if g_em is None else px(g_em),
                    "entry_src": SRC.get(tk, "real") if EARLY else "lab"})
    _tg = [l["email_target"] for l in lev]
    if len(set(_tg)) > 1:  # 12-21 audit C4: Blink takes ONE exit order -> say which target to place (the most common one among the bots)
        from collections import Counter
        _cc = Counter(_tg).most_common(); _tie = len(_cc) > 1 and _cc[0][1] == _cc[1][1]
        _m = min([v for v, c in _cc if c == _cc[0][1]], key=lambda v: float(v) if v else 1e9) if _tie else _cc[0][0]; _o = sorted(set(_tg) - {_m}, key=lambda v: (v == "", v))
        lines.append(f"⚠️ ב-Blink יש רק פקודת יציאה אחת: לשים יעד " + (f"${_m}" if _m else "אין (למכור לפני הסגירה)") + (" (תיקו בין הבוטים: היעד הנמוך). " if _tie else " (רוב הבוטים). ")
                     + "; ".join(("בוט " + "+".join(l["num"] for l in lev if l["email_target"] == v) + " מחזיק ל-" + (f"${v}" if v else "סגירה")) for v in _o) + ".")
    small = [x.bot for x in g.itertuples() if str(x.target) not in ("", "nan") and float(x.target) / float(x.entry) - 1 < 0.04]
    lines += ["אם לא נגע בסטופ או ביעד: למכור לפני הסגירה (15:55 ניו יורק = 21:55 גרמניה = 22:55 ישראל)."]
    lines.append("סטופ ב-Blink הוא פקודת שוק: בקפיצה או אחרי עצירת מסחר הוא יכול להתמלא מתחת למחיר הסטופ.")  # audit 12-15 condition (3)
    if small: lines.append("⚠️ היעד קטן מעמלות Blink (בערך 3.5% הלוך-חזור על $50 אחרי 10 הפקודות החינמיות): גם אם היעד יגיע, העסקה תפסיד.")
    lines += ["⚠️ לא מוכח: אחרי עמלות Blink אף בוט עוד לא רווחי.", "", "זה תרגול, לא ייעוץ השקעות"]
    if os.environ.get("TOPMAIL_DRY"): print("DRY", title, "\n" + "\n".join(lines), flush=True); return "dry"
    if os.environ.get("TOPMAIL_GH"):  # manual bridge from George's session (gh CLI)
        payload = json.dumps({"ref": "main", "inputs": {"title": title, "body": "\n".join(lines)}})
        g2 = subprocess.run(["gh", "api", "-X", "POST", f"repos/{os.environ['GITHUB_REPOSITORY']}/actions/workflows/dipch_email.yml/dispatches", "--input", "-"],
                            input=payload, capture_output=True, text=True)
        code = "204" if g2.returncode == 0 else g2.stderr[:80]
    else:
        with open(sp, "a") as f: f.write(tk + "\n")  # 12-16 ledger BEFORE the send (audit 16:36Z (c)); removed again if the send fails
        code = _send(title, "\n".join(lines), tk, {"ticker": tk, "entry": float(e), "entry_time": et})
        if code != "204":
            _l = open(sp).read().split(); _l.remove(tk); open(sp, "w").write("".join(x + "\n" for x in _l))
    r = type("R", (), {"stdout": code})()
    print("top mail", tk, nums, r.stdout, datetime.now(ZoneInfo("America/New_York")).strftime("%H:%M:%S"), flush=True)
    if r.stdout.strip() == "204":
        if os.environ.get("TOPMAIL_GH"):
            with open(sp, "a") as f: f.write(tk + "\n")
        LV = os.path.join(D, "top_sent_levels.csv")  # 12-11 audit: exact emailed levels per bot (emailed=1 rows; email_stop/target as the user saw them)
        pd.DataFrame(lev).to_csv(LV, mode="a", header=not os.path.exists(LV), index=False)
    return "ok" if r.stdout.strip() == "204" else "fail"

def _hmnow():  # sent_et = the minute the email actually goes out (12-17: retries can send after the pass minute)
    if os.environ.get("TOPMAIL_TEST_HM"): return f"{hm // 60:02d}:{hm % 60:02d}"
    n = datetime.now(ZoneInfo("America/New_York")); return f"{n.hour:02d}:{n.minute:02d}"
PEND = {}
for tk, g in t.groupby("ticker", sort=False):
    st = _emit(tk, g)
    if st in ("noprice", "fail"): PEND[tk] = (g, st)
# 12-17 (user 12-16 16:21Z: no late backup emails; under a minute, else retry every 3 s): in the fast pass a ticker without a trade after
# the cut (prev stand-in) or a failed send is retried every 3 s until TOPMAIL_RETRY_UNTIL ET (default 10:32:00). A price is the cut
# candle's Open from a fresh Yahoo 5m fetch (kind real) or regularMarketPrice traded at/after the cut (kind rmp); the bot's levels keep
# their own % (stop/entry, target/entry of the ranked row). Each retry is logged; the ledger top_sent.txt stops double sends.
if PEND and EARLY and os.environ.get("TOPMAIL_FAST"):
    import time, requests
    _UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}
    _cut = pd.Timestamp(f"{now:%Y-%m-%d} {EARLY_BAR}", tz="America/New_York")
    _until = pd.Timestamp(f"{now:%Y-%m-%d} {os.environ.get('TOPMAIL_RETRY_UNTIL', '10:32:00')}", tz="America/New_York")
    # A84: a ticker with no trade after the cut gets no fast email after NOPRICE_UNTIL (default 10:31:00); the 10:32 early pass decides it
    # with fuller data (it sends only if the bot still buys it). Failed sends keep retrying to TOPMAIL_RETRY_UNTIL.
    _np_until = pd.Timestamp(f"{now:%Y-%m-%d} {os.environ.get('TOPMAIL_NOPRICE_UNTIL', '10:31:00')}", tz="America/New_York")
    def _poll(tk):  # (price, kind) or (None, "")
        try:
            j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{tk}", timeout=4, headers=_UA,
                             params=dict(interval="5m", range="1d", includePrePost="true")).json()["chart"]["result"][0]
            if j.get("meta", {}).get("regularMarketPrice"): CUR_RT[tk] = float(j["meta"]["regularMarketPrice"])
            q = j["indicators"]["quote"][0]; ts = pd.to_datetime(j["timestamp"], unit="s", utc=True).tz_convert("America/New_York")
            for i, x in enumerate(ts):
                if x == _cut and q["open"][i] is not None: return float(q["open"][i]), "real"
            m = j.get("meta", {})
            if m.get("regularMarketPrice") and m.get("regularMarketTime") and pd.Timestamp(m["regularMarketTime"], unit="s", tz="UTC") >= _cut:
                return float(m["regularMarketPrice"]), "rmp"
        except Exception: pass
        return None, ""
    _rl = os.path.join(D, "top_retry_log.csv")
    def _rlog(tk, what, detail=""):
        _h = not os.path.exists(_rl)
        with open(_rl, "a") as f:
            if _h: f.write("time_et,ticker,event,detail\n")
            f.write(f"{datetime.now(ZoneInfo('America/New_York')):%H:%M:%S},{tk},{what},{detail}\n")
    for tk, (g, st) in PEND.items(): _rlog(tk, "PENDING", st)
    while PEND and pd.Timestamp.now(tz="America/New_York") < _until:
        time.sleep(3)
        sent = set(open(sp).read().split()) if os.path.exists(sp) else set()
        for tk in list(PEND):
            g, st = PEND[tk]
            if tk in sent: _rlog(tk, "ALREADY_SENT"); PEND.pop(tk); continue
            if st == "noprice":
                if pd.Timestamp.now(tz="America/New_York") >= _np_until:  # 12-21 audit A84 (CANG: buy 10:32:04 then cancel 10:32:34)
                    _rlog(tk, "TO_1032", "no price by " + _np_until.strftime("%H:%M:%S")); PEND.pop(tk); continue
                pr, kd = _poll(tk)
                if pr is None: continue
                g = g.copy(); old = g.entry.astype(float)
                g["stop"] = g.stop.astype(float) * pr / old
                g["target"] = [float(x) * pr / o if str(x) not in ("", "nan") else x for x, o in zip(g.target, old)]
                g["entry"] = pr; SRC[tk] = kd; _rlog(tk, "PRICE", f"{kd} {pr}")
            r2 = _emit(tk, g)
            _rlog(tk, "SEND", r2)
            if r2 in ("ok", "dry", "sent", "thin"): PEND.pop(tk)
            else: PEND[tk] = (g, "fail" if r2 == "fail" else "noprice")
    for tk in PEND: _rlog(tk, "GAVE_UP", PEND[tk][1])
