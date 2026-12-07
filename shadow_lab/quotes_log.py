"""George 12-07 (big research day): log Yahoo live quotes (bid/ask/sizes/volume) for every lab ticker once a minute,
09:30-16:00 ET -> DAY_DIR/quotes.csv. New data type for the 12-11 overhaul (spread / order-book imbalance). Sends nothing.
Usage: quotes_log.py DAY_DIR   (one pass; gh_run calls it every minute)"""
import csv, json, os, sys, time, requests
D = sys.argv[1].rstrip("/")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}
F = ["ts", "ticker", "price", "bid", "ask", "bidSize", "askSize", "volume", "dayHigh", "dayLow", "marketState"]
K = ["regularMarketPrice", "bid", "ask", "bidSize", "askSize", "regularMarketVolume", "regularMarketDayHigh", "regularMarketDayLow", "marketState"]
tk = json.load(open(os.path.join(D, "tickers.json"))) if os.path.exists(os.path.join(D, "tickers.json")) else []
if not tk: sys.exit(0)
s = requests.Session(); s.headers.update(UA)
CP = "/tmp/yahoo_crumb.txt"
def crumb(fresh=False):
    if not fresh and os.path.exists(CP) and time.time() - os.path.getmtime(CP) < 3000: return open(CP).read().strip()
    s.get("https://fc.yahoo.com", timeout=20); c = s.get("https://query2.finance.yahoo.com/v1/test/getcrumb", timeout=20).text.strip()
    open(CP, "w").write(c); return c
out = os.path.join(D, "quotes.csv"); new = not os.path.exists(out); ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
rows = []
for k in range(0, len(tk), 50):
    for fresh in (False, True):
        try:
            r = s.get("https://query2.finance.yahoo.com/v7/finance/quote", params={"symbols": ",".join(tk[k:k + 50]), "crumb": crumb(fresh)}, timeout=20)
            if r.status_code == 401: continue
            for q in r.json()["quoteResponse"]["result"]:
                rows.append([ts, q.get("symbol")] + [q.get(x, "") for x in K]); 
            break
        except Exception:
            continue
with open(out, "a", newline="") as f:
    w = csv.writer(f)
    if new: w.writerow(F)
    w.writerows(rows)
print(len(rows))
