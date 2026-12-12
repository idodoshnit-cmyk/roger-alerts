"""George 2026-11-25 (user request): LIVE SHADOW LAB. Runs beside the real bot, sends NOTHING.

At every 5-minute candle close it looks at the same candidates as live Roger (TradingView gappers + Yahoo gainers),
runs the live brain on every setup trigger, and logs one row per trigger with:
  - the live brain's p and the live filters (wide stop / early / thin), so "LIVE" can be rebuilt exactly
  - extra live-only facts Hans wants to test: Yahoo news at that moment (no look-ahead), buy-volume pressure
End of day: shadow_eod.py applies each variant rule to the log and scores fix10/tp15 on real bars.

Run: python3 shadow_live.py <path to roger-alerts checkout>
Output: /mnt/project-files/trading-bot/shadow/YYYY-MM-DD/candidates.csv (+ bars/ at the end of the day)
"""
import csv, os, sys, json, time as _time
from datetime import datetime, time, timedelta
from concurrent.futures import ThreadPoolExecutor

REPO = sys.argv[1]
sys.path.insert(0, REPO)
for k in ("GITHUB_TOKEN", "GH_TOKEN", "NTFY_TOPIC", "GMAIL_APP_PASSWORD", "RESEND_API_KEY"):
    os.environ.pop(k, None)            # belt and braces: this process can never send anything
import live  # noqa: E402
live.send = lambda *a, **k: None
live.dispatch_successor = lambda *a, **k: False
sys.path.insert(0, "/mnt/project-files/trading-bot/research")
import news_feed  # noqa: E402

ET = live.ET
today = datetime.now(ET).strftime("%Y-%m-%d")
OUT = f"/mnt/project-files/trading-bot/shadow/{today}"
os.makedirs(os.path.join(OUT, "bars"), exist_ok=True)
CSV = os.path.join(OUT, "candidates.csv")
import setups  # noqa: E402
setups.LAST_ENTRY = time(live.WATCH_LAST_ENTRY.hour, live.WATCH_LAST_ENTRY.minute - 10)

s = live.Session(dry=True)
CUTS = s.frozen.m.get("score_cuts", {})
seen, news_cache = set(), {}
if os.path.exists(CSV):
    for r in csv.DictReader(open(CSV)):
        seen.add((r["ticker"], r["setup"], r["bar_close"]))


def news_at(ticker, when):
    """Yahoo news items published before `when` (fetched now; Yahoo keeps the newest ~50, so today's are there)."""
    if ticker not in news_cache or _time.time() - news_cache[ticker][0] > 240:
        rows = news_feed.fetch(ticker, n=20) or []
        news_cache[ticker] = (_time.time(), [(datetime.strptime(r["ts_et"], "%Y-%m-%d %H:%M:%S").replace(tzinfo=ET), r["kind"], r["title"]) for r in rows])
    items = news_cache[ticker][1]
    f = news_feed.news_features(ticker, when, [(t, k) for t, k, _ in items])
    last = [x for x in items if x[0] < when]
    f["news_last_title"] = (max(last)[2][:100] if last else "")
    return f


def buy_pressure(reg, i):
    """Volume of the trigger candle vs the average before it, and whether up-candles carried more volume (last 6)."""
    v = reg["Volume"].iloc[: i + 1]
    bar = reg.iloc[i]
    prev = v.iloc[:i]
    w = reg.iloc[max(0, i - 5): i + 1]
    up = float(w.loc[w["Close"] >= w["Open"], "Volume"].sum())
    dn = float(w.loc[w["Close"] < w["Open"], "Volume"].sum())
    return {"bar_vol_x": round(float(bar["Volume"]) / max(float(prev.mean()) if len(prev) else 1.0, 1.0), 3),
            "bar_green": int(bar["Close"] >= bar["Open"]),
            "up_vol_share6": round(up / max(up + dn, 1.0), 3),
            "bar_clv": round((float(bar["Close"]) - float(bar["Low"])) / max(float(bar["High"]) - float(bar["Low"]), 1e-9), 3)}


def log(row):
    new = not os.path.exists(CSV)
    with open(CSV, "a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(row))
        if new:
            w.writeheader()
        w.writerow(row)


def handle(t, trig, now, backfill):
    key = (t, trig["setup"], trig["bar_close"].strftime("%H:%M"))
    if key in seen:
        return
    seen.add(key)
    feats = dict(trig["features"])
    ans = s.frozen.answer(dict(trig["features"]), trig["setup"], s.day_gaps or {t: feats.get("gap_pct", 0.0)},
                          trig.get("reg"), trig["i"], trig.get("pm_volume", 0.0))
    wide = trig["entry"] > 0 and 1 - trig["stop"] / trig["entry"] > live.MAX_STOP_PCT
    early = trig["bar_close"].time() < live.EARLIEST_ENTRY
    thin = live.Session.thin_why({**trig, "reg": trig["reg"][trig["reg"].index + timedelta(minutes=5) <= trig["bar_close"]]}, trig["bar_close"])
    row = {"date": today, "ticker": t, "setup": trig["setup"], "bar_close": key[2], "seen_at": now.strftime("%H:%M:%S"),
           "backfill": int(backfill), "entry": round(trig["entry"], 4), "structure_stop": round(trig["stop"], 4),
           "p": round(ans["p"], 4), "score": ans.get("score", ""), "brain_skip": ans.get("why", "") if ans["p"] == 0 else "",
           "cut8": CUTS.get("8", ""), "wide_stop": int(wide), "early": int(early), "thin": thin,
           "live_take": int(ans["p"] >= float(CUTS.get("8", 9)) and not wide and not early and not thin)}
    row.update({k: round(v, 5) for k, v in feats.items() if not k.startswith("setup_")})
    row.update(buy_pressure(trig["reg"], trig["i"]))
    try:   # Hans NOCHASE_VWAP: share of the last 6 closed 5m bars above VWAP (frozen_roger.vwap_feats, same as live)
        from frozen_roger import FrozenRoger as _FR
        row["vwap_hold"] = round(_FR.vwap_feats(trig["reg"], trig["i"])["vwap_hold"], 4) if trig["i"] >= 2 else 0.0
    except Exception:
        row["vwap_hold"] = ""
    if t not in FLOAT:
        try:
            fetch_floats([t])
        except Exception as e:
            row["float_err"] = str(e)[:60]
    row.update({f: FLOAT.get(t, {}).get(f, "") for f in FLOAT_F})
    try:   # Roger's 15 extra chart facts (brain2.new_feats, same code live uses), e.g. vol_trend, tight3, ret3
        from brain2 import new_feats
        if trig["i"] >= 1:
            row.update({k: round(v, 5) for k, v in new_feats(trig["reg"], trig["i"], trig.get("pm_volume", 0.0)).items()})
    except Exception as e:
        row["nf_err"] = str(e)[:60]
    try:
        row.update(news_at(t, trig["bar_close"]))
    except Exception as e:
        row["news_err"] = str(e)[:60]
    log(row)
    if row["live_take"]:
        print(f"{now:%H:%M:%S} LIVE-TAKE {t} {trig['setup']} p={ans['p']:.3f}", flush=True)


# Hans 2026-11-26: point-in-time float / short interest (Yahoo defaultKeyStatistics), fetched the first time a stock
# joins the watch list (from ~07:55 ET for the premarket list), saved to float.csv with the fetch time.
# User 2026-11-26: data collection is George's; TradingView first (more current), Yahoo as fallback for what TV free lacks.
TV_F = ["tv_float_shares", "tv_shares_outstanding", "tv_float_pct"]
FLOAT_F = TV_F + ["float_best", "float_src", "floatShares", "sharesOutstanding", "sharesShort", "sharesShortPriorMonth", "shortPercentOfFloat",
           "heldPercentInsiders", "heldPercentInstitutions", "dateShortInterest"]
FLOAT, _yh = {}, {}
FLOAT_CSV = os.path.join(OUT, "float.csv")
if os.path.exists(FLOAT_CSV):
    for r in csv.DictReader(open(FLOAT_CSV)):
        FLOAT[r["ticker"]] = {f: r.get(f, "") for f in FLOAT_F}


def _yahoo_session():
    import requests
    if not _yh or _time.time() - _yh["t"] > 1800:
        ss = requests.Session()
        ss.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36"
        try:
            ss.get("https://fc.yahoo.com", timeout=15)
        except Exception:
            pass
        _yh.update(s=ss, crumb=ss.get("https://query2.finance.yahoo.com/v1/test/getcrumb", timeout=15).text, t=_time.time())
    return _yh["s"], _yh["crumb"]


def float_one(t):
    row = {"ticker": t, "fetched_et": datetime.now(ET).strftime("%Y-%m-%d %H:%M:%S")}
    for k in range(3):
        try:
            ss, crumb = _yahoo_session()
            r = ss.get(f"https://query2.finance.yahoo.com/v10/finance/quoteSummary/{t}?modules=defaultKeyStatistics&crumb={crumb}", timeout=20)
            if r.status_code == 429:
                _time.sleep(5 * (k + 1))
                continue
            ks = (r.json().get("quoteSummary", {}).get("result") or [{}])[0].get("defaultKeyStatistics", {})
            for f in FLOAT_F:
                row[f] = (ks.get(f) or {}).get("raw")
            break
        except Exception:
            _time.sleep(2)
    return row


def tv_floats(names):
    """TradingView free scanner: float / shares outstanding for up to 300 names in one call."""
    import requests
    out = {}
    for k in range(0, len(names), 300):
        q = {"filter": [{"left": "name", "operation": "in_range", "right": names[k:k + 300]}],
             "columns": ["name", "float_shares_outstanding_current", "total_shares_outstanding_current", "float_shares_percent_current"],
             "range": [0, 1000]}
        r = requests.post("https://scanner.tradingview.com/america/scan", json=q, headers={"User-Agent": "Mozilla/5.0"}, timeout=20)
        for x in r.json().get("data", []):
            nm, fl, so, pct = x["d"]
            out.setdefault(nm, {"tv_float_shares": fl, "tv_shares_outstanding": so, "tv_float_pct": pct})
    return out


def fetch_floats(names):
    new = [n for n in dict.fromkeys(names) if n not in FLOAT]
    if not new:
        return
    try:
        tv = tv_floats(new)
    except Exception as e:
        print("TradingView float failed:", e, flush=True)
        tv = {}
    with ThreadPoolExecutor(4) as ex:
        rows = list(ex.map(float_one, new))
    for r in rows:
        r.update(tv.get(r["ticker"], {}))
        best = r.get("tv_float_shares")
        r["float_src"] = "tv" if best is not None else ("yahoo" if r.get("floatShares") is not None else "")
        r["float_best"] = best if best is not None else r.get("floatShares")
    first = not os.path.exists(FLOAT_CSV)
    with open(FLOAT_CSV, "a", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["ticker", "fetched_et"] + FLOAT_F)
        if first:
            w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k) for k in ["ticker", "fetched_et"] + FLOAT_F})
            FLOAT[r["ticker"]] = {f: r.get(f) for f in FLOAT_F}
    print(f"float: {len(rows)} fetched, TV float {sum(r.get('tv_float_shares') is not None for r in rows)}, any float {sum(r.get('float_best') is not None for r in rows)}", flush=True)


def live_list():
    """The exact stock list live Roger announced in today's start email, so the shadow watches the same charts."""
    import requests
    try:
        its = requests.get("https://api.github.com/repos/idodoshnit-cmyk/roger-alerts/issues", timeout=20,
                           params={"state": "all", "per_page": 30, "since": today + "T00:00:00Z"}, headers={"User-Agent": "roger-shadow", **({"Authorization": "Bearer " + os.environ["GH_READ_TOKEN"]} if os.environ.get("GH_READ_TOKEN") else {})}).json()
        for i in its:
            if i["title"].startswith("רוג׳ר התחיל"):
                line = [l for l in i["body"].splitlines() if l.startswith("המניות:")][0]
                return [x.strip() for x in line.split(":", 1)[1].split(",") if x.strip()]
    except Exception as e:
        print("live list failed:", e, flush=True)
    return []


def main():
    metas = {}
    seed = live_list()
    # 12-12 audit I1/A17: a new lab run (morning -> afternoon) started with an empty watch list and overwrote tickers.json, so stocks
    # found earlier that day stopped being fetched (bar files ended mid-day, still scored). Keep today's earlier list in the seed.
    try:
        _prior = json.load(open(os.path.join(OUT, "tickers.json"))) if os.path.exists(os.path.join(OUT, "tickers.json")) else []
    except Exception:
        _prior = []
    seed = list(dict.fromkeys(seed + [str(x) for x in _prior]))
    print("live list:", len(seed), flush=True)
    end = datetime.now(ET).replace(hour=live.WATCH_LAST_ENTRY.hour, minute=live.WATCH_LAST_ENTRY.minute, second=0)
    first = True
    while datetime.now(ET) <= end + timedelta(minutes=1):
        now = datetime.now(ET)
        if first or now.minute % 5 == 0:
            if not seed:     # the start email goes out at ~09:35 ET; until then, keep asking
                seed = live_list()
                if seed:
                    print("live list:", len(seed), flush=True)
            try:
                names = [x["name"] for x in live.hunter.hunt(min_gap_pct=live.MIN_GAP * 100, limit=300)] + live.yahoo_gainers()
                if now.time() < time(9, 30):
                    names += [x["name"] for x in (live.hunter.hunt(pre=True) or [])]
            except Exception as e:
                print("hunt failed:", e, flush=True)
                names = []
            new = [n for n in dict.fromkeys(seed + names) if n not in metas][: max(0, live.MAX_CANDIDATES - len(metas))]
            with ThreadPoolExecutor(16) as ex:
                for n, m in zip(new, ex.map(lambda x: live.daily_meta(x, today), new)):
                    if m:
                        metas[n] = m
            try:
                fetch_floats(list(metas))
            except Exception as e:
                print("float fetch failed:", e, flush=True)
            json.dump(sorted(metas), open(os.path.join(OUT, "tickers.json"), "w"))
            with ThreadPoolExecutor(32) as ex:
                fetched = dict(zip(metas, ex.map(live.today_bars, metas)))
            for t, b in fetched.items():
                r0 = b[(b.index.time >= time(9, 30)) & (b.index.time < time(16, 0))] if b is not None else None
                if r0 is not None and len(r0) and metas[t]["prev_close"] > 0:
                    s.day_gaps[t] = float(r0["Open"].iloc[0]) / metas[t]["prev_close"] - 1
            n0 = len(seen)
            for t, meta in sorted(metas.items(), key=lambda kv: -s.day_gaps.get(kv[0], 0.0)):
                bars = fetched.get(t)
                if bars is None:
                    continue
                if first:      # started mid-day: replay every closed candle since the open (flagged backfill=1)
                    c = now.replace(hour=9, minute=35, second=30, microsecond=0)
                    while c < now - timedelta(minutes=5):
                        for trig in live.check(bars, meta, c)[0]:
                            if trig["fresh"]:
                                handle(t, trig, now, True)
                        c += timedelta(minutes=5)
                for trig in live.check(bars, meta, datetime.now(ET))[0]:
                    if trig["fresh"]:
                        handle(t, trig, now, False)
            print(f"{now:%H:%M:%S} pass: {len(metas)} stocks, {len(seen) - n0} new triggers, {len(seen)} total", flush=True)
            try:   # heartbeat for watchdogs (Hans checks freshness): rewritten every pass (~5 min)
                with open(os.path.join(OUT, "heartbeat.txt"), "w") as hb:
                    hb.write(f"{datetime.now(ET):%Y-%m-%d %H:%M:%S} ET | pass ok | {len(metas)} stocks | {len(seen)} triggers\n")
            except Exception:
                pass
            first = False
        nxt = datetime.now(ET) + timedelta(minutes=1)
        live.sleep_until(nxt.replace(second=8, microsecond=0))
    # keep today's bars for the end-of-day scoring (fetched after the close by shadow_eod.py)
    json.dump(sorted(metas), open(os.path.join(OUT, "tickers.json"), "w"))
    print("done", flush=True)


if __name__ == "__main__":
    main()
