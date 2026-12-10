"""Hans strategy audit (12-03, user: 'every 10 min Hans checks each strategy bot really trades its own method').
Independent re-derivation of each bot's FIRST signal per ticker from the 5m bars, per shadow/specs/strategies_33_textbook.md, compared with the bot's log.
Usage: python3 strategy_audit.py <day_dir>   (needs <day_dir>/bars/*.csv and <day_dir>/strat_trades.csv; optional <day_dir>/strat_meta.csv: ticker,prev_close,avg_vol20)
strat_trades.csv columns: bot,ticker,signal_time,entry_time,entry,stop,target   (target empty = hold to close)
Writes <day_dir>/strategy_audit.csv and prints a one-line summary per bot. Only bars that have CLOSED are used (live safe)."""
import sys, os, glob
import numpy as np, pandas as pd
DD = sys.argv[1]; TOL = 0.003
def load(f):
    b = pd.read_csv(f, index_col=0); b = b[pd.to_numeric(b.Close, errors='coerce').notna()].astype(float)
    b.index = pd.to_datetime(b.index, utc=True).tz_convert('America/New_York')
    b = b[(b.index.minute % 5 == 0) & (b.index.second == 0)]  # 12-11 audit A8: same bars as strat_bots (off-grid dropped)
    if os.path.basename(os.path.normpath(DD)) == 'strat_live': b = b[b.index + pd.Timedelta(minutes=5) <= pd.Timestamp(os.path.getmtime(f), unit='s', tz='UTC')]  # partial when fetched
    return b
meta = pd.read_csv(f'{DD}/strat_meta.csv').set_index('ticker') if os.path.exists(f'{DD}/strat_meta.csv') else None
now = pd.Timestamp.now(tz='America/New_York')

def signals(tk, b):
    """returns {bot: (entry_time 'HH:MM', entry, stop, target or nan)} first signal per bot"""
    pm = b[b.index.hour * 60 + b.index.minute < 570]; r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    r = r[r.index + pd.Timedelta(minutes=5) <= now]  # closed bars only
    if len(r) < 2: return {}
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
        S[bot] = (T[i], e, st, tg)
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
    return S

def bot_key(name):
    n = str(name).upper()
    for k in ['ORB15', 'ORB30', 'ORB5', 'GAPGO', 'MICRO', 'VWAPPB', 'SHANNON', 'FLAG', 'R2G', 'FIRSTPB', 'ELEPHANT', 'DIPCH']:
        if k in n.replace(' ', '').replace('_', ''): return k
    return None

ref = {}
for f in glob.glob(f'{DD}/bars/*.csv'):
    tk = os.path.basename(f)[:-4]
    try: ref[tk] = signals(tk, load(f))
    except Exception as ex: print('skip', tk, ex)
L = pd.read_csv(f'{DD}/strat_trades.csv') if os.path.exists(f'{DD}/strat_trades.csv') else pd.DataFrame(columns=['bot', 'ticker', 'signal_time', 'entry_time', 'entry', 'stop', 'target'])
rows = []
for r in L.itertuples():
    k = bot_key(r.bot); s = ref.get(r.ticker, {}).get(k) if k else None
    if k is None: rows.append((r.bot, r.ticker, r.entry_time, 'UNKNOWN_BOT', '')); continue
    if s is None: rows.append((r.bot, r.ticker, r.entry_time, 'WRONG_SETUP', 'spec found no signal for this stock')); continue
    t, e, st, tg = s; bad = []
    if str(r.entry_time)[:5] != t: bad.append(f'time {r.entry_time} vs spec {t}')
    for nm, a, b in [('entry', r.entry, e), ('stop', r.stop, st), ('target', r.target, tg)]:
        a = float(a) if str(a) not in ('', 'nan', 'None') else np.nan
        if (a == a) != (b == b) or (a == a and abs(a / b - 1) > TOL): bad.append(f'{nm} {a:.4g} vs spec {b:.4g}' if a == a and b == b else f'{nm} {a} vs spec {b}')
    rows.append((r.bot, r.ticker, r.entry_time, 'WRONG_LEVEL' if bad else 'OK', '; '.join(bad)))
logged = {(bot_key(b), t) for b, t in zip(L.bot, L.ticker)}
for tk, S in ref.items():
    for k, (t, e, st, tg) in S.items():
        if (k, tk) not in logged: rows.append((k, tk, t, 'MISSED', f'spec entry {e:.4g} stop {st:.4g}'))
A = pd.DataFrame(rows, columns=['bot', 'ticker', 'time', 'status', 'detail']); A.to_csv(f'{DD}/strategy_audit.csv', index=False)
for k, g in A.groupby(A.bot.map(lambda x: bot_key(x) or x)):
    print(k, g.status.value_counts().to_dict())
