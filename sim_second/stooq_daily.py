"""George 12-10 (simulator audit): SECOND price source next to Yahoo. Daily close + volume from stooq.com CSV for every
symbol in sim_second/symbols.txt. Sends nothing, touches nothing live. Output (branch sim-data):
  second_source/daily_close_stooq.csv  (ticker,date,close,volume,fetched_utc)  append, deduped on ticker+date (first fetch kept)
  second_source/failures_stooq.csv     (ticker,reason,fetched_utc) for the latest run
usage: python3 stooq_daily.py OUTDIR [FROM_DATE]   (default FROM = 2026-11-10)"""
import csv, io, os, sys, time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import requests
OUT = sys.argv[1]; FROM = sys.argv[2] if len(sys.argv) > 2 else "2026-11-10"
HERE = os.path.dirname(os.path.abspath(__file__))
SY = [s.strip() for s in open(os.path.join(HERE, "symbols.txt")) if s.strip()]
STAMP = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
S = requests.Session(); S.headers.update({"User-Agent": "Mozilla/5.0"})
T0 = time.time(); BUDGET = float(os.environ.get("BUDGET_MIN", "95")) * 60  # 12-10: stop fetching before the job timeout, keep what we have
def one(t):
    if time.time() - T0 > BUDGET: return t, [], "skipped_time_budget"
    i = SY.index(t)
    if i % 200 == 0: print(f"{i}/{len(SY)} {time.time() - T0:.0f}s", flush=True)
    sym = t.lower().replace(".", "-") + ".us"
    for k in range(3):
        try:
            r = S.get("https://stooq.com/q/d/l/", params={"s": sym, "i": "d", "d1": FROM.replace("-", "")}, timeout=30)
            txt = r.text
            if r.status_code != 200: raise RuntimeError(f"http {r.status_code}")
            if not txt.startswith("Date"): return t, [], (txt.strip().splitlines() or ["empty"])[0][:60]
            rows = [(t, x["Date"], x["Close"], x.get("Volume", ""), STAMP) for x in csv.DictReader(io.StringIO(txt)) if x["Date"] >= FROM]
            return t, rows, "" if rows else "no rows"
        except Exception as e:
            err = str(e)[:60]; time.sleep(3 * (k + 1))
    return t, [], err
os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(4) as ex: res = list(ex.map(one, SY))
f = os.path.join(OUT, "daily_close_stooq.csv"); have = set()
if os.path.exists(f):
    have = {(r[0], r[1]) for r in csv.reader(open(f))}
new = [r for _, rows, _ in res for r in rows if (r[0], r[1]) not in have]
with open(f, "a", newline="") as fh:
    w = csv.writer(fh)
    if not have: w.writerow(["ticker", "date", "close", "volume", "fetched_utc"])
    w.writerows(new)
with open(os.path.join(OUT, "failures_stooq.csv"), "w", newline="") as fh:
    w = csv.writer(fh); w.writerow(["ticker", "reason", "fetched_utc"]); w.writerows([(t, why, STAMP) for t, rows, why in res if not rows])
print(f"symbols {len(SY)} ok {sum(1 for _, r, _ in res if r)} failed {sum(1 for _, r, _ in res if not r)} new rows {len(new)}")
