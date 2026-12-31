"""BOARD (Hans + user 2026-11-30): 10 shadow brains + baseline, scored after the close on today's candidates.csv.
SHADOW ONLY: sends nothing; live Roger is the only emailer. Pre-registered BEFORE the open on 11-30.
All brains sit on top of today's candidates, same ticker once a day, with replacement (a skipped signal frees the slot).
Entry = live entry price (signal candle close) at delay 0, or the open of the 1m bar starting at bar_close+D min (D=1,3).
Exit on Yahoo 1m bars from the entry minute: stop first, then target, else the close of the 15:54 bar (sell 15:55 ET;
half days: the last bar). Fee 0.2%. Grid: stop {8,10,12}% x target {15,20,25}% x delay {0,1,3}.
If today's 1m bars are missing for a ticker, its delay/NOCHASE rows are marked missing (never estimated).
Usage: python3 board_eod.py [YYYY-MM-DD]  ->  shadow/DAY/board.csv + board_trades.csv"""
import csv, json, math, os, sys, requests
from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo
import pandas as pd

ET = ZoneInfo("America/New_York")
day = sys.argv[1] if len(sys.argv) > 1 else datetime.now(ET).strftime("%Y-%m-%d")
D = f"/mnt/project-files/trading-bot/shadow/{day}"
REPO = "/tmp/claude-0/ra"
rows = list(csv.DictReader(open(os.path.join(D, "candidates.csv"))))
f = lambda r, k: float(r.get(k) or 0)
has = lambda r, k: r.get(k, "") not in ("", None)
cuts = json.load(open(os.path.join(REPO, "data", "sure_freeze", "nightly_roger.json")))["linear"]["score_cuts"]
C9 = float(cuts["9"])
base = lambda r: not int(r["wide_stop"]) and not int(r["early"]) and not r["thin"]
live = lambda r: int(r["live_take"])
ne3 = lambda r: live(r) and has(r, "first_bar_ret") and f(r, "first_bar_ret") <= 0 and f(r, "minutes_in") <= 40
ne4 = lambda r: ne3(r) and has(r, "vwap_hold") and f(r, "vwap_hold") <= 0.75 + 1e-9
notext3 = lambda r: live(r) and has(r, "vwap_hold") and f(r, "vwap_hold") <= 4 / 6 + 1e-9 and has(r, "first_bar_ret") and f(r, "first_bar_ret") <= 0
# name: (rule, max picks/day, chase limit at +3 min or None [skip if price 3 min after > entry*(1+x); entry = that price])
BOARD = {
    "B0 LIVE": (live, None, None),
    "B1 NE4": (ne4, None, None),
    "B2 NE3": (ne3, None, None),
    "B3 K1": (live, 1, None),
    "B4 NE4K1": (ne4, 1, None),
    "B5 NOCHASE2": (live, None, 0.02),
    "B6 NOTEXT3": (notext3, None, 0.05),
    "B7 SCORE9": (lambda r: live(r) and f(r, "p") >= C9, None, None),
    "B8 PMHB": (lambda r: live(r) and f(r, "pm_high_dist") >= 0 and f(r, "minutes_in") <= 60, None, None),
    "B9 LIQ5M": (lambda r: live(r) and f(r, "log_dollar_vol") >= 15.4249, None, None),
    "B10 SCORE7": (lambda r: base(r) and int(float(r.get("score") or 0)) >= 7, None, None),
    # 12-01: 25-brain board (Hans, shadow/specs/board25_1201.md, pre-registered 11-30 18:30Z)
    "B11 NE4_NOCHASE2": (ne4, None, 0.02),
    "B12 NE3_K2": (ne3, 2, None),
    "B13 EARLY40": (lambda r: live(r) and f(r, "minutes_in") <= 40, None, None),
    "B14 REDOPEN": (lambda r: live(r) and has(r, "first_bar_ret") and f(r, "first_bar_ret") <= 0, None, None),
    "B15 VWAPHOLD": (lambda r: live(r) and has(r, "vwap_hold") and f(r, "vwap_hold") <= 0.75 + 1e-9, None, None),
    "B16 NOT_AT_HOD": (lambda r: live(r) and has(r, "hod_dist") and f(r, "hod_dist") <= -0.005, None, None),
    "B17 ROOM": (lambda r: live(r) and f(r, "day_range") >= 0.0818, None, None),
    "B18 BVOL": (lambda r: live(r) and f(r, "recent_vol_ratio") >= 0.7274, None, None),
    "B19 VOLUP_TIGHT": (lambda r: live(r) and f(r, "vol_trend") >= 1.0 and f(r, "tight3") >= 0.0425, None, None),
    "B20 RET3UP": (lambda r: live(r) and f(r, "ret3") >= 0.0176, None, None),
    "B21 NEWS_ANY_NOBAD": (lambda r: live(r) and f(r, "news_today_any") > 0 and f(r, "news_offering") == 0 and f(r, "news_reverse_split") == 0 and f(r, "news_delisting") == 0, None, None),
    "B22 CHEAP_LT5": (lambda r: live(r) and f(r, "log_price") < math.log(5), None, None),
    "B23 LOWFLOAT20M": (lambda r: live(r) and has(r, "float_best") and 0 < f(r, "float_best") < 20e6, None, None),
    "B24 SCORE8_NE3": (lambda r: base(r) and int(float(r.get("score") or 0)) >= 8 and has(r, "first_bar_ret") and f(r, "first_bar_ret") <= 0 and f(r, "minutes_in") <= 40, None, None),
    "B25 COMBO3": (lambda r: ne3(r) and has(r, "hod_dist") and f(r, "hod_dist") <= -0.005, None, 0.02),
    # 12-03: QUANT brains (user 12-02 "Quant Trading", spec shadow/specs/quant_1202.md). Independent of Roger's score;
    # each takes at most 2 a day (first in time), same grid/exits. Daily-history ones use only bars BEFORE today.
    "B26 Q_MR_VWAP": (lambda r: f(r, "vwap_dist") <= -0.02 and f(r, "close_loc") >= 0.5, 2, None),
    "B27 Q_MOM_INTRADAY": (lambda r: f(r, "change_from_open") >= 0.05 and f(r, "vwap_dist") >= 0 and f(r, "ema9_dist") > 0 and f(r, "minutes_in") >= 30, 2, None),
    "B28 Q_GAP_DIP": (lambda r: f(r, "gap_pct") >= 0.10 and f(r, "change_from_open") <= -0.05 and int(float(r.get("bar_green") or 0)) == 1, 2, None),
    "B29 Q_SQUEEZE": (lambda r: has(r, "tight3") and f(r, "tight3") <= 0.034 and f(r, "bar_vol_x") >= 1.0 and int(float(r.get("bar_green") or 0)) == 1, 2, None),
    "B30 Q_FLOW": (lambda r: f(r, "up_vol_share6") >= 0.75 and f(r, "vol_trend") >= 1.0 and f(r, "ret3") > 0, 2, None),
    "B31 Q_MOM20D": (lambda r: (lambda h: h is not None and h["ret20"] >= 0.20)(hist(r["ticker"])) and f(r, "change_from_open") > 0, 2, None),
    "B32 Q_MR_3DDROP": (lambda r: (lambda h: h is not None and h["ret3d"] <= -0.15)(hist(r["ticker"])), 2, None),
    # 12-10: bot 414 (Hans, spec shadow/specs/roger_filter_414.md md5 81e9ff70, coordinator OK 21:14Z), LOG ONLY, live from 12-11:
    # Roger's live take + buyer6 <= 0.2040 + bars_above_vwap <= 0.4444 (missing = pass), first 2/day, frozen thresholds
    "B414 ROGER_LOWBUY_UNDERVWAP": (lambda r: live(r) and (not has(r, "buyer6") or f(r, "buyer6") <= 0.2040) and (not has(r, "bars_above_vwap") or f(r, "bars_above_vwap") <= 0.4444), 2, None),
    # 12-13: bot 435 (Hans, spec shadow/specs/roger_filter_435.md md5 2253b373, coordinator OK 12-13 10:04Z), LOG ONLY, CANDIDATE, live from 12-15:
    # Roger's live take + signal-bar body <= -0.3546 (red bar) + first_bar_ret <= 0.0 (missing = pass), first 2/day, frozen thresholds
    "B435 ROGER_REDBAR_REDOPEN": (lambda r: live(r) and (not has(r, "body") or f(r, "body") <= -0.3546) and (not has(r, "first_bar_ret") or f(r, "first_bar_ret") <= 0.0), 2, None),
    # 12-16: bot 436 (Hans, spec shadow/specs/roger_filter_436.md md5 18daadc4, coordinator OK 12-16 21:15Z), LOG ONLY, CANDIDATE, live from 12-17:
    # Roger's live take + first_bar_ret <= -0.00274 + green_streak >= 2 (missing = pass), first 2/day, frozen thresholds; shares trades with 435
    "B436 ROGER_REDOPEN_GREENSTREAK": (lambda r: live(r) and (not has(r, "first_bar_ret") or f(r, "first_bar_ret") <= -0.00274) and (not has(r, "green_streak") or f(r, "green_streak") >= 2), 2, None),
    # 12-29: bot 437 (Hans, spec shadow/specs/roger_filter_437.md, coordinator OK 12-29 22:16Z), LOG ONLY, CANDIDATE, live from 12-30:
    # Roger's live take + dv_to_signal <= $426,561 (cum. Close*Volume of the 5m bars 09:30..signal bar incl., as research/liq15_1128.py;
    # missing = pass) + chase3 <= +3% (board chase rule: price at +3 min vs entry; over 3% = skip), first 2/day, frozen thresholds
    "B437 ROGER_NOCHASE_LOWDV": (lambda r: live(r) and (lambda v: v is None or v <= 426561)(dv_to_signal(r)), 2, 0.03),
}
STOPS, TPS, DELAYS = (0.08, 0.10, 0.12), (0.15, 0.20, 0.25), (0, 1, 3)

_dv = {}
def dv_to_signal(r):
    """bot 437: cumulative regular-session dollar volume (Close*Volume) of the 5m bars from 09:30 up to and including the signal bar
    (bar start = bar_close - 5 min), from D/bars/<ticker>.csv; None if missing (missing passes)."""
    t = r["ticker"]
    if t not in _dv:
        _dv[t] = None
        try:
            p = os.path.join(D, "bars", f"{t}.csv")
            if os.path.exists(p):
                b = pd.read_csv(p, index_col=0); b.index = pd.to_datetime(b.index, utc=True).tz_convert(ET)
                b = b[(b.index.strftime("%H:%M") >= "09:30") & (b.index.strftime("%H:%M") < "16:00")]
                b = b[pd.to_numeric(b.Close, errors="coerce").notna()]
                _dv[t] = (b.index.strftime("%H:%M").tolist(), (b.Close.astype(float) * b.Volume.astype(float)).cumsum().tolist())
        except Exception:
            _dv[t] = None
    x = _dv[t]
    if not x or not x[0]:
        return None
    lim = (datetime.strptime(r["bar_close"], "%H:%M") - timedelta(minutes=5)).strftime("%H:%M")
    k = [i for i, hm in enumerate(x[0]) if hm <= lim]
    return x[1][k[-1]] if k else None

_sc = {}
def sig_close(r):
    """bot 437: Close of the signal 5m bar (bar start = bar_close - 5 min) from D/bars/<ticker>.csv, None if missing."""
    t = r["ticker"]
    if t not in _sc:
        _sc[t] = None
        try:
            p = os.path.join(D, "bars", f"{t}.csv")
            if os.path.exists(p):
                b = pd.read_csv(p, index_col=0); b.index = pd.to_datetime(b.index, utc=True).tz_convert(ET)
                _sc[t] = dict(zip(b.index.strftime("%H:%M"), pd.to_numeric(b.Close, errors="coerce")))
        except Exception:
            _sc[t] = None
    v = (_sc[t] or {}).get((datetime.strptime(r["bar_close"], "%H:%M") - timedelta(minutes=5)).strftime("%H:%M"))
    return float(v) if v is not None and v == v and v > 0 else None

_b = {}
def bars1m(t):
    if t not in _b:
        p = os.path.join(D, "bars1m", f"{t}.csv")
        try:
            if os.path.exists(p):
                b = pd.read_csv(p, index_col=0, parse_dates=True); b.index = pd.to_datetime(b.index, utc=True).tz_convert(ET)
            else:
                d0 = datetime.strptime(day, "%Y-%m-%d").replace(tzinfo=ET)
                j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{t}", timeout=20,
                                 headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"},
                                 params={"interval": "1m", "period1": int(d0.timestamp()), "period2": int((d0 + timedelta(days=1)).timestamp())}).json()
                res = j["chart"]["result"][0]; q = res["indicators"]["quote"][0]
                b = pd.DataFrame({"Open": q["open"], "High": q["high"], "Low": q["low"], "Close": q["close"], "Volume": q["volume"]},
                                 index=pd.to_datetime(res["timestamp"], unit="s", utc=True).tz_convert(ET)).dropna(subset=["Close"])
                os.makedirs(os.path.dirname(p), exist_ok=True); b.to_csv(p)
            b = b[(b.index.time >= time(9, 30)) & (b.index.time < time(15, 55))]
            _b[t] = b if len(b) else None
        except Exception as e:
            print("1m bars failed", t, e); _b[t] = None
    return _b[t]

_h = {}
def hist(t):
    """Daily history known BEFORE today's open: 20-day and 3-day return to yesterday's close (Yahoo daily bars)."""
    if t not in _h:
        try:
            p = os.path.join(D, "daily", f"{t}.csv")
            if os.path.exists(p):
                c = pd.read_csv(p, index_col=0)["Close"]
            else:
                j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{t}", timeout=20,
                                 headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"},
                                 params={"interval": "1d", "range": "3mo"}).json()
                res = j["chart"]["result"][0]
                idx = pd.to_datetime(res["timestamp"], unit="s", utc=True).tz_convert(ET).strftime("%Y-%m-%d")
                c = pd.Series(res["indicators"]["quote"][0]["close"], index=idx, name="Close").dropna()
                os.makedirs(os.path.dirname(p), exist_ok=True); c.to_frame().to_csv(p)
            c = c[c.index < day]
            _h[t] = {"ret20": float(c.iloc[-1] / c.iloc[-21] - 1), "ret3d": float(c.iloc[-1] / c.iloc[-4] - 1)} if len(c) >= 21 else None
        except Exception as e:
            print("daily failed", t, e); _h[t] = None
    return _h[t]

def t0(r):
    return datetime.strptime(f"{day} {r['bar_close']}", "%Y-%m-%d %H:%M").replace(tzinfo=ET)

def entry_at(r, delay):
    """(entry price, first minute of the path) or None if 1m bars are missing."""
    b = bars1m(r["ticker"])
    if b is None:
        return None
    if delay == 0:
        return f(r, "entry"), t0(r)
    m = b[b.index >= t0(r) + timedelta(minutes=delay)]
    return (float(m["Open"].iloc[0]), m.index[0]) if len(m) else None

def outcome(r, entry, start, sl, tp):
    b = bars1m(r["ticker"])
    reg = b[b.index >= start]
    if not len(reg):
        return None
    for ts, x in reg.iterrows():
        if x["Low"] <= entry * (1 - sl):
            return -sl * 100 - 0.2, "stop", ts.strftime("%H:%M")
        if x["High"] >= entry * (1 + tp):
            return tp * 100 - 0.2, "target", ts.strftime("%H:%M")
    return (float(reg["Close"].iloc[-1]) / entry - 1) * 100 - 0.2, "close", reg.index[-1].strftime("%H:%M")

rows.sort(key=lambda r: (r["bar_close"], -f(r, "gap_pct")))
CHASE_MISSING_PASS = {"B437 ROGER_NOCHASE_LOWDV"}  # bots whose spec says a missing +3 min price passes the chase rule
CHASE_MISSING = []
board, trades = [], []
for name, (rule, cap, chase) in BOARD.items():
    for delay in DELAYS:
        # picks depend on delay only through the chase rule; outcomes on (sl, tp)
        picks, missing, taken = [], 0, set()
        for r in rows:
            if r["ticker"] in taken or not rule(r) or (cap and len(picks) >= cap):
                continue
            if chase is not None:
                e3 = entry_at(r, 3)
                if e3 is None and name in CHASE_MISSING_PASS:
                    # bot 437 spec: missing chase3 passes (Hans 12-29); logged so it can be scored both ways
                    e = entry_at(r, delay)
                    if e is None:
                        missing += 1; continue
                    CHASE_MISSING.append({"bot": name, "delay": delay, "ticker": r["ticker"], "bar_close": r["bar_close"]})
                    taken.add(r["ticker"]); picks.append((r, e)); continue
                if e3 is None:
                    missing += 1; continue
                cbase = sig_close(r) if name in CHASE_MISSING_PASS else None   # bot 437 spec: chase3 vs the signal 5m bar close
                if e3[0] / (cbase or f(r, "entry")) - 1 > chase:
                    continue                              # skip, slot stays free (replacement)
                e = e3 if delay <= 3 else entry_at(r, delay)
            else:
                e = entry_at(r, delay)
                if e is None:
                    missing += 1; continue
            taken.add(r["ticker"]); picks.append((r, e))
        for sl in STOPS:
            for tp in TPS:
                res = []
                for r, (en, st) in picks:
                    o = outcome(r, en, st, sl, tp)
                    if o is None:
                        continue
                    res.append((r, en, o))
                    trades.append({"brain": name, "stop": sl, "tp": tp, "delay": delay, "ticker": r["ticker"], "signal": r["bar_close"],
                                   "entry": round(en, 4), "result_pct": round(o[0], 2), "exit": o[1], "exit_et": o[2]})
                n = len(res); w = sum(o[0] > 0 for _, _, o in res); s = sum(o[0] for _, _, o in res)
                board.append({"date": day, "brain": name, "stop": sl, "tp": tp, "delay": delay, "n": n, "wins": w,
                              "win_pct": round(100 * w / n, 1) if n else "", "avg_pct": round(s / n, 3) if n else "",
                              "sum_pct": round(s, 2), "missing_1m": missing,
                              "tickers": " ".join(r["ticker"] for r, _, _ in res)})
pd.DataFrame(board).to_csv(os.path.join(D, "board.csv"), index=False)
pd.DataFrame(trades).to_csv(os.path.join(D, "board_trades.csv"), index=False)
pd.DataFrame(CHASE_MISSING, columns=["bot", "delay", "ticker", "bar_close"]).to_csv(os.path.join(D, "board_chase_missing.csv"), index=False)
main = pd.DataFrame(board)
main = main[(main.stop == 0.10) & (main.tp == 0.20) & (main.delay == 0)]
print(f"BOARD {day}: {len(rows)} candidate rows | stop10/tp20/delay0:")
print(main[["brain", "n", "wins", "win_pct", "avg_pct", "sum_pct", "missing_1m", "tickers"]].to_string(index=False))
