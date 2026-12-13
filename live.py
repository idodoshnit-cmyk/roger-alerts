"""George: sends Roger's buy alerts by email during the US morning session.

Runs once per trading day (GitHub Actions starts it before the open). Every 5 minutes:
  1. download the newest 5-minute bars of today's gap-up stocks,
  2. run the same setup detectors Hans uses in training,
  3. ask Roger TAKE or SKIP, and ask James for the stop and target,
  4. apply the team rules (max 3 trades a day, stop for the day after -2R),
  5. email the order, and later email when the stop or the target is hit.

Alerts only. Nothing here talks to a broker. Educational, not financial advice.

Secrets (environment variables):
  GMAIL_ADDRESS       the Gmail account that sends
  GMAIL_APP_PASSWORD  a Gmail app password (not the normal password)
  ALERT_TO            where to send (optional, defaults to GMAIL_ADDRESS)
  or, with no Gmail password:
  RESEND_API_KEY      a free Resend key (resend.com, sign in with Google)
  ALERT_TO            the same email you signed up to Resend with

Usage:
  python live.py                      run the live session
  python live.py --test-email         send one test email and exit
  python live.py --replay data/bars/X_2026-10-01.csv   replay a saved day, print alerts, no email
"""
import argparse
import csv
import json
import os
import math
import re
import smtplib
import sys
import time as _time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, time, timedelta, timezone
from email.message import EmailMessage
from zoneinfo import ZoneInfo

import numpy as np
import pandas as pd
import requests

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import hans  # noqa: E402
from hans import FEATURES, STOPS, DEFAULT_PLAN, MIN_PRICE, MAX_PRICE  # noqa: E402
from frozen_roger import FrozenRoger
from sure_roger import SureRoger  # noqa: E402
# Roger's frozen Monday brain learned on stocks gapping about 5-10% (library median 3%), so live
# watches gaps of 5%+ too, not only 20%+ (training thread, 2026-10-26).
MIN_GAP = 0.05
from roger import Roger  # noqa: E402
import hunter  # noqa: E402
from setups import DETECTORS, NAMES_HE  # noqa: E402

ET = ZoneInfo("America/New_York")
IL = ZoneInfo("Asia/Jerusalem")
LOG = os.path.join(HERE, "log")

START_SCAN = time(9, 20)      # look for gap-up stocks in the premarket
FIRST_CHECK = time(9, 35)     # first 5-minute candle has closed
LAST_CHECK = time(11, 40)     # last entry bar (11:30) has closed
FOLLOW_UNTIL = time(13, 0)    # keep watching open trades until here (the job must end within 330 minutes)
CLOSE_WARN = time(15, 45)     # Blink plan: last call to sell what is left before the close
# Blink allows one open order per position (no trailing stop, no bracket), so James's plan for it:
# stop at the setup stop; at the first step sell part and move the stop to entry; sell the rest at +15% or before the close.
BLINK_PLAN = "tp20"   # coordinator 2026-11-27 (user-delegated, practice): take-profit +20% (was tp15); stop stays 10%. New trades use this plan; trades already open keep the plan they were sent with
# Blink plans: (first step, share sold there). Stop on the full size; at the first step sell that share, stop to entry; rest at +15% or close.
BLINK_PLANS = {"half_p5_be_p15": (0.05, 1 / 2), "third_p5_be_p15": (0.05, 1 / 3), "tp15": (0.15, 1.0), "tp20": (0.20, 1.0)}   # tp15: one take-profit for everything
PART_HE = {1 / 2: "חצי", 1 / 3: "שליש", 1.0: "הכול"}
TRADE_SHARE = 0.5             # each trade uses half of the account
MAX_TRADES = 2       # approved 2026-11-12 (practice): at most 2 trades a day (was 3)
CAP_OFF_FROM = "2026-11-19"  # user 2026-11-19: a buy email for EVERY Roger signal (score 8+), no daily cap; emails past the 2nd marked "הוראה נוספת". -2R day stop stays.
#   # user 2026-11-16: a buy email for EVERY Roger signal, no daily cap. Emails past the 2nd
                              # are marked "הוראה נוספת" and logged as OVER_CAP, so the 2-a-day tally stays countable.
SHADOW_TRADES = 3    # the would-be 3rd trade is logged as SHADOW_3RD, no email
SURE_NO_CAP = False    # set True if the user lifts the 3-a-day cap for very sure Roger (decision pending 2026-10-27)
DAY_STOP_R = -2.0
# Watch-only days (the user's live test, no real buying): Roger looks for entries until 15:30 New York,
# with no 3-a-day or -2R limit, so every stock he takes is emailed. One date per line.
WATCH_DAY_FILE = os.path.join(HERE, "data", "watch_all_day.txt")
WATCH_LAST_ENTRY = time(15, 30)
WATCH_END = time(15, 55)


# US half days (NYSE closes 13:00 New York): last entry 12:30, "sell before the close" email at 12:45, no afternoon
# handoff, and the morning run sends the day summary itself. George 2026-11-26.
EARLY_CLOSE_DAYS = {"2026-11-27", "2026-12-24"}   # day after Thanksgiving, Christmas Eve
EARLY_CLOSE = datetime.now(ET).strftime("%Y-%m-%d") in EARLY_CLOSE_DAYS
if EARLY_CLOSE:
    WATCH_LAST_ENTRY = time(12, 30)
    WATCH_END = time(12, 55)
    CLOSE_WARN = time(12, 45)


def watch_day(today):
    return os.path.exists(WATCH_DAY_FILE) and today in open(WATCH_DAY_FILE).read()
MAX_CANDIDATES = 400  # user 2026-10-27: watch as many charts as the free sources give
HANDOFF_DISPATCH = time(12, 45)   # all-day days: the morning run starts its own successor (queued), not only the cron
JOB_T0 = _time.time()             # 12-10: GitHub kills a job at 358 min; any run that started late queues its successor before that
JOB_HANDOFF_MIN = 340
CATCHUP_CANDLES = 2               # the successor re-checks the candles that closed while the jobs switched
FRESH = timedelta(minutes=10)  # only alert on a setup that triggered in the last 10 minutes
ACCOUNT = float(os.environ.get("ACCOUNT_USD", "100"))
RISK_PCT = 0.01
HQ_URL = "https://claude.ai/artifact/HQx32MY8NJckNzW8K9rDox"

TACTICS_HE = {
    "be_after_1r": "אחרי רווח של 1R להזיז את הסטופ למחיר הכניסה",
    "trail_ema9": "לצאת כשנר נסגר מתחת לממוצע 9",
    "half_1r_trail": "למכור חצי ב-1R, ואת השאר כשנר נסגר מתחת לממוצע 9",
    "trail_prev_low": "אחרי 1R לגרור את הסטופ לשפל של הנר הקודם",
    "time_60m": "לצאת אחרי 60 דקות אם לא נגע בסטופ",
    "chandelier": "סטופ נגרר: 3 ATR מתחת לשיא מאז הכניסה, זז רק למעלה",
}


# ---------- Roger and James ----------

class JamesLive:
    """Reads James's saved brain. With no brain yet he uses the default plan."""

    def __init__(self, path=os.path.join(HERE, "data", "james_brain.json")):
        self.models = {}
        if os.path.exists(path):
            d = json.load(open(path))
            if d.get("models") and d.get("mu"):
                mu, sd = np.array(d["mu"], dtype=float), np.array(d["sd"], dtype=float)
                models = {p: np.array(w, dtype=float) for p, w in d["models"].items()}
                # a broken brain (NaN numbers) would pick a random plan: use the default plan instead
                if len(mu) == len(FEATURES) and np.all(np.isfinite(mu)) and np.all(np.isfinite(sd)) \
                        and all(len(w) == len(FEATURES) + 1 and np.all(np.isfinite(w)) for w in models.values()):
                    self.mu, self.sd, self.models = mu, np.where(sd < 1e-9, 1.0, sd), models

    def choose(self, feats):
        if not self.models:
            return DEFAULT_PLAN
        try:
            x = np.append((np.array([float(feats.get(f, 0.0)) for f in FEATURES]) - self.mu) / self.sd, 1.0)
            ok = getattr(hans, "allowed", None)
            sw = float(feats.get("stop_width", 0.0))
            scores = {p: float(x @ w) for p, w in self.models.items() if ok is None or ok(p, sw)}
            scores = {p: v for p, v in scores.items() if np.isfinite(v)}
            return max(scores, key=scores.get) if scores else DEFAULT_PLAN
        except Exception:
            return DEFAULT_PLAN


def plan_levels(plan, entry, setup_stop):
    """Turn a plan name like 'tight_1.5' into stop and target prices."""
    if plan in BLINK_PLANS:
        st, part = BLINK_PLANS[plan]
        if part >= 1:
            return setup_stop, entry * (1 + st), f"טייק פרופיט אחד: למכור הכול ב-+{st:.0%}, או לפני הסגירה"
        return setup_stop, entry * (1 + st), f"ב-+{st:.0%}: לבטל את הסטופ, למכור {PART_HE[part]}, ולשים סטופ חדש במחיר הכניסה. את השאר למכור ב-+15% או לפני הסגירה"
    if plan == "half_p5_chandelier":
        return setup_stop, entry * 1.05, "למכור חצי ב-+5% ולהזיז סטופ לכניסה, את השאר לגרור 3 ATR מתחת לשיא"
    if plan in TACTICS_HE:
        return setup_stop, None, TACTICS_HE[plan]
    s, t = plan.split("_")
    if t.startswith("p"):
        stop = entry - STOPS[s] * (entry - setup_stop)
        return stop, entry * (1 + int(t[1:]) / 100), f"יעד +{int(t[1:])}%"
    stop = entry - STOPS[s] * (entry - setup_stop)
    if t == "close":
        return stop, None, "בלי יעד: להחזיק עד הסטופ או עד הסגירה"
    return stop, entry + float(t) * (entry - stop), f"יעד פי {t} מהסיכון"


# ---------- data ----------

def premarket_candidates():
    """TradingView scan: US stocks up 15%+ in the premarket, price 1 to 20 dollars."""
    q = {"columns": ["name", "premarket_change", "premarket_close", "exchange"],
         "filter": [{"left": "type", "operation": "equal", "right": "stock"},
                    {"left": "exchange", "operation": "in_range", "right": ["NASDAQ", "NYSE", "AMEX"]},
                    {"left": "premarket_change", "operation": "greater", "right": 15},
                    {"left": "premarket_close", "operation": "in_range", "right": [MIN_PRICE * 0.8, MAX_PRICE * 1.2]}],
         "sort": {"sortBy": "premarket_change", "sortOrder": "desc"},
         "range": [0, MAX_CANDIDATES]}
    try:
        r = requests.post("https://scanner.tradingview.com/america/scan", json=q, timeout=30)
        return [row["d"][0] for row in r.json().get("data", []) if row["d"][0].isalpha()]
    except Exception as e:
        print("TradingView scan failed:", e)
        return []


def why_he(trig, p, stop, ans=None, fixed=False):
    """Roger explains the entry in plain Hebrew, from the numbers he decided on."""
    f, e = trig.get("features", {}), trig["entry"]
    sc = score10(p)
    lines = [f"למה רוג׳ר נכנס: תבנית {NAMES_HE.get(trig['setup'], trig['setup'])}."]
    if f.get("gap_pct") is not None:
        lines.append(f"• המניה פתחה {f['gap_pct']:+.0%} מעל הסגירה של אתמול.")
    if f.get("vol_ratio"):
        lines.append(f"• מתחילת היום נסחרו פי {f['vol_ratio']:.1f} מהמניות שנסחרות ביום רגיל שלה.")
    if f.get("change_from_open") is not None:
        lines.append(f"• הכניסה {f['change_from_open']:+.1%} ממחיר הפתיחה" + (f", {f['vwap_dist']:+.1%} מהממוצע של היום (VWAP)." if f.get("vwap_dist") is not None else "."))
    lines.append(f"• הסטופ ב-{money_stop(stop)}, {(e - stop) / e:.0%} מתחת לכניסה (סטופ קבוע של 10%, כמו בבדיקות של ג׳יימס)." if fixed
                 else f"• הסטופ ב-{money_stop(stop)}, {(e - stop) / e:.1%} מתחת לכניסה: שם התבנית נשברת.")
    ex = (ans or {}).get("explain") or ""
    if " למה: " in ex:                      # what Roger saw in the last candles (buyers' share of volume, VWAP, ema9)
        facts = [x for x in ex.split(" למה: ", 1)[1].split(" סטופ ")[0].rstrip(".").split("; ") if not x.startswith("קפצה")]
        if facts:
            lines.append("• " + "; ".join(facts) + ".")
    votes = (ans or {}).get("votes") or []
    if sc:
        lines.append(f"• ציון {sc}/10 (ביטחון {p:.0%})" + (": " + ", ".join(f"סוחר {n + 1}: {v}" for n, v in enumerate(votes)) if len(votes) > 1 else "")
                     + ". רוג׳ר שמע את כולם והחליט להיכנס.")
    return "\n".join(lines)


def score10(p):
    """Roger's confidence as a 1-10 score (10 = almost sure to win), from the training thread's cut points."""
    if not SCORE_CUTS or p is None:
        return None
    return 1 + sum(p >= c for c in SCORE_CUTS)


def yahoo_gainers():
    """More free lists from Yahoo: day gainers, small-cap gainers and aggressive small caps.
    Keeps stocks that opened 5%+ above yesterday's close (what Roger needs) or are up 15%+ now."""
    out = []
    for scr in ("day_gainers", "small_cap_gainers", "aggressive_small_caps"):
        try:
            r = requests.get("https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved",
                             params={"scrIds": scr, "count": 100}, headers={"User-Agent": "Mozilla/5.0"}, timeout=30)
            for q in r.json()["finance"]["result"][0]["quotes"]:
                sym, op, pc = q.get("symbol", ""), q.get("regularMarketOpen"), q.get("regularMarketPreviousClose")
                gap = op / pc - 1 if op and pc else 0.0
                if sym and "." not in sym and (gap >= MIN_GAP or q.get("regularMarketChangePercent", 0) >= 15):
                    out.append(sym)
        except Exception as e:
            print(f"Yahoo {scr} failed:", e)
    return list(dict.fromkeys(out))


def daily_meta(ticker, today):
    """Previous close and 20-day average volume, the same way Hans measures them."""
    d = hans._yahoo(ticker, range="3mo", interval="1d")
    if d is None:
        return None
    d = d[d.index.strftime("%Y-%m-%d") < today]
    if len(d) < 21:
        return None
    return {"ticker": ticker, "date": today, "prev_close": float(d["Close"].iloc[-1]),
            "avg_vol20": float(d["Volume"].iloc[-20:].mean())}


# ---------- split guard (coordinator-approved fix 2026-11-27) ----------
# On a reverse split day Yahoo's daily bars can still hold the OLD price (SPRC 11-27: 0.179 -> 1.20 = fake +548% gap,
# also NUWE, VCIG, GOVX, ITP...). For a huge gap, ask TradingView for the split-adjusted previous close and fix
# prev_close and the 20-day volume. If it can't be checked and the gap is > 100%, skip the stock for the day.
SPLIT_CHECK_GAP = 0.40     # check every gap this big
SPLIT_SKIP_GAP = 1.00      # unchecked gap this big = skip

def tv_prev_close(ticker, open_):
    """Split-adjusted previous daily close from TradingView, or None. TV is 15 min late: if its session open (within 10%)
    is not today's open yet, its 'close' is still the previous close; otherwise 'close[1]' is."""
    import requests
    r = requests.post("https://scanner.tradingview.com/america/scan", timeout=10, json={
        "filter": [{"left": "name", "operation": "equal", "right": ticker}],
        "columns": ["name", "open", "close", "close[1]"], "range": [0, 5]}).json()
    for row in r.get("data", []):
        name, tv_open, close, close1 = row["d"]
        if name != ticker or not close:
            continue
        if tv_open and abs(tv_open / open_ - 1) < 0.10 and close1:   # gaps checked are 40%+, so yesterday's open is far off
            return float(close1)
        return float(close)
    return None

def split_guard(meta, open_):
    """Fix meta in place once a day. Returns False when the stock must be skipped today."""
    if "split_ok" in meta:
        return meta["split_ok"]
    meta["split_ok"] = True
    gap = open_ / meta["prev_close"] - 1
    if gap < SPLIT_CHECK_GAP:
        return True
    try:
        tvp = tv_prev_close(meta["ticker"], open_)
    except Exception as e:
        tvp = None
        print(f"{meta['ticker']}: split check failed ({e})")
    if tvp and tvp > 0:
        ratio = tvp / meta["prev_close"]
        if ratio > 1.5 or ratio < 1 / 1.5:
            print(f"{meta['ticker']}: SPLIT fix, prev close {meta['prev_close']:.4g} -> {tvp:.4g} (x{ratio:.2f}), "
                  f"gap {gap:.0%} -> {open_ / tvp - 1:.0%}")
            meta["prev_close_raw"], meta["prev_close"], meta["avg_vol20"] = meta["prev_close"], tvp, meta["avg_vol20"] / ratio
            meta["split_ratio"] = ratio
        return True
    if gap > SPLIT_SKIP_GAP:
        print(f"{meta['ticker']}: gap {gap:.0%} can't be checked for a split, skipped today")
        meta["split_ok"] = False
    return meta["split_ok"]


def today_bars(ticker):
    return hans._yahoo(ticker, range="1d", interval="5m", includePrePost="true")


# ---------- the setup check, live ----------

def check(bars, meta, now):
    """Run every detector on the candles that have closed. Returns fresh triggers."""
    bars = bars[bars.index + timedelta(minutes=5) <= now]
    pm = bars[bars.index.time < time(9, 30)]
    reg = bars[(bars.index.time >= time(9, 30)) & (bars.index.time < time(16, 0))]
    if len(reg) < 1 or meta["avg_vol20"] <= 0:
        return [], reg
    open_ = float(reg["Open"].iloc[0])
    if not split_guard(meta, open_):
        return [], reg
    if open_ / meta["prev_close"] - 1 < MIN_GAP or not (MIN_PRICE <= open_ <= MAX_PRICE):
        return [], reg
    typical = (reg["High"] + reg["Low"] + reg["Close"]) / 3
    vwap = ((typical * reg["Volume"]).cumsum() / reg["Volume"].cumsum().replace(0, np.nan)).ffill().fillna(reg["Close"])
    ctx = {"pm_high": float(pm["High"].max()) if len(pm) else open_,
           "vwap": vwap, "ema9": reg["Close"].ewm(span=9, adjust=False).mean()}
    pm_vol = float(pm["Volume"].sum())
    out = []
    for name, detect in DETECTORS.items():
        try:
            hit = detect(reg, ctx)
        except Exception:
            continue
        if not hit:
            continue
        i, entry, stop = hit
        entry, stop = float(entry), float(stop)
        risk = entry - stop
        if risk <= 0 or not (getattr(hans, "MIN_STOP_WIDTH", 0.0) <= risk / entry <= 0.25):
            continue
        bar_close = reg.index[i] + timedelta(minutes=5)
        hod = max(ctx["pm_high"], float(reg["High"].iloc[:i].max()))
        feats = {
            "gap_pct": open_ / meta["prev_close"] - 1,
            "pm_vol_ratio": pm_vol / meta["avg_vol20"],
            "vol_ratio": (pm_vol + float(reg["Volume"].iloc[:i].sum())) / meta["avg_vol20"],
            "change_from_open": entry / open_ - 1,
            "vwap_dist": entry / float(vwap.iloc[i - 1]) - 1,
            "hod_dist": entry / hod - 1,
            "stop_width": risk / entry,
            "minutes_in": (reg.index[i] - reg.index[0]).total_seconds() / 60,
            "log_price": float(np.log(entry)),
            # same formulas as hans.py, so Roger sees what he trained on
            "recent_vol_ratio": float(reg["Volume"].iloc[max(0, i - 3):i].mean()
                                      / max(reg["Volume"].iloc[:i].mean(), 1.0)),
            "pm_high_dist": entry / ctx["pm_high"] - 1 if ctx["pm_high"] > 0 else 0.0,
            "day_range": hod / max(float(reg["Low"].iloc[:i].min()), 1e-6) - 1,
        }
        for s in DETECTORS:
            feats["setup_" + s] = 1.0 if s == name else 0.0
        out.append({"setup": name, "i": i, "entry": entry, "stop": stop, "features": feats,
                    "bar_close": bar_close, "fresh": now - bar_close <= FRESH,
                    "last": float(reg["Close"].iloc[-1]), "reg": reg, "pm_volume": pm_vol})
    return out, reg


# ---------- email ----------

def send(subject, body, dry=False):
    """Sends right away. Returns the time it left, or None if it failed.
    Tries Gmail or Resend when set up; if that fails, GitHub emails the repo owner."""
    if dry:
        body = body.replace("{sent}", datetime.now(IL).strftime("%H:%M:%S"))
        print(f"\n=== {subject}\n{body}")
        return datetime.now(ET)
    # USER 12-13 20:34Z: Roger is ON VACATION from 12-14: no buy/follow-up/summary emails; he keeps running and logging silently
    # (send() pretends it went out, so every decision and log is unchanged). Only the start email still goes out, marked, because
    # the lab reads its stock list (shadow_live.live_list), plus the "Roger did not run" alarm.
    if VACATION_FROM and datetime.now(ET).strftime("%Y-%m-%d") >= VACATION_FROM and not subject.startswith(("רוג׳ר התחיל", "רוג׳ר לא רץ")):
        print(f"\n=== [vacation, not sent] {subject}")
        return datetime.now(ET)
    if VACATION_FROM and datetime.now(ET).strftime("%Y-%m-%d") >= VACATION_FROM and subject.startswith("רוג׳ר התחיל"):
        subject += " (רוג׳ר בחופשה: בלי הוראות קנייה ממנו, רק מבוטי המעבדה)"
    global MAIL_BROKEN
    pushed = send_ntfy(subject, body)          # phone push first: it arrives in 1-2 seconds
    sent = None
    if not MAIL_BROKEN and (os.environ.get("GMAIL_APP_PASSWORD") or os.environ.get("RESEND_API_KEY")):
        sent = send_mail(subject, body)
        MAIL_BROKEN = sent is None              # it failed once today: don't lose seconds on it again
    if not sent and os.environ.get("GITHUB_TOKEN"):
        sent = send_github(subject, body)
    return pushed or sent


MAIL_BROKEN = False
VACATION_FROM = "2026-12-14"   # USER 12-13: Roger on vacation (no emails except the start email); "" = back to work


def send_ntfy(subject, body):
    """Instant phone push through ntfy.sh (free, no account). The topic name is kept in the repo secret NTFY_TOPIC."""
    topic = os.environ.get("NTFY_TOPIC", "").strip()
    if not topic:
        return None
    try:
        text = body.replace("{sent}", datetime.now(IL).strftime("%H:%M:%S"))
        r = requests.post(f"https://ntfy.sh/{topic}", data=text[:3500].encode("utf-8"), timeout=5,
                          params={"title": subject, "priority": "high" if subject.startswith("🟢") else "default", "click": HQ_URL})
        if r.status_code < 300:
            print(f"=== pushed: {subject}")
            return datetime.now(ET)
        print("ntfy failed:", r.status_code, r.text[:200])
    except Exception as e:
        print("ntfy failed:", e)
    return None


def send_github(subject, body):
    """Opens an issue in this repo that mentions the owner. GitHub emails it to them within seconds."""
    repo, owner = os.environ.get("GITHUB_REPOSITORY"), os.environ.get("GITHUB_REPOSITORY_OWNER")
    if not repo:
        print("Not running on GitHub, email not sent.")
        return None
    text = body.replace("{sent}", datetime.now(IL).strftime("%H:%M:%S"))
    for attempt in range(3):
        try:
            r = requests.post(f"https://api.github.com/repos/{repo}/issues", timeout=20,
                              headers={"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"],
                                       "Accept": "application/vnd.github+json"},
                              json={"title": subject, "body": f"@{owner}\n\n{text}"})
            if r.status_code < 300:
                print(f"\n=== sent through GitHub: {subject}")
                return datetime.now(ET)
            print("GitHub email failed:", r.status_code, r.text[:200])
        except Exception as e:
            print("GitHub email failed:", e)
        _time.sleep(2)
    return None


def send_mail(subject, body):
    if os.environ.get("RESEND_API_KEY") and not os.environ.get("GMAIL_APP_PASSWORD"):
        return send_resend(subject, body)
    user, pw = os.environ.get("GMAIL_ADDRESS"), os.environ.get("GMAIL_APP_PASSWORD")
    if not user or not pw:
        print("No Gmail secrets set, email not sent.")
        return False
    for attempt in range(3):
        try:
            msg = EmailMessage()
            msg["Subject"], msg["From"], msg["To"] = subject, user, os.environ.get("ALERT_TO") or user
            msg["X-Priority"] = "1"
            msg.set_content(body.replace("{sent}", datetime.now(IL).strftime("%H:%M:%S")))
            with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as s:
                s.login(user, pw.replace(" ", ""))
                s.send_message(msg)
            print(f"\n=== sent: {subject}")
            return datetime.now(ET)
        except Exception as e:
            print("email failed:", e)
            _time.sleep(2)
    return None


def send_resend(subject, body):
    """Same as send(), through Resend's free email API (no Gmail password needed)."""
    raw = os.environ.get("ALERT_TO") or os.environ.get("GMAIL_ADDRESS") or ""
    to = re.sub(r"[^\x21-\x7e]", "", raw)          # drop spaces and invisible marks a phone keyboard adds
    if not to:
        print("ALERT_TO secret missing, email not sent.")
        return False
    for attempt in range(3):
        try:
            r = requests.post("https://api.resend.com/emails", timeout=20,
                              headers={"Authorization": "Bearer " + os.environ["RESEND_API_KEY"].strip()},
                              json={"from": "Roger <onboarding@resend.dev>", "to": [to], "subject": subject,
                                    "text": body.replace("{sent}", datetime.now(IL).strftime("%H:%M:%S"))})
            if r.status_code < 300:
                print(f"\n=== sent: {subject}")
                return datetime.now(ET)
            print("email failed:", r.status_code, r.text[:300])
            print(f"  (address: {len(to)} chars, cleaned {len(raw) - len(to)} hidden chars)")
            # free Resend only delivers to the signup address; it names it, so send there instead
            m = re.search(r"own email address \(([^)\s]+@[^)\s]+)\)", r.text)
            if r.status_code == 403 and m and m.group(1).lower() != to.lower():
                print("ALERT_TO differs from the Resend signup address, sending to the signup address")
                to = m.group(1)
                continue
            if r.status_code in (401, 403, 422):
                return None          # wrong key or address: retrying will not help
        except Exception as e:
            print("email failed:", e)
        _time.sleep(2)
    return None


MAX_QUOTE_DROP = 0.05   # a live quote more than 5% under the last candle close is treated as a bad print
MAX_CHASE = 0.03      # if the price is already 3%+ above Roger's entry, the chance is gone: no alert
ALL_DAY_FROM = "2026-10-27"  # user 2026-10-27: Roger looks for entries until ~15:20 ET, not only the morning
# Roger's 1-10 score: the p where each score starts (score 2..10), from the training thread. Emails go out from SCORE_MIN up.
SURE_FILE = "sure_committee.json"   # one Roger with 5 traders (his clones) whose opinions he weighs; score cuts come from the same file
NIGHTLY_FILE = "nightly_roger.json"   # Roger retrained every night by the training thread (3 traders), committed to data/sure_freeze
NIGHTLY_FROM = "2026-11-09"           # approved switch: practice alerts use the nightly Roger from this day


def sure_file(day):
    """The brain file for this day: the nightly Roger from NIGHTLY_FROM (if the file is there), else the 5-trader Roger."""
    if day >= NIGHTLY_FROM and os.path.exists(os.path.join(HERE, "data", "sure_freeze", NIGHTLY_FILE)):
        return NIGHTLY_FILE
    return SURE_FILE


SCORE_CUTS = [0.2054, 0.2994, 0.4215, 0.5827, 0.6786, 0.7108, 0.7467, 0.7767, 0.8113]
SCORE_MIN = 8   # user 2026-11-18 19:16 Israel: emails from score 8/10 up (9 at the open gave 0 emails); was 7
SURE_FROM = "2026-10-27"   # user approved 'very sure Roger' from this day (top 2% confidence, data/sure_freeze)
FIXED_STOP_PCT = 0.10    # approved 2026-11-12 (practice): stop order exactly 10% below the entry
FIXED_STOP_FROM = "2026-11-12"
STATUS_AT = [time(10, 30), time(12, 0), time(13, 30), time(15, 0)]   # New York: status emails (17:30, 19:00, 20:30, 22:00 Israel in winter)
STATUS_FROM = "2026-11-13"
EARLIEST_ENTRY = time(9, 45)   # approved 2026-11-12 (practice): no buy email before 09:45 New York
EARLIEST_FROM = "2026-11-12"
MAX_BAR_AGE = timedelta(minutes=10)   # approved 2026-11-15 (practice): the last closed 5-min candle must be at most 10 min old
MIN_DOLLARS_30M = 20000.0             # ...and at least $20,000 must have traded (volume x close) in the 30 min before the email
DOLLARS_WINDOW = timedelta(minutes=30)
THIN_FROM = "2026-11-16"
MAX_STOP_PCT = 0.12      # user's rule 2026-10-27: skip a TAKE whose setup stop is more than 12% below entry


def live_price(ticker):
    """Real-time last price. Yahoo's quote is live (seconds old); TradingView's free scanner is 15 minutes
    late (update_mode delayed_streaming_900), so it is used only if it says it is real time."""
    try:
        r = requests.get(f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}", timeout=8,
                         params={"range": "1d", "interval": "1m"}, headers={"User-Agent": "Mozilla/5.0"})
        m = r.json()["chart"]["result"][0]["meta"]
        if _time.time() - float(m.get("regularMarketTime", 0)) < 120:
            return float(m["regularMarketPrice"])
        print(f"Yahoo price for {ticker} is stale")
    except Exception as e:
        print("Yahoo price failed:", e)
    try:
        r = requests.post("https://scanner.tradingview.com/america/scan", timeout=8, headers={"User-Agent": "Mozilla/5.0"},
                          json={"columns": ["close", "update_mode"], "range": [0, 1],
                                "filter": [{"left": "name", "operation": "equal", "right": ticker}]})
        d = r.json().get("data") or []
        if d and d[0]["d"][0] and "delayed" not in str(d[0]["d"][1]):
            return float(d[0]["d"][0])
    except Exception as e:
        print("TradingView price failed:", e)
    return None


def sane_price(ticker, px, bar_close):
    """A live quote far under the candle that just closed is a bad print (11-12: MSC quote 1.02 while the
    5-minute candle closed at 1.12 and no trade near 1.02). Then the candle close is the buy price."""
    if px and bar_close and px < bar_close * (1 - MAX_QUOTE_DROP):
        print(f"{ticker}: live quote {px} is {1 - px / bar_close:.0%} under the candle close {bar_close}: using the candle close")
        return float(bar_close)
    return px


def il(t):
    return t.astimezone(IL).strftime("%H:%M")


def money(x):
    return f"{x:.2f}$" if x >= 1 else f"{x:.4f}$"


# 12-11 audit + coordinator OK (display only): levels shown in emails are on the US tick grid ($1+ = 0.01, below $1 = 0.0001) so Blink
# accepts them as typed. Stop rounded UP (never looser than James's stop), take-profit rounded DOWN. Internal tracking is unchanged.
def _tick(x):
    return 0.01 if x >= 1 else 0.0001


def money_stop(x):
    q = _tick(x); return money(math.ceil(round(x / q, 6)) * q)


def money_tgt(x):
    q = _tick(x); return money(math.floor(round(x / q, 6)) * q)


def log_row(name, row):
    os.makedirs(LOG, exist_ok=True)
    path = os.path.join(LOG, name)
    new = not os.path.exists(path)
    with open(path, "a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(row))
        if new:
            w.writeheader()
        w.writerow(row)


# ---------- full-pass audit log (coordinator OK 2026-12-09, LOGGING ONLY) ----------
# Every candle pass: the whole watch list with today's gap and a hash of the bars read; every decision: hot/rank and the
# features; run start/stop. Goes to log/passes/DAY_<kind>.csv.gz (one gzip member per write, pandas reads them as one file).
# It can never stop or slow a decision: every write is wrapped, an error is swallowed and noted once in log/passes/errors.txt.
PASS_LOG_ON = True
PASS_TAG = os.environ.get("GITHUB_RUN_ID", "local")
_pass_log_err = set()

def pass_log(kind, rows):
    if not PASS_LOG_ON or not rows:
        return
    try:
        import gzip, io
        d = os.path.join(LOG, "passes")
        os.makedirs(d, exist_ok=True)
        path = os.path.join(d, f"{rows[0]['date']}_{kind}_{PASS_TAG}.csv.gz")   # one file per run: no git merge of binary files
        cols = list(rows[0])
        buf = io.StringIO()
        w = csv.DictWriter(buf, fieldnames=cols, extrasaction="ignore")
        if not os.path.exists(path):
            w.writeheader()
        w.writerows(rows)
        with gzip.open(path, "at", newline="") as f:
            f.write(buf.getvalue())
    except Exception as e:
        try:
            if kind not in _pass_log_err:
                _pass_log_err.add(kind)
                with open(os.path.join(LOG, "passes", "errors.txt"), "a") as f:
                    f.write(f"{datetime.now(ET):%Y-%m-%d %H:%M:%S} {kind}: {e!r}\n")
        except Exception:
            pass


def bars_hash(b):
    try:
        return "" if b is None else f"{int(pd.util.hash_pandas_object(b, index=True).sum()) & 0xFFFFFFFFFFFF:012x}"
    except Exception:
        return "err"


def drop_day(name, day):
    """Remove a day's row, so the afternoon run replaces the morning's row instead of adding a second one."""
    path = os.path.join(LOG, name)
    if not os.path.exists(path):
        return
    rows = open(path).read().splitlines(True)
    keep = [r for i, r in enumerate(rows) if i == 0 or not r.startswith(day + ",")]
    if len(keep) != len(rows):
        open(path, "w").writelines(keep)


def dispatch_successor():
    """Queue the afternoon run now (it starts the moment this job ends), so the handoff never waits for a late cron."""
    repo, tok = os.environ.get("GITHUB_REPOSITORY"), os.environ.get("GITHUB_TOKEN")
    if not repo or not tok:
        print("No GitHub token, the afternoon cron will start the next run.")
        return False
    try:
        r = requests.post(f"https://api.github.com/repos/{repo}/actions/workflows/alerts.yml/dispatches", timeout=20,
                          headers={"Authorization": f"Bearer {tok}", "Accept": "application/vnd.github+json"},
                          json={"ref": "main", "inputs": {"test_email": "false", "follow": "true"}})
        print("Successor run queued" if r.status_code == 204 else f"Successor dispatch failed: {r.status_code} {r.text[:200]}")
        return r.status_code == 204
    except Exception as e:
        print("Successor dispatch failed:", e)
        return False


# ---------- the session ----------

class Session:
    def __init__(self, dry=False):
        self.roger = Roger(path=os.path.join(HERE, "data", "roger_brain.json"))
        trees = os.path.join(HERE, "data", "roger_trees.json")
        self.frozen = FrozenRoger(trees) if os.path.exists(trees) else None
        self.sure_file = sure_file(datetime.now(ET).strftime("%Y-%m-%d"))
        sure = os.path.join(HERE, "data", "sure_freeze", self.sure_file)
        self.sure = datetime.now(ET).strftime("%Y-%m-%d") >= SURE_FROM and os.path.exists(sure)
        if self.sure:
            self.frozen = SureRoger(sure)
            cuts = self.frozen.m.get("score_cuts")
            if isinstance(cuts, dict) and all(str(k) in cuts for k in range(2, 11)):   # the brain's own 1-10 scale
                global SCORE_CUTS
                SCORE_CUTS = [float(cuts[str(k)]) for k in range(2, 11)]
            if SCORE_CUTS:      # send every chart that scores SCORE_MIN or more
                self.frozen.m["threshold"] = SCORE_CUTS[SCORE_MIN - 2]
        self.day_gaps = {}        # ticker -> today's open gap, for the "hot market" count and gap rank
        self.james = JamesLive()
        self.dry = dry
        self.alerted = set()      # tickers Roger already said TAKE to today (emailed, capped or shadow): never again today
        self.emailed = set()      # tickers that really got a buy email today (summary and status count only these)
        self.status_sent = set()  # status email times already sent by this run
        self.sent_today = 0       # buy emails sent today, also by an earlier run (the 3-a-day cap counts these)
        self.trades = []          # open and closed trades today
        self.day_r = 0.0
        self.stopped = False
        self.watch = watch_day(datetime.now(ET).strftime("%Y-%m-%d"))
        self.skips = 0

    def shadow_done(self, now):
        """True when today's shadow trade is already logged (also by the morning run)."""
        path = os.path.join(LOG, "decisions.csv")
        day = now.strftime("%Y-%m-%d")
        return os.path.exists(path) and any(r.get("date") == day and r.get("decision") == "SHADOW_3RD" for r in csv.DictReader(open(path)))

    @staticmethod
    def thin_why(trig, now):
        """Why the last closed candle is too old or too thin for a buy email, or '' when it is fine."""
        if now.strftime("%Y-%m-%d") < THIN_FROM:
            return ""
        reg = trig.get("reg")
        if reg is None or len(reg) == 0:
            return "no closed candle"
        age = now - (reg.index[-1] + timedelta(minutes=5))
        if age > MAX_BAR_AGE:
            return f"last candle {age.total_seconds() / 60:.0f} min old (max {MAX_BAR_AGE.total_seconds() / 60:.0f})"
        win = reg[reg.index + timedelta(minutes=5) > now - DOLLARS_WINDOW]
        dollars = float((win["Volume"] * win["Close"]).sum())
        if not np.isfinite(dollars) or dollars < MIN_DOLLARS_30M:
            return f"only ${dollars:,.0f} traded in the last 30 min (min ${MIN_DOLLARS_30M:,.0f})"
        return ""

    def consider(self, ticker, trig, now):
        if ticker in self.alerted or not trig["fresh"]:
            return
        feats = dict(trig["features"])
        for f in FEATURES:   # a feature added in training later: use Roger's average so he never crashes
            if f not in feats or not np.isfinite(feats[f]):
                feats[f] = float(self.roger.s.get("mean", {}).get(f, 0.0))
        if self.frozen is not None:
            args = (dict(trig["features"]), trig["setup"], self.day_gaps or {ticker: feats.get("gap_pct", 0.0)},
                    trig.get("reg"), trig["i"])
            ans = self.frozen.answer(*args, trig.get("pm_volume", 0.0)) if self.sure else self.frozen.answer(*args)
        else:
            ans = self.roger.answer({"features": feats})
        if not self.dry:      # full-pass audit (logging only): hot/rank exactly as the brain computes them + all features
            try:
                _g = float(trig["features"].get("gap_pct", 0.0)); _gs = list((self.day_gaps or {ticker: _g}).values())
                pass_log("decisions", [{"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M:%S"), "ticker": ticker,
                                        "setup": trig["setup"], "bar_close": trig["bar_close"].strftime("%H:%M"), "decision": ans["decision"],
                                        "p": round(float(ans["p"]), 6), "n_gaps": len(_gs), "hot": sum(1 for v in _gs if v >= 0.05),
                                        "rank": 1 + sum(1 for v in _gs if v > _g), "entry": trig["entry"], "stop": trig["stop"],
                                        "bars_hash": bars_hash(trig.get("reg")), "features": json.dumps({k: round(float(v), 6) for k, v in trig["features"].items()})}])
            except Exception:
                pass
        if not self.dry:      # every look Roger takes, so Hans can review his live calls
            log_row("decisions.csv", {"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M"), "ticker": ticker,
                                      "setup": trig["setup"], "entry": round(trig["entry"], 4), "stop": round(trig["stop"], 4),
                                      "decision": ans["decision"], "p": round(ans["p"], 4), "why": ans.get("why", ""),
                                      "gap": round(feats.get("gap_pct", 0.0), 4)})
        if ans["decision"] != "TAKE":
            self.skips += 1
            return
        # user's rule (2026-10-27): no email when the setup stop is more than 12% below the setup entry.
        # The skip does not use one of the 3 daily slots, and a later, tighter setup on the same stock can still go out.
        if trig["entry"] > 0 and 1 - trig["stop"] / trig["entry"] > MAX_STOP_PCT:
            print(f"{ticker}: Roger said TAKE but the stop is {1 - trig['stop'] / trig['entry']:.1%} below entry (max {MAX_STOP_PCT:.0%}), no email")
            if not self.dry:
                log_row("decisions.csv", {"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M"), "ticker": ticker,
                                          "setup": trig["setup"], "entry": round(trig["entry"], 4), "stop": round(trig["stop"], 4),
                                          "decision": "SKIP_WIDE_STOP", "p": round(ans["p"], 4),
                                          "why": f"stop {1 - trig['stop'] / trig['entry']:.1%} > {MAX_STOP_PCT:.0%}",
                                          "gap": round(feats.get("gap_pct", 0.0), 4)})
            self.skips += 1
            return
        # approved 2026-11-12: no entry before 09:45 New York (16:45 Israel). An early TAKE does not use a daily slot,
        # and the same stock can still go out on a later candle.
        if now.strftime("%Y-%m-%d") >= EARLIEST_FROM and now.time() < EARLIEST_ENTRY:
            print(f"{ticker}: Roger said TAKE at {now:%H:%M} ET, before {EARLIEST_ENTRY:%H:%M}: no email")
            if not self.dry:
                log_row("decisions.csv", {"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M"), "ticker": ticker,
                                          "setup": trig["setup"], "entry": round(trig["entry"], 4), "stop": round(trig["stop"], 4),
                                          "decision": "SKIP_EARLY", "p": round(ans["p"], 4),
                                          "why": f"before {EARLIEST_ENTRY:%H:%M} ET", "gap": round(feats.get("gap_pct", 0.0), 4)})
            self.skips += 1
            return
        # approved 2026-11-15 (practice): no email on a stale or thin last candle. The skip does not use a daily slot,
        # and the same stock can still go out on a later candle.
        thin = self.thin_why(trig, now)
        if thin:
            print(f"{ticker}: Roger said TAKE but {thin}: no email")
            if not self.dry:
                log_row("decisions.csv", {"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M"), "ticker": ticker,
                                          "setup": trig["setup"], "entry": round(trig["entry"], 4), "stop": round(trig["stop"], 4),
                                          "decision": "SKIP_THIN", "p": round(ans["p"], 4),
                                          "why": thin, "gap": round(feats.get("gap_pct", 0.0), 4)})
            self.skips += 1
            return
        self.alerted.add(ticker)
        cap_off = now.strftime("%Y-%m-%d") >= CAP_OFF_FROM
        if not self.watch and (self.stopped or (not cap_off and not (self.sure and SURE_NO_CAP) and max(len(self.trades), self.sent_today) >= MAX_TRADES)):
            if not self.stopped and not self.dry and SHADOW_TRADES > MAX_TRADES and not self.shadow_done(now):
                # approved 2026-11-12: the would-be 3rd trade gets no email, only a log row, so we keep measuring it
                px = sane_price(ticker, live_price(ticker), trig["last"]) or trig["entry"]
                print(f"{ticker}: would-be trade {MAX_TRADES + 1} of the day, shadow only (no email)")
                log_row("decisions.csv", {"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M"), "ticker": ticker,
                                          "setup": trig["setup"], "entry": round(px, 4), "stop": round(trig["stop"], 4),
                                          "decision": "SHADOW_3RD", "p": round(ans["p"], 4),
                                          "why": f"cap {MAX_TRADES} a day: shadow, no email", "gap": round(feats.get("gap_pct", 0.0), 4)})
            return
        plan = BLINK_PLAN if BLINK_PLAN else self.james.choose(feats)
        priced = None
        if not self.dry:      # the buy price in the email is the market price seconds before it is sent
            px = sane_price(ticker, live_price(ticker), trig["last"])
            if px:
                priced = datetime.now(IL).strftime("%H:%M:%S")
                if px > trig["entry"] * (1 + MAX_CHASE):
                    print(f"{ticker}: price {px} already ran past the setup entry {trig['entry']}, no alert")
                    return
                # follow from the newest closed candle: older candles happened before this price
                trig = {**trig, "setup_entry": trig["entry"], "entry": px, "last": px, "i": max(trig["i"], len(trig["reg"]) - 1)}
        stop, target, how = plan_levels(plan, trig["entry"], trig["stop"])
        fixed = now.strftime("%Y-%m-%d") >= FIXED_STOP_FROM
        if fixed:          # approved 2026-11-12: the stop order sits exactly 10% under the entry (James's structure stop goes to the shadow log)
            stop = trig["entry"] * (1 - FIXED_STOP_PCT)
        if trig["last"] <= stop:
            return                # the move already failed before we could tell you
        risk = trig["entry"] - stop
        shares = int(ACCOUNT * RISK_PCT / risk) if risk > 0 else 0
        shares = min(shares, int(ACCOUNT / trig["entry"]))      # never more than the account can buy
        if plan in BLINK_PLANS:                                 # James's Blink plan: half the account per trade
            shares = int(ACCOUNT * TRADE_SHARE / trig["entry"]) if risk > 0 else 0
        n = max(len(self.trades), self.sent_today) + 1
        extra = cap_off and not self.watch and n > MAX_TRADES     # would have been cut by the old 2-a-day cap
        valid = now + FRESH
        far = trig["last"] > trig["entry"] + 0.5 * risk
        subject = f"🟢 קנייה {ticker} ב-{money(trig['entry'])} | טייק פרופיט {money_tgt(target) if target else 'נגרר'} | סטופ {money_stop(stop)}"
        if score10(ans["p"]):
            subject += f" | ציון {score10(ans['p'])}/10"
        if extra:
            subject += " | הוראה נוספת"
        cost = shares * trig["entry"]
        tp_pct = f" (+{(target / trig['entry'] - 1):.0%})" if target else ""
        summary = [
            f"🟢 הוראת קנייה (תרגול): {ticker}" + (f"   ·   ציון רוג׳ר: {score10(ans['p'])}/10" if score10(ans["p"]) else ""),
            "━━━━━━━━━━━━━━━━",
            f"קנייה:        {money(trig['entry'])}" + (f"  (מחיר השוק ב-{priced})" if priced else ""),
            f"כמות:         {shares} מניות  ·  סכום {cost:.2f}$" if shares else
            "כמות:         0 (הסיכון למניה גדול מ-1% מהחשבון, לא נכנסים)",
            f"טייק פרופיט:  {money_tgt(target)}{tp_pct}" if target else f"טייק פרופיט:  בלי יעד קבוע ({how})",
            f"סטופ לוס:     {money_stop(stop)}",
            (lambda st, part: f"שלב 2:        טייק פרופיט אחד: כשהמחיר מגיע ל-{money_tgt(trig['entry'] * (1 + st))} (+{st:.0%}) תקבל מייל: לבטל את הסטופ ולמכור הכול. אחרת למכור לפני הסגירה" if part >= 1 else f"שלב 2:        ב-{money(trig['entry'] * (1 + st))} (+{st:.0%}) למכור {PART_HE[part]} ולהזיז את הסטופ ל-{money(trig['entry'])}. את השאר למכור ב-{money(trig['entry'] * 1.15)} (+15%)")(*BLINK_PLANS[plan]) if plan in BLINK_PLANS else "",
            f"סיכון: {shares * risk:.2f}$  ·  רווח ביעד: {shares * (target - trig['entry']):.2f}$" if shares and target else "",
            f"בתוקף עד {il(valid)} שעון ישראל",
            "━━━━━━━━━━━━━━━━",
            why_he(trig, ans["p"], stop, ans, fixed),
            "━━━━━━━━━━━━━━━━",
            f"מה קורה עכשיו בצוות, בזמן אמת: {HQ_URL}",
            "",
            "פרטים:",
        ]
        body = "\n".join([l for l in summary if l != ""][:-1] + ["", "פרטים:"] + [
            f"רוג׳ר: להיכנס ל-{ticker} (ביטחון {ans['p']:.0%}" + (f", ציון {score10(ans['p'])}/10)" if score10(ans['p']) else ")"),
            f"מערך: {NAMES_HE.get(trig['setup'], trig['setup'])}",
            f"כניסה: {money(trig['entry'])}   מחיר אחרון: {money(trig['last'])}",
            f"סטופ (ג׳יימס): {money_stop(stop)}",
            f"יעד: {money_tgt(target) if target else 'אין'} ({how})",
            (f"כמות: חצי מהחשבון ({ACCOUNT * TRADE_SHARE:.0f}$): {shares} מניות" if plan in BLINK_PLANS else f"כמות לפי 1% סיכון מ-{ACCOUNT:.0f}$: {shares} מניות") if shares else
            f"הסיכון למניה ({money(risk)}) גדול מ-1% מהחשבון, אז לפי הכלל לא נכנסים בכסף אמיתי.",
            f"המחיר כבר ירד מתחת לכניסה. אפשר לשים פקודת קנייה בפריצה של {money(trig['entry'])}." if trig["last"] < trig["entry"] else "",
            "אחר הצהריים, מחוץ לטווח האימון: הציון כאן פחות מדויק." if now.time() > time(11, 30) else "",
            f"בתוקף עד {il(valid)} שעון ישראל. אם ראית את המייל אחרי זה, לוותר.",
            "המחיר כבר רחוק מהכניסה. עדיף לוותר." if far else "",
            f"עסקה {n} היום (יום צפייה: בלי הגבלה)." if self.watch else (f"עסקה {n} היום. הוראה נוספת: מעבר ל-{MAX_TRADES} של התרגול, נשלחת כדי שלא תפספס." if extra else f"עסקה {n} היום." if cap_off else f"עסקה {n} היום (רוג׳ר בטוח מאוד: בלי הגבלה של 3)." if self.sure and SURE_NO_CAP else f"עסקה {n} מתוך {MAX_TRADES} היום."),
            "",
            "תרגול בלבד. חומר לימודי, לא ייעוץ השקעות.",
        ])
        body = "\n".join(l for l in body.split("\n\n\n"))
        decided = datetime.now(ET)
        body += f"\n\nרוג׳ר החליט ב-{decided.astimezone(IL).strftime('%H:%M:%S')}, המייל יצא ב-{{sent}}."
        sent_at = send(subject, body, self.dry)
        lag = (sent_at - decided).total_seconds() if sent_at else None
        t = {"ticker": ticker, "setup": trig["setup"], "entry": trig["entry"], "stop": stop,
             "target": target, "i": trig["i"], "open": True, "r": None, "p": ans["p"], "plan": plan,
             "shares": shares, "k": trig["i"], "half": False, "bank": 0.0, "risk": risk}
        self.trades.append(t)
        self.emailed.add(ticker)
        self.sent_today += 1
        if extra and not self.dry:      # the old cap would have cut this one: keep it countable
            log_row("decisions.csv", {"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M"), "ticker": ticker,
                                      "setup": trig["setup"], "entry": round(trig["entry"], 4), "stop": round(stop, 4),
                                      "decision": "OVER_CAP", "p": round(ans["p"], 4),
                                      "why": f"buy email {n} of the day (old cap {MAX_TRADES})", "gap": round(feats.get("gap_pct", 0.0), 4)})
        if not self.dry:
            log_row("alerts.csv", {"date": now.strftime("%Y-%m-%d"), "time_il": il(now), "ticker": ticker,
                                   "setup": trig["setup"], "p": ans["p"], "plan": plan,
                                   "entry": round(trig["entry"], 4), "stop": round(stop, 4),
                                   "target": round(target, 4) if target else "",
                                   "candle_to_send_sec": round((sent_at - trig["bar_close"]).total_seconds()) if sent_at else "",
                                   "decide_to_send_sec": round(lag, 1) if lag is not None else ""})
            # approved 2026-11-12: the other two stops for each trade, for forward comparison (no orders, no emails)
            log_row("shadow_stops.csv", {"date": now.strftime("%Y-%m-%d"), "time_et": now.strftime("%H:%M"), "ticker": ticker,
                                         "setup": trig["setup"], "entry": round(trig["entry"], 4), "stop_live": round(stop, 4),
                                         "stop_structure": round(trig["stop"], 4), "stop_12pct": round(trig["entry"] * 0.88, 4),
                                         "target": round(target, 4) if target else ""})

    def follow(self, ticker, reg, now):
        """Email when an open trade hits its stop or target."""
        for t in self.trades:
            if t["ticker"] != ticker or not t["open"]:
                continue
            if t["plan"] in BLINK_PLANS:
                self.follow_blink(t, reg, now)
                continue
            risk = t["entry"] - t["stop"]
            for k in range(t["i"], len(reg)):
                b = reg.iloc[k]
                if b["Low"] <= t["stop"]:
                    t.update(open=False, r=-1.0, how="stop")
                elif t["target"] and b["High"] >= t["target"] and (k > t["i"] or b["Close"] >= t["target"]):
                    t.update(open=False, r=round((t["target"] - t["entry"]) / risk, 2), how="target")
                if not t["open"]:
                    break
            if not t["open"]:
                self.day_r += t["r"]
                word = "הסטופ נגע" if t["how"] == "stop" else "היעד נגע"
                t["pct"] = t["r"] * risk / t["entry"]
                lines = [f"{word} ב-{ticker}: {t['pct']:+.1%} מהסכום", "את הניקוד הרשמי (R) מפרסם צוות האימון באתר."]
                if self.day_r <= DAY_STOP_R and not self.stopped:
                    self.stopped = True
                    lines.append("הגענו ל-2R- היום. עוצרים ליום, לא יהיו עוד הוראות.")
                send(f"{word}: {ticker} {t['pct']:+.1%} (תרגול)", "\n".join(lines), self.dry)

    def status(self, now, n_watch):
        """Short status email during the day (user 2026-11-12: he can't always follow, so send more)."""
        rows = []
        for t in self.trades:
            if t["open"]:
                px = live_price(t["ticker"])
                ch = f"{px / t['entry'] - 1:+.1%}" if px else "?"
                rows.append(f"• {t['ticker']}: פתוחה. קנייה {money(t['entry'])}, עכשיו {money(px) if px else '?'} ({ch}). סטופ {money(t['stop'])}, יעד {money(t['target']) if t.get('target') else '-'}")
            else:
                rows.append(f"• {t['ticker']}: נסגרה ({ {'target': 'ביעד', 'stop': 'בסטופ', 'close': 'לפני הסגירה', 'breakeven': 'במחיר הכניסה'}.get(t.get('how'), t.get('how') or '') }), בערך {t.get('pct', 0):+.1%}")
        earlier = sorted(self.emailed - {t["ticker"] for t in self.trades})
        n = max(len(self.trades), self.sent_today)
        head = ((f"עד עכשיו היום {n} הוראות קנייה." if now.strftime("%Y-%m-%d") >= CAP_OFF_FROM else f"עד עכשיו היום {n} הוראות קנייה מתוך {MAX_TRADES}.") if n else "עד עכשיו היום אין הוראות קנייה: רוג׳ר עוד לא מצא גרף מספיק טוב.")
        open_n = sum(1 for t in self.trades if t["open"])
        subj = f"📋 עדכון {il(now)}: {n} הוראות היום" + (f", {open_n} פתוחות" if open_n else "") + " (תרגול)"
        body = "\n".join([f"📋 עדכון מצב, {il(now)} שעון ישראל", "━━━━━━━━━━━━━━━━", head] + rows +
                          ([f"נסגרו בריצה הקודמת (פרטים במיילים): {', '.join(earlier)}"] if earlier else []) +
                          ["━━━━━━━━━━━━━━━━", f"רוג׳ר עוקב אחרי {n_watch} מניות ומחפש כניסות עד {il(now.replace(hour=WATCH_LAST_ENTRY.hour, minute=WATCH_LAST_ENTRY.minute - 10))}.",
                           f"מה קורה עכשיו בצוות: {HQ_URL}", "", "תרגול בלבד. חומר לימודי, לא ייעוץ השקעות."])
        send(subj, body, self.dry)

    def close_trade(self, t, r, how, subject, lines):
        t.update(open=False, r=round(r, 2), how=how)
        t["pct"] = r * t.get("risk", t["entry"] - t["stop"]) / t["entry"]   # result on the money in the trade
        self.day_r += t["r"]
        lines.append("את הניקוד הרשמי (R) מפרסם צוות האימון באתר.")
        if self.day_r <= DAY_STOP_R and not self.stopped:
            self.stopped = True
            lines.append("הגענו ל-2R- היום. עוצרים ליום, לא יהיו עוד הוראות.")
        send(subject, "\n".join(lines + ["", "תרגול בלבד. חומר לימודי, לא ייעוץ השקעות."]), self.dry)

    def confirm(self, tk, k, level, down):
        """Second look before a stop or target email: a fresh download of the same candle, or the live price,
        must agree. A Yahoo candle that gets revised a minute later can no longer fake a stop or target."""
        if self.dry:
            return True
        px = live_price(tk)
        if px is not None and (px <= level if down else px >= level):
            return True
        bars = today_bars(tk)
        if bars is None or k is None:
            return False
        reg = regular(bars, datetime.now(ET))
        if k >= len(reg):
            return False
        b = reg.iloc[k]
        return bool(b["Low"] <= level) if down else bool(b["High"] >= level)

    def blink_step(self, t, lo, hi, k):
        """One price range (a closed candle, or the live price) against James's Blink plan. True when the trade closed."""
        e, tk = t["entry"], t["ticker"]
        risk = t.setdefault("risk", e - t["stop"])        # the first risk: the stop moves to entry later
        st, part = BLINK_PLANS.get(t["plan"], BLINK_PLANS["half_p5_be_p15"])
        ph = PART_HE[part]
        half = max(1, round(t.get("shares", 0) * part)) if t.get("shares") else 0     # the shares sold at the first step
        rest = max(0, t.get("shares", 0) - half)
        if part >= 1:                                     # one take-profit for everything, no partial sells
            if lo <= t["stop"] and self.confirm(tk, k, t["stop"], True):
                self.close_trade(t, -1.0, "stop", f"🔴 הסטופ נגע ב-{tk}: {(t['stop'] - e) / e:+.1%} (תרגול)",
                                 [f"הסטופ ב-{money(t['stop'])} נגע. העסקה נסגרה בהפסד של {(e - t['stop']) / e:.1%} מהסכום.", "אין מה לעשות, הפקודה בבלינק כבר ביצעה את זה."])
                return True
            if hi >= e * (1 + st) and self.confirm(tk, k, e * (1 + st), False):
                self.close_trade(t, st * e / risk, "target", f"🎯 {tk} הגיעה ל-+{st:.0%} ({money(e * (1 + st))}): הטייק פרופיט (תרגול)", [
                    f"🎯 {tk} הגיעה ל-{money(e * (1 + st))} (+{st:.0%}), הטייק פרופיט.",
                    "עכשיו בבלינק: 1. לבטל את פקודת הסטופ. 2. למכור את כל המניות במחיר השוק.",
                    f"העסקה הרוויחה בערך +{st:.0%} מהסכום."])
                return True
            return False
        if not t["half"]:
            if lo <= t["stop"] and self.confirm(tk, k, t["stop"], True):
                self.close_trade(t, -1.0, "stop", f"🔴 הסטופ נגע ב-{tk}: {(t['stop'] - e) / e:+.1%} (תרגול)",
                                 [f"הסטופ ב-{money(t['stop'])} נגע. העסקה נסגרה בהפסד של {(e - t['stop']) / e:.1%} מהסכום.", "אין מה לעשות, הפקודה בבלינק כבר ביצעה את זה."])
                return True
            if hi >= e * (1 + st) and self.confirm(tk, k, e * (1 + st), False):
                t.update(half=True, bank=part * st * e / risk, stop=e)
                send(f"🟡 {tk} הגיעה ל-+{st:.0%} ({money(e * (1 + st))}): למכור {ph} ולהזיז סטופ (תרגול)", "\n".join([
                    f"🟡 {tk} הגיעה ל-{money(e * (1 + st))} (+{st:.0%}). עכשיו בבלינק, לפי הסדר:",
                    "━━━━━━━━━━━━━━━━",
                    "1. לבטל את פקודת הסטופ הפתוחה.",
                    f"2. למכור {ph}: {half} מניות, במחיר השוק." if half else f"2. למכור {ph} מהמניות, במחיר השוק.",
                    f"3. לשים סטופ לוס חדש על השאר ({rest} מניות) ב-{money(e)}, מחיר הכניסה." if half else f"3. לשים סטופ לוס חדש על השאר ב-{money(e)}, מחיר הכניסה.",
                    "━━━━━━━━━━━━━━━━",
                    f"מעכשיו העסקה לא יכולה להפסיד. את השאר נמכור ב-{money(e * 1.15)} (+15%) או לפני הסגירה, ותקבל על זה מייל.",
                    f"מה קורה עכשיו בצוות: {HQ_URL}", "", "תרגול בלבד. חומר לימודי, לא ייעוץ השקעות."]), self.dry)
            return False
        if lo <= t["stop"] and self.confirm(tk, k, t["stop"], True):
            self.close_trade(t, t["bank"], "breakeven", f"⚪ {tk} חזרה לכניסה: הסטופ נגע (תרגול)",
                             [f"השאר נמכר בסטופ ב-{money(e)}, מחיר הכניסה.", f"בסך הכול העסקה הרוויחה בערך +{part * st:.1%} מהסכום, מה{ph} שנמכר ב-+{st:.0%}."])
            return True
        if hi >= e * 1.15 and self.confirm(tk, k, e * 1.15, False):
            self.close_trade(t, t["bank"] + (1 - part) * 0.15 * e / risk, "target", f"🎯 {tk} הגיעה ל-+15% ({money(e * 1.15)}): למכור את השאר (תרגול)", [
                f"🎯 {tk} הגיעה ל-{money(e * 1.15)} (+15%). עכשיו בבלינק:",
                "1. לבטל את הסטופ במחיר הכניסה.",
                f"2. למכור את השאר ({rest} מניות) במחיר השוק." if half else "2. למכור את כל מה שנשאר, במחיר השוק.",
                f"העסקה הרוויחה בערך +{part * st + (1 - part) * 0.15:.1%} מהסכום ({ph} ב-+{st:.0%}, השאר ב-+15%)."])
            return True
        return False

    def follow_blink(self, t, reg, now, px=None):
        """James's Blink plan, step by step. Each step is one email telling you the one order to change.
        reg: closed 5-minute candles (None between candles); px: the live price, checked every minute."""
        if reg is not None:
            for k in range(t["k"], len(reg)):
                b = reg.iloc[k]
                first = k == t["i"]                    # the entry bar: only its close counts, we bought during it
                lo, hi = (b["Close"], b["Close"]) if first else (b["Low"], b["High"])
                if self.blink_step(t, lo, hi, k):
                    t["k"] = k + 1
                    return
            t["k"] = len(reg)
        if px is not None and t["open"] and self.blink_step(t, px, px, None):
            return
        if now.time() >= CLOSE_WARN and t["open"] and not t.get("warned"):
            e, risk = t["entry"], t["risk"]
            t["warned"] = True
            last = px if px is not None else (float(reg["Close"].iloc[-1]) if reg is not None and len(reg) else e)
            part = BLINK_PLANS.get(t["plan"], BLINK_PLANS["half_p5_be_p15"])[1]
            r = (t["bank"] + (1 - part) * (last - e) / risk) if t["half"] else (last - e) / risk
            self.close_trade(t, r, "close", f"⏰ {t['ticker']}: למכור את מה שנשאר לפני הסגירה (תרגול)", [
                f"⏰ השוק נסגר בעוד כרבע שעה. {t['ticker']} עכשיו ב-{money(last)}. בבלינק:",
                "1. לבטל את פקודת הסטופ הפתוחה.",
                "2. למכור את כל מה שנשאר במחיר השוק.",
                f"לפי המחיר עכשיו העסקה בערך {r * risk / e:+.1%} מהסכום."])

    def summary(self, now, n_watch, email=True):
        n_all = len(self.emailed | {t["ticker"] for t in self.trades})   # include orders closed by an earlier run today
        lines = [f"סיכום היום ({now.strftime('%d/%m')}): {n_all} הוראות. את הניקוד הרשמי (R) מפרסם צוות האימון באתר."]
        earlier = sorted(self.emailed - {t["ticker"] for t in self.trades})
        if earlier:
            lines.append(f"נסגרו מוקדם יותר היום (פרטים במיילים): {', '.join(earlier)}")
        for t in self.trades:
            state = "עדיין פתוחה" if t["open"] else f"{t.get('pct', t['r'] * (t['entry'] - t['stop']) / t['entry']):+.1%} מהסכום"
            lines.append(f"- {t['ticker']} ({NAMES_HE.get(t['setup'], t['setup'])}): {state}")
        lines.append(f"רוג׳ר עקב אחרי {n_watch} מניות וויתר על {self.skips} הזדמנויות.")
        lines += ["", "תרגול בלבד. חומר לימודי, לא ייעוץ השקעות."]
        if email:
            send(f"סיכום יום של רוג׳ר: {n_all} הוראות (תרגול)", "\n".join(lines), self.dry)
        else:
            print("\n".join(lines))
        if not self.dry:
            drop_day("runs.csv", now.strftime("%Y-%m-%d"))
            log_row("runs.csv", {"date": now.strftime("%Y-%m-%d"), "watched": n_watch,
                                 "alerts": n_all, "skips": self.skips, "day_r": round(self.day_r, 2)})


def sleep_until(t):
    while True:
        left = (t - datetime.now(ET)).total_seconds()
        if left <= 0:
            return
        _time.sleep(min(left, 60))


def run_live(late=False, carry=None):
    """late=True: the afternoon part of a watch-only day (picks up where the morning job stopped)."""
    now = datetime.now(ET)
    today = now.strftime("%Y-%m-%d")
    watch = watch_day(today)
    allday = today >= ALL_DAY_FROM
    last_check = WATCH_LAST_ENTRY if (watch or allday) else LAST_CHECK
    if watch or allday:   # watch-only test day: the setups keep looking for entries until WATCH_LAST_ENTRY, not only the morning
        import setups
        setups.LAST_ENTRY = time(WATCH_LAST_ENTRY.hour, WATCH_LAST_ENTRY.minute - 10)
    if now.weekday() >= 5 or now.time() > last_check:
        print("Outside the session, nothing to do.")
        return
    if not late and os.path.exists(os.path.join(LOG, "runs.csv")) and today in open(os.path.join(LOG, "runs.csv")).read():
        print("Already ran today.")
        return
    sleep_until(now.replace(hour=START_SCAN.hour, minute=START_SCAN.minute, second=0, microsecond=0))
    pre = hunter.hunt(pre=True) or [{"name": t} for t in premarket_candidates()]
    sleep_until(datetime.now(ET).replace(hour=9, minute=31, second=30, microsecond=0))
    found = hunter.hunt(min_gap_pct=MIN_GAP * 100, limit=300)          # TradingView: today's gappers, ranked
    tickers = list(dict.fromkeys([x["name"] for x in found] + [x["name"] for x in pre] + yahoo_gainers()))[:MAX_CANDIDATES]
    hot = {x["name"]: x for x in found + pre}
    sleep_until(datetime.now(ET).replace(hour=9, minute=35, second=8, microsecond=0))
    spy = today_bars("SPY")
    if spy is None or not any(spy.index.strftime("%Y-%m-%d") == today):
        print("Market looks closed today (holiday?).")
        return
    with ThreadPoolExecutor(16) as ex:       # hundreds of stocks: fetch their daily history in parallel
        metas = {t: m for t, m in zip(tickers, ex.map(lambda x: daily_meta(x, today), tickers)) if m}
    print(f"Watching {len(metas)} stocks: {', '.join(metas)}")
    s = Session()        # before the start email: it says how many traders this Roger has
    if late and not start_sent_today(today):   # 12-10: a late run (cron mix-up) still sends the day's start email if none went out
        late_start = True
    else:
        late_start = False
    (print if (late and not late_start) else send)((f"רוג׳ר ממשיך לצפות עד הסגירה: {len(metas)} מניות" if (late and not late_start) else f"רוג׳ר התחיל: עוקב אחרי {len(metas)} מניות היום"),
         ("יום צפייה בלבד, לא קונים. " if watch else "")
         + ("רוג׳ר בטוח מאוד: נכנס רק כשהוא בטוח מאוד. יש ימים עם הוראה אחת, ויש ימים בלי אף הוראה.\n"
           + (("רוג׳ר מחליט לבד, לפי כל עובדות הגרף יחד.\n" if getattr(s.frozen, "linear", None) else (lambda k: f"רוג׳ר שומע את דעתם של {k} הסוחרים שלו (סוחר 1 עד סוחר {k}, שכפולים שלו), ומחליט לבד.\n")(len(s.frozen.m.get("members") or []) or 5)) if s.sure else "") if datetime.now(ET).strftime("%Y-%m-%d") >= SURE_FROM else "")
         + f"רוג׳ר, הנס וג׳יימס ערים ומחוברים לשוק. הוראות קנייה יגיעו עד {il(datetime.now(ET).replace(hour=last_check.hour, minute=last_check.minute))} שעון ישראל, אם יהיו.\n"
         f"המניות: {', '.join(metas) or 'אין היום מניות בגאפ של 20% ומעלה'}\n\n"
         + ("הכי חמות לפי הנס (TradingView):\n" + "\n".join(hunter.line(hot[t]) for t in list(metas)[:8] if t in hot) + "\n\n" if hot else "")
         + f"מה קורה עכשיו בצוות: {HQ_URL}\n\n"
         "תרגול בלבד. חומר לימודי, לא ייעוץ השקעות.")
    pass_log("runs", [{"date": today, "time_et": datetime.now(ET).strftime("%H:%M:%S"), "event": "start", "late": int(bool(late)),
                       "n_watch": len(metas), "run_id": os.environ.get("GITHUB_RUN_ID", ""), "sha": os.environ.get("GITHUB_SHA", "")[:10],
                       "watch": " ".join(metas)}])
    if carry:            # the morning's orders that are still open, and the stocks already alerted
        s.trades, s.day_r = carry["trades"], carry.get("day_r", 0.0)
        s.alerted |= {t["ticker"] for t in s.trades} | set(carry.get("alerted", []))
        s.emailed |= {t["ticker"] for t in s.trades} | set(carry.get("alerted", []))   # carry["alerted"] comes from the buy emails
        s.sent_today = len(set(carry.get("alerted", [])) | {t["ticker"] for t in s.trades})   # closed morning orders count too
    stop_at = WATCH_END if late else FOLLOW_UNTIL
    end = datetime.now(ET).replace(hour=stop_at.hour, minute=stop_at.minute, second=0, microsecond=0)
    last_entry = datetime.now(ET).replace(hour=last_check.hour, minute=last_check.minute)
    for tr in s.trades:          # open trades carried from the morning are followed even if Hans dropped the stock
        if tr["open"] and tr["ticker"] not in metas and (m := daily_meta(tr["ticker"], today)):
            metas[tr["ticker"]] = m
    first, queued = True, False
    catchup = bool(late)       # a run that picks up mid-day first re-checks the candles that closed while no run was watching
    while True:
        now = datetime.now(ET)
        if allday and not late and not queued and not EARLY_CLOSE and now.time() >= HANDOFF_DISPATCH:
            queued = True
            dispatch_successor()
        if not queued and (_time.time() - JOB_T0) / 60 >= JOB_HANDOFF_MIN and now < end - timedelta(minutes=5):
            queued = True   # 12-10: a run that started late (e.g. 12:38Z) would hit the 358-min limit mid-session; queue the next run now
            print("Job age", round((_time.time() - JOB_T0) / 60), "min: queueing successor")
            dispatch_successor()
        # every 5-minute candle close: Hans re-scans, Roger reads every chart (he decides on closed 5-minute candles)
        if first or now.minute % 5 == 0:
            first = False
            if now <= last_entry and len(metas) < MAX_CANDIDATES:
                try:
                    names = [x["name"] for x in hunter.hunt(min_gap_pct=MIN_GAP * 100, limit=300)] + yahoo_gainers()
                except Exception as e:
                    print("re-hunt failed:", e)
                    names = []
                new = [n for n in dict.fromkeys(names) if n not in metas][:max(0, MAX_CANDIDATES - len(metas))]
                with ThreadPoolExecutor(16) as ex:    # same sources as Hans's live notes: TradingView gappers + Yahoo gainers
                    for name, m in zip(new, ex.map(lambda x: daily_meta(x, today), new)):
                        if m:
                            metas[name] = m
                            print("Hans added", name)
            t_fetch = _time.time()
            _read_at = {}    # audit log only: when each chart was read (the bars themselves are not touched)
            def _tb(x):
                b = today_bars(x)
                _read_at[x] = _time.time()
                return b
            with ThreadPoolExecutor(32) as ex:
                fetched = dict(zip(metas, ex.map(_tb, metas)))
            print(f"{now:%H:%M:%S} candle pass: {len(metas)} stocks fetched in {_time.time() - t_fetch:.1f}s")
            for t, meta in metas.items():      # today's gaps of every watched stock: Roger's "hot market" and gap rank
                b = fetched[t]
                r0 = b[(b.index.time >= time(9, 30)) & (b.index.time < time(16, 0))] if b is not None else None
                if r0 is not None and len(r0) and meta["prev_close"] > 0:
                    if not split_guard(meta, float(r0["Open"].iloc[0])):
                        continue
                    s.day_gaps[t] = float(r0["Open"].iloc[0]) / meta["prev_close"] - 1
            try:      # full-pass audit (logging only): the whole watch list as Roger saw it on this pass
                _pt = now.strftime("%H:%M:%S")
                _rows = []
                for _t, _m in metas.items():
                    _b = fetched.get(_t)
                    _rows.append({"date": today, "pass_et": _pt, "ticker": _t, "prev_close": _m.get("prev_close"),
                                  "avg_vol20": _m.get("avg_vol20"), "split_ok": _m.get("split_ok", ""),
                                  "gap": round(s.day_gaps[_t], 6) if _t in s.day_gaps else "", "n_bars": 0 if _b is None else len(_b),
                                  "last_bar": "" if _b is None or not len(_b) else _b.index[-1].strftime("%H:%M"),
                                  "last_close": "" if _b is None or not len(_b) else float(_b["Close"].iloc[-1]), "bars_hash": bars_hash(_b),
                                  "read_utc": f"{_read_at[_t]:.2f}" if _t in _read_at else "",
                                  "last_bar_ohlcv": "" if _b is None or not len(_b) else " ".join(f"{float(v):.6g}" for v in _b[["Open", "High", "Low", "Close", "Volume"]].iloc[-1]),
                                  "prev_bar_ohlcv": "" if _b is None or len(_b) < 2 else " ".join(f"{float(v):.6g}" for v in _b[["Open", "High", "Low", "Close", "Volume"]].iloc[-2])})
                pass_log("watch", _rows)
            except Exception:
                pass
            # same-candle ties for the 3-a-day slots go to the biggest gap first, as the training thread scores it
            for t, meta in sorted(metas.items(), key=lambda kv: -s.day_gaps.get(kv[0], 0.0)):
                bars = fetched[t]
                if bars is None:
                    continue
                if catchup and now <= last_entry:
                    c0 = now.replace(minute=now.minute - now.minute % 5, second=0, microsecond=0)
                    for k in range(CATCHUP_CANDLES, 0, -1):     # oldest first; consider() checks the live price before any email
                        for trig in check(bars, meta, c0 - timedelta(minutes=5 * k) + timedelta(seconds=30))[0]:
                            if now - trig["bar_close"] <= FRESH:   # same freshness a live run would apply right now
                                s.consider(t, trig, now)
                trigs, reg = check(bars, meta, datetime.now(ET))
                if now <= last_entry:
                    for trig in trigs:
                        s.consider(t, trig, now)
                s.follow(t, reg, now)
            catchup = False
        else:
            # between candles: open trades are checked against the live price every minute
            for tr in s.trades:
                if tr["open"] and tr["plan"] in BLINK_PLANS and (px := live_price(tr["ticker"])) is not None:
                    s.follow_blink(tr, None, now, px)
        if today >= STATUS_FROM:      # a few status emails a day, so nothing is missed (user 2026-11-12)
            for st_t in STATUS_AT:
                at = now.replace(hour=st_t.hour, minute=st_t.minute, second=0, microsecond=0)
                if st_t not in s.status_sent and at <= now < at + timedelta(minutes=5):
                    s.status_sent.add(st_t)
                    s.status(now, len(metas))
        if now >= end or (now > last_entry and not any(x["open"] for x in s.trades)):
            break
        nxt = now + timedelta(minutes=1)
        sleep_until(nxt.replace(second=3, microsecond=0))
    pass_log("runs", [{"date": today, "time_et": datetime.now(ET).strftime("%H:%M:%S"), "event": "stop", "late": int(bool(late)),
                       "n_watch": len(metas), "run_id": os.environ.get("GITHUB_RUN_ID", ""), "sha": os.environ.get("GITHUB_SHA", "")[:10],
                       "watch": " ".join(metas)}])
    s.summary(datetime.now(ET), len(metas), email=late or not allday or EARLY_CLOSE)
    if late:
        os.makedirs(LOG, exist_ok=True)
        json.dump({"date": today, "day_r": s.day_r, "stopped": s.stopped, "trades": s.trades, "done": True},
                  open(OPEN_FILE, "w"), default=float, ensure_ascii=False, indent=1)
    else:
        save_open(s, today)


# ---------- the afternoon run: GitHub stops a job after 6 hours, so a second run follows the Blink plan to the close ----------

OPEN_FILE = os.path.join(LOG, "open_trades.json")


def save_open(s, today):
    still = [t for t in s.trades if t["open"] and t["plan"] in BLINK_PLANS]
    if not still or s.dry:
        return
    os.makedirs(LOG, exist_ok=True)
    json.dump({"date": today, "day_r": s.day_r, "stopped": s.stopped, "trades": still, "done": False},
              open(OPEN_FILE, "w"), default=float, ensure_ascii=False, indent=1)
    print(f"{len(still)} trades still open, the afternoon run will follow them.")


def regular(bars, now):
    bars = bars[bars.index + timedelta(minutes=5) <= now]
    return bars[(bars.index.time >= time(9, 30)) & (bars.index.time < time(16, 0))]


def trades_from_emails(today):
    """Backup when the morning log was not saved: rebuild today's orders from the buy emails (GitHub issues),
    then replay each one quietly up to the morning run's end, so no step email is sent twice."""
    repo = os.environ.get("GITHUB_REPOSITORY")
    if not repo:
        return []
    r = requests.get(f"https://api.github.com/repos/{repo}/issues", timeout=20,
                     params={"state": "all", "since": f"{today}T00:00:00Z", "per_page": 50},
                     headers={"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Accept": "application/vnd.github+json"})
    trades, quiet = [], Session(dry=True)
    end = datetime.now(ET).replace(hour=FOLLOW_UNTIL.hour, minute=FOLLOW_UNTIL.minute, second=0)
    for it in reversed(r.json() if r.ok else []):
        m = re.match(r"🟢 קנייה ([A-Z.]+) ב-([\d.]+)\$ \| טייק פרופיט [^|]+\| סטופ ([\d.]+)\$", it.get("title", ""))
        if not m:
            continue
        sh = re.search(r"כמות:\s+(\d+)", it.get("body") or "")
        tk, e, st = m.group(1), float(m.group(2)), float(m.group(3))
        bars = today_bars(tk)
        if bars is None or e <= st:
            continue
        sent = pd.Timestamp(it["created_at"]).tz_convert(ET)
        reg = regular(bars, end)
        before = [k for k in range(len(reg)) if reg.index[k] + timedelta(minutes=5) <= sent]
        body_ = it.get("body") or ""
        pl = ("tp20" if "(+20%)" in body_ else "tp15") if "טייק פרופיט אחד" in body_ else "third_p5_be_p15" if "שליש" in body_ else "half_p5_be_p15"
        t = {"ticker": tk, "entry": e, "stop": st, "target": e * (1 + BLINK_PLANS[pl][0]), "i": before[-1] if before else 0, "open": True,
             "r": None, "plan": pl, "setup": "?", "p": None, "shares": int(sh.group(1)) if sh else 0, "half": False, "bank": 0.0, "risk": e - st}
        t["k"] = t["i"]
        quiet.follow_blink(t, reg, end)
        if t["open"]:
            trades.append(t)
    return trades


def alerted_today(today):
    """Tickers already emailed today (from the buy emails), so the afternoon never repeats one."""
    repo = os.environ.get("GITHUB_REPOSITORY")
    if not repo:
        return []
    try:
        r = requests.get(f"https://api.github.com/repos/{repo}/issues", timeout=20,
                         params={"state": "all", "since": f"{today}T00:00:00Z", "per_page": 100},
                         headers={"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Accept": "application/vnd.github+json"})
        return [m.group(1) for it in r.json() if (m := re.match(r"🟢 קנייה ([A-Z.]+) ", it.get("title", "")))]
    except Exception:
        return []


def start_sent_today(today):
    """12-10: True if today's 'רוג׳ר התחיל' start email exists (GitHub issues). On any doubt True, so a late run never sends a duplicate."""
    repo = os.environ.get("GITHUB_REPOSITORY")
    if not repo:
        return True
    try:
        r = requests.get(f"https://api.github.com/repos/{repo}/issues", timeout=20,
                         params={"state": "all", "since": f"{today}T00:00:00Z", "per_page": 100},
                         headers={"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Accept": "application/vnd.github+json"})
        if r.status_code != 200:
            return True
        return any(it.get("title", "").startswith("רוג׳ר התחיל") and it.get("created_at", "")[:10] == datetime.now(timezone.utc).strftime("%Y-%m-%d") for it in r.json())
    except Exception:
        return True


def run_follow():
    today = datetime.now(ET).strftime("%Y-%m-%d")
    d = json.load(open(OPEN_FILE)) if os.path.exists(OPEN_FILE) else {}
    if d.get("date") != today:
        print("No saved open trades from today, rebuilding from today's buy emails.")
        d = {"date": today, "day_r": 0.0, "stopped": False, "trades": trades_from_emails(today), "done": False}
    # a restart during the morning (or any time on a watch day) picks the live session back up, without a second start email
    if (watch_day(today) or datetime.now(ET).time() < (WATCH_LAST_ENTRY if today >= ALL_DAY_FROM else LAST_CHECK)) and not d.get("done"):
        return run_live(late=True, carry={**d, "alerted": alerted_today(today)})
    if d.get("done") or not d["trades"]:
        print("Nothing open from today.")
        return
    s = Session()
    s.trades, s.day_r, s.stopped = d["trades"], d["day_r"], d["stopped"]
    while True:
        now = datetime.now(ET)
        for t in s.trades:
            if t["open"] and (bars := today_bars(t["ticker"])) is not None:
                s.follow_blink(t, regular(bars, now), now, live_price(t["ticker"]))
        json.dump({**d, "day_r": s.day_r, "trades": s.trades}, open(OPEN_FILE, "w"), default=float, ensure_ascii=False, indent=1)
        if not any(t["open"] for t in s.trades) or now.time() >= CLOSE_WARN:
            break
        nxt = now + timedelta(minutes=1)
        sleep_until(nxt.replace(second=3, microsecond=0))
    json.dump({**d, "day_r": s.day_r, "trades": s.trades, "done": True}, open(OPEN_FILE, "w"), default=float, ensure_ascii=False, indent=1)


def replay(path):
    """Feed a saved day to the live code candle by candle. Prints what would be emailed."""
    meta = json.load(open(path.replace(".csv", ".json")))
    bars = pd.read_csv(path, index_col=0)
    bars = bars[pd.to_numeric(bars["Close"], errors="coerce").notna()].astype(float)
    bars.index = pd.to_datetime(bars.index, utc=True).tz_convert(ET)
    day = bars.index[-1]
    s = Session(dry=True)
    s.roger.p["threshold"] = float(os.environ.get("REPLAY_THRESHOLD", s.roger.p["threshold"]))
    if s.frozen is not None and "REPLAY_THRESHOLD" in os.environ:
        s.frozen.m["threshold"] = float(os.environ["REPLAY_THRESHOLD"])
    t = day.replace(hour=9, minute=35, second=20)
    until = CLOSE_WARN if BLINK_PLAN else FOLLOW_UNTIL
    while t.time() <= until:
        trigs, reg = check(bars, meta, t)
        if t.time() <= LAST_CHECK:
            for trig in trigs:
                s.consider(meta["ticker"], trig, t)
        s.follow(meta["ticker"], reg, t)
        t += timedelta(minutes=5)
    s.summary(t, 1)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--test-email", action="store_true")
    ap.add_argument("--replay")
    ap.add_argument("--follow", action="store_true", help="afternoon run: follow open Blink trades to the close")
    ap.add_argument("--alarm", action="store_true", help="email that today's run failed")
    a = ap.parse_args()
    if a.alarm:
        send("רוג׳ר לא רץ היום כמו שצריך", "משהו נתקע בהפעלה היומית, ולכן ייתכן שלא יגיעו הוראות היום. ג׳ורג׳ יבדוק.")
    elif a.test_email:
        ok = send("בדיקה: רוג׳ר מחובר למייל", "אם קיבלת את המייל הזה, הוראות הקנייה של רוג׳ר יגיעו לכאן.\n"
                  "בכל הוראה תראה למעלה: מחיר קנייה, כמות וסכום, טייק פרופיט וסטופ.\n\n"
                  f"מה קורה עכשיו בצוות, בזמן אמת: {HQ_URL}\n\nתרגול בלבד. חומר לימודי, לא ייעוץ השקעות.")
        sys.exit(0 if ok else 1)
    elif a.replay:
        replay(a.replay)
    elif a.follow:
        run_follow()
    else:
        run_live()
