# George: after the close, fill any candles the live shadow missed (e.g. after a container restart). Rows get backfill=1.
import sys
sys.argv = ["x", "/tmp/claude-0/ra"]
sys.path.insert(0, "/mnt/project-files/trading-bot/shadow")
import shadow_live as S
from datetime import datetime, time, timedelta
from concurrent.futures import ThreadPoolExecutor
live = S.live
metas = {}
names = S.live_list()
try:
    names += [x["name"] for x in live.hunter.hunt(min_gap_pct=live.MIN_GAP * 100, limit=300)] + live.yahoo_gainers()
except Exception as e:
    print("hunt failed", e)
names = list(dict.fromkeys(names))
with ThreadPoolExecutor(16) as ex:
    for n, m in zip(names, ex.map(lambda x: live.daily_meta(x, S.today), names)):
        if m: metas[n] = m
with ThreadPoolExecutor(32) as ex:
    fetched = dict(zip(metas, ex.map(live.today_bars, metas)))
for t, b in fetched.items():
    r0 = b[(b.index.time >= time(9, 30)) & (b.index.time < time(16, 0))] if b is not None else None
    if r0 is not None and len(r0) and metas[t]["prev_close"] > 0:
        S.s.day_gaps[t] = float(r0["Open"].iloc[0]) / metas[t]["prev_close"] - 1
n0 = len(S.seen)
now = datetime.now(S.ET)
for t, meta in sorted(metas.items(), key=lambda kv: -S.s.day_gaps.get(kv[0], 0.0)):
    b = fetched.get(t)
    if b is None: continue
    c = now.replace(hour=9, minute=35, second=30, microsecond=0)
    endc = now.replace(hour=15, minute=55, second=30, microsecond=0)
    while c <= endc:
        for trig in live.check(b, meta, c)[0]:
            if trig["fresh"]:
                S.handle(t, trig, now, True)
        c += timedelta(minutes=5)
import json, os
tp = os.path.join(S.OUT, "tickers.json")
json.dump(sorted(set(metas) | (set(json.load(open(tp))) if os.path.exists(tp) else set())), open(tp, "w"))
print(len(metas), "stocks", len(S.seen) - n0, "new triggers", len(S.seen), "total")
