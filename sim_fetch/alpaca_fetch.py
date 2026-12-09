"""George 12-09 (simulator thread; user agreed to a free Alpaca paper account): full-market 1m bars for the training simulator.
DATA ONLY. Runs inside GitHub Actions (alpaca_bars.yml) with repo secrets ALPACA_KEY_ID / ALPACA_SECRET_KEY (never printed, never written).
Modes:
  probe          : what the free plan gives -> out/probe.json (bars SIP ok? historical trades/quotes ok? inactive (delisted) assets listed?)
  bars START END : 1m bars, feed=sip, adjustment=raw, every US equity asset (active + inactive), one gz per trading day -> out/1m/DAY.csv.gz
                   (+ out/assets.csv snapshot, out/failures.csv, fetched_utc on every row). END is clamped to now - 20 min.
  events START END: corporate actions (splits) -> out/events.csv
The workflow uploads out/ as an artifact; George's session downloads it into data/simdata/alpaca/ (append-only, never rewritten)."""
import gzip, json, os, sys, time
from datetime import datetime, timedelta, timezone
import requests
H = {"APCA-API-KEY-ID": os.environ["ALPACA_KEY_ID"], "APCA-API-SECRET-KEY": os.environ["ALPACA_SECRET_KEY"]}
DATA, TRADE = "https://data.alpaca.markets", "https://paper-api.alpaca.markets"
OUT = "out"; os.makedirs(f"{OUT}/1m", exist_ok=True)
STAMP = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
S = requests.Session(); S.headers.update(H)
def get(url, params=None):
    for k in range(6):
        r = S.get(url, params=params, timeout=60)
        if r.status_code == 429: time.sleep(15 * (k + 1)); continue
        if r.status_code >= 500: time.sleep(5 * (k + 1)); continue
        return r
    return r
def assets():
    a = get(f"{TRADE}/v2/assets", {"asset_class": "us_equity", "status": "all"}).json()
    rows = [x for x in a if x.get("exchange") in ("NASDAQ", "NYSE", "ARCA", "AMEX", "BATS", "NYSEARCA")]
    with open(f"{OUT}/assets.csv", "w") as f:
        f.write("symbol,name,exchange,status,tradable,fetched_utc\n")
        for x in rows: f.write(f"{x['symbol']},\"{(x.get('name') or '').replace(chr(34), '')}\",{x['exchange']},{x['status']},{x['tradable']},{STAMP}\n")
    return rows
def probe():
    out = {}
    r = get(f"{DATA}/v2/stocks/bars", {"symbols": "AAPL", "timeframe": "1Min", "start": "2025-01-06T14:30:00Z", "end": "2025-01-06T15:00:00Z", "feed": "sip", "adjustment": "raw"})
    out["bars_sip_2025"] = [r.status_code, len((r.json().get("bars") or {}).get("AAPL", [])) if r.ok else r.text[:200]]
    r = get(f"{DATA}/v2/stocks/bars", {"symbols": "AAPL", "timeframe": "1Min", "start": "2021-01-04T14:30:00Z", "end": "2021-01-04T15:00:00Z", "feed": "sip", "adjustment": "raw"})
    out["bars_sip_2021"] = [r.status_code, len((r.json().get("bars") or {}).get("AAPL", [])) if r.ok else r.text[:200]]
    for kind in ("trades", "quotes"):
        r = get(f"{DATA}/v2/stocks/{kind}", {"symbols": "AAPL", "start": "2025-01-06T14:30:00Z", "end": "2025-01-06T14:31:00Z", "feed": "sip", "limit": 10})
        out[f"{kind}_sip_hist"] = [r.status_code, len((r.json().get(kind) or {}).get("AAPL", [])) if r.ok else r.text[:200]]
    a = assets(); out["assets_total"] = len(a); out["assets_inactive"] = sum(x["status"] != "active" for x in a)
    r = get(f"{DATA}/v1beta1/corporate-actions", {"symbols": "AAPL", "types": "forward_split,reverse_split", "start": "2020-01-01", "end": "2020-12-31"})
    out["corporate_actions"] = [r.status_code, r.text[:150]]
    json.dump(out, open(f"{OUT}/probe.json", "w"), indent=1); print(json.dumps(out, indent=1))
def bars(start, end):
    syms = [x["symbol"] for x in assets()]
    endmax = datetime.now(timezone.utc) - timedelta(minutes=20)
    cal = get(f"{TRADE}/v2/calendar", {"start": start, "end": end}).json()
    fails = []
    for d in cal:
        day = d["date"]; fp = f"{OUT}/1m/{day}.csv.gz"
        t1 = f"{day}T04:00:00-05:00"; t2 = min(datetime.fromisoformat(f"{day}T20:00:00-05:00"), endmax).isoformat()
        n = 0
        with gzip.open(fp, "wt") as f:
            f.write("ticker,ts_utc,Open,High,Low,Close,Volume,trades,vwap,fetched_utc\n")
            for i in range(0, len(syms), 1000):
                chunk = syms[i:i + 1000]; tok = None
                while True:
                    p = {"symbols": ",".join(chunk), "timeframe": "1Min", "start": t1, "end": t2, "feed": "sip", "adjustment": "raw", "limit": 10000}
                    if tok: p["page_token"] = tok
                    r = get(f"{DATA}/v2/stocks/bars", p)
                    if not r.ok: fails.append(f"{day},{i},{r.status_code},{r.text[:80].replace(',', ' ')}"); break
                    j = r.json()
                    for s, bl in (j.get("bars") or {}).items():
                        for b in bl: f.write(f"{s},{b['t']},{b['o']},{b['h']},{b['l']},{b['c']},{b['v']},{b.get('n', '')},{b.get('vw', '')},{STAMP}\n"); n += 1
                    tok = j.get("next_page_token")
                    if not tok: break
        print(day, "bars", n, flush=True)
    with open(f"{OUT}/failures.csv", "a") as f:
        for x in fails: f.write(x + "\n")
def events(start, end):
    r = get(f"{DATA}/v1beta1/corporate-actions", {"types": "forward_split,reverse_split", "start": start, "end": end, "limit": 1000})
    open(f"{OUT}/events.json", "w").write(r.text)
if __name__ == "__main__":
    m = sys.argv[1]
    if m == "probe": probe()
    elif m == "bars": bars(sys.argv[2], sys.argv[3])
    elif m == "events": events(sys.argv[2], sys.argv[3])
