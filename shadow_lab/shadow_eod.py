"""George: end-of-day score of the live shadow lab. Run after the close:
  python3 shadow_eod.py <roger-alerts checkout> [YYYY-MM-DD]
Each variant = a rule on candidates.csv. Like live, a stock is taken at most once a day (its first qualifying candle).
Exit = the live Blink plan: stop 10% under entry, take-profit +15%, else sell at the close; 0.2% fees.
If a candle touches both, the stop counts (conservative). Writes summary.md and trades.csv next to the log.
Variants are pre-registered here BEFORE looking at outcomes; add new ones at the bottom of VARIANTS."""
import csv, os, sys, json
from datetime import datetime, time, timedelta
import pandas as pd

REPO = sys.argv[1]
sys.path.insert(0, REPO)
import live  # noqa: E402
ET = live.ET
day = sys.argv[2] if len(sys.argv) > 2 else datetime.now(ET).strftime("%Y-%m-%d")
D = f"/mnt/project-files/trading-bot/shadow/{day}"
rows = list(csv.DictReader(open(os.path.join(D, "candidates.csv"))))
f = lambda r, k: float(r.get(k) or 0)
cut = lambda k: float(json.load(open(os.path.join(REPO, "data", "sure_freeze", "nightly_roger.json")))["linear"]["score_cuts"][str(k)])
C6, C7, C8, C9 = cut(6), cut(7), cut(8), cut(9)
base = lambda r: not int(r["wide_stop"]) and not int(r["early"]) and not r["thin"]
buyp = lambda r: int(r["bar_green"]) and f(r, "bar_vol_x") >= 2 and f(r, "up_vol_share6") >= 0.6

import math
sc = lambda r: int(float(r.get("score") or 0))
n_ = lambda r, k: int(float(r.get(k) or 0))
# name: (rule, take-profit, max picks a day or None)
VARIANTS = {
    "LIVE (score 8+, tp20 from 11-27)": (lambda r: int(r["live_take"]), 0.20 if day >= "2026-11-27" else 0.15, None),
    "LIVE tp15 (old exit)": (lambda r: int(r["live_take"]), 0.15, None),
    # coordinator 2026-11-27: top ~3% = score 9+, same filters, live exit (tp20)
    "V15 SCORE9 (top 3%)": (lambda r: int(r["live_take"]) and f(r, "p") >= C9, 0.20, None),
    "score 7+": (lambda r: base(r) and f(r, "p") >= C7, 0.15, None),
    "news today + score 6+": (lambda r: base(r) and f(r, "p") >= C6 and n_(r, "news_today_any"), 0.15, None),
    "buy pressure + score 6+": (lambda r: base(r) and f(r, "p") >= C6 and buyp(r), 0.15, None),
    "LIVE minus offering news": (lambda r: int(r["live_take"]) and not n_(r, "news_offering"), 0.15, None),
    "LIVE + buy pressure": (lambda r: int(r["live_take"]) and buyp(r), 0.15, None),
    # Hans 2026-11-25 (training thread), pre-registered before any outcome was seen
    "V1 PMHB": (lambda r: int(r["live_take"]) and f(r, "pm_high_dist") >= 0 and f(r, "minutes_in") <= 60, 0.15, None),
    "V2 PMHB6": (lambda r: base(r) and sc(r) >= 6 and f(r, "pm_high_dist") >= 0 and f(r, "minutes_in") <= 60, 0.15, None),
    "V3 TP20": (lambda r: int(r["live_take"]), 0.20, None),
    "V4 K1TP20": (lambda r: int(r["live_take"]), 0.20, 1),
    "V5 CHEAP6": (lambda r: base(r) and sc(r) >= 6 and f(r, "log_price") < math.log(3) and f(r, "vol_ratio") > 1 and f(r, "gap_pct") > 0.10, 0.15, None),
    "V6 WATCH (flag, not a buy)": (lambda r: base(r) and 0 < sc(r) <= 5 and f(r, "vol_ratio") >= 1.5 and f(r, "bar_vol_x") >= 2, 0.15, None),
    "V8 NEWSF": (lambda r: int(r["live_take"]) and n_(r, "news_today_any"), 0.15, None),   # Hans 2026-11-26, round 189
    # Hans 2026-11-26, round 190: top tercile of all setups through 11-25 (columns logged from 11-28)
    "V9 VOLUP": (lambda r: int(r["live_take"]) and f(r, "vol_trend") >= 1.0, 0.15, None),
    "V10 TIGHT": (lambda r: int(r["live_take"]) and f(r, "tight3") >= 0.0425, 0.15, None),
    "V11 RET3UP": (lambda r: int(r["live_take"]) and f(r, "ret3") >= 0.0176, 0.15, None),
    # Hans 2026-11-26, round 194: float / short interest (point-in-time snapshot, float.csv)
    "V13 LOWFLOAT": (lambda r: int(r["live_take"]) and r.get("float_best") not in (None, "") and f(r, "float_best") < 20e6, 0.15, None),
    "V13Y LOWFLOAT_YAHOO": (lambda r: int(r["live_take"]) and r.get("floatShares") not in (None, "") and f(r, "floatShares") < 20e6, 0.15, None),
    "V14 SHORTLOW": (lambda r: int(r["live_take"]) and r.get("shortPercentOfFloat") not in (None, "") and f(r, "shortPercentOfFloat") < 0.10, 0.15, None),
    "V7 CATALYST6": (lambda r: base(r) and sc(r) >= 6 and (n_(r, "news_fda") or n_(r, "news_deal")) and not n_(r, "news_offering"), 0.15, None),
    # team meeting 2026-11-27 (rounds 197-198), filters on live, live exit tp20; medians fixed from the 6,210 training setups
    "V16 ROOM": (lambda r: int(r["live_take"]) and f(r, "day_range") >= 0.0818, 0.20, None),
    "V17 BVOL": (lambda r: int(r["live_take"]) and f(r, "recent_vol_ratio") >= 0.7274, 0.20, None),
    "V18 CUT1030": (lambda r: int(r["live_take"]) and f(r, "minutes_in") <= 60, 0.20, None),
    "V19 LIQ5M": (lambda r: int(r["live_take"]) and f(r, "log_dollar_vol") >= 15.4249, 0.20, None),  # $ volume 09:30..signal >= $5M (log1p(5e6)=15.4249)
    "V22 NE4": (lambda r: int(r["live_take"]) and r.get("vwap_hold", "") != "" and float(r["vwap_hold"]) <= 0.75 + 1e-9 and r.get("first_bar_ret", "") != "" and float(r["first_bar_ret"]) <= 0 and f(r, "minutes_in") <= 40, 0.20, None),  # coordinator 11-30, shadow only; live entry, stop10/tp20
}

bars = {}
def day_bars(t):
    if t not in bars:
        p = os.path.join(D, "bars", f"{t}.csv")
        if os.path.exists(p):
            b = pd.read_csv(p, index_col=0, parse_dates=True)
            b.index = pd.to_datetime(b.index, utc=True).tz_convert(ET)
        else:
            b = live.today_bars(t)
            if b is not None:
                b.to_csv(p)
        bars[t] = b
    return bars[t]

def outcome(t, hhmm, entry, tpp=0.15):
    b = day_bars(t)
    if b is None:
        return None
    start = datetime.strptime(f"{day} {hhmm}", "%Y-%m-%d %H:%M").replace(tzinfo=ET)
    reg = b[(b.index >= start) & (b.index.time < time(16, 0))]
    if not len(reg):
        return None
    stop, tp = entry * 0.9, entry * (1 + tpp)
    for ts, x in reg.iterrows():
        if x["Low"] <= stop:
            return -10.0 - 0.2, "stop", ts.strftime("%H:%M")
        if x["High"] >= tp:
            return tpp * 100 - 0.2, "target", ts.strftime("%H:%M")
    return (float(reg["Close"].iloc[-1]) / entry - 1) * 100 - 0.2, "close", reg.index[-1].strftime("%H:%M")

rows.sort(key=lambda r: (r["bar_close"], -f(r, "gap_pct")))
out, lines = [], [f"# Shadow lab {day}", "", f"{len(rows)} setup triggers logged on {len({r['ticker'] for r in rows})} stocks. "
                  "Exit: stop -10%, target +15%, else the close, 0.2% fees. A stock counts once a day.", "",
                  "| variant | trades | wins | win% | avg % | total % | K2 trades | K2 win% | K2 avg % |", "|---|---|---|---|---|---|---|---|---|"]
vrows = []
for name, (rule, tpp, cap) in VARIANTS.items():
    taken, got = set(), []
    for r in rows:
        if r["ticker"] in taken or not rule(r) or (cap and len(got) >= cap):
            continue
        taken.add(r["ticker"])
        o = outcome(r["ticker"], r["bar_close"], f(r, "entry"), tpp)
        if o:
            got.append((r, o))
            out.append({"variant": name, "ticker": r["ticker"], "time_et": r["bar_close"], "entry": r["entry"], "p": r["p"],
                        "result_pct": round(o[0], 2), "exit": o[1], "exit_time": o[2], "backfill": r["backfill"]})
    n = len(got)
    w = sum(o[0] > 0 for _, o in got)
    tot = sum(o[0] for _, o in got)
    k2 = [o[0] for _, o in got[:2]]
    k2w = sum(x > 0 for x in k2)
    vrows.append({"date": day, "variant": name, "n": n, "wins": w, "avg_pct": round(tot / n, 3) if n else "",
                  "k2_n": len(k2), "k2_wins": k2w, "k2_avg_pct": round(sum(k2) / len(k2), 3) if k2 else "",
                  "n_backfill": sum(int(r["backfill"]) for r, _ in got)})
    lines.append(f"| {name} | {n} | {w} | {w / n:.0%} | {tot / n:+.2f} | {tot:+.1f} | {len(k2)} | {k2w / len(k2):.0%} | {sum(k2) / len(k2):+.2f} |" if n else f"| {name} | 0 | | | | | | | |")
# V12 DIP_CHEAP (Hans 2026-11-26): independent of Roger. At the 10:30 ET close, watch-list stocks whose first hour
# (09:30-10:30) closed in the bottom 30% of its high-low range and price < $2; max 2, highest first-hour volume vs
# 20-day average volume first. Entry = 10:30 close, stop -10%, tp15, else the close.
def dip_cheap():
    wl = set(r["ticker"] for r in rows)
    p = os.path.join(D, "tickers.json")
    if os.path.exists(p):
        wl |= set(json.load(open(p)))
    picks = []
    for t in sorted(wl):
        b = day_bars(t)
        if b is None:
            continue
        h1 = b[(b.index.time >= time(9, 30)) & (b.index.time < time(10, 30))]
        if len(h1) < 6:
            continue
        hi, lo, cl = float(h1["High"].max()), float(h1["Low"].min()), float(h1["Close"].iloc[-1])
        if hi <= lo or cl >= 2 or (cl - lo) / (hi - lo) > 0.3:
            continue
        m = live.daily_meta(t, day)
        if not m or m["avg_vol20"] <= 0:
            continue
        picks.append((float(h1["Volume"].sum()) / m["avg_vol20"], t, cl))
    picks.sort(reverse=True)
    got = []
    for vx, t, cl in picks[:2]:
        o = outcome(t, "10:30", cl, 0.15)
        if o:
            got.append(o)
            out.append({"variant": "V12 DIP_CHEAP", "ticker": t, "time_et": "10:30", "entry": round(cl, 4), "p": "",
                        "result_pct": round(o[0], 2), "exit": o[1], "exit_time": o[2], "backfill": 0})
    n, w, tot = len(got), sum(o[0] > 0 for o in got), sum(o[0] for o in got)
    vrows.append({"date": day, "variant": "V12 DIP_CHEAP", "n": n, "wins": w, "avg_pct": round(tot / n, 3) if n else "",
                  "k2_n": n, "k2_wins": w, "k2_avg_pct": round(tot / n, 3) if n else "", "n_backfill": 0})
    lines.append(f"| V12 DIP_CHEAP (not Roger) | {n} | {w} | {w / n:.0%} | {tot / n:+.2f} | {tot:+.1f} | {n} | {w / n:.0%} | {tot / n:+.2f} |" if n else "| V12 DIP_CHEAP (not Roger) | 0 | | | | | | | |")
    print("V12 candidates:", picks[:5])
# V20 NOCHASE_VWAP (Hans 2026-11-28, coordinator OK, shadow only): live_take and vwap_hold <= 0.5, and SKIP if the
# price 3 min after the signal bar closes is > +5% above the signal close (chase3 = open of the 1m bar starting at
# bar_close+3 min / entry - 1). With replacement. Entry = that 3-min open, stop -10%, tp20, else the close, on 1m bars.
# chase1/3/5 logged for every live_take row in nochase.csv.
import requests
_b1 = {}
def bars1m(t):
    if t not in _b1:
        p = os.path.join(D, "bars1m", f"{t}.csv")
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
        _b1[t] = b
    return _b1[t]

def nochase_vwap(name="V20 NOCHASE_VWAP", vmax=0.5, extra=lambda r: True, logfile="nochase.csv"):
    logrows, taken, got = [], set(), []
    for r in rows:
        if not int(r["live_take"]):
            continue
        b = bars1m(r["ticker"]); e = f(r, "entry")
        t0 = datetime.strptime(f"{day} {r['bar_close']}", "%Y-%m-%d %H:%M").replace(tzinfo=ET)
        ch = {}
        for k in (1, 3, 5):
            m = b[b.index >= t0 + timedelta(minutes=k)]
            ch[k] = (float(m["Open"].iloc[0]), m.index[0]) if len(m) else (None, None)
        vh = r.get("vwap_hold", "")
        row = {"ticker": r["ticker"], "bar_close": r["bar_close"], "entry": e, "vwap_hold": vh,
               **{f"chase{k}": round(ch[k][0] / e - 1, 4) if ch[k][0] else "" for k in (1, 3, 5)}, "taken": 0}
        logrows.append(row)
        if r["ticker"] in taken or vh == "" or float(vh) > vmax + 1e-9 or not extra(r) or not ch[3][0] or ch[3][0] / e - 1 > 0.05:
            continue
        en, ts0 = ch[3]
        reg = b[(b.index >= ts0) & (b.index.time < time(16, 0))]
        o = None
        for ts, x in reg.iterrows():
            if x["Low"] <= en * 0.9: o = (-10.2, "stop", ts.strftime("%H:%M")); break
            if x["High"] >= en * 1.2: o = (19.8, "target", ts.strftime("%H:%M")); break
        if o is None and len(reg):
            o = ((float(reg["Close"].iloc[-1]) / en - 1) * 100 - 0.2, "close", reg.index[-1].strftime("%H:%M"))
        if o:
            taken.add(r["ticker"]); row["taken"] = 1; got.append(o)
            out.append({"variant": name, "ticker": r["ticker"], "time_et": r["bar_close"], "entry": round(en, 4), "p": r["p"],
                        "result_pct": round(o[0], 2), "exit": o[1], "exit_time": o[2], "backfill": r["backfill"]})
    if logrows:
        with open(os.path.join(D, logfile), "w", newline="") as fh:
            wr = csv.DictWriter(fh, fieldnames=list(logrows[0])); wr.writeheader(); wr.writerows(logrows)
    n, w, tot = len(got), sum(o[0] > 0 for o in got), sum(o[0] for o in got)
    k2 = [o[0] for o in got[:2]]; k2w = sum(x > 0 for x in k2)
    vrows.append({"date": day, "variant": name, "n": n, "wins": w, "avg_pct": round(tot / n, 3) if n else "",
                  "k2_n": len(k2), "k2_wins": k2w, "k2_avg_pct": round(sum(k2) / len(k2), 3) if k2 else "", "n_backfill": 0})
    lines.append(f"| {name} (1m) | {n} | {w} | {w / n:.0%} | {tot / n:+.2f} | {tot:+.1f} | {len(k2)} | {k2w / len(k2):.0%} | {sum(k2) / len(k2):+.2f} |" if n else f"| {name} | 0 | | | | | | | |")
try:
    nochase_vwap()
except Exception as e:
    print("V20 failed:", e)
# V21 NOTEXT3 (Hans 2026-11-29, shadow only): live_take, vwap_hold <= 4/6, first 5m bar of the day not green
# (first_bar_ret <= 0), skip if chase3 > +5%, with replacement; entry/stop/target as V20.
try:
    nochase_vwap("V21 NOTEXT3", 4 / 6, lambda r: r.get("first_bar_ret", "") != "" and float(r["first_bar_ret"]) <= 0, "notext3.csv")
except Exception as e:
    print("V21 failed:", e)
try:
    dip_cheap()
except Exception as e:
    print("V12 failed:", e)
with open(os.path.join(D, "variants.csv"), "w", newline="") as fh:
    wr = csv.DictWriter(fh, fieldnames=list(vrows[0]))
    wr.writeheader()
    wr.writerows(vrows)
with open(os.path.join(D, "trades.csv"), "w", newline="") as fh:
    if out:
        wr = csv.DictWriter(fh, fieldnames=list(out[0]))
        wr.writeheader()
        wr.writerows(out)
lines += ["", "One day is far too little to change anything. These numbers only add up over many days.",
          "Trades by variant: trades.csv. Practice only, not investment advice."]
open(os.path.join(D, "summary.md"), "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
