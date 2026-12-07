"""Guide bots 146-183 (user 12-07 20:34Z: one bot per famous day-trading guide, rules 1:1 as far as mechanical).
Spec: shadow/specs/guides_146.md (pre-registered by James before any run). George copies this file VERBATIM into the lab.
Input: 5m bars of one ticker-day (regular session 09:30-15:55 ET, closed bars only), prev_close (daily), avg_vol (20d), premarket bars.
Output: {bot: (entry_bar_time 'HH:MM', entry, stop, target_or_nan, exit_flags_or_None)} = FIRST signal per bot per stock.
  * entry 'close of bar k' is encoded as entry bar k+1 with entry price c[k] (same as Roger/board).
  * buy-stop entries: entry bar = the bar that trades through the level, price = max(level, that bar's open).
  * exit_flags: boolean array over the regular bars; if True at bar j > entry bar, exit at close of bar j (guide's own exit rule).
Common: universe = bots 33-44 (gap>=5% vs daily prev close, open $1-20, avg_vol>=100k, common shares), long only,
skip if risk > 10% or stop >= entry, no entry on the 15:55 bar, per-guide hours and max trades/day (GUIDES table), 0.2% fee,
exit = stop / target / own exit / 15:55 price. Walk = guide_walk() below (stop first, gap-through at open, entry-bar target needs close>=target)."""
import numpy as np, pandas as pd

# bot: (name, guide, first entry HH:MM, last entry HH:MM, max trades/day)
GUIDES = {
    146: ('RASCHKE_HOLYGRAIL', 'Linda Raschke - Holy Grail (Street Smarts)', '09:45', '15:30', 2),
    147: ('RASCHKE_ANTI', 'Linda Raschke - The Anti (stochastic pullback)', '09:45', '15:30', 2),
    148: ('RASCHKE_TURTLESOUP', 'Linda Raschke - Turtle Soup (Street Smarts)', '09:50', '15:30', 2),
    149: ('CONNORS_RSI2', 'Larry Connors - RSI(2) pullback (Short Term Trading Strategies That Work)', '10:00', '15:00', 2),
    150: ('NISON_ENGULF', 'Steve Nison - bullish engulfing at the low (Japanese Candlestick Charting)', '09:45', '15:00', 2),
    151: ('NISON_HAMMER', 'Steve Nison - hammer after a decline', '09:45', '15:00', 2),
    152: ('BROOKS_H2', 'Al Brooks - High 2 pullback in a bull trend (Trading Price Action Trends)', '09:45', '15:00', 2),
    153: ('BROOKS_BOPB', 'Al Brooks - breakout pullback', '09:40', '15:00', 2),
    154: ('QULLA_EP_ORB', 'Kristjan Kullamagi - episodic pivot, 5-min ORH, stop LOD', '09:35', '10:30', 2),
    155: ('QULLA_ORH60', 'Kristjan Kullamagi - 60-min opening range high, stop LOD', '10:30', '15:00', 2),
    156: ('GRITTANI_PANICDIP', 'Tim Grittani - panic dip buy on a former runner', '09:45', '12:00', 1),
    157: ('CAMERON_ABCD', 'Ross Cameron - ABCD pattern (Warrior Trading)', '09:40', '11:30', 2),
    158: ('CARTER_SQUEEZE', 'John Carter - TTM Squeeze (Mastering the Trade)', '10:00', '15:00', 2),
    159: ('FISHER_ACD', 'Mark Fisher - ACD A-up (The Logical Trader)', '09:45', '12:00', 1),
    160: ('VOLMAN_BLOCK', 'Bob Volman - block break (Understanding Price Action)', '09:50', '15:00', 2),
    161: ('SCHWARTZ_EMA', 'Marty Schwartz - 10/20 EMA trend (Pit Bull)', '10:00', '15:00', 2),
    162: ('AZIZ_BOTTOMREV', 'Andrew Aziz - bottom reversal (How to Day Trade for a Living)', '09:45', '15:00', 2),
    163: ('AZIZ_EMA9', 'Andrew Aziz - moving average trend (9 EMA ride)', '09:45', '14:00', 2),
    164: ('BREITSTEIN_CAPIT', 'Lance Breitstein - capitulation reversal', '09:40', '14:00', 1),
    165: ('SMB_OPENDRIVE', 'SMB Capital (Bellafiore) - opening drive', '09:35', '09:45', 1),
    166: ('DARVAS_BOX', 'Nicolas Darvas - box breakout (adapted to 5m)', '09:50', '15:00', 2),
    167: ('TURTLE_DONCHIAN', 'Richard Dennis / Turtles - 20-bar breakout, 2N stop, 10-bar exit (adapted)', '11:10', '15:00', 2),
    168: ('DEMARK_TD9', 'Tom DeMark - TD Sequential buy setup 9 (perfected)', '10:15', '15:00', 2),
    169: ('WILDER_SAR', 'Welles Wilder - Parabolic SAR flip', '09:50', '15:00', 2),
    170: ('APPEL_MACD', 'Gerald Appel - MACD(12,26,9) bullish cross', '10:30', '15:00', 2),
    171: ('BOLLINGER_REENTRY', 'John Bollinger - close back inside the lower band', '10:10', '15:00', 2),
    172: ('LANE_STOCH', 'George Lane - stochastic %K/%D cross below 20', '09:45', '15:00', 2),
    173: ('ROSS_123', 'Joe Ross - 1-2-3 low breakout (Ross Hook)', '09:45', '15:00', 2),
    174: ('SPERANDEO_2B', 'Victor Sperandeo - 2B bottom (Trader Vic)', '09:50', '15:00', 2),
    175: ('ELDER_TRIPLE', 'Alexander Elder - Triple Screen (30m trend, 5m force index)', '10:30', '15:00', 2),
    176: ('ELDER_IMPULSE', 'Alexander Elder - Impulse system green', '10:30', '15:00', 2),
    177: ('BWILLIAMS_FRACTAL', 'Bill Williams - fractal break above the Alligator (Trading Chaos)', '10:30', '15:00', 2),
    178: ('BERNSTEIN_MAC', 'Jake Bernstein - moving average channel (10 high / 8 low)', '09:50', '15:00', 2),
    179: ('ZANGER_VOLBO', 'Dan Zanger - high-volume breakout from a tight base', '10:00', '15:00', 2),
    180: ('GRIMES_PULLBACK', 'Adam Grimes - pullback to the Keltner middle (The Art and Science of TA)', '10:15', '15:00', 2),
    181: ('LWILLIAMS_PCTR', 'Larry Williams - %R oversold hook in an uptrend', '10:00', '15:00', 2),
    182: ('SMB_VWAP2SD', 'SMB Capital - VWAP -2 std-dev reversion', '10:00', '15:00', 2),
    183: ('SYKES_SUPERNOVA_DIP', 'Tim Sykes - morning panic dip buy on a supernova', '09:45', '11:30', 1),
}
# guides already in the lab (round 191 / bots 33-44, B8, 81) - NOT rebuilt, reused as-is
MAPPED = {'Ross Cameron - micro pullback': '37 MICRO', 'Ross Cameron - bull flag': '40 FLAG', 'Ross Cameron - premarket high breakout': 'B8 PMHB',
          'Ross Cameron - red to green': '41 R2G', 'Andrew Aziz - ORB 5m': '33 ORB5', 'Andrew Aziz - VWAP pullback': '38 VWAPPB',
          'Zarattini & Aziz - ORB 15m': '34 ORB15', 'Toby Crabel - opening range breakout 30m': '35 ORB30', 'Brian Shannon - VWAP trend (AVWAP)': '39 SHANNON',
          'Oliver Velez - elephant bar': '43 ELEPHANT', 'Kristjan Kullamagi - gap and go above premarket high': '36 GAPGO', 'SMB / Bellafiore - first pullback': '42 FIRSTPB'}

def ema(x, n):
    a = 2 / (n + 1); out = np.empty(len(x)); out[0] = x[0]
    for i in range(1, len(x)): out[i] = a * x[i] + (1 - a) * out[i - 1]
    return out
def sma(x, n): return pd.Series(x).rolling(n).mean().values
def rstd(x, n): return pd.Series(x).rolling(n).std(ddof=0).values
def atr(h, l, c, n):
    pc = np.r_[c[0], c[:-1]]; tr = np.maximum(h - l, np.maximum(abs(h - pc), abs(l - pc)))
    return pd.Series(tr).ewm(alpha=1 / n, adjust=False).mean().values
def rsi(c, n):
    d = np.diff(c, prepend=c[0]); up = pd.Series(np.maximum(d, 0)).ewm(alpha=1 / n, adjust=False).mean().values
    dn = pd.Series(np.maximum(-d, 0)).ewm(alpha=1 / n, adjust=False).mean().values
    return 100 - 100 / (1 + up / np.maximum(dn, 1e-12))
def stoch(h, l, c, n, k_s, d_s):
    hh = pd.Series(h).rolling(n).max().values; ll = pd.Series(l).rolling(n).min().values
    k = 100 * (c - ll) / np.maximum(hh - ll, 1e-12); k = sma(k, k_s) if k_s > 1 else k
    return k, sma(k, d_s)
def adx(h, l, c, n=14):
    up = np.diff(h, prepend=h[0]); dn = -np.diff(l, prepend=l[0])
    pdm = np.where((up > dn) & (up > 0), up, 0.0); ndm = np.where((dn > up) & (dn > 0), dn, 0.0)
    a = atr(h, l, c, n); w = lambda x: pd.Series(x).ewm(alpha=1 / n, adjust=False).mean().values
    pdi = 100 * w(pdm) / np.maximum(a, 1e-12); ndi = 100 * w(ndm) / np.maximum(a, 1e-12)
    dx = 100 * abs(pdi - ndi) / np.maximum(pdi + ndi, 1e-12); return w(dx)
def psar(h, l, step=0.02, mx=0.2):
    n = len(h); s = np.empty(n); up = True; af = step; ep = h[0]; s[0] = l[0]
    for i in range(1, n):
        s[i] = s[i - 1] + af * (ep - s[i - 1])
        if up:
            s[i] = min(s[i], l[i - 1], l[i - 2] if i > 1 else l[i - 1])
            if l[i] < s[i]: up = False; s[i] = ep; ep = l[i]; af = step
            elif h[i] > ep: ep = h[i]; af = min(af + step, mx)
        else:
            s[i] = max(s[i], h[i - 1], h[i - 2] if i > 1 else h[i - 1])
            if h[i] > s[i]: up = True; s[i] = ep; ep = h[i]; af = step
            elif l[i] < ep: ep = l[i]; af = min(af + step, mx)
    return s

def signals_guides(tk, b, prev_close, avg_vol, now=None):
    pm = b[b.index.hour * 60 + b.index.minute < 570]; r = b[(b.index.hour * 60 + b.index.minute >= 570) & (b.index.hour < 16)]
    if now is not None: r = r[r.index + pd.Timedelta(minutes=5) <= now]
    if len(r) < 4: return {}
    o, h, l, c, v = [r[k].values.astype(float) for k in ['Open', 'High', 'Low', 'Close', 'Volume']]
    tm = np.array([t.hour * 60 + t.minute for t in r.index]); T = [t.strftime('%H:%M') for t in r.index]; n = len(c)
    pc, av = prev_close, avg_vol; gap = o[0] / pc - 1 if pc == pc and pc else np.nan; price = o[0]
    if '-' in tk or '.' in tk or (len(tk) == 5 and tk[-1] in 'WUR'): return {}
    if not (pc == pc and gap >= 0.05 and 1 <= price <= 20 and av == av and av >= 100000): return {}
    vw = np.cumsum((h + l + c) / 3 * v) / np.maximum(np.cumsum(v), 1)
    vsd = np.sqrt(np.maximum(np.cumsum(((h + l + c) / 3) ** 2 * v) / np.maximum(np.cumsum(v), 1) - vw ** 2, 0))
    pmv = pm.Volume.sum() if len(pm) else 0; cumv = np.cumsum(v) + pmv
    hod = np.maximum.accumulate(h); lod = np.minimum.accumulate(l)
    e9, e10, e13, e20, e21, e25 = ema(c, 9), ema(c, 10), ema(c, 13), ema(c, 20), ema(c, 21), ema(c, 25)
    A14 = atr(h, l, c, 14); A20 = atr(h, l, c, 20)
    hm = lambda s: int(s[:2]) * 60 + int(s[3:])
    S = {}
    def put(bot, i, e, st, tg=np.nan, xf=None):
        name, _, t0, t1, _ = GUIDES[bot]
        if bot in S or i >= n or tm[i] >= 955 or not (tm[i] >= hm(t0) and tm[i] <= hm(t1)): return False
        if not (st < e) or (e - st) / e > 0.1001: return False
        if tg == tg and not tg > e: return False
        S[bot] = (T[i], float(e), float(st), float(tg) if tg == tg else np.nan, xf); return True
    def on_close(bot, k, st, tg=np.nan, xf=None): return put(bot, k + 1, c[k], st, tg, xf) if k + 1 < n else False
    def buystop(bot, k, lvl, st, tgR=None, tg=np.nan, xf=None, valid=1):
        for i in range(k + 1, min(n, k + 1 + valid)):
            if h[i] > lvl:
                e = max(lvl, o[i]); t_ = e + tgR * (e - st) if tgR else tg
                return put(bot, i, e, st, t_, xf)
        return False
    swl = lambda k, w=3: l[max(0, k - w + 1):k + 1].min()
    # 146 Raschke Holy Grail: ADX(14)>30 rising trend, first pullback that touches EMA20; buy-stop above that bar's high; stop its low; target = HOD so far
    ax = adx(h, l, c, 14)
    for k in range(15, n - 1):
        if ax[k - 1] > 30 and c[k - 1] > e20[k - 1] and l[k] <= e20[k] and buystop(146, k, h[k], l[k], tg=hod[k - 1] if hod[k - 1] > h[k] * 1.01 else h[k] + 2 * (h[k] - l[k])): break
    # 147 Raschke Anti: slow stoch (7,10,16 approx: %K(7) smoothed 10, %D 16?) -> %D rising, %K dips below then hooks back above %D; buy close; stop 3-bar low; 2R
    k7, d16 = stoch(h, l, c, 7, 10, 16)
    for k in range(30, n - 1):
        if d16[k] > d16[k - 1] and k7[k - 1] < d16[k - 1] and k7[k] > d16[k] and k7[k - 2] > k7[k - 1]:
            st = swl(k); e = c[k]
            if on_close(147, k, st, e + 2 * (e - st)): break
    # 148 Raschke Turtle Soup: new 20-bar low at least 4 bars after the prior 20-bar low; within 3 bars close back above the old low -> buy-stop old low; stop = new low; target 2R
    for k in range(20, n - 1):
        prev = l[k - 20:k]; j = int(np.argmin(prev)) + k - 20
        if l[k] < prev.min() and k - j >= 4:
            lvl = prev.min(); st = l[k:k + 4].min() if k + 4 <= n else l[k]
            done = False
            for i in range(k + 1, min(n, k + 4)):
                if c[i] > lvl: done = on_close(148, i, l[k:i + 1].min(), c[i] + 2 * (c[i] - l[k:i + 1].min())); break
            if done: break
    # 149 Connors RSI(2): close above SMA200(5m->use SMA of all bars >= 60: ema 60 proxy) and RSI2 < 5 -> buy close; exit first close above SMA5; stop 10%
    s5 = sma(c, 5); e60 = ema(c, 60); r2 = rsi(c, 2)
    for k in range(12, n - 1):
        if c[k] > e60[k] and r2[k] < 5:
            if on_close(149, k, c[k] * 0.90, np.nan, c > s5): break
    # 150 Nison bullish engulfing at a new intraday low after >=3 of the last 4 bars red: buy close; stop = low; 2R
    for k in range(5, n - 1):
        red = (c[k - 4:k] < o[k - 4:k]).sum()
        if red >= 3 and c[k - 1] < o[k - 1] and c[k] > o[k] and o[k] <= c[k - 1] and c[k] >= o[k - 1] and l[k - 1:k + 1].min() <= lod[k - 2]:
            st = min(l[k], l[k - 1]); e = c[k]
            if on_close(150, k, st, e + 2 * (e - st)): break
    # 151 Nison hammer after a decline: close < close 4 bars earlier, lower wick >= 2x body, upper wick <= 0.3 range, low = day low; buy-stop above hammer high next bar; stop hammer low; 2R
    for k in range(5, n - 1):
        body = abs(c[k] - o[k]); rg = h[k] - l[k]
        if rg > 0 and c[k - 1] < c[k - 5] and (min(o[k], c[k]) - l[k]) >= 2 * max(body, 1e-9) and (h[k] - max(o[k], c[k])) <= 0.3 * rg and l[k] <= lod[k - 1]:
            if buystop(151, k, h[k], l[k], 2): break
    # 152 Brooks High 2: price above EMA20 trend (close>EMA20 for 6 of last 8), pullback with 2 legs (second higher-high attempt), buy-stop above signal bar high; stop signal low; 2R
    for k in range(10, n - 1):
        if (c[k - 8:k] > e20[k - 8:k]).sum() >= 6 and l[k] >= e20[k] * 0.99:
            seg = h[k - 6:k + 1]; pb = [i for i in range(k - 5, k + 1) if h[i] > h[i - 1] and h[i - 1] < hod[k - 6]]
            if len(pb) >= 2 and hod[k] == hod[k - 6] and buystop(152, k, h[k], l[k], 2): break
    # 153 Brooks breakout pullback: breakout bar = new HOD, body >= 70% of range and range >= 2x avg range(10); then 1-3 bar pullback holding above the BO bar midpoint; buy-stop above the pullback bar high; stop = pullback low; 2R
    rg = h - l; ar10 = sma(rg, 10)
    for k in range(10, n - 2):
        if h[k] >= hod[k - 1] and (c[k] - o[k]) >= 0.7 * rg[k] and rg[k] >= 2 * ar10[k - 1]:
            mid = (h[k] + l[k]) / 2; done = False
            for j in range(k + 1, min(n - 1, k + 4)):
                if l[j] < mid: break
                if h[j] < h[k] and buystop(153, j, h[j], l[k + 1:j + 1].min(), 2): done = True; break
            if done: break
    # 154 Kullamagi EP ORB: gap >= 10%, premarket volume known (cumulative vol by first bar >= 10% of avg_vol); buy-stop above the first 5m high; stop = LOD; no target (hold to close)
    if gap >= 0.10 and cumv[0] >= 0.10 * av:
        for i in range(1, n):
            if tm[i] > hm('10:30'): break
            if h[i] > h[0]: put(154, i, max(h[0], o[i]), lod[i - 1]); break
    # 155 Kullamagi ORH60: buy-stop above the 09:30-10:25 high after 10:30; stop LOD; hold to close
    if n > 12:
        hi = h[:12].max()
        for i in range(12, n):
            if h[i] > hi: put(155, i, max(hi, o[i]), lod[i - 1]); break
    # 156 Grittani panic dip: gap >= 20%; price falls >= 25% from HOD; first green bar with volume >= 1.5x avg(6) closing above prior bar high -> buy close; stop LOD; target 50% retrace to HOD
    v6 = sma(v, 6)
    if gap >= 0.20:
        for k in range(6, n - 1):
            if l[k - 1] <= hod[k - 1] * 0.75 and c[k] > o[k] and c[k] > h[k - 1] and v[k] >= 1.5 * v6[k - 1]:
                e = c[k]; st = lod[k]; tg = st + 0.5 * (hod[k] - st)
                if on_close(156, k, st, tg if tg > e * 1.01 else e + 2 * (e - st)): break
    # 157 Cameron ABCD: A = HOD (new high after a run); B = pullback low (holds above VWAP); C = lower high bounce; D = higher low; buy-stop above C; stop = D low; target = A + (A - B)
    for k in range(8, n - 1):
        A = hod[k]; ia = int(np.argmax(h[:k + 1]))
        if k - ia < 4: continue
        seg = l[ia:k + 1]; ib = ia + int(np.argmin(seg)); B = l[ib]
        if ib == ia or ib >= k - 1 or B < vw[ib]: continue
        ic = ib + int(np.argmax(h[ib:k + 1])); C = h[ic]
        if ic <= ib or ic >= k or C >= A: continue
        D = l[ic:k + 1].min()
        if D > B and c[k] > D and buystop(157, k, C, D, tg=A + (A - B) if A + (A - B) > C * 1.01 else np.nan): break
    # 158 Carter TTM Squeeze: BB(20,2) inside KC(20,1.5 ATR) for >= 6 bars, then fires (BB outside KC), momentum close - midline > 0 and rising -> buy close; stop = lowest low of last 6; 2R
    mid = sma(c, 20); sd = rstd(c, 20); kc = 1.5 * A20
    sq = (mid + 2 * sd < mid + kc) & (mid - 2 * sd > mid - kc)
    mom = c - mid
    for k in range(26, n - 1):
        if sq[k - 6:k].all() and not sq[k] and mom[k] > 0 and mom[k] > mom[k - 1]:
            st = l[k - 5:k + 1].min(); e = c[k]
            if on_close(158, k, st, e + 2 * (e - st)): break
    # 159 Fisher ACD: OR = 09:30-09:45 (3 bars), A = 0.25 x OR range; A-up confirmed when 2 consecutive closes > OR high + A; buy close; stop = OR midpoint; hold to close
    if n > 5:
        orh, orl = h[:3].max(), l[:3].min(); Aup = orh + 0.25 * (orh - orl)
        for k in range(4, n - 1):
            if c[k] > Aup and c[k - 1] > Aup:
                if on_close(159, k, (orh + orl) / 2): break
    # 160 Volman block break: >= 4 bars with highs within 1% of each other (a ceiling) above EMA25, lows rising/flat; buy-stop above the ceiling; stop = block low; 2R
    for k in range(25, n - 1):
        blk = h[k - 3:k + 1]
        if blk.max() <= blk.min() * 1.01 and l[k - 3:k + 1].min() > e25[k] and buystop(160, k, blk.max() * 1.001, l[k - 3:k + 1].min(), 2): break
    # 161 Schwartz: EMA10 crosses above EMA20 with close > VWAP -> buy close; stop 10-bar low; exit first close below EMA10
    for k in range(20, n - 1):
        if e10[k] > e20[k] and e10[k - 1] <= e20[k - 1] and c[k] > vw[k]:
            if on_close(161, k, l[k - 9:k + 1].min(), np.nan, c < e10): break
    # 162 Aziz bottom reversal: >= 5 consecutive lower closes ending at a new LOD, then an indecision/hammer bar; buy when the next bar makes a new high over it; stop = LOD; target VWAP (if >= +2R not available, 2R)
    for k in range(6, n - 1):
        if (np.diff(c[k - 5:k]) < 0).all() and l[k - 1] <= lod[k - 2] and abs(c[k] - o[k]) <= 0.35 * max(h[k] - l[k], 1e-9):
            st = min(l[k - 1], l[k]); tg = vw[k] if vw[k] > h[k] * 1.02 else np.nan
            if buystop(162, k, h[k], st, None if tg == tg else 2, tg): break
    # 163 Aziz 9 EMA ride: stock above VWAP, pulls back to EMA9 and the next bar closes back above the prior bar high -> buy close; stop = pullback low; exit first close below EMA9
    for k in range(10, n - 1):
        if c[k] > vw[k] and l[k - 1] <= e9[k - 1] * 1.002 and c[k - 1] >= vw[k - 1] and c[k] > h[k - 1]:
            if on_close(163, k, min(l[k - 1], l[k]), np.nan, c < e9): break
    # 164 Breitstein capitulation: price <= VWAP - 3 x ATR14, bar volume >= 3x avg(10), lower wick >= 50% of range, close in top half -> buy close; stop low; target VWAP
    v10 = sma(v, 10)
    for k in range(14, n - 1):
        if l[k] <= vw[k] - 3 * A14[k] and v[k] >= 3 * v10[k - 1] and (min(o[k], c[k]) - l[k]) >= 0.5 * (h[k] - l[k]) and c[k] >= (h[k] + l[k]) / 2:
            if on_close(164, k, l[k], vw[k]): break
    # 165 SMB opening drive: first 5m bar green, closes in its top 20%, volume >= 10% of avg_vol, -> buy close; stop bar low; 2R
    if c[0] > o[0] and (h[0] - c[0]) <= 0.2 * (h[0] - l[0]) and v[0] >= 0.10 * av:
        on_close(165, 0, l[0], c[0] + 2 * (c[0] - l[0]))
    # 166 Darvas box (5m): box top = a high not exceeded for the next 3 bars; box bottom = lowest low after the top (3+ bars); buy-stop above the top; stop = bottom; hold to close
    for k in range(5, n - 1):
        t_ = k - 3
        if h[t_] == h[t_:k + 1].max() and h[t_] >= hod[t_ - 1]:
            bot_ = l[t_ + 1:k + 1].min()
            if buystop(166, k, h[t_], bot_): break
    # 167 Turtles (adapted): 20-bar high breakout after bar 20; stop = entry - 2N (N = ATR20); exit at 10-bar low close (close < min low of previous 10)
    lo10 = pd.Series(l).rolling(10).min().shift(1).values
    for k in range(20, n - 1):
        hi20 = h[k - 20:k].max()
        if h[k] > hi20 and tm[k] >= hm('11:10'):
            e = max(hi20, o[k]); put(167, k, e, e - 2 * A20[k - 1], np.nan, c < lo10); break
    # 168 DeMark TD buy setup 9 (perfected): 9 consecutive closes < close 4 bars earlier; bar 8 or 9 low <= lows of bars 6 and 7 -> buy close of bar 9; stop = setup low; 2R
    cnt = 0
    for k in range(4, n - 1):
        cnt = cnt + 1 if c[k] < c[k - 4] else 0
        if cnt == 9:
            if min(l[k], l[k - 1]) <= min(l[k - 3], l[k - 2]):
                st = l[k - 8:k + 1].min(); e = c[k]
                if on_close(168, k, st, e + 2 * (e - st)): break
            cnt = 0
    # 169 Wilder Parabolic SAR flip to long: buy close of the flip bar; stop = SAR value at the flip; exit when SAR flips back (close < SAR)
    sar = psar(h, l)
    for k in range(5, n - 1):
        if c[k] > sar[k] and c[k - 1] < sar[k - 1]:
            if on_close(169, k, min(sar[k], l[k]), np.nan, c < sar): break
    # 170 Appel MACD(12,26,9): MACD crosses above signal while MACD > 0 -> buy close; stop 6-bar low; exit MACD cross back below signal
    md = ema(c, 12) - ema(c, 26); sg = ema(md, 9)
    for k in range(26, n - 1):
        if md[k] > sg[k] and md[k - 1] <= sg[k - 1] and md[k] > 0:
            if on_close(170, k, l[k - 5:k + 1].min(), np.nan, md < sg): break
    # 171 Bollinger re-entry: close below the lower band (20,2), next close back inside -> buy close; stop = the low of those bars; target = middle band
    for k in range(21, n - 1):
        if c[k - 1] < mid[k - 1] - 2 * sd[k - 1] and c[k] > mid[k] - 2 * sd[k]:
            if on_close(171, k, min(l[k - 1], l[k]), mid[k]): break
    # 172 Lane stochastic: %K(14,3) crosses above %D(3) with both < 20 -> buy close; stop 6-bar low; 2R
    sk, sdd = stoch(h, l, c, 14, 3, 3)
    for k in range(18, n - 1):
        if sk[k] > sdd[k] and sk[k - 1] <= sdd[k - 1] and sk[k - 1] < 20 and sdd[k - 1] < 20:
            st = l[k - 5:k + 1].min(); e = c[k]
            if on_close(172, k, st, e + 2 * (e - st)): break
    # 173 Joe Ross 1-2-3 low: point 1 = LOD (after a decline from HOD >= 5%); point 2 = the highest high after 1; point 3 = higher low after 2; buy-stop above point 2; stop point 3; 2R
    for k in range(6, n - 1):
        i1 = int(np.argmin(l[:k + 1]))
        if i1 >= k - 2 or l[i1] > hod[i1] * 0.95: continue
        i2 = i1 + 1 + int(np.argmax(h[i1 + 1:k + 1]))
        if i2 >= k: continue
        p3 = l[i2 + 1:k + 1].min()
        if p3 > l[i1] and c[k] < h[i2] and buystop(173, k, h[i2], p3, 2): break
    # 174 Sperandeo 2B: price breaks below a prior swing low (5-bar fractal) then closes back above it within 2 bars -> buy close; stop = the new low; 2R
    for k in range(8, n - 1):
        sw = [i for i in range(2, k - 2) if l[i] == l[i - 2:i + 3].min()]
        if not sw: continue
        lvl = l[sw[-1]]
        if l[k - 1] < lvl and c[k] > lvl and c[k - 1] < lvl * 1.005:
            st = min(l[k - 1], l[k]); e = c[k]
            if on_close(174, k, st, e + 2 * (e - st)): break
    # 175 Elder Triple Screen: 30m tide = EMA13 of 30m closes rising; 5m wave = Force Index(2) < 0; buy-stop above the prior bar high; stop = prior bar low (2-bar low); 2R
    fi = ema(np.diff(c, prepend=c[0]) * v, 2)
    c30 = c[5::6]; e30 = ema(c30, 13) if len(c30) else c30
    for k in range(12, n - 1):
        m = (k + 1) // 6 - 1
        if m >= 2 and e30[m] > e30[m - 1] and fi[k] < 0 and buystop(175, k, h[k], min(l[k], l[k - 1]), 2): break
    # 176 Elder Impulse: EMA13 rising AND MACD histogram rising = green; first green bar after a non-green bar, close > VWAP -> buy close; stop 6-bar low; exit first bar not green
    hist = md - sg; green = (np.diff(e13, prepend=e13[0]) > 0) & (np.diff(hist, prepend=hist[0]) > 0)
    for k in range(27, n - 1):
        if green[k] and not green[k - 1] and c[k] > vw[k]:
            if on_close(176, k, l[k - 5:k + 1].min(), np.nan, ~green): break
    # 177 Bill Williams: up-fractal (high above 2 bars each side) above the Alligator teeth (SMMA8 of median, shifted 5); buy-stop above the fractal; stop = last down-fractal; hold to close (exit close < Alligator jaw)
    med = (h + l) / 2; sm = lambda x, p: pd.Series(x).ewm(alpha=1 / p, adjust=False).mean().values
    teeth = np.r_[np.full(5, np.nan), sm(med, 8)[:-5]]; jaw = np.r_[np.full(8, np.nan), sm(med, 13)[:-8]]
    for k in range(14, n - 1):
        f = k - 2
        if h[f] > max(h[f - 2:f].max(), h[f + 1:f + 3].max()) and h[f] > teeth[k] and c[k] < h[f]:
            df = [i for i in range(2, k - 1) if l[i] < min(l[i - 2:i].min(), l[i + 1:i + 3].min())]
            if df and buystop(177, k, h[f], l[df[-1]], None, np.nan, c < jaw, valid=3): break
    # 178 Bernstein MAC: SMA10 of highs / SMA8 of lows; 2 consecutive closes above the upper channel -> buy close; stop = lower channel; exit 2 closes below the lower channel
    up_c = sma(h, 10); lo_c = sma(l, 8); bel = np.r_[False, (c[1:] < lo_c[1:]) & (c[:-1] < lo_c[:-1])]
    for k in range(11, n - 1):
        if c[k] > up_c[k] and c[k - 1] > up_c[k - 1] and not (c[k - 2] > up_c[k - 2]):
            if on_close(178, k, lo_c[k], np.nan, bel): break
    # 179 Zanger volume breakout: base = >= 6 bars within 5% (high/low) after a run; close above the base high with volume >= 2x avg(10) -> buy close; stop = base low; hold to close
    for k in range(12, n - 1):
        bh, bl = h[k - 6:k].max(), l[k - 6:k].min()
        if bh <= bl * 1.05 and c[k] > bh and v[k] >= 2 * v10[k - 1]:
            if on_close(179, k, bl): break
    # 180 Grimes pullback: trend (EMA20 slope up 10 bars, close > EMA20), pullback of 2-5 bars to the Keltner middle (EMA20) -> buy-stop above prior bar high; stop = pullback low; target = HOD
    for k in range(22, n - 1):
        if e20[k] > e20[k - 10] and l[k] <= e20[k] * 1.005 and c[k] > e20[k] * 0.995:
            pb = 0
            for j in range(k, k - 6, -1):
                if h[j] < h[j - 1]: pb += 1
                else: break
            if 2 <= pb <= 5 and buystop(180, k, h[k], l[k - pb + 1:k + 1].min(), tg=hod[k] if hod[k] > h[k] * 1.01 else np.nan): break
    # 181 Larry Williams %R(14): uptrend (close > EMA20, EMA20 rising), %R falls below -95 then crosses back above -80 -> buy close; stop 6-bar low; 2R
    hh = pd.Series(h).rolling(14).max().values; ll = pd.Series(l).rolling(14).min().values; wr = -100 * (hh - c) / np.maximum(hh - ll, 1e-12)
    for k in range(20, n - 1):
        if e20[k] > e20[k - 5] and wr[k] > -80 and wr[k - 3:k].min() < -95:
            st = l[k - 5:k + 1].min(); e = c[k]
            if on_close(181, k, st, e + 2 * (e - st)): break
    # 182 SMB VWAP -2 std-dev reversion: a bar closes below VWAP - 2 sd, the next bar closes back above it -> buy close; stop = low of the two; target VWAP
    for k in range(7, n - 1):
        if c[k - 1] < vw[k - 1] - 2 * vsd[k - 1] and c[k] > vw[k] - 2 * vsd[k]:
            if on_close(182, k, min(l[k - 1], l[k]), vw[k]): break
    # 183 Sykes supernova dip: gap >= 30% or up >= 50% from prev close at HOD; morning flush >= 20% from HOD before 11:00; buy-stop above the first green bar's high after the flush low; stop = LOD; target = 50% retrace
    if True:  # 12-07 fix (George): no look-ahead, the supernova test uses HOD so far (hod[k])
        for k in range(4, n - 1):
            if (gap >= 0.30 or hod[k] >= pc * 1.5) and hod[k] >= pc * 1.3 and l[k - 1] <= hod[k - 1] * 0.80 and c[k] > o[k] and tm[k] <= hm('11:00'):
                st = lod[k]; tg = st + 0.5 * (hod[k] - st)
                if buystop(183, k, h[k], st, None if tg > h[k] * 1.01 else 2, tg if tg > h[k] * 1.01 else np.nan): break
    return S

def guide_walk(T5, o, h, l, c, i, e, st, tg, xf=None):
    """Exit walk = r230_core.walk / strat_bots sim, plus the guide's own exit (xf[j] True -> exit at close of bar j > i)."""
    n = len([x for x in T5 if x <= '15:50'])
    if i >= n: return None, 'none'
    tg = tg if tg == tg else None
    if l[i] <= st: return st / e - 1, 'stop'
    if tg is not None and h[i] >= tg and c[i] >= tg: return tg / e - 1, 'target'
    for j in range(i + 1, n):
        if o[j] <= st: return o[j] / e - 1, 'stop'
        if l[j] <= st: return st / e - 1, 'stop'
        if tg is not None and o[j] >= tg: return o[j] / e - 1, 'target'
        if tg is not None and h[j] >= tg: return tg / e - 1, 'target'
        if xf is not None and xf[j]: return c[j] / e - 1, 'own_exit'
    return c[n - 1] / e - 1, 'close'
