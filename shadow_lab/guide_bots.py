"""GUIDE BOTS 146-183 (user 12-07 20:34Z; spec shadow/specs/guides_146.md, James). SHADOW ONLY, sends nothing.
Signal + exit code = shadow_lab/guides_146.py copied VERBATIM (md5 3485e06c6ac410e6e96bed9b94ceef28); this wrapper only feeds it
the same bars/meta as strat_bots (strat_meta.csv prev_close/avg_vol20 = live), caps per guide (GUIDES max/day, by entry time),
subtracts the 0.2% fee, and labels a trade 'open' while the day is still running.
Usage: guide_bots.py DAY_DIR [--live]  ->  guide_trades.csv / guide_board.csv (in W, copied up to D when --live). Run after strat_bots."""
import glob, os, shutil, sys
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guides_146 as G, candles_184 as C
D = sys.argv[1].rstrip("/"); LIVE = "--live" in sys.argv
day = os.path.basename(os.path.realpath(D)); FEE = 0.002
W = os.path.join(D, "strat_live") if LIVE else D
now = pd.Timestamp.now(tz="America/New_York") if LIVE else pd.Timestamp(f"{day} 23:59", tz="America/New_York")
over = now >= pd.Timestamp(f"{day} 16:00", tz="America/New_York")
meta = pd.read_csv(os.path.join(W, "strat_meta.csv")).set_index("ticker")
def load(f):
    b = pd.read_csv(f, index_col=0); b = b[pd.to_numeric(b.Close, errors="coerce").notna()].astype(float)
    b.index = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York")
    b = b[(b.index.minute % 5 == 0) & (b.index.second == 0)]  # 12-11 audit A8: drop off-grid bars (Yahoo's live-minute bar, e.g. 13:57)
    if LIVE: b = b[b.index + pd.Timedelta(minutes=5) <= pd.Timestamp(os.path.getmtime(f), unit="s", tz="UTC")]  # 12-11 A8: a candle still open when the file was fetched is partial
    return b[b.index.strftime("%Y-%m-%d") == day]
SIG, BARS = {}, {}
TIE = {}  # 12-11: same-bar tie scores exported by batch modules (TIE attribute), see run_family
def run_family(sigfn, TABLE, maxday, tr_name, bd_name):
    rows = []
    for f in sorted(glob.glob(os.path.join(W, "bars", "*.csv"))):
        tk = os.path.basename(f)[:-4]
        try:
            b = load(f)
            S = sigfn(tk, b, meta.prev_close.get(tk, np.nan), meta.avg_vol20.get(tk, np.nan), now)
        except Exception as ex:
            print("skip", tk, ex); continue
        SIG.setdefault(tk, {}).update(S or {}); BARS[tk] = b  # 12-08: kept for the tuned clones (outputs unchanged)
        if not S: continue
        r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]; r = r[r.index + pd.Timedelta(minutes=5) <= now]
        o, h, l, c = [r[k].values.astype(float) for k in ["Open", "High", "Low", "Close"]]; T5 = [t.strftime("%H:%M") for t in r.index]
        done = (T5 and T5[-1] >= "15:50") or over
        for bot, (te, e, st, tg, xf) in S.items():
            if te not in T5: continue
            i = T5.index(te)
            ret, ex_ = G.guide_walk(T5, o, h, l, c, i, e, st, tg, xf)
            if ret is None: continue
            if ex_ == "close" and not done: ex_ = "open"
            rows.append({"bot": f"{bot} {TABLE[bot][0]}", "num": bot, "ticker": tk, "entry_time": te, "entry": round(e, 6), "stop": round(st, 6),
                         "target": round(tg, 6) if tg == tg else "", "result_pct": round((ret - FEE) * 100, 2), "exit": ex_})
    Tr = pd.DataFrame(rows, columns=["bot", "num", "ticker", "entry_time", "entry", "stop", "target", "result_pct", "exit"])
    # 12-11 (bots 415/416, Hans): a module may export TIE {(bot, ticker): score}; same-bar ties go to the higher score first, then A-Z as before
    # (every other bot has score 0 -> order unchanged)
    Tr["_tie"] = [-float(TIE.get((int(n), t), 0.0)) for n, t in zip(Tr.num, Tr.ticker)] if len(Tr) else []
    Tr = Tr.sort_values(["entry_time", "_tie", "ticker"]).drop(columns="_tie")
    Tr["taken"] = (Tr.groupby("bot").cumcount() < Tr.num.map(maxday)).astype(int) if len(Tr) else []
    Tr.to_csv(os.path.join(W, tr_name), index=False)
    board = []
    for n0, gd in TABLE.items():
        g = Tr[(Tr.num == n0) & (Tr.taken == 1)]; n = len(g); w = int((g.result_pct > 0).sum())
        board.append({"date": day, "brain": f"B{n0} {gd[0]}", "stop": "own", "tp": "own", "delay": 0, "n": n, "wins": w,
                      "win_pct": round(100 * w / n, 1) if n else "", "avg_pct": round(g.result_pct.mean(), 3) if n else "",
                      "sum_pct": round(g.result_pct.sum(), 2), "signals_all": int((Tr.num == n0).sum()) if len(Tr) else 0,
                      "open": int((g.exit == "open").sum()), "tickers": " ".join(g.ticker)})
    Bd = pd.DataFrame(board); Bd.to_csv(os.path.join(W, bd_name), index=False)
    if LIVE:
        for fn in (tr_name, bd_name): shutil.copy(os.path.join(W, fn), os.path.join(D, fn))
    print(Bd[Bd.n > 0][["brain", "n", "wins", "avg_pct", "signals_all", "tickers"]].to_string(index=False))
run_family(G.signals_guides, G.GUIDES, lambda n: G.GUIDES[n][4], "guide_trades.csv", "guide_board.csv")
# CANDLE BOTS 184-208 (user 12-08; James's candles_184.py VERBATIM, md5 6bf5b9305d5b4a88931cd589c75ad374): max 2/day, guide_walk exits
run_family(C.signals_candles, C.CANDLES, lambda n: 2, "candle_trades.csv", "candle_board.csv")
# PRE-OPEN BATCH BOTS 209+ (user 12-08; Hans batch_NNN.py modules VERBATIM, md5s in shadow/specs/preopen_batches_1208.md):
# every batch_<digits>.py next to this file is loaded; same interface as candles; max 2/day; one combined batch_trades.csv / batch_board.csv
import importlib, re as _re
_mods = []
for _p in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "batch_*.py"))):
    if not _re.fullmatch(r"batch_\d+\.py", os.path.basename(_p)): continue
    try: _mods.append(importlib.import_module(os.path.basename(_p)[:-3]))
    except Exception as ex: print("BATCH IMPORT FAILED", os.path.basename(_p), ex)  # one broken batch never stops the others
if _mods:
    _BT = {k: v for m in _mods for k, v in m.BOTS.items()}
    _TIEM = [m.TIE for m in _mods if isinstance(getattr(m, "TIE", None), dict)]
    # 12-10 batch H 364-413 (Hans): modules whose signals() takes ctx get ctx = {'news': [(published_utc, first_seen_utc)], 'float': float_best}.
    # news from news_log.csv of this day + the previous day dir (24h window); the module itself counts an item only once first_seen <= bar end.
    import inspect as _insp
    _CTXM = {m.__name__ for m in _mods if "ctx" in _insp.signature(m.signals).parameters}
    _NEWS, _FLOAT = {}, {}
    if _CTXM:
        try:
            _days = sorted(x for x in glob.glob(os.path.join(os.path.dirname(os.path.realpath(D)), "20??-??-??")) if os.path.basename(x) < day)
            for _f in [os.path.join(_days[-1], "news_log.csv")] * bool(_days) + [os.path.join(D, "news_log.csv")]:
                if not os.path.exists(_f): continue
                _n = pd.read_csv(_f, usecols=["first_seen_utc", "ticker", "published_utc"]).dropna()
                for _t, _p, _s in zip(_n.ticker, pd.to_datetime(_n.published_utc, utc=True, errors="coerce"), pd.to_datetime(_n.first_seen_utc, utc=True, errors="coerce")):
                    if _p == _p and _s == _s: _NEWS.setdefault(_t, set()).add((_p, _s))
        except Exception as ex: print("ctx news failed", ex)
        try:
            if os.path.exists(os.path.join(D, "float.csv")):
                _fl = pd.read_csv(os.path.join(D, "float.csv"), usecols=["ticker", "float_best"]); _FLOAT = dict(zip(_fl.ticker, pd.to_numeric(_fl.float_best, errors="coerce")))
        except Exception as ex: print("ctx float failed", ex)
    def _bsig(tk, b, pc, av, now):
        out = {}
        for m in _mods:
            try: out.update((m.signals(tk, b, pc, av, now, ctx={"news": sorted(_NEWS.get(tk, ())), "float": _FLOAT.get(tk, float("nan"))})
                             if m.__name__ in _CTXM else m.signals(tk, b, pc, av, now)) or {})
            except Exception as ex: print("skip", m.__name__, tk, ex)
        return out
    BATCH_CAP = {n: 1 for n in list(range(346, 354)) + list(range(359, 364))}  # 12-09 Hans: batches F 346-353 + G 359-363 official board = max 1/day (others 2)
    _bsig0 = _bsig
    def _bsig(tk, b, pc, av, now):
        out = _bsig0(tk, b, pc, av, now)
        for _d in _TIEM: TIE.update(_d)
        return out
    run_family(_bsig, _BT, lambda n: BATCH_CAP.get(int(n), 2), "batch_trades.csv", "batch_board.csv")

# TUNED PERSONAL CLONES 334+ (user 12-08 20:14Z; Hans spec shadow/specs/tuned_clones_334.md, csv md5 2fc44c01): base signal unchanged,
# kept if entry_time <= t_end, entry < price_max, daily gap (09:30 open / prev_close - 1) >= gap_min, first `cap` per day in time order;
# stop/target = pct from entry (empty tp = hold to the close), no own-exit flags, 0.2% fee. -> tuned_trades.csv / tuned_board.csv
_tc = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tuned_clones_334.csv")
if os.path.exists(_tc):
    TC = pd.read_csv(_tc); TT = {int(r.num): (r.name, int(r.base)) for r in TC.itertuples()}; rows = []
    # 12-08 (Hans 344/345): bases below 146 are strat/combo bots -> base signal = their own long rows in strat/combo_trades (all, uncapped)
    BS = {}
    for _f in ("strat_trades.csv", "combo_trades.csv"):
        _p = os.path.join(W, _f) if os.path.exists(os.path.join(W, _f)) else os.path.join(D, _f)
        if not os.path.exists(_p): continue
        for x in pd.read_csv(_p, dtype={"entry_time": str}).itertuples():
            if str(getattr(x, "side", "L")) == "S": continue
            BS.setdefault(int(str(x.bot).split(" ")[0]), {}).setdefault(x.ticker, (x.entry_time, x.entry))
    for r in TC.itertuples():
        src = {tk: S[int(r.base)] for tk, S in SIG.items() if int(r.base) in S} if int(r.base) >= 146 else BS.get(int(r.base), {})
        for tk, sg in src.items():
            if tk not in BARS: continue
            b = BARS[tk]; te, e = sg[0], float(sg[1])
            pc = meta.prev_close.get(tk, np.nan); op = b[b.index.strftime("%H:%M") == "09:30"].Open
            gap = float(op.iloc[0]) / pc - 1 if len(op) and pc == pc and pc > 0 else np.nan
            if not (te <= r.t_end and e < r.price_max and gap == gap and gap >= r.gap_min): continue
            rr = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]; rr = rr[rr.index + pd.Timedelta(minutes=5) <= now]
            o, h, l, c = [rr[k].values.astype(float) for k in ["Open", "High", "Low", "Close"]]; T5 = [t.strftime("%H:%M") for t in rr.index]
            if te not in T5: continue
            st = e * (1 - r.stop_pct / 100); tg = e * (1 + r.tp_pct / 100) if r.tp_pct == r.tp_pct else np.nan
            ret, ex_ = G.guide_walk(T5, o, h, l, c, T5.index(te), e, st, tg, None)
            if ret is None: continue
            done = (T5 and T5[-1] >= "15:50") or over
            if ex_ == "close" and not done: ex_ = "open"
            rows.append({"bot": f"{r.num} {r.name}", "num": int(r.num), "ticker": tk, "entry_time": te, "entry": round(e, 6), "stop": round(st, 6),
                         "target": round(tg, 6) if tg == tg else "", "result_pct": round((ret - FEE) * 100, 2), "exit": ex_})
    Tr = pd.DataFrame(rows, columns=["bot", "num", "ticker", "entry_time", "entry", "stop", "target", "result_pct", "exit"]).sort_values(["entry_time", "ticker"])
    Tr["taken"] = (Tr.groupby("bot").cumcount() < Tr.num.map(dict(zip(TC.num, TC.cap)))).astype(int) if len(Tr) else []
    Tr.to_csv(os.path.join(W, "tuned_trades.csv"), index=False); board = []
    for n0, (nm, _) in TT.items():
        g = Tr[(Tr.num == n0) & (Tr.taken == 1)]; n = len(g); w = int((g.result_pct > 0).sum())
        board.append({"date": day, "brain": f"B{n0} {nm}", "stop": "own", "tp": "own", "delay": 0, "n": n, "wins": w,
                      "win_pct": round(100 * w / n, 1) if n else "", "avg_pct": round(g.result_pct.mean(), 3) if n else "",
                      "sum_pct": round(g.result_pct.sum(), 2), "signals_all": int((Tr.num == n0).sum()) if len(Tr) else 0,
                      "open": int((g.exit == "open").sum()), "tickers": " ".join(g.ticker)})
    pd.DataFrame(board).to_csv(os.path.join(W, "tuned_board.csv"), index=False)
    if LIVE:
        for fn in ("tuned_trades.csv", "tuned_board.csv"): shutil.copy(os.path.join(W, fn), os.path.join(D, fn))
    print("tuned", len(Tr), "rows,", int(Tr.taken.sum()) if len(Tr) else 0, "taken")
