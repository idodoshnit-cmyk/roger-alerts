"""George 2026-11-19: free news for Roger (practice research, NOT live).
Source: Yahoo Finance search API (free, no key; same host the bot already uses). Each item has a publish time (UTC),
publisher, title. Coverage for small caps reaches back ~2-3 months, so it can be joined to the training library.

  python3 research/news_feed.py history          -> data/news/yahoo_news.csv (all tickers in data/bars_5pct + bars_1118)
  python3 research/news_feed.py live T1 T2 ...    -> print latest items (what the live bot would see)

news_features(ticker, when_et) uses ONLY items published before `when_et` (no look-ahead).
"""
import csv, os, sys, re, json, time, glob
from datetime import datetime, timedelta, timezone
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo
import requests

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "data", "news", "yahoo_news.csv")
ET = ZoneInfo("America/New_York")
UA = {"User-Agent": "Mozilla/5.0"}
FIELDS = ["ticker", "ts_utc", "ts_et", "publisher", "title", "kind", "uuid"]

KINDS = [  # first match wins; simple keyword tags a trader would look for
    ("offering", r"\b(offering|private placement|registered direct|warrants?|priced|dilut|ATM|shelf)\b"),
    ("reverse_split", r"reverse (stock )?split"),
    ("fda", r"\b(FDA|clinical|trial|phase [123I]|approval|clearance|patent)\b"),
    ("deal", r"\b(merger|acquisition|acquire|buyout|definitive agreement|partnership|collaborat|contract|order|award)\b"),
    ("earnings", r"\b(earnings|results|revenue|quarter|Q[1-4]|guidance|profit)\b"),
    ("crypto_ai", r"\b(bitcoin|crypto|blockchain|AI|artificial intelligence|treasury)\b"),
    ("delisting", r"\b(nasdaq notice|delist|deficiency|compliance)\b"),
]

def kind_of(title):
    for k, rx in KINDS:
        if re.search(rx, title or "", re.I):
            return k
    return "other"

def fetch(ticker, n=50, tries=3):
    url = "https://query2.finance.yahoo.com/v1/finance/search"
    for i in range(tries):
        try:
            r = requests.get(url, params={"q": ticker, "newsCount": n, "quotesCount": 0}, headers=UA, timeout=10)
            if r.status_code == 200:
                rows = []
                for x in r.json().get("news", []):
                    if ticker not in (x.get("relatedTickers") or []):
                        continue        # Yahoo search also returns loosely related stories
                    ts = datetime.fromtimestamp(x["providerPublishTime"], timezone.utc)
                    rows.append({"ticker": ticker, "ts_utc": ts.strftime("%Y-%m-%d %H:%M:%S"),
                                 "ts_et": ts.astimezone(ET).strftime("%Y-%m-%d %H:%M:%S"),
                                 "publisher": x.get("publisher", ""), "title": x.get("title", ""),
                                 "kind": kind_of(x.get("title", "")), "uuid": x.get("uuid", "")})
                return rows
        except Exception:
            pass
        time.sleep(1 + i)
    return None

def library_tickers():
    names = set()
    for d in ("bars_5pct", "bars_1118", "bars"):
        for f in glob.glob(os.path.join(HERE, "data", d, "*.csv")):
            names.add(os.path.basename(f).split("_20")[0])
    return sorted(names)

def history():
    old = {}
    if os.path.exists(OUT):
        for r in csv.DictReader(open(OUT)):
            old[r["uuid"] or (r["ticker"] + r["ts_utc"] + r["title"])] = r
    tick = library_tickers()
    with ThreadPoolExecutor(8) as ex:
        res = list(ex.map(fetch, tick))
    bad = [t for t, r in zip(tick, res) if r is None]
    for rows in res:
        for r in rows or []:
            old[r["uuid"] or (r["ticker"] + r["ts_utc"] + r["title"])] = r   # keep growing: never drop older items
    rows = sorted(old.values(), key=lambda r: (r["ticker"], r["ts_utc"]))
    tmp = OUT + ".tmp"
    with open(tmp, "w", newline="") as f:
        w = csv.DictWriter(f, FIELDS); w.writeheader(); w.writerows(rows)
    os.replace(tmp, OUT)
    print(f"{len(tick)} tickers, {len(rows)} news items, {len(bad)} fetch failures -> {OUT}")

_cache = {}
def load():
    if not _cache:
        for r in csv.DictReader(open(OUT)):
            _cache.setdefault(r["ticker"], []).append((datetime.strptime(r["ts_et"], "%Y-%m-%d %H:%M:%S").replace(tzinfo=ET), r["kind"]))
    return _cache

def news_features(ticker, when_et, items=None):
    """Features from news published strictly before when_et (an aware datetime in ET)."""
    items = items if items is not None else load().get(ticker, [])
    prev = [(t, k) for t, k in items if t < when_et]
    day0 = when_et.replace(hour=0, minute=0, second=0, microsecond=0)
    prev_close = day0 - timedelta(hours=8)      # 16:00 ET the day before
    since = [(t, k) for t, k in prev if t >= prev_close]
    last = max((t for t, _ in prev), default=None)
    f = {"news_since_prev_close": len(since),
         "news_7d": sum(t >= when_et - timedelta(days=7) for t, _ in prev),
         "news_30d": sum(t >= when_et - timedelta(days=30) for t, _ in prev),
         "news_mins_since_last": round((when_et - last).total_seconds() / 60) if last else -1,
         "news_today_any": int(bool(since))}
    for k, _ in KINDS + [("other", "")]:
        f[f"news_{k}"] = int(any(kk == k for _, kk in since))
    return f

if __name__ == "__main__":
    if sys.argv[1:2] == ["history"]:
        history()
    elif sys.argv[1:2] == ["live"]:
        for t in sys.argv[2:]:
            for r in (fetch(t) or [])[:5]:
                print(r["ticker"], r["ts_et"], r["kind"], r["publisher"], "|", r["title"][:90])
