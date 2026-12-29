"""EARLY email pass (user 12-15 07:21Z: lab emails came 7.5 min after the 10:30 entry; coordinator OK 07:22Z, practice).
The DIPCH email bots (45/47/98/143) enter at the OPEN of the 10:30 candle, decided from candles up to 10:25, but the lab only acts on
CLOSED candles, so the decision waited for 10:35 + the 2m15s cycle (10:37:30). This pass runs in the 10:32 cycle, right after
strat_bots fetched the bars: it copies the day to a throwaway dir, cuts every bar file at the still-open entry candle (that candle
keeps only its Open: High=Low=Close=Open, Volume=0, later rows dropped), runs the SAME frozen strat_bots.py and combo_bots.py on the
copy (offline mode), then top_mail.py with TOPMAIL_EARLY=<real day dir> so emails, top_sent.txt and top_sent_levels.csv go to the real
day. The lab's own files, decision_log and scoring are not touched; the regular 10:37 pass then skips the tickers already sent.
Usage: early_pass.py REAL_DAY_DIR [BAR=10:30] [--dry] [--bars DIR] [--tickers FILE]"""
import glob, json, os, shutil, subprocess, sys
import pandas as pd

D = sys.argv[1].rstrip("/"); day = os.path.basename(os.path.realpath(D))[-10:]
BAR = next((a for a in sys.argv[2:] if len(a) == 5 and a[2] == ":"), "10:30")
DRY = "--dry" in sys.argv
STANDIN = "--standin" in sys.argv  # 12-16 (A78): every ticker that has the candle before the cut but not the cut candle gets a stand-in cut row
TAG = sys.argv[sys.argv.index("--tag") + 1] if "--tag" in sys.argv else ("_dry" if DRY else "")  # suffix of the files written to the day dir
RMP = {}
if "--rmp" in sys.argv:  # replay only: ticker,price,time_et file standing in for Yahoo's regularMarketPrice/Time at fetch time
    for _r in pd.read_csv(sys.argv[sys.argv.index("--rmp") + 1], dtype={"time_et": str}).itertuples():
        RMP[_r.ticker] = (float(_r.price), pd.Timestamp(f"{day} {_r.time_et}", tz="America/New_York").timestamp())
HERE = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[sys.argv.index("--bars") + 1] if "--bars" in sys.argv else os.path.join(D, "strat_live", "bars")
E = os.path.join(os.environ.get("EARLY_ROOT", "/tmp/early_pass"), day)
shutil.rmtree(E, ignore_errors=True); os.makedirs(os.path.join(E, "bars"))
if "--fetch" in sys.argv:  # 12-15 shadow test (user: send at ~10:30:45): own fresh 5m fetch of the lab's bar-file tickers (same request as strat_bots)
    import requests
    from concurrent.futures import ThreadPoolExecutor
    UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}
    FB = os.path.join(os.path.dirname(E), day + "_fetch"); shutil.rmtree(FB, ignore_errors=True); os.makedirs(FB)
    def _f(t):
        try:
            j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{t}", timeout=20, headers=UA,
                             params=dict(interval="5m", range="1d", includePrePost="true")).json()
            res = j["chart"]["result"][0]; q = res["indicators"]["quote"][0]
            _m = res.get("meta", {}); RMP[t] = (_m.get("regularMarketPrice"), _m.get("regularMarketTime"))
            idx = pd.to_datetime(res["timestamp"], unit="s", utc=True).tz_convert("America/New_York")
            b = pd.DataFrame({"Open": q["open"], "High": q["high"], "Low": q["low"], "Close": q["close"], "Volume": q["volume"]}, index=idx).dropna(subset=["Close"])
            # audit A88 (12-29): at ~10:30:05 Yahoo's 10:25 candle can still miss its last prints (COOT: C 1.75 green vs final 1.7311 red).
            # If the last trade before the cut is inside that candle (rmp_time in [cut-5m, cut)), use it as the candle's close and widen H/L.
            # Volume stays as fetched. Logged in early_rmp_override_*.csv. Kill switch EARLY_RMP_OVERRIDE=0.
            b_raw = b.copy()  # A88 audit (1): early_fetch_bars keeps the RAW fetched candles
            _pc = pd.Timestamp(f"{day} {BAR}", tz="America/New_York") - pd.Timedelta(minutes=5)
            if os.environ.get("EARLY_RMP_OVERRIDE", "1") == "1" and RMP[t][0] and RMP[t][1] and _pc in b.index:
                _rt = pd.Timestamp(RMP[t][1], unit="s", tz="UTC").tz_convert("America/New_York")
                if _pc <= _rt < _pc + pd.Timedelta(minutes=5):
                    _v = float(RMP[t][0]); _o = b.loc[_pc, ["High", "Low", "Close"]].tolist()
                    b.loc[_pc, "Close"] = _v; b.loc[_pc, "High"] = max(_o[0], _v); b.loc[_pc, "Low"] = min(_o[1], _v)
                    OVR.append([t, _pc.strftime("%H:%M"), _rt.strftime("%H:%M:%S"), *_o, _v])
            if len(b): b.to_csv(os.path.join(FB, f"{t}.csv"))
            # audit 12-15 (1): the candle before the cut + the cut candle as fetched, with the fetch time, so revisions can be proven later
            _p = pd.Timestamp(f"{day} {BAR}", tz="America/New_York"); _r = []
            for _ts in (_p - pd.Timedelta(minutes=5), _p):
                _x = b_raw[b_raw.index == _ts]
                _r.append([t, _ts.strftime("%H:%M"), pd.Timestamp.now(tz="UTC").strftime("%H:%M:%S.%f")[:12]] +
                          ([*_x.iloc[0][["Open", "High", "Low", "Close", "Volume"]].tolist()] if len(_x) else [""] * 5) +
                          [RMP[t][0], "" if not RMP[t][1] else pd.Timestamp(RMP[t][1], unit="s", tz="UTC").tz_convert("America/New_York").strftime("%H:%M:%S")])
            FETCHLOG.extend(_r)
        except Exception: pass
    FETCHLOG = []; OVR = []
    _tk = [os.path.basename(f)[:-4] for f in glob.glob(os.path.join(src, "*.csv"))]
    with ThreadPoolExecutor(16) as ex: list(ex.map(_f, _tk))
    pd.DataFrame(FETCHLOG, columns=["ticker", "bar", "fetch_utc", "Open", "High", "Low", "Close", "Volume", "rmp", "rmp_time_et"]).to_csv(
        os.path.join(D, f"early_fetch_bars_{BAR.replace(':', '')}{TAG}.csv"), index=False)
    pd.DataFrame(OVR, columns=["ticker", "bar", "rmp_time_et", "High", "Low", "Close", "rmp"]).to_csv(
        os.path.join(D, f"early_rmp_override_{BAR.replace(':', '')}{TAG}.csv"), index=False)
    print("fetched", len(os.listdir(FB)), "of", len(_tk), pd.Timestamp.now(tz="America/New_York").strftime("%H:%M:%S"), flush=True)
    src = FB
cut = pd.Timestamp(f"{day} {BAR}", tz="America/New_York")
n_ok = 0; SI = []; MISS = []  # audit A80 note: tickers without a cut row or stand-in (missing from early_standin_*), with the reason
ONLY = set(json.load(open(sys.argv[sys.argv.index("--tickers") + 1]))) if "--tickers" in sys.argv else None  # replay: universe at that time
for f in glob.glob(os.path.join(src, "*.csv")):
    if ONLY is not None and os.path.basename(f)[:-4] not in ONLY: continue
    try:
        b = pd.read_csv(f, index_col=0)
        ix = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York")
        keep = (ix < cut) | (ix == cut)
        b = b[keep].copy(); ix = ix[keep]
        tkr = os.path.basename(f)[:-4]
        if (ix == cut).any():
            k = (ix == cut); o = b.loc[k, "Open"].values
            b.loc[k, "High"] = o; b.loc[k, "Low"] = o; b.loc[k, "Close"] = o; b.loc[k, "Volume"] = 0
            n_ok += 1; SI.append([tkr, "real", float(o[0]), "", ""])
        elif STANDIN and (ix == cut - pd.Timedelta(minutes=5)).any():
            # stand-in so the cap ranking sees every candidate of this entry candle (A78). Open = Yahoo's regularMarketPrice when that
            # trade printed at/after the cut (kind rmp, may be emailed), else the last Close (kind prev: ranking only, never emailed).
            pv = float(b.Close.values[-1]); rp, rt = RMP.get(tkr, (None, None))
            ok = rp is not None and rt and pd.Timestamp(rt, unit="s", tz="UTC") >= cut
            op = float(rp) if ok else pv
            row = pd.DataFrame({"Open": [op], "High": [op], "Low": [op], "Close": [op], "Volume": [0]}, index=[cut.isoformat(sep=" ")])
            b = pd.concat([b, row]); SI.append([tkr, "rmp" if ok else "prev", op, rp if rp is not None else "",
                                                pd.Timestamp(rt, unit="s", tz="UTC").tz_convert("America/New_York").strftime("%H:%M:%S") if rt else ""])
        elif STANDIN: MISS.append([tkr, "no_prev_candle", ix[-1].strftime("%H:%M") if len(ix) else ""])
        b.to_csv(os.path.join(E, "bars", os.path.basename(f)))
    except Exception as ex:
        print("early skip", f, ex); MISS.append([os.path.basename(f)[:-4], "read_error", str(ex)[:80]])
for x in ("strat_meta.csv", "news_log.csv", "halts.csv", "candidates.csv", "combo_daily.csv", "IWM_5m.csv", "board_trades.csv"):
    p = os.path.join(D, x)
    if os.path.exists(p): shutil.copy(p, os.path.join(E, x))
tk = sys.argv[sys.argv.index("--tickers") + 1] if "--tickers" in sys.argv else os.path.join(D, "tickers.json")
if os.path.exists(tk): shutil.copy(tk, os.path.join(E, "tickers.json"))
_si = pd.DataFrame(SI, columns=["ticker", "kind", "open", "rmp", "rmp_time_et"])
_si.to_csv(os.path.join(E, "standin.csv"), index=False)  # top_mail (early) emails only real/rmp entries
pd.DataFrame([[k, v[0]] for k, v in RMP.items() if v[0] is not None and v[1] and pd.Timestamp(v[1], unit="s", tz="UTC") >= cut],  # audit: no old price
             columns=["ticker", "rmp"]).to_csv(os.path.join(E, "rmp.csv"), index=False)
if STANDIN:
    _si.to_csv(os.path.join(D, f"early_standin_{BAR.replace(':', '')}{TAG}.csv"), index=False)
    _have = {os.path.basename(f)[:-4] for f in glob.glob(os.path.join(src, "*.csv"))}
    try: _univ = set(json.load(open(tk))) if os.path.exists(tk) else set()
    except Exception: _univ = set()
    MISS += [[x, "no_bar_file", ""] for x in sorted(_univ - _have) if ONLY is None or x in ONLY]
    pd.DataFrame(MISS, columns=["ticker", "reason", "detail"]).to_csv(os.path.join(D, f"early_missing_{BAR.replace(':', '')}{TAG}.csv"), index=False)
print(f"early {day} {BAR}: {n_ok} bar files have the {BAR} candle, stand-ins {int((_si.kind != 'real').sum())}"
      f" (rmp {int((_si.kind == 'rmp').sum())})", flush=True)
env = dict(os.environ, TOPMAIL_EARLY=D, TOPMAIL_EARLY_BAR=BAR)
if DRY: env["TOPMAIL_DRY"] = "1"
for cmd, to in ((["python3", os.path.join(HERE, "strat_bots.py"), E], 240), (["python3", os.path.join(HERE, "combo_bots.py"), E], 200)):
    r = subprocess.run(cmd, cwd="/tmp", capture_output=True, text=True, timeout=to)
    if r.returncode: print("early step failed", cmd[1], r.stderr[-400:]); sys.exit(1)
    print("step done", os.path.basename(cmd[1]), pd.Timestamp.now(tz="America/New_York").strftime("%H:%M:%S.%f")[:-4], flush=True)  # 12-18: where the seconds go
if "--keep" in sys.argv:  # 12-16 probe: keep the copy's trades for the daily flip check (audit (a))
    for x in ("strat_trades.csv", "combo_trades.csv"):
        if os.path.exists(os.path.join(E, x)): shutil.copy(os.path.join(E, x), os.path.join(D, f"early_{BAR.replace(':', '')}{TAG}_{x}"))
if "--no-mail" in sys.argv: sys.exit(0)
r = subprocess.run(["python3", os.path.join(HERE, "top_mail.py"), E], cwd="/tmp", capture_output=True, text=True, timeout=(150 if os.environ.get("TOPMAIL_FAST") and not os.environ.get("TOPMAIL_BACKUP") else 60), env=env)  # 12-17: fast pass retries to 10:32:00
print(r.stdout[-3000:], r.stderr[-800:])
