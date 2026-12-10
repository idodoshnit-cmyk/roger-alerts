"""George 12-10: SECOND price source v2 (stooq failed from GitHub runners: 0/5784, connection timeouts + HTML block pages).
Daily close + volume from Nasdaq's public quote API (api.nasdaq.com historical, no key, no account) for every symbol in
sim_second/symbols.txt. Sends nothing, touches nothing live. Output (same layout as the stooq version, branch sim-data):
  second_source/daily_close_nasdaq.csv  (ticker,date,close,volume,fetched_utc)  append, deduped on ticker+date (first fetch kept)
  second_source/failures_nasdaq.csv     (ticker,reason,fetched_utc) for the latest run
usage: python3 nasdaq_daily.py OUTDIR [FROM_DATE] [LIMIT]"""
import csv, os, sys, time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import requests
OUT = sys.argv[1]; FROM = sys.argv[2] if len(sys.argv) > 2 else "2026-11-10"; LIMIT = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3] else 0
HERE = os.path.dirname(os.path.abspath(__file__))
SY = [s.strip() for s in open(os.path.join(HERE, "symbols.txt")) if s.strip()]
if LIMIT: SY = SY[:LIMIT]
STAMP = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"); TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")
T0 = time.time(); BUDGET = float(os.environ.get("BUDGET_MIN", "95")) * 60
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
     "Accept": "application/json, text/plain, */*", "Origin": "https://www.nasdaq.com", "Referer": "https://www.nasdaq.com/"}
S = requests.Session(); S.headers.update(H)
num = lambda x: float(str(x).replace("$", "").replace(",", "")) if str(x) not in ("", "N/A", "None") else ""
def one(i_t):
    i, t = i_t
    if i % 200 == 0: print(f"{i}/{len(SY)} {time.time() - T0:.0f}s", flush=True)
    if time.time() - T0 > BUDGET: return t, [], "skipped_time_budget"
    err = ""
    for k in range(3):
        try:
            r = S.get(f"https://api.nasdaq.com/api/quote/{t.replace('-', '.')}/historical",
                      params={"assetclass": "stocks", "fromdate": FROM, "todate": TODAY, "limit": 100}, timeout=20)
            if r.status_code != 200: raise RuntimeError(f"http {r.status_code}")
            j = r.json(); d = (j.get("data") or {}).get("tradesTable") or {}
            rows = [(t, datetime.strptime(x["date"], "%m/%d/%Y").strftime("%Y-%m-%d"), num(x["close"]), num(x["volume"]), STAMP) for x in (d.get("rows") or [])]
            rows = [x for x in rows if x[1] >= FROM]
            return t, rows, "" if rows else ("no rows: " + str((j.get("status") or {}).get("bCodeMessage"))[:50])
        except Exception as e:
            err = str(e)[:60]; time.sleep(2 * (k + 1))
    return t, [], err
os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(4) as ex: res = list(ex.map(one, enumerate(SY)))
f = os.path.join(OUT, "daily_close_nasdaq.csv"); have = set()
if os.path.exists(f): have = {(r[0], r[1]) for r in csv.reader(open(f))}
new = [r for _, rows, _ in res for r in rows if (r[0], r[1]) not in have]
with open(f, "a", newline="") as fh:
    w = csv.writer(fh)
    if not have: w.writerow(["ticker", "date", "close", "volume", "fetched_utc"])
    w.writerows(new)
with open(os.path.join(OUT, "failures_nasdaq.csv"), "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["ticker", "reason", "fetched_utc"]); w.writerows([(t, why, STAMP) for t, rows, why in res if not rows])
print(f"symbols {len(SY)} ok {sum(1 for _, r, _ in res if r)} failed {sum(1 for _, r, _ in res if not r)} new rows {len(new)}")
