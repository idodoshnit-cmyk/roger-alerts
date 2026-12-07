"""George 12-07 (big research day, Hans's data list): NEW live data types for the 12-11 overhaul. Sends nothing.
Runs in the background of gh_run during the session and writes into DAY_DIR:
  quotes.csv     every 1 min  09:30-16:00 ET: Yahoo bid/ask/sizes/last/volume for every lab ticker (spread + liquidity)
  halts.csv      every 5 min  08:00-16:30 ET: Nasdaq Trader trade-halt RSS (all US halts incl. LULD), deduped
  news_log.csv   every 30 min 08:00-16:00 ET: Yahoo news per lab ticker with first_seen time (point-in-time news)
  pm_1m.csv      once at 09:31 ET: premarket high/first trade from Yahoo 1m bars (Yahoo premarket VOLUME is 0)
  pm_tv.csv      09:31 + 09:46 ET: TradingView premarket volume/change/high/low + float (free scanner)
Usage: collector.py DAY_DIR   (loops until 16:30 ET)"""
import csv, json, os, re, subprocess, sys, time
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
import requests
D = sys.argv[1].rstrip("/"); HERE = os.path.dirname(os.path.abspath(__file__)); ET = ZoneInfo("America/New_York")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}
day = os.path.basename(os.path.realpath(D))
hm = lambda: int(datetime.now(ET).strftime("%H%M"))
def tickers():
    p = os.path.join(D, "tickers.json")
    try: return json.load(open(p)) if os.path.exists(p) else []
    except Exception: return []
def append(fn, header, rows):
    p = os.path.join(D, fn); new = not os.path.exists(p)
    with open(p, "a", newline="") as f:
        w = csv.writer(f)
        if new: w.writerow(header)
        w.writerows(rows)
def halts(seen):
    try:
        x = requests.get("https://www.nasdaqtrader.com/rss.aspx?feed=tradehalts", headers=UA, timeout=20).text
    except Exception: return
    tag = lambda it, t: (re.search(rf"<ndaq:{t}>(.*?)</ndaq:{t}>", it, re.S) or re.search(rf"<{t}>(.*?)</{t}>", it, re.S))
    rows = []
    for it in re.findall(r"<item>(.*?)</item>", x, re.S):
        g = {t: (tag(it, t).group(1).strip() if tag(it, t) else "") for t in
             ["IssueSymbol", "IssueName", "Market", "ReasonCode", "HaltDate", "HaltTime", "PauseThresholdPrice", "ResumptionDate", "ResumptionQuoteTime", "ResumptionTradeTime"]}
        key = (g["IssueSymbol"], g["HaltDate"], g["HaltTime"], g["ResumptionTradeTime"])
        if key in seen: continue
        seen.add(key); rows.append([datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")] + list(g.values()))
    if rows: append("halts.csv", ["first_seen_utc", "symbol", "name", "market", "reason", "halt_date", "halt_time", "pause_price",
                                   "resume_date", "resume_quote_time", "resume_trade_time"], rows)
def news(seen):
    rows = []; now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for t in tickers():
        try:
            r = requests.get("https://query2.finance.yahoo.com/v1/finance/search", params={"q": t, "newsCount": 20, "quotesCount": 0}, headers=UA, timeout=10)
            for x in r.json().get("news", []):
                if t not in (x.get("relatedTickers") or []) or (t, x.get("uuid")) in seen: continue
                seen.add((t, x.get("uuid")))
                ts = datetime.fromtimestamp(x["providerPublishTime"], timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                rows.append([now, t, ts, x.get("publisher", ""), (x.get("title") or "").replace("\n", " "), x.get("uuid", "")])
        except Exception:
            continue
    if rows: append("news_log.csv", ["first_seen_utc", "ticker", "published_utc", "publisher", "title", "uuid"], rows)
def pm1m():
    rows = []
    for t in tickers():
        try:
            j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{t}", params={"interval": "1m", "range": "1d", "includePrePost": "true"}, headers=UA, timeout=20).json()
            res = j["chart"]["result"][0]; q = res["indicators"]["quote"][0]; vol = pmv = 0; hi = None; first = ""
            for k, ts in enumerate(res["timestamp"]):
                d = datetime.fromtimestamp(ts, ET)
                if d.strftime("%Y-%m-%d") != day or d.hour * 60 + d.minute >= 570: continue
                v = q["volume"][k] or 0; h = q["high"][k]
                if v and not first: first = d.strftime("%H:%M")
                pmv += v
                if h is not None: hi = h if hi is None else max(hi, h)
            rows.append([t, pmv, hi if hi is not None else "", first])
        except Exception:
            continue
    p = os.path.join(D, "pm_1m.csv")
    with open(p, "w", newline="") as f: w = csv.writer(f); w.writerow(["ticker", "pm_vol_1m", "pm_high_1m", "pm_first_trade"]); w.writerows(rows)
if __name__ != "__main__": raise SystemExit
def pmtv(label):
    """TradingView scanner premarket fields (free, ~15 min delayed): snapshot at 09:31 and 09:46 ET -> pm_tv.csv"""
    t = tickers(); rows = []; now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for k in range(0, len(t), 200):
        body = {"symbols": {"tickers": [], "query": {"types": []}}, "columns": ["name", "premarket_volume", "premarket_change", "premarket_high", "premarket_low", "float_shares_outstanding"],
                "filter": [{"left": "name", "operation": "in_range", "right": t[k:k + 200]}], "range": [0, 400]}
        try:
            for x in requests.post("https://scanner.tradingview.com/america/scan", json=body, headers=UA, timeout=20).json().get("data", []):
                rows.append([now, label, x["s"]] + ["" if v is None else v for v in x["d"]])
        except Exception:
            continue
    append("pm_tv.csv", ["snap_utc", "label", "symbol", "ticker", "pm_volume", "pm_change_pct", "pm_high", "pm_low", "float_shares"], rows)
def regsho():
    """Nasdaq Reg SHO threshold list (free daily file) -> regsho.csv (today's file, else the latest of the last 5 days)"""
    for back in range(0, 6):
        d = (datetime.now(ET) - __import__("datetime").timedelta(days=back)).strftime("%Y%m%d")
        try:
            r = requests.get(f"https://www.nasdaqtrader.com/dynamic/symdir/regsho/nasdaqth{d}.txt", headers=UA, timeout=20)
            if r.status_code == 200 and r.text.startswith("Symbol"):
                rows = [l.split("|")[:5] for l in r.text.splitlines()[1:] if "|" in l and not l.startswith("File")]
                with open(os.path.join(D, "regsho.csv"), "w", newline="") as f:
                    w = csv.writer(f); w.writerow(["list_date", "symbol", "name", "market_cat", "threshold_flag", "rule3210"]); w.writerows([[d] + x for x in rows])
                return
        except Exception:
            continue
hseen, nseen, last = set(), set(), {"q": 0, "h": 0, "n": 0}
for fn, keys, st in (("halts.csv", ["symbol", "halt_date", "halt_time", "resume_trade_time"], hseen), ("news_log.csv", ["ticker", "uuid"], nseen)):
    if os.path.exists(os.path.join(D, fn)):  # resume after the morning->afternoon handoff without duplicates
        for r in csv.DictReader(open(os.path.join(D, fn))): st.add(tuple(r[k] for k in keys))
pm_done = os.path.exists(os.path.join(D, "pm_1m.csv")); tv2 = False
if not os.path.exists(os.path.join(D, "regsho.csv")): regsho()
while hm() < 1630:
    t = time.time(); h = hm()
    if 930 <= h < 1600 and t - last["q"] >= 60:
        last["q"] = t; subprocess.run([sys.executable, os.path.join(HERE, "quotes_log.py"), D], capture_output=True, timeout=55)
    if 800 <= h and t - last["h"] >= 300: last["h"] = t; halts(hseen)
    if 800 <= h < 1600 and t - last["n"] >= 1800: last["n"] = t; news(nseen)
    if not pm_done and 931 <= h < 1000: pm1m(); pmtv("0931"); pm_done = True
    if not tv2 and 946 <= h < 1030: pmtv("0946"); tv2 = True
    time.sleep(5)
