"""COMBINATION BOTS 45-80 + TEAM BOTS 81-92 (spec shadow/specs/combos_45plus.md, pre-registered 12-04 / 12-05).
SHADOW ONLY: sends nothing. Runs right after strat_bots.py on the same day dir and reads its outputs:
  W/bars/*.csv (5m), W/strat_meta.csv (prev_close, avg_vol20), W/strat_trades.csv (ALL first signals of 33-44),
  D/candidates.csv (Roger rows: p, score, live_take), D/board_trades.csv (bot 6 chase check, EOD only).
Readings confirmed by Hans 12-04: RVOL = REGULAR-session volume up to and incl. the signal bar / avg_vol20;
NE = vwap_hold (share of the 6 closed bars before the signal bar closing above VWAP) <= 4/6 and first 5m bar not green;
RSCORE/ROGER = latest candidates.csv row at or before the signal, no row = false (lab days only);
2ND/AGREE = another method's ENTRY bar strictly earlier. Signal bar = the closed bar before the entry bar.
Same rules as 33-44: universe, no entry on 15:55 bar, stop < entry, risk <= 10%, first 2 per bot per day, fee 0.2%.
Usage: combo_bots.py DAY_DIR [--live]  ->  combo_trades.csv / combo_board.csv (in W, copied up to D when --live)."""
import glob, json, os, shutil, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pandas as pd, requests
D = sys.argv[1].rstrip("/"); LIVE = "--live" in sys.argv
day = os.path.basename(D); FEE = 0.002
W = os.path.join(D, "strat_live") if LIVE else D
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36"}
NUM = {"DIPCH+2ND": 45, "DIPCH+RVOL1": 46, "DIPCH+NE": 47, "DIPCH+RSCORE": 48, "DIPCH R10": 49, "DIPCH+GAP10": 50,
       "DIPCH+UNDER1": 51, "R2G+CHEAP": 52, "R2G+RVOL05": 53, "R2G+BVOL2": 54, "R2G+RSCORE": 55, "R2G R10": 56,
       "GAPGO+PRICE5": 57, "GAPGO+2ND": 58, "GAPGO+BVOL2": 59, "GAPGO+RSCORE": 60, "SHANNON+EARLY": 61,
       "SHANNON+RVOL05": 62, "SHANNON+RSCORE": 63, "SHANNON R10": 64, "VWAPPB+2ND2": 65, "FIRSTPB+2ND2": 66,
       "MICRO+2ND2": 67, "ORB5+BVOL2": 68, "ORB15+BVOL2": 69, "FLAG+BVOL2": 70, "ELEPHANT+RVOL1": 71, "ROGER+2ND": 72,
       "ROGER+R2G": 73, "ROGER+BVOL2": 74, "ROGER+RVOL05": 75, "NOTEXT3+RVOL05": 76, "AGREE2": 77, "AGREE3": 78,
       "BEST4": 79, "BEST4 R10": 80, "SHAKEOUT": 81, "VWAP_RECLAIM": 82, "PM_DIP": 83, "GAPFILL_HOLD": 84,
       "POWER_HOUR": 85, "DAY2": 86, "ATR_ORB": 87, "NOCHASE_ROGER": 88, "REGIME": 89, "HOT_HAND": 90,
       "CHEAP_DEMAND": 91, "LATE_R2G": 92,
       "VP_VAL_LONG": 93, "VP_VAH_SHORT": 94, "VP_REENTRY_LONG": 95, "VP_REENTRY_SHORT": 96, "VP_BREAKOUT_LONG": 97,
       "DIPCH_TOPGAP": 98,
       "DIPCH_VOL": 99, "DIPCH_BUYERS": 100, "DIPCH_NEWS": 101, "DIPCH_HAMMER": 102, "DIPCH_GAP15": 103,
       "J1 ROGER+DIPCH": 104, "J2 ROGER_FIRST2_5USD": 105, "J4 BEST_EXITS": 106, "J5 PLAYBOOK": 107, "J5b PLAYBOOK_R10": 108,
       "ROGER_NOHALT": 109, "DIPCH_R10_GAP10": 110, "ROGER8_NEARVWAP": 111,
       "R2G_GREENDAY": 142, "DIPCH_NO_OFFERING": 143, "ROGER_NO_OFFERING": 144,
       "PLAYBOOK_V2": 145}
# EXIT CLONES (user 12-07): copies of existing bots with their own stop/target; originals unchanged.
# Spec file shadow/specs/exit_clones.csv: num,name,base,stop_pct,tp_pct   base = a method (ORB5..DIPCH), a combo name above, or ROGER;
# stop_pct/tp_pct in % of entry (tp empty = no target, hold to the close). Same signals as the base, first 2 per day by time.
CLONES = []
_cp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "specs", "exit_clones.csv")
if not os.path.exists(_cp): _cp = os.path.join(os.path.dirname(os.path.realpath(sys.argv[1].rstrip("/"))), "..", "shadow", "specs", "exit_clones.csv")
for _c in [os.path.join(os.path.dirname(os.path.abspath(__file__)), "exit_clones.csv"), _cp]:
    if os.path.exists(_c):
        for _r in pd.read_csv(_c).itertuples():
            NUM[str(_r.name)] = int(_r.num); CLONES.append((str(_r.name), str(_r.base).split(" ")[-1], float(_r.stop_pct) / 100, float(_r.tp_pct) / 100 if _r.tp_pct == _r.tp_pct else None))
        break
PORTF = {"J1 ROGER+DIPCH", "J5 PLAYBOOK", "J5b PLAYBOOK_R10", "PLAYBOOK_V2"}  # 12-07 James portfolios: component trades + a daily row
SHORTS = {"VP_VAH_SHORT", "VP_REENTRY_SHORT"}  # 12-06: PAPER-ONLY shorts (side=S); never feed anything that emails
METHODS = ["ORB5", "ORB15", "ORB30", "GAPGO", "MICRO", "VWAPPB", "SHANNON", "FLAG", "R2G", "FIRSTPB", "ELEPHANT", "DIPCH"]

def yget(t, **p):
    try:
        j = requests.get(f"https://query2.finance.yahoo.com/v8/finance/chart/{t}", timeout=20, headers=UA, params=p).json()
        res = j["chart"]["result"][0]; q = res["indicators"]["quote"][0]
        idx = pd.to_datetime(res["timestamp"], unit="s", utc=True).tz_convert("America/New_York")
        return pd.DataFrame({"Open": q["open"], "High": q["high"], "Low": q["low"], "Close": q["close"], "Volume": q["volume"]}, index=idx)
    except Exception:
        return None
def load(f):
    b = pd.read_csv(f, index_col=0); b = b[pd.to_numeric(b.Close, errors="coerce").notna()].astype(float)
    b.index = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York")
    b = b[(b.index.minute % 5 == 0) & (b.index.second == 0)]  # 12-11 audit A8: drop off-grid bars (Yahoo's live-minute bar, e.g. 13:57)
    if LIVE: b = b[b.index + pd.Timedelta(minutes=5) <= pd.Timestamp(os.path.getmtime(f), unit="s", tz="UTC")]  # 12-11 A8: a candle still open when the file was fetched is partial
    return b[b.index.strftime("%Y-%m-%d") == day]
now = pd.Timestamp.now(tz="America/New_York") if LIVE else pd.Timestamp(f"{day} 23:59", tz="America/New_York")
meta = pd.read_csv(os.path.join(W, "strat_meta.csv")).set_index("ticker")
ST = pd.read_csv(os.path.join(W, "strat_trades.csv")) if os.path.exists(os.path.join(W, "strat_trades.csv")) else pd.DataFrame(columns=["bot", "ticker", "entry_time"])
ST["m"] = ST.bot.str.split(" ").str[1]
CP = os.path.join(D, "candidates.csv")
CA = pd.read_csv(CP) if os.path.exists(CP) else pd.DataFrame(columns=["ticker", "bar_close", "p", "live_take", "entry", "first_bar_ret"])
CA = CA[pd.to_numeric(CA.p, errors="coerce").notna()].copy(); CA["p"] = CA.p.astype(float)
# live-safe: a row counts only if the lab saw it within 5 min of its candle close (late backfill rows were not known live)
if "seen_at" in CA:
    _sa = pd.to_datetime(day + " " + CA.seen_at.astype(str).str[:8], errors="coerce"); _bc = pd.to_datetime(day + " " + CA.bar_close.astype(str), errors="coerce")
    CA = CA[(_sa - _bc) <= pd.Timedelta(minutes=5)]
BT = os.path.join(D, "board_trades.csv")
B6 = None
if os.path.exists(BT):
    b = pd.read_csv(BT); b = b[b.brain.str.startswith("B6 ")]; B6 = set(b.ticker)

# daily context for DAY2: yesterday gap, yesterday volume, avg of up to 20 days before yesterday (cached)
DP = os.path.join(D, "combo_daily.csv")
dold = pd.read_csv(DP) if os.path.exists(DP) else pd.DataFrame(columns=["ticker", "y_gap", "y_vol", "y_avl"])
bars = {os.path.basename(f)[:-4]: f for f in glob.glob(os.path.join(W, "bars", "*.csv"))}
def d1(t):
    d = yget(t, interval="1d", range="3mo")
    if d is None: return None
    d = d.dropna(subset=["Close"]); d = d[d.index.strftime("%Y-%m-%d") < day]
    if len(d) < 3: return {"ticker": t, "y_gap": np.nan, "y_vol": np.nan, "y_avl": np.nan}
    return {"ticker": t, "y_gap": float(d.Open.iloc[-1] / d.Close.iloc[-2] - 1), "y_vol": float(d.Volume.iloc[-1]),
            "y_avl": float(d.Volume.iloc[:-1].tail(20).mean())}
need = [t for t in bars if t not in set(dold.ticker)]
with ThreadPoolExecutor(8) as ex: new = [x for x in ex.map(d1, need) if x]
DD = pd.concat([dold, pd.DataFrame(new)], ignore_index=True).drop_duplicates("ticker"); DD.to_csv(DP, index=False)
DD = DD.set_index("ticker")
# IWM first 30 minutes for REGIME
iwm = yget("IWM", interval="5m", range="5d") if LIVE else None
if iwm is None and os.path.exists(os.path.join(W, "IWM_5m.csv")): iwm = load(os.path.join(W, "IWM_5m.csv"))
regime = None
if iwm is not None:
    iwm = iwm.dropna(subset=["Close"]); iwm = iwm[iwm.index.strftime("%Y-%m-%d") == day]
    iwm.to_csv(os.path.join(W, "IWM_5m.csv"))
    if W != D: iwm.to_csv(os.path.join(D, "IWM_5m.csv"))  # 12-07: also at day level (REGIME input)
    a = iwm[[t.hour * 60 + t.minute == 570 for t in iwm.index]]; z = iwm[[t.hour * 60 + t.minute == 595 for t in iwm.index]]
    if len(a) and len(z) and z.index[0] + pd.Timedelta(minutes=5) <= now:
        regime = "red" if z.Close.iloc[0] < a.Open.iloc[0] else "green"
# 109: LULD / volatility halts seen today (collector.py halts.csv; exists from 12-07)
HALTS = {}
_hp = os.path.join(D, "halts.csv")
if os.path.exists(_hp):
    _h = pd.read_csv(_hp, dtype=str).fillna("")
    _h = _h[_h.reason.isin(["LUDP", "M"]) & (_h.halt_date == pd.Timestamp(day).strftime("%m/%d/%Y"))]
    for x in _h.itertuples(): HALTS.setdefault(x.symbol, []).append(x.halt_time[:5])
# 143/144: offering-type news per ticker (collector.py news_log.csv; exists from 12-07). Live-safe: published AND first seen before the cutoff
OFFER = {}
_np = os.path.join(D, "news_log.csv")
if os.path.exists(_np):
    _n = pd.read_csv(_np, dtype=str).fillna("")
    _n = _n[_n.title.str.contains(r"offering|pricing|warrant|registered direct|dilut|\bATM\b", case=False, regex=True)]
    _prev = (pd.Timestamp(day) - pd.offsets.BDay(1)).strftime("%Y-%m-%d")
    _start = pd.Timestamp(f"{_prev} 16:00", tz="America/New_York")
    for x in _n.itertuples():
        pt = pd.Timestamp(x.published_utc).tz_convert("America/New_York"); fs = pd.Timestamp(x.first_seen_utc).tz_convert("America/New_York")
        if pt >= _start: OFFER.setdefault(x.ticker, []).append(max(pt, fs))
def offering_before(tk, hhmm):
    lim = pd.Timestamp(f"{day} {hhmm}", tz="America/New_York")
    return any(t <= lim for t in OFFER.get(tk, []))
# HOT_HAND: previous 10 trading days of the 12 methods (lab strat_board files + history file if present)
HH = None
S = os.path.dirname(os.path.realpath(D))  # OUT is a symlink into the shadow-data checkout on GitHub
prev = sorted(x for x in glob.glob(os.path.join(S, "20??-??-??", "strat_board.csv")) if os.path.basename(os.path.dirname(x)) < day)
hist = os.path.join(S, "strat_history_board.csv")
frames = [pd.read_csv(x) for x in prev] + ([pd.read_csv(hist)] if os.path.exists(hist) else [])
if frames:
    P = pd.concat(frames); P = P[P.date < day].drop_duplicates(["date", "brain"], keep="first")
    days10 = sorted(P.date.unique())[-10:]
    if len(days10) >= 10:
        P = P[P.date.isin(days10)]; P["m"] = P.brain.str.split(" ").str[1]
        g = P.groupby("m").agg(n=("n", "sum"), s=("sum_pct", "sum")); g = g[g.n >= 3]
        g["avg"] = g.s / g.n; HH = list(g.sort_values("avg", ascending=False).index[:2])

def sim(r, i, e, st, tg, vwap_exit=False):
    r = r[r.index.hour * 60 + r.index.minute <= 950]
    o, h, l, c = [r[k].values for k in ["Open", "High", "Low", "Close"]]
    v = r.Volume.values; vw = np.cumsum((h + l + c) / 3 * v) / np.maximum(np.cumsum(v), 1)
    tg = tg if tg is not None and tg == tg else None
    if i >= len(c) or st >= e: return None, "bad"
    if l[i] <= st: return st / e - 1 - FEE, "stop"
    if tg is not None and h[i] >= tg and c[i] >= tg: return tg / e - 1 - FEE, "target"
    for j in range(i + 1, len(c)):
        if o[j] <= st: return o[j] / e - 1 - FEE, "stop"
        if l[j] <= st: return st / e - 1 - FEE, "stop"
        if tg is not None and o[j] >= tg: return o[j] / e - 1 - FEE, "target"
        if tg is not None and h[j] >= tg: return tg / e - 1 - FEE, "target"
        if vwap_exit and c[j] < vw[j]: return c[j] / e - 1 - FEE, "vwap"
    done = r.index[-1].hour * 60 + r.index[-1].minute >= 950 or now >= pd.Timestamp(f"{day} 16:00", tz="America/New_York")  # 12-07: thin stock with no 15:50 bar -> last close after the day ends
    return c[-1] / e - 1 - FEE, ("close" if done else "open")

# ---- Volume Profile 93-97 (Hans spec shadow/specs/volume_profile_93.md; code = research/round233_volume_profile.py) ----
NB = 40
def vprofile(h, l, v):
    lo, hi = l.min(), h.max()
    if not hi > lo: return None
    edges = np.linspace(lo, hi, NB + 1); vol = np.zeros(NB)
    for a, b, x in zip(l, h, v):
        i0, i1 = np.searchsorted(edges, a, 'right') - 1, np.searchsorted(edges, b, 'left') - 1
        i0, i1 = max(0, min(i0, NB - 1)), max(0, min(i1, NB - 1)); vol[i0:i1 + 1] += x / (i1 - i0 + 1)
    p = int(np.argmax(vol)); a = b = p; tot = vol.sum()
    while vol[a:b + 1].sum() < 0.7 * tot:
        up = vol[b + 1] if b + 1 < NB else -1; dn = vol[a - 1] if a > 0 else -1
        if up >= dn: b += 1
        else: a -= 1
    mid = (edges[:-1] + edges[1:]) / 2
    return mid[p], edges[b + 1], edges[a]
def vwalk(o, h, l, c, n, i, e, st, tg, side, done):
    s = 1 if side == 'L' else -1
    hit_st = lambda j: (l[j] <= st) if s > 0 else (h[j] >= st)
    hit_tg = lambda j: (h[j] >= tg) if s > 0 else (l[j] <= tg)
    if hit_st(i): return s * (st / e - 1), 'stop'
    for j in range(i + 1, n):
        if (o[j] <= st) if s > 0 else (o[j] >= st): return s * (o[j] / e - 1), 'stop'
        if hit_st(j): return s * (st / e - 1), 'stop'
        if (o[j] >= tg) if s > 0 else (o[j] <= tg): return s * (o[j] / e - 1), 'target'
        if hit_tg(j): return s * (tg / e - 1), 'target'
    return s * (c[n - 1] / e - 1), ('close' if done else 'open')

rows = []; PB = []; RB = {}  # PB: building blocks for James bots 104-108
for tk, f in sorted(bars.items()):
    if '-' in tk or '.' in tk or (len(tk) == 5 and tk[-1] in 'WUR'): continue
    try: b = load(f)
    except Exception: continue
    r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    r = r[r.index + pd.Timedelta(minutes=5) <= now]
    if len(r) < 2: continue
    o, h, l, c, v = [r[k].values for k in ['Open', 'High', 'Low', 'Close', 'Volume']]
    tm = np.array([t.hour * 60 + t.minute for t in r.index]); T = [t.strftime('%H:%M') for t in r.index]; ix = {t: k for k, t in enumerate(T)}
    pc = meta.prev_close.get(tk, np.nan); av = meta.avg_vol20.get(tk, np.nan)
    gap = o[0] / pc - 1 if pc == pc else np.nan; price = o[0]
    if not (pc == pc and gap >= 0.05 and 1 <= price <= 20 and av == av and av >= 100000): continue
    vw = np.cumsum((h + l + c) / 3 * v) / np.maximum(np.cumsum(v), 1)
    rvol = lambda s: v[:s + 1].sum() / av
    bvol = lambda s: v[s] / v[max(0, s - 6):s].mean() if s >= 1 and v[max(0, s - 6):s].mean() > 0 else 0
    vhold = lambda s: float((c[max(0, s - 6):s] > vw[max(0, s - 6):s]).mean()) if s >= 1 else 0.0
    ne = lambda s: vhold(s) <= 4 / 6 + 1e-9 and c[0] <= o[0]
    cat = CA[CA.ticker == tk]
    def rscore(s):  # latest candidates row for this stock at or before the signal bar close; top 20% of today's rows so far
        tclose = (r.index[s] + pd.Timedelta(minutes=5)).strftime('%H:%M')
        mine = cat[cat.bar_close <= tclose]; allr = CA[CA.bar_close <= tclose]
        if mine.empty or len(allr) < 5: return False
        return mine.p.iloc[-1] >= allr.p.quantile(0.80)
    S = {}
    def put(bot, i, e, st, tg, vwap_exit=False, base="", wide=False):
        if bot in S or i >= len(c) or i < 1 or tm[i] >= 955 or not (st < e) or (not wide and (e - st) / e > 0.1001): return
        S[bot] = (i, e, st, tg, vwap_exit, base)
    # base method first signals (from strat_bots, same rules) on this stock
    M = {}
    for x in ST[ST.ticker == tk].itertuples():
        if x.entry_time in ix: M[x.m] = (ix[x.entry_time], float(x.entry), float(x.stop), float(x.target) if str(x.target) not in ("", "nan") else np.nan)
    earlier = lambda m, i: [k for k, (j, *_ ) in M.items() if k != m and j < i]
    def own(m, cond, name, r10=False):
        if m not in M: return
        i, e, st, tg = M[m]
        if not cond(i): return
        if r10: put(name, i, e, e * 0.90, e * 1.20, base=m)
        else: put(name, i, e, st, tg, vwap_exit=(m == "SHANNON"), base=m)
    own("DIPCH", lambda i: any(tm[M[k][0]] < 630 for k in earlier("DIPCH", i)), "DIPCH+2ND")
    own("DIPCH", lambda i: rvol(i - 1) >= 1.0, "DIPCH+RVOL1")
    own("DIPCH", lambda i: ne(i - 1), "DIPCH+NE")
    own("DIPCH", lambda i: rscore(i - 1), "DIPCH+RSCORE")
    own("DIPCH", lambda i: True, "DIPCH R10", r10=True)
    # 99-103 DIPCH clones (Hans 12-07): bot 44 + ONE filter known at 10:30; s = the 10:25 bar
    def _news(i):
        tclose = T[i]  # rows the lab saw up to 10:30
        if "news_since_prev_close" not in cat: return False
        x = pd.to_numeric(cat[cat.bar_close <= tclose].news_since_prev_close, errors="coerce").fillna(0)
        return bool((x > 0).any())
    _rng = lambda k: h[k] - l[k]
    own("DIPCH", lambda i: rvol(i - 1) >= 1.0, "DIPCH_VOL")
    own("DIPCH", lambda i: c[i - 1] > o[i - 1] and _rng(i - 1) > 0 and (c[i - 1] - l[i - 1]) >= 0.6 * _rng(i - 1), "DIPCH_BUYERS")
    own("DIPCH", _news, "DIPCH_NEWS")
    own("DIPCH", lambda i: (min(o[i - 1], c[i - 1]) - l[i - 1]) >= 2 * abs(c[i - 1] - o[i - 1]) and (h[i - 1] - max(o[i - 1], c[i - 1])) <= abs(c[i - 1] - o[i - 1]) and _rng(i - 1) > 0, "DIPCH_HAMMER")
    own("DIPCH", lambda i: gap >= 0.15, "DIPCH_GAP15")
    own("DIPCH", lambda i: True, "DIPCH_TOPGAP")  # 98 (Hans 12-07): same DIPCH signals; the 2 per day with the LARGEST gap are taken
    own("DIPCH", lambda i: gap >= 0.10, "DIPCH+GAP10")
    own("DIPCH", lambda i: gap >= 0.10, "DIPCH_R10_GAP10", r10=True)  # 110
    own("DIPCH", lambda i: not offering_before(tk, "10:30"), "DIPCH_NO_OFFERING")  # 143
    own("R2G", lambda i: regime == "green" and tm[i] >= 600, "R2G_GREENDAY")  # 142
    own("DIPCH", lambda i: M["DIPCH"][1] < 1.0, "DIPCH+UNDER1")  # entry price < $1 (open must be >= $1 by the universe rule)
    own("R2G", lambda i: M["R2G"][1] < 2.0, "R2G+CHEAP")
    own("R2G", lambda i: rvol(i - 1) >= 0.5, "R2G+RVOL05")
    own("R2G", lambda i: bvol(i - 1) >= 2, "R2G+BVOL2")
    own("R2G", lambda i: rscore(i - 1), "R2G+RSCORE")
    own("R2G", lambda i: True, "R2G R10", r10=True)
    own("GAPGO", lambda i: M["GAPGO"][1] >= 5, "GAPGO+PRICE5")
    own("GAPGO", lambda i: len(earlier("GAPGO", i)) >= 1, "GAPGO+2ND")
    own("GAPGO", lambda i: bvol(i - 1) >= 2, "GAPGO+BVOL2")
    own("GAPGO", lambda i: rscore(i - 1), "GAPGO+RSCORE")
    own("SHANNON", lambda i: tm[i] <= 630, "SHANNON+EARLY")
    own("SHANNON", lambda i: rvol(i - 1) >= 0.5, "SHANNON+RVOL05")
    own("SHANNON", lambda i: rscore(i - 1), "SHANNON+RSCORE")
    if "SHANNON" in M:
        i, e, st, tg = M["SHANNON"]; put("SHANNON R10", i, e, e * 0.90, e * 1.20, base="SHANNON")
    for m in ("VWAPPB", "FIRSTPB", "MICRO"): own(m, lambda i, m=m: len(earlier(m, i)) >= 2, f"{m}+2ND2")
    for m in ("ORB5", "ORB15", "FLAG"): own(m, lambda i: bvol(i - 1) >= 2, f"{m}+BVOL2")
    own("ELEPHANT", lambda i: rvol(i - 1) >= 1.0, "ELEPHANT+RVOL1")
    # ROGER: first live_take row of the day for this stock (score 8+ and live filters); entry = candle close, stop10/tp20
    rg = cat[pd.to_numeric(cat.live_take, errors="coerce").fillna(0).astype(int) == 1]
    if len(rg):
        x = rg.iloc[0]; i = ix.get(x.bar_close)  # bar starting at the candle close time = entry bar
        if i is not None and i >= 1:
            e = float(x.entry); s = i - 1; R = lambda n: put(n, i, e, e * 0.90, e * 1.20, base="ROGER")
            if earlier("ROGER", i): R("ROGER+2ND")
            if any(k in ("R2G", "SHANNON") for k in earlier("ROGER", i)): R("ROGER+R2G")
            if bvol(s) >= 2: R("ROGER+BVOL2")
            if not any(t_ < x.bar_close for t_ in HALTS.get(tk, [])): R("ROGER_NOHALT")
            if not offering_before(tk, x.bar_close): R("ROGER_NO_OFFERING")  # 144  # 109: no LULD/M halt before the signal bar close
            try:
                if int(float(x.score)) == 8 and float(x.vwap_dist) <= 0.03: R("ROGER8_NEARVWAP")  # 111
            except (TypeError, ValueError): pass
            if rvol(s) >= 0.5: R("ROGER+RVOL05")
            if e <= vw[s] * 1.04 and e <= o[0] * 1.15: R("NOCHASE_ROGER")
            if regime == "green" and tm[i] >= 600: R("REGIME")
    # building blocks for James bots 104-108 (whole-day selection happens after the loop)
    RB[tk] = r
    if len(rg):
        x = rg.iloc[0]; i = ix.get(x.bar_close)
        if i is not None and i >= 1: e = float(x.entry); PB.append(("ROGER", tk, i, T[i], e, e * 0.90, e * 1.20))
    if "DIPCH" in M: i, e, st, tg = M["DIPCH"]; PB.append(("DIPCH44", tk, i, T[i], e, st, tg)); PB.append(("DIPCH49", tk, i, T[i], e, e * 0.90, e * 1.20))
    if "R2G" in M: i, e, st, tg = M["R2G"]; PB.append(("R2G41", tk, i, T[i], e, st, tg))
    # NOTEXT3 (bot 6 rule without chase; with bot 6's chase check when board_trades exists) + RVOL >= 0.5
    for x in cat.itertuples():
        if not int(float(x.live_take or 0)): continue
        i = ix.get(x.bar_close)
        if i is None or i < 1: break
        vh = getattr(x, "vwap_hold", ""); fb = getattr(x, "first_bar_ret", "")
        ok = str(vh) not in ("", "nan") and float(vh) <= 4 / 6 + 1e-9 and str(fb) not in ("", "nan") and float(fb) <= 0
        if ok and (B6 is None or tk in B6) and rvol(i - 1) >= 0.5:
            e = float(x.entry); put("NOTEXT3+RVOL05", i, e, e * 0.90, e * 1.20, base="ROGER")
        break
    # AGREE2/3: first method signal with 1 / 2 other methods' entry bars strictly earlier; stop10/tp20
    for m, (i, e, st, tg) in sorted(M.items(), key=lambda kv: kv[1][0]):
        k = len(earlier(m, i))
        if k >= 1: put("AGREE2", i, e, e * 0.90, e * 1.20, base=m)
        if k >= 2: put("AGREE3", i, e, e * 0.90, e * 1.20, base=m)
    b4 = sorted([(M[m][0], m) for m in ("DIPCH", "R2G", "GAPGO", "SHANNON") if m in M])
    if b4:
        i, m = b4[0]; _, e, st, tg = M[m]
        put("BEST4", i, e, st, tg, vwap_exit=(m == "SHANNON"), base=m); put("BEST4 R10", i, e, e * 0.90, e * 1.20, base=m)
    # ---- team bots 81-92 ----
    if len(c) > 3:  # 81 SHAKEOUT: range = 09:30-09:40 (2 bars); from 09:45 a flush below, close back above within 3 bars
        rlo = l[:2].min()
        for i in range(3, len(c)):
            if l[i] < rlo:
                for j in range(i, min(i + 4, len(c) - 1)):
                    if c[j] > rlo: e = c[j]; st = l[i:j + 1].min(); put("SHAKEOUT", j + 1, e, st, e + 2 * (e - st)); break
                break
    for k in range(len(c) - 1):  # 82 VWAP_RECLAIM: 10:00-13:00, close >= 4% below VWAP, then first close back above VWAP
        if tm[k] < 600: continue
        if tm[k] > 780: break
        if c[k] <= vw[k] * 0.96:
            for j in range(k + 1, len(c) - 1):
                if tm[j] > 780: break
                if c[j] > vw[j]: e = c[j]; put("VWAP_RECLAIM", j + 1, e, e * 0.90, e * 1.20); break
            break
    if price < 3:  # 83 PM_DIP: 13:25 close in bottom 30% of the 11:00-13:30 range, buy 13:30 open
        k = np.where(tm == 805)[0]; m_ = np.where(tm == 810)[0]; w = (tm >= 660) & (tm <= 805)
        if len(k) and len(m_) and w.any():
            fh, fl = h[w].max(), l[w].min()
            if fh > fl and (c[k[0]] - fl) / (fh - fl) <= 0.30: e = o[m_[0]]; put("PM_DIP", m_[0], e, e * 0.90, e * 1.15)
    G = o[0] - pc  # 84 GAPFILL_HOLD: low retraces 40-60% of the gap, a later green bar holds above that low, buy its high break
    if G > 0:
        lo40, lo60 = o[0] - 0.4 * G, o[0] - 0.6 * G
        for k in range(1, len(c) - 1):
            dl = l[:k].min(); jl = int(np.argmin(l[:k]))
            if dl < lo60: break
            if dl <= lo40 and k > jl and c[k] > o[k] and l[k] > dl and h[k + 1] > h[k]:
                e = max(h[k], o[k + 1]); tg = h[:k + 1].max()
                if tg > e: put("GAPFILL_HOLD", k + 1, e, dl, tg)
                break
    k = np.where(tm == 835)[0]; m_ = np.where(tm == 840)[0]  # 85 POWER_HOUR
    if len(k) and len(m_):
        k = k[0]; w = (tm >= 600) & (tm <= 835)
        if (c[w] > vw[w]).all() and c[k] >= h[:k + 1].max() * 0.97: e = o[m_[0]]; put("POWER_HOUR", m_[0], e, vw[k] * 0.97, np.nan)
    if tk in DD.index:  # 86 DAY2
        y = DD.loc[tk]
        if y.y_gap == y.y_gap and y.y_avl == y.y_avl and y.y_gap >= 0.20 and y.y_vol >= 3 * y.y_avl:
            for i in range(1, len(c) - 1):
                if c[i] > h[0]: e = c[i]; put("DAY2", i + 1, e, e * 0.90, e * 1.20); break
    if len(c) > 3:  # 87 ATR_ORB
        hi = h[:3].max()
        for i in range(3, len(c)):
            if h[i] > hi:
                e = max(hi, o[i]); atr = (h[:min(6, i)] - l[:min(6, i)]).mean(); st = e - 2 * atr
                if (e - st) / e <= 0.10: put("ATR_ORB", i, e, st, e + 3 * atr)
                break
    if regime == "red":  # 89 REGIME red: DIPCH + VWAP_RECLAIM (green handled with Roger + R2G)
        if "DIPCH" in M: i, e, st, tg = M["DIPCH"]; put("REGIME", i, e, st, tg, base="DIPCH")
        if "VWAP_RECLAIM" in S: i, e, st, tg, _, _ = S["VWAP_RECLAIM"]; put("REGIME", i, e, st, tg, base="VWAP_RECLAIM")
    if regime == "green" and "R2G" in M and tm[M["R2G"][0]] >= 600:
        i, e, st, tg = M["R2G"]; put("REGIME", i, e, st, tg, base="R2G")
    if HH:  # 90 HOT_HAND: the 2 best methods of the previous 10 days, own exits
        for m in HH:
            if m in M: i, e, st, tg = M[m]; put("HOT_HAND", i, e, st, tg, vwap_exit=(m == "SHANNON"), base=m)
    if price < 2:  # 91 CHEAP_DEMAND
        k = np.where(tm == 625)[0]; m_ = np.where(tm == 630)[0]
        if len(k) and len(m_):
            k = k[0]; fh, fl = h[:k + 1].max(), l[:k + 1].min()
            if fh > fl and rvol(k) >= 1.0 and (c[k] - fl) / (fh - fl) >= 0.70: e = o[m_[0]]; put("CHEAP_DEMAND", m_[0], e, e * 0.90, e * 1.15)
    for k in range(2, len(c) - 1):  # 92 LATE_R2G: 11:00-14:00, a bar CLOSES back above the open after closes below it, cross-bar volume >= 1.5x last 6
        if tm[k] < 660: continue
        if tm[k] > 840: break
        if (c[1:k] < o[0]).any() and c[k] > o[0] and c[k - 1] < o[0] and v[k] >= 1.5 * v[max(0, k - 6):k].mean():
            e = c[k]; st = max(l[:k + 1].min(), e * 0.90); put("LATE_R2G", k + 1, e, st, e + 2 * (e - st)); break
    # 93-97 Volume Profile: FIXED profile from the 09:30-10:25 bars (needs the 10:25 bar closed), trades 10:30-15:00
    fh = tm < 630
    P = vprofile(h[fh], l[fh], v[fh]) if fh.sum() >= 8 and (tm >= 630).any() else None  # profile fixed once the 10:25 bar has closed
    if P is not None:
        poc, vah, val = P; n = int((tm <= 950).sum()); done = n and (tm[n - 1] >= 950 or now >= pd.Timestamp(f"{day} 16:00", tz="America/New_York")); VS = {}
        def vput(bot, i, e, st, tg, side):
            if bot in VS or i >= n or tm[i] > 900: return
            risk = (e - st) / e if side == 'L' else (st - e) / e
            rew = (tg - e) / e if side == 'L' else (e - tg) / e
            if not (0 < risk <= 0.10) or rew < 0.01: return
            ret, ex_ = vwalk(o, h, l, c, n, i, e, st, tg, side, done)
            VS[bot] = (i, e, st, tg, side, ret, ex_)
        below = above = None
        for i in [k for k in range(len(c)) if tm[k] >= 630]:
            if i + 1 < n and "VP_VAL_LONG" not in VS and l[i] <= val * 1.003 and c[i] > o[i] and c[i] > val and (c[i] - l[i]) >= 0.5 * (h[i] - l[i]) and h[i + 1] > h[i]:
                e = max(h[i], o[i + 1]); vput("VP_VAL_LONG", i + 1, e, l[i], poc, 'L')
            if i + 1 < n and h[i] >= vah * 0.997 and c[i] < o[i] and c[i] < vah and (h[i] - c[i]) >= 0.5 * (h[i] - l[i]) and l[i + 1] < l[i]:
                e = min(l[i], o[i + 1]); vput("VP_VAH_SHORT", i + 1, e, h[i], poc, 'S')
            if c[i] < val and below is None: below = i
            elif below is not None and c[i] > val: vput("VP_REENTRY_LONG", i, c[i], l[below:i + 1].min(), poc, 'L'); below = -10**9
            if c[i] > vah and above is None: above = i
            elif above is not None and above >= 0 and c[i] < vah: vput("VP_REENTRY_SHORT", i, c[i], h[above:i + 1].max(), poc, 'S'); above = -10**9
            if c[i] > vah and i >= 6 and v[i] >= 1.5 * v[i - 6:i].mean():
                e = c[i]; st = max(val, e * 0.9); vput("VP_BREAKOUT_LONG", i, e, st, e + 2 * (e - st), 'L')
        for name, (i, e, st, tg, side, ret, ex_) in VS.items():
            rows.append({"bot": f"{NUM[name]} {name}", "combo": name, "base": "VP", "side": side, "ticker": tk, "signal_time": T[i - 1] if i else T[i],
                         "entry_time": T[i], "entry": round(e, 6), "stop": round(st, 6), "target": round(tg, 6),
                         "result_pct": round((ret - FEE) * 100, 2), "exit": ex_})
    for name, base_, sl, tp in CLONES:  # exit clones: same entry as the base bot's signal on this stock, own stop/target
        src = M.get(base_) if base_ in M else (S.get(base_) if base_ in S else None)
        if base_ == "ROGER" and len(rg):
            x = rg.iloc[0]; i_ = ix.get(x.bar_close)
            src = (i_, float(x.entry), None, None) if i_ is not None and i_ >= 1 else None
        if src is None: continue
        i, e = src[0], src[1]; put(name, i, e, e * (1 - sl), e * (1 + tp) if tp else np.nan, vwap_exit=(base_ == "SHANNON"), base=base_, wide=True)  # the clone's own stop may be wider than 10%
    for name, (i, e, st, tg, vx, base) in S.items():
        ret, ex_ = sim(r, i, e, st, tg, vwap_exit=vx)
        if ret is None: continue
        rows.append({"bot": f"{NUM[name]} {name}", "combo": name, "base": base, "side": "L", "ticker": tk, "signal_time": T[i - 1],
                     "entry_time": T[i], "entry": round(e, 6), "stop": round(st, 6),
                     "target": round(tg, 6) if tg is not None and tg == tg else "", "result_pct": round(ret * 100, 2), "exit": ex_, "gap": round(gap, 6)})
cols = ["bot", "combo", "base", "side", "ticker", "signal_time", "entry_time", "entry", "stop", "target", "result_pct", "exit", "gap"]
Tr = pd.DataFrame(rows, columns=cols).sort_values(["entry_time", "ticker"])
Tr["taken"] = (Tr.groupby("bot").cumcount() < 2).astype(int)
for _b in ["98 DIPCH_TOPGAP", "103 DIPCH_GAP15"] + [f"{NUM[n]} {n}" for n, b_, _, _ in CLONES if b_ in ("DIPCH_TOPGAP", "DIPCH_GAP15")]:
  _g = Tr.bot == _b  # all DIPCH signals fire at 10:30, so rank that bar's signals by gap (known at the open)
  if _g.any(): Tr.loc[_g, "taken"] = (Tr[_g].gap.rank(method="first", ascending=False) <= 2).astype(int)
# ---- James bots 104-108 (spec bottom section; log only) ----
def sim_t(r, i, e, st, tg):
    """same walk as sim(); also returns the exit bar time (for the 2-loss day stop)"""
    r = r[r.index.hour * 60 + r.index.minute <= 950]
    o, h, l, c = [r[k].values for k in ["Open", "High", "Low", "Close"]]; TT = [t.strftime('%H:%M') for t in r.index]
    tg = tg if tg is not None and tg == tg else None
    if l[i] <= st: return st / e - 1 - FEE, "stop", TT[i]
    if tg is not None and h[i] >= tg and c[i] >= tg: return tg / e - 1 - FEE, "target", TT[i]
    for j in range(i + 1, len(c)):
        if o[j] <= st: return o[j] / e - 1 - FEE, "stop", TT[j]
        if l[j] <= st: return st / e - 1 - FEE, "stop", TT[j]
        if tg is not None and o[j] >= tg: return o[j] / e - 1 - FEE, "target", TT[j]
        if tg is not None and h[j] >= tg: return tg / e - 1 - FEE, "target", TT[j]
    done = r.index[-1].hour * 60 + r.index[-1].minute >= 950 or now >= pd.Timestamp(f"{day} 16:00", tz="America/New_York")  # 12-07: thin stock with no 15:50 bar -> last close after the day ends
    return c[-1] / e - 1 - FEE, ("close" if done else "open"), ("15:55" if done else "")
PBd = pd.DataFrame(PB, columns=["kind", "ticker", "i", "t", "e", "st", "tg"]).sort_values(["t", "ticker"])
k_ = lambda kd: PBd[PBd.kind == kd]
rog2 = k_("ROGER").head(2); r105 = rog2[rog2.e >= 5]
d44 = k_("DIPCH44").head(2)  # = bot 44's taken trades (first 2 by time, ticker)
d49 = k_("DIPCH49").head(2)
sets = {"J1 ROGER+DIPCH": pd.concat([rog2, d44]), "J2 ROGER_FIRST2_5USD": r105,
        "J4 BEST_EXITS": pd.concat([k_("DIPCH49"), k_("R2G41")]).sort_values(["t", "ticker"]).head(2),
        "J5 PLAYBOOK": pd.concat([r105, d44]), "J5b PLAYBOOK_R10": pd.concat([r105, d49])}
# 145 PLAYBOOK_V2 (meeting 12-07 19:07Z): bot 111's taken trades + bot 112's taken trades (DIPCH 10/30), 2-loss day stop, equal split
def _taken(bot):
    g = Tr[(Tr.bot == f"{NUM[bot]} {bot}") & (Tr.taken == 1)] if bot in NUM else Tr.iloc[0:0]
    out = []
    for x in g.itertuples():
        rr = RB.get(x.ticker)
        if rr is None: continue
        T_ = [t.strftime('%H:%M') for t in rr.index]
        if x.entry_time not in T_: continue
        e = float(x.entry); tg = float(x.target) if str(x.target) not in ("", "nan") else np.nan
        out.append((x.combo, x.ticker, T_.index(x.entry_time), x.entry_time, e, float(x.stop), tg))
    return pd.DataFrame(out, columns=["kind", "ticker", "i", "t", "e", "st", "tg"])
sets["PLAYBOOK_V2"] = pd.concat([_taken("ROGER8_NEARVWAP"), _taken("DIPCH_X_FIT")])
jrows, daily = [], []
for name, q in sets.items():
    losses, stop_at = 0, None; q = q.sort_values(["t", "ticker"]); got = []
    for x in q.itertuples():
        if x.i >= len(RB[x.ticker][RB[x.ticker].index.hour * 60 + RB[x.ticker].index.minute <= 950]): continue
        ret, ex_, xt = sim_t(RB[x.ticker], x.i, x.e, x.st, x.tg)
        skip = name in ("J5 PLAYBOOK", "J5b PLAYBOOK_R10", "PLAYBOOK_V2") and stop_at is not None and x.t >= stop_at
        jrows.append({"bot": f"{NUM[name]} {name}", "combo": name, "base": x.kind, "side": "L", "ticker": x.ticker, "signal_time": "",
                      "entry_time": x.t, "entry": round(x.e, 6), "stop": round(x.st, 6), "target": round(x.tg, 6) if x.tg == x.tg else "",
                      "result_pct": round(ret * 100, 2), "exit": ex_, "gap": "", "exit_time": xt, "taken": 0 if skip else 1})
        if not skip:
            got.append(ret * 100)
            if ex_ != "open" and ret < 0:
                losses += 1
                if losses == 2 and stop_at is None: stop_at = xt
    if name in PORTF: daily.append({"date": day, "bot": f"{NUM[name]} {name}", "trades": len(got),
                                    "day_ret_pct": round(float(np.mean(got)), 3) if got else 0.0, "day_stop_at": stop_at or ""})
if jrows: Tr = pd.concat([Tr, pd.DataFrame(jrows)], ignore_index=True)
pd.DataFrame(daily, columns=["date", "bot", "trades", "day_ret_pct", "day_stop_at"]).to_csv(os.path.join(W, "portfolio_daily.csv"), index=False)
Tr.to_csv(os.path.join(W, "combo_trades.csv"), index=False)
board = []
for name, n0 in NUM.items():
    g = Tr[(Tr.bot == f"{n0} {name}") & (Tr.taken == 1)]; n = len(g); w = int((g.result_pct > 0).sum())
    board.append({"date": day, "brain": f"B{n0} {name}", "side": "S" if name in SHORTS else "L", "stop": "own", "tp": "own", "delay": 0, "n": n, "wins": w,
                  "win_pct": round(100 * w / n, 1) if n else "", "avg_pct": round(g.result_pct.mean(), 3) if n else "",
                  "sum_pct": round(g.result_pct.sum(), 2), "signals_all": int((Tr.bot == f"{n0} {name}").sum()),
                  "open": int((g.exit == "open").sum()), "tickers": " ".join(g.ticker)})
Bd = pd.DataFrame(board); Bd.to_csv(os.path.join(W, "combo_board.csv"), index=False)
json.dump({"regime": regime, "hot_hand": HH}, open(os.path.join(W, "combo_context.json"), "w"))
if LIVE:
    for fn in ("combo_trades.csv", "combo_board.csv", "combo_context.json", "portfolio_daily.csv"): shutil.copy(os.path.join(W, fn), os.path.join(D, fn))
print("regime", regime, "hot_hand", HH)
print(Bd[Bd.n > 0][["brain", "n", "wins", "avg_pct", "signals_all", "tickers"]].to_string(index=False))
