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
    b.index = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York"); return b[b.index.strftime("%Y-%m-%d") == day]
def run_family(sigfn, TABLE, maxday, tr_name, bd_name):
    rows = []
    for f in sorted(glob.glob(os.path.join(W, "bars", "*.csv"))):
        tk = os.path.basename(f)[:-4]
        try:
            b = load(f)
            S = sigfn(tk, b, meta.prev_close.get(tk, np.nan), meta.avg_vol20.get(tk, np.nan), now)
        except Exception as ex:
            print("skip", tk, ex); continue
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
    Tr = pd.DataFrame(rows, columns=["bot", "num", "ticker", "entry_time", "entry", "stop", "target", "result_pct", "exit"]).sort_values(["entry_time", "ticker"])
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
