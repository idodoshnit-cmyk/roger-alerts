"""C2 critic (month program 12-28, log only, sends nothing, changes no bot): every 20 s read DAY/decision_log.csv; for each NEW TAKEN
(family,num,ticker,entry_time) not yet logged, pull Nasdaq's public quote (api.nasdaq.com/api/quote/TK/info) and append
DAY/second_px.csv: logged_utc,logged_et,ticker,num,family,entry_time,decision_logged_et,lag_s,nasdaq_last,nasdaq_time,lab_entry,diff_pct,err.
One quote per ticker per 60 s is reused for all bots on it. Runs 09:30-16:05 ET. Usage: second_px.py OUT_DIR [--once]"""
import os, sys, time, csv, json, urllib.request
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
ET = ZoneInfo("America/New_York"); OUT = sys.argv[1]; ONCE = "--once" in sys.argv
F = os.path.join(OUT, "second_px.csv"); DL = os.path.join(OUT, "decision_log.csv")
H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
     "Accept": "application/json, text/plain, */*", "Origin": "https://www.nasdaq.com", "Referer": "https://www.nasdaq.com/"}
COLS = ["logged_utc", "logged_et", "ticker", "num", "family", "entry_time", "decision_logged_et", "lag_s", "nasdaq_last", "nasdaq_time", "lab_entry", "diff_pct", "err"]
num = lambda x: float(str(x).replace("$", "").replace(",", "")) if str(x) not in ("", "N/A", "None") else None
cache = {}

def quote(tk):
    c = cache.get(tk)
    if c and time.time() - c[0] < 60: return c[1]
    try:
        req = urllib.request.Request(f"https://api.nasdaq.com/api/quote/{tk.replace('-', '.')}/info?assetclass=stocks", headers=H)
        j = json.load(urllib.request.urlopen(req, timeout=15)); p = (j.get("data") or {}).get("primaryData") or {}
        q = (num(p.get("lastSalePrice")), str(p.get("lastTradeTimestamp", ""))[:60], "" if p else "no data")
    except Exception as e:
        q = (None, "", str(e)[:80])
    cache[tk] = (time.time(), q); return q

def done_keys():
    if not os.path.exists(F): return set()
    with open(F) as f: return {(r["family"], r["num"], r["ticker"], r["entry_time"]) for r in csv.DictReader(f)}

def cycle():
    if not os.path.exists(DL): return 0
    have = done_keys(); new = []
    with open(DL) as f:
        for r in csv.DictReader(f):
            k = (r["family"], r["num"], r["ticker"], r["entry_time"])
            if r.get("event") == "NEW" and r.get("status") == "TAKEN" and k not in have and r["family"] != "board":
                have.add(k); new.append(r)
    if not new: return 0
    head = not os.path.exists(F)
    with open(F, "a", newline="") as f:
        w = csv.writer(f)
        if head: w.writerow(COLS)
        for r in new:
            now = datetime.now(timezone.utc); et = now.astimezone(ET); last, ts, err = quote(r["ticker"])
            try:
                dl = datetime.strptime(f"{et:%Y-%m-%d} {r['logged_et']}", "%Y-%m-%d %H:%M:%S").replace(tzinfo=ET); lag = round((et - dl).total_seconds())
            except Exception: lag = ""
            e = num(r.get("entry")); diff = round((last / e - 1) * 100, 2) if last and e else ""
            w.writerow([now.strftime("%Y-%m-%dT%H:%M:%SZ"), et.strftime("%H:%M:%S"), r["ticker"], r["num"], r["family"], r["entry_time"],
                        r["logged_et"], lag, last if last is not None else "", ts, r.get("entry", ""), diff, err])
    return len(new)

if __name__ == "__main__":
    while True:
        hm = datetime.now(ET).strftime("%H%M")
        if ONCE or "0930" <= hm <= "1605":
            try: n = cycle(); n and print(datetime.now(ET).strftime("%H:%M:%S"), "logged", n, flush=True)
            except Exception as e: print("ERR", e, flush=True)
        if ONCE or hm > "1605": break
        time.sleep(20)
