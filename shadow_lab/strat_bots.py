"""STRATEGY BOTS 33-44 (user 2026-12-03): each bot trades ONE named day-trading method on its own (not a filter on Roger).
SHADOW ONLY: sends nothing. Rules = Hans's spec shadow/specs/strategies_33_textbook.md; the signal code is copied from his
independent checker strategy_audit.py so both read the same rules. Numbers are fixed (shadow/bot_numbers.csv).
Universe = every stock the live bot watches today (tickers.json). First signal per bot per stock is logged (taken=1 for the
first 2 per bot per day by entry time = the trades that count). Exit: stop first, then target, SHANNON also on a 5-min close
below VWAP, else the 15:55 close. Fee 0.2%. Closed bars only (live safe); trades still open show exit=open.
Usage: strat_bots.py DAY_DIR [--live]   --live fetches 5m bars into DAY_DIR/strat_live/bars and works there, then copies
strat_trades.csv / strat_meta.csv / strat_board.csv / strategy_audit.csv up to DAY_DIR. Without --live it uses DAY_DIR/bars."""
import glob, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pandas as pd, requests
D = sys.argv[1].rstrip("/"); LIVE = "--live" in sys.argv
day = os.path.basename(D); FEE = 0.002
W = os.path.join(D, "strat_live") if LIVE else D
os.makedirs(os.path.join(W, "bars"), exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}
NAMES = {"ORB5": 33, "ORB15": 34, "ORB30": 35, "GAPGO": 36, "MICRO": 37, "VWAPPB": 38, "SHANNON": 39, "FLAG": 40,
         "R2G": 41, "FIRSTPB": 42, "ELEPHANT": 43, "DIPCH": 44}
def yget(t, **p):
    try:
        j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{t}", timeout=20, headers=UA, params=p).json()
        res = j["chart"]["result"][0]; q = res["indicators"]["quote"][0]
        idx = pd.to_datetime(res["timestamp"], unit="s", utc=True).tz_convert("America/New_York")
        return pd.DataFrame({"Open": q["open"], "High": q["high"], "Low": q["low"], "Close": q["close"], "Volume": q["volume"]}, index=idx)
    except Exception:
        return None
tickers = json.load(open(os.path.join(D, "tickers.json"))) if os.path.exists(os.path.join(D, "tickers.json")) else \
    [os.path.basename(f)[:-4] for f in glob.glob(os.path.join(D, "bars", "*.csv"))]
# meta: prev close + 20-day average volume, known before today (cached once a day)
MP = os.path.join(D, "strat_meta.csv")
old = pd.read_csv(MP) if os.path.exists(MP) else pd.DataFrame(columns=["ticker", "prev_close", "avg_vol20"])
need = [t for t in tickers if t not in set(old.ticker)]
def m1(t):
    d = yget(t, interval="1d", range="3mo")
    if d is None: return None
    d = d.dropna(subset=["Close"]); d = d[d.index.strftime("%Y-%m-%d") < day]
    if not len(d): return None
    return {"ticker": t, "prev_close": float(d.Close.iloc[-1]), "avg_vol20": float(d.Volume.tail(20).mean())}
with ThreadPoolExecutor(8) as ex:
    new = [x for x in ex.map(m1, need) if x]
meta_df = pd.concat([old, pd.DataFrame(new)], ignore_index=True).drop_duplicates("ticker")
meta_df.to_csv(MP, index=False)
if LIVE:
    # 12-17 audit A81 (12-16 13:10 handoff rewrote ~20% of the day's rows: a new runner got Yahoo's revised/thinner history, e.g. VCX
    # 60 -> 45 bars). Intraday, a whole 5-min bar that STARTED more than FREEZE_MIN (20) min ago and is already in the file keeps its stored values, and a
    # stored bar missing from the new fetch is kept; only newer bars come from the fetch. Every override is logged in DAY/bar_freeze_log.csv.
    # The 16:05+ end-of-day refetch is unchanged (it takes Yahoo's final bars as before).
    FREEZE_MIN = 20; _fzlog = []
    def _freeze(t, b):
        f = os.path.join(W, "bars", f"{t}.csv"); nw = pd.Timestamp.now(tz="America/New_York")
        if nw.strftime("%H:%M") >= "16:05" or not os.path.exists(f): return b
        try:
            o = pd.read_csv(f, index_col=0); o = o[pd.to_numeric(o.Close, errors="coerce").notna()]
            o.index = pd.to_datetime(o.index, utc=True).tz_convert("America/New_York"); o = o[~o.index.duplicated(keep="last")]
            n = b.copy(); n.index = pd.to_datetime(n.index, utc=True).tz_convert("America/New_York")
            if not len(o) or o.index[0].date() != nw.date(): return b
            keep = o[(o.index < nw - pd.Timedelta(minutes=FREEZE_MIN)) & (o.index.second == 0) & (o.index.minute % 5 == 0)]  # only whole 5-min bars (Yahoo's live partial bar has an odd stamp)
            both = keep.index.intersection(n.index); c = ["Open", "High", "Low", "Close"]
            nrev = int((keep.loc[both, c].astype(float) - n.loc[both, c].astype(float)).abs().gt(1e-9).any(axis=1).sum())
            nmiss = int(len(keep.index.difference(n.index)))
            if nrev or nmiss: _fzlog.append([pd.Timestamp.now(tz="UTC").strftime("%Y-%m-%dT%H:%M:%SZ"), t, nrev, nmiss, len(o), len(n)])
            m = pd.concat([keep, n[~n.index.isin(keep.index)]]).sort_index()
            m.index = m.index.astype(str); m.index.name = b.index.name; return m[b.columns]
        except Exception:
            return b
    _flog = []   # 12-12 audit I1: per-pass fetch log (logging + one retry); a failed fetch used to leave the old file silently
    def b1(t):
        st = "ok"
        b = yget(t, interval="5m", range="1d", includePrePost="true")
        if b is None or not len(b):
            b = yget(t, interval="5m", range="1d", includePrePost="true"); st = "ok_retry"
        if b is not None and len(b):
            b = b.dropna(subset=["Close"])
            b = _freeze(t, b)
            b.to_csv(os.path.join(W, "bars", f"{t}.csv"))
            _flog.append([pd.Timestamp.now(tz="UTC").strftime("%Y-%m-%dT%H:%M:%SZ"), t, st, len(b), str(b.index[-1])[11:16] if len(b) else ""])
        else:
            _flog.append([pd.Timestamp.now(tz="UTC").strftime("%Y-%m-%dT%H:%M:%SZ"), t, "fail" if b is None else "empty", 0, ""])
    # 12-12 audit r3_bars (coordinator OK 12-12, live after the 12-14 close): a ticker that left tickers.json kept a bar file that stopped
    # mid-day, and bots still scored on it (12-11: 35/170 files ended before 15:50; NSTR closed at 14:10). At end of day (16:05 ET+)
    # refetch EVERY bar file of the day, not only today's tickers.json. Intraday fetching is unchanged.
    _fetch = list(tickers)
    if pd.Timestamp.now(tz="America/New_York").strftime("%H:%M") >= "16:05":
        _fetch = sorted(set(_fetch) | {os.path.basename(f)[:-4] for f in glob.glob(os.path.join(W, "bars", "*.csv"))})
    with ThreadPoolExecutor(8) as ex: list(ex.map(b1, _fetch))
    try:
        import csv as _csv
        _fp = os.path.join(D, "fetch_log.csv"); _new = not os.path.exists(_fp)
        with open(_fp, "a", newline="") as fh:
            w = _csv.writer(fh)
            if _new: w.writerow(["done_utc", "ticker", "status", "n_bars", "last_bar_et"])
            w.writerows(sorted(_flog, key=lambda r: r[1]))
    except Exception:
        pass
    if _fzlog:
        _zp = os.path.join(D, "bar_freeze_log.csv"); _zn = not os.path.exists(_zp)
        pd.DataFrame(_fzlog, columns=["done_utc", "ticker", "values_kept", "bars_kept_missing_in_fetch", "n_file", "n_fetch"]).to_csv(_zp, mode="a", header=_zn, index=False)
    meta_df.to_csv(os.path.join(W, "strat_meta.csv"), index=False)
now = pd.Timestamp.now(tz="America/New_York")
if not LIVE: now = pd.Timestamp(f"{day} 23:59", tz="America/New_York")
def load(f):
    b = pd.read_csv(f, index_col=0); b = b[pd.to_numeric(b.Close, errors="coerce").notna()].astype(float)
    b.index = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York")
    b = b[(b.index.minute % 5 == 0) & (b.index.second == 0)]  # 12-11 audit A8: drop off-grid bars (Yahoo's live-minute bar, e.g. 13:57)
    if LIVE: b = b[b.index + pd.Timedelta(minutes=5) <= pd.Timestamp(os.path.getmtime(f), unit="s", tz="UTC")]  # 12-11 A8: a candle still open when the file was fetched is partial
    return b[b.index.strftime("%Y-%m-%d") == day]

# 12-11 SPLIT GUARD (coordinator-approved 12-10 21:22Z; as Roger's live.py split_guard): Yahoo split dates come 1-6 days late, so on a
# split day prev_close can still be the old price (fake 100%+ gap). A first-bar gap >= 100% needs a TradingView check (live only, once
# a day): TV's previous close within x1.5 of Yahoo's = no split -> keep (split_chk=ok); otherwise or unchecked -> prev_close = NaN
# for the day (split_chk=split / unchecked), so every lab family (they all read strat_meta.csv) skips it. Original kept in prev_close_yahoo.
SPLIT_SKIP_GAP = 1.00
def tv_prev_close(t, open_):
    r = requests.post("https://scanner.tradingview.com/america/scan", timeout=10, json={
        "filter": [{"left": "name", "operation": "equal", "right": t}], "columns": ["name", "open", "close", "close[1]"], "range": [0, 5]}).json()
    for row in r.get("data", []):
        name, tv_open, close, close1 = row["d"]
        if name != t or not close: continue
        if tv_open and abs(tv_open / open_ - 1) < 0.10 and close1: return float(close1)
        return float(close)
    return None
def split_guard(mp_out):
    global meta_df
    m = meta_df.set_index("ticker")
    for c_ in ("prev_close_yahoo", "split_chk"):
        if c_ not in m: m[c_] = np.nan if c_ == "prev_close_yahoo" else ""
    m["split_chk"] = m.split_chk.fillna("").astype(str).replace("nan", "")
    changed = False
    for f in glob.glob(os.path.join(W, "bars", "*.csv")):
        tk = os.path.basename(f)[:-4]
        if tk not in m.index or m.at[tk, "split_chk"] not in ("", "retry") or (m.at[tk, "split_chk"] == "retry" and not LIVE): continue
        pc = m.at[tk, "prev_close_yahoo"] if m.at[tk, "split_chk"] == "retry" else m.at[tk, "prev_close"]
        if not (pc == pc and pc > 0): continue
        try:
            b = load(f); r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
        except Exception:
            continue
        if not len(r) or r.index[0].hour * 60 + r.index[0].minute != 570: continue   # gap = open of the 09:30 bar, as the universe rule
        o0 = float(r.Open.iloc[0])
        if o0 / pc - 1 < SPLIT_SKIP_GAP: continue
        tvp = None
        if LIVE:
            try: tvp = tv_prev_close(tk, o0)
            except Exception as e_: print(tk, "split check failed", e_)
        res = ("retry" if (LIVE and now.hour * 60 + now.minute < 630) else "unchecked") if not (tvp and tvp > 0) else ("ok" if 1 / 1.5 <= tvp / pc <= 1.5 else "split")
        m.at[tk, "split_chk"] = res; m.at[tk, "prev_close_yahoo"] = pc; changed = True   # retry (live, TV failed, before 10:30 ET): skipped this cycle, asked again next cycle
        m.at[tk, "prev_close"] = pc if res == "ok" else np.nan
        print(f"{tk}: gap {o0 / pc - 1:.0%} split check -> {res} (TV prev close {tvp})")
    if changed:
        meta_df = m.reset_index()
        for p_ in mp_out: meta_df.to_csv(p_, index=False)
split_guard([MP] + ([os.path.join(W, "strat_meta.csv")] if LIVE else []))
meta = pd.read_csv(os.path.join(W, "strat_meta.csv") if LIVE else MP).set_index("ticker")   # read back from csv = same floats as the audit

def signals(tk, b):
    """returns {bot: (entry_time 'HH:MM', entry, stop, target or nan)} first signal per bot"""
    pm = b[b.index.hour * 60 + b.index.minute < 570]; r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    r = r[r.index + pd.Timedelta(minutes=5) <= now]  # closed bars only
    if len(r) < 2: return {}, r
    o, h, l, c, v = [r[k].values for k in ['Open', 'High', 'Low', 'Close', 'Volume']]
    tm = np.array([t.hour * 60 + t.minute for t in r.index]); T = [t.strftime('%H:%M') for t in r.index]
    pc = meta.prev_close.get(tk, np.nan) if meta is not None else np.nan
    av = meta.avg_vol20.get(tk, np.nan) if meta is not None else np.nan
    gap = o[0] / pc - 1 if pc == pc else np.nan; price = o[0]
    pmh = pm.High.max() if len(pm) else np.nan; pmv = pm.Volume.sum() if len(pm) else 0
    vw = np.cumsum((h + l + c) / 3 * v) / np.maximum(np.cumsum(v), 1); cumv = np.cumsum(v) + pmv
    if '-' in tk or '.' in tk or (len(tk) == 5 and tk[-1] in 'WUR'): return {}  # 12-04 George: common stock only (no preferreds, warrants, units, rights; symbol proxy)
    if not (pc == pc and gap >= 0.05 and 1 <= price <= 20 and av == av and av >= 100000): return {}  # 12-04: liquid names only (20d avg volume >= 100k shares)  # live universe: 5%+ gap, open $1-20 (spec 12-03)
    S = {}
    def put(bot, i, e, st, tg):
        if bot in S or i >= len(c) or tm[i] >= 955 or not (st < e) or (e - st) / e > 0.1001: return  # 12-03: skip risk >10% (tight-risk rule of the 2R methods)  # no entry on the 15:55 exit bar; stop must be below entry
        S[bot] = (T[i], e, st, tg, i, T[max(i - 1, 0)])
    cap = lambda e, st: max(st, e * 0.90)
    # ORB5
    if c[0] > o[0]:
        for i in range(1, len(c)):
            if h[i] > h[0]: e = max(h[0], o[i]); put('ORB5', i, e, cap(e, l[0]), np.nan); break
    for nb, bot in [(3, 'ORB15'), (6, 'ORB30')]:
        if len(c) > nb:
            hi, lo = h[:nb].max(), l[:nb].min()
            for i in range(nb, len(c)):
                if h[i] > hi: e = max(hi, o[i]); put(bot, i, e, cap(e, lo), np.nan); break
    cam = (2 <= price <= 20) and gap == gap and gap >= 0.10
    if cam and pmh == pmh:  # GAPGO
        for i in range(0, len(c)):
            if tm[i] > 630: break
            if h[i] > pmh and h[:i].max(initial=0) <= pmh and i >= 1:
                e = max(pmh, o[i]); st = l[i - 1]
                if st < e: put('GAPGO', i, e, st, e + 2 * (e - st))
                break
    if cam and av == av:  # MICRO
        for i in range(3, len(c)):
            if tm[i] > 660: break
            k = i - 1
            if h[k] < h[k - 1] and h[:k].max() == max(h[max(0, k - 3):k]) and cumv[k] >= 0.3 * av and c[k] > vw[k] and h[i] > h[k]:  # 12-04: pullback must hold above VWAP (Cameron)
                e = max(h[k], o[i]); st = l[max(0, k - 2):k + 1].min()
                if 0.01 <= (e - st) / e <= 0.10: put('MICRO', i, e, st, e + 2 * (e - st)); break
    for i in range(4, len(c) - 1):  # VWAPPB
        if tm[i] < 600: continue
        if (c[i - 3:i] > vw[i - 3:i]).all() and l[i] <= vw[i] * 1.003 and c[i] > vw[i] and h[i + 1] > h[i]:
            e = max(h[i], o[i + 1]); st = min(l[i], vw[i] * 0.99); put('VWAPPB', i + 1, e, st, e + 2 * (e - st)); break
    for i in range(6, len(c) - 1):  # SHANNON
        if tm[i] < 600: continue
        if not (c[:i] > vw[:i]).all(): break
        if l[i - 1] <= vw[i - 1] * 1.003 and c[i] > o[i] and c[i] > vw[i]: put('SHANNON', i + 1, o[i + 1], vw[i] * 0.97, np.nan); break
    for p in range(3, len(c) - 3):  # FLAG
        if 'FLAG' in S or tm[p] > 900: break
        base = l[max(0, p - 3):p].min()
        if h[p] / base - 1 >= 0.05 and h[p] >= h[:p].max():  # 12-04: pole makes a new high of day (Cameron/Aziz bull flag)
            for fl in (2, 3, 4):
                a, z = p + 1, p + fl
                if z + 1 >= len(c): break
                if h[a:z + 1].max() <= h[p] and v[a:z + 1].mean() < v[max(0, p - 2):p + 1].mean() and l[a:z + 1].min() > (h[p] + base) / 2:
                    fh = h[a:z + 1].max()
                    if h[z + 1] > fh: e = max(fh, o[z + 1]); st = l[a:z + 1].min(); put('FLAG', z + 1, e, st, e + 2 * (e - st)); break
    for i in range(2, len(c)):  # R2G vs the day's OPEN (12-03: gap-up universe, so the reference is o0, not prev close)
        if tm[i] > 660: break
        if (c[1:i] < o[0]).any() and h[i] > o[0] and h[i - 1] <= o[0] and c[i - 1] < o[0]:
            e = max(o[0], o[i]); st = cap(e, l[:i].min()); put('R2G', i, e, st, e + 2 * (e - st)); break
    if gap == gap and gap >= 0.05:  # FIRSTPB
        for i in range(2, len(c)):
            if tm[i] > 630: break
            hod = h[:i].max(); j = int(np.argmax(h[:i]))
            pbs = range(j + 1, i)
            if 1 <= len(pbs) <= 3 and all((c[q] < o[q]) or (h[q] < h[q - 1]) for q in pbs) and all(c[q] >= vw[q] for q in pbs) and h[i] > h[i - 1] and h[i - 1] < hod:
                e = max(h[i - 1], o[i]); st = l[j + 1:i].min()
                if (e - st) / e <= 0.10: put('FIRSTPB', i, e, st, e + 2 * (e - st)); break
    rg = h - l  # ELEPHANT
    for i in range(10, len(c) - 1):
        if c[i] > o[i] and rg[i] >= 2 * rg[i - 10:i].mean() and (c[i] - l[i]) >= 0.75 * rg[i]:
            if h[i + 1] > h[i]: e = max(h[i], o[i + 1]); put('ELEPHANT', i + 1, e, (h[i] + l[i]) / 2, None or e + 2 * (e - (h[i] + l[i]) / 2))
            break
    if price < 2:  # DIPCH
        k = np.where(tm == 625)[0]; m = np.where(tm == 630)[0]
        if len(k) and len(m):
            fh, fl = h[:k[0] + 1].max(), l[:k[0] + 1].min()
            if fh > fl and (c[k[0]] - fl) / (fh - fl) <= 0.30: e = o[m[0]]; put('DIPCH', m[0], e, e * 0.90, e * 1.15)
    return S, r

def sim(r, bot, i, e, st, tg):
    """walk from entry bar i on closed bars up to 15:50 (bar closing 15:55). returns (pct, exit)"""
    r = r[r.index.hour * 60 + r.index.minute <= 950]
    o, h, l, c = [r[k].values for k in ["Open", "High", "Low", "Close"]]
    v = r.Volume.values; vw = np.cumsum((h + l + c) / 3 * v) / np.maximum(np.cumsum(v), 1)
    tg = tg if tg == tg and tg is not None else None
    if i >= len(c) or st >= e: return None, "bad"
    if l[i] <= st: return st / e - 1 - FEE, "stop"
    if tg is not None and h[i] >= tg and c[i] >= tg: return tg / e - 1 - FEE, "target"
    for j in range(i + 1, len(c)):
        if o[j] <= st: return o[j] / e - 1 - FEE, "stop"
        if l[j] <= st: return st / e - 1 - FEE, "stop"
        if tg is not None and o[j] >= tg: return o[j] / e - 1 - FEE, "target"
        if tg is not None and h[j] >= tg: return tg / e - 1 - FEE, "target"
        if bot == "SHANNON" and c[j] < vw[j]: return c[j] / e - 1 - FEE, "vwap"
    done = r.index[-1].hour * 60 + r.index[-1].minute >= 950 or now >= pd.Timestamp(f"{day} 16:00", tz="America/New_York")  # 12-07: thin stock with no 15:50 bar -> last close after the day ends
    return c[-1] / e - 1 - FEE, ("close" if done else "open")

rows = []
for f in sorted(glob.glob(os.path.join(W, "bars", "*.csv"))):
    tk = os.path.basename(f)[:-4]
    try:
        S, r = signals(tk, load(f))
    except Exception as ex:
        print("skip", tk, ex); continue
    for bot, (t, e, st, tg, i, ts) in S.items():
        ret, ex_ = sim(r, bot, i, e, st, tg)
        if ret is None: continue
        rows.append({"bot": f"{NAMES[bot]} {bot}", "ticker": tk, "signal_time": ts, "entry_time": t, "entry": round(e, 6),
                     "stop": round(st, 6), "target": round(tg, 6) if tg == tg and tg is not None else "",
                     "result_pct": round(ret * 100, 2), "exit": ex_})
T = pd.DataFrame(rows, columns=["bot", "ticker", "signal_time", "entry_time", "entry", "stop", "target", "result_pct", "exit"])
T = T.sort_values(["entry_time", "ticker"]); T["taken"] = (T.groupby("bot").cumcount() < 2).astype(int)
T.to_csv(os.path.join(W, "strat_trades.csv"), index=False)
board = []
for bot, n0 in NAMES.items():
    g = T[(T.bot == f"{n0} {bot}") & (T.taken == 1)]; n = len(g); w = int((g.result_pct > 0).sum())
    board.append({"date": day, "brain": f"B{n0} {bot}", "stop": "own", "tp": "own", "delay": 0, "n": n, "wins": w,
                  "win_pct": round(100 * w / n, 1) if n else "", "avg_pct": round(g.result_pct.mean(), 3) if n else "",
                  "sum_pct": round(g.result_pct.sum(), 2), "signals_all": int((T.bot == f"{n0} {bot}").sum()),
                  "open": int((g.exit == "open").sum()), "tickers": " ".join(g.ticker)})
B = pd.DataFrame(board); B.to_csv(os.path.join(W, "strat_board.csv"), index=False)
aud = os.path.join(os.path.dirname(os.path.abspath(__file__)), "strategy_audit.py")
if os.path.exists(aud): subprocess.run([sys.executable, aud, W], capture_output=True, timeout=600)
if LIVE:
    for fn in ("strat_trades.csv", "strat_board.csv", "strategy_audit.csv"):
        if os.path.exists(os.path.join(W, fn)): shutil.copy(os.path.join(W, fn), os.path.join(D, fn))
print(B[["brain", "n", "wins", "avg_pct", "signals_all", "open", "tickers"]].to_string(index=False))
