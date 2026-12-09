"""George 2026-11-28 (training thread request, shadow only): for every buy email of a day, would a BUY LIMIT at the
email price, valid 15 minutes, have filled? Judged on Yahoo 1m bars (Yahoo keeps 1m ~7 days, so run the same day).
fill = a 1m low <= limit within 15 min after the email minute; strict = a low <= limit*0.99.
Result tp20/stop10 (0.2% fees, stop first if one bar touches both, else the last regular close) from the limit fill
(entry = limit) and from a MARKET buy (entry = open of the next 1m bar after the email).
George 2026-12-09 (audit): market_* columns use a stop/target 10%/20% from the MARKET entry and exit at the last 1m bar
(15:59 close). The new market_abs_* columns use the EMAIL's absolute stop/target (from the email title) on the market fill
and sell at 15:55 (close of the 15:54 bar), as the user's rule and the simulator do. Older columns are unchanged.
usage: python3 limit_check.py [YYYY-MM-DD]  -> shadow/<day>/limit_check.csv"""
import sys, os, csv, requests
from datetime import datetime, timedelta, timezone, time
import pandas as pd
from zoneinfo import ZoneInfo
ET = ZoneInfo("America/New_York")
day = sys.argv[1] if len(sys.argv) > 1 else datetime.now(ET).strftime("%Y-%m-%d")
OUT = f"/mnt/project-files/trading-bot/shadow/{day}"; os.makedirs(OUT, exist_ok=True)
TP, SL, FEE, WIN = 0.20, 0.10, 0.2, 15
end_reg = time(13, 0) if day in ("2026-11-27", "2026-12-24") else time(16, 0)

def bars1m(t):
    d0 = datetime.strptime(day, "%Y-%m-%d").replace(tzinfo=ET)
    r = requests.get(f"https://query1.finance.yahoo.com/v8/finance/chart/{t}", headers={"User-Agent": "Mozilla/5.0"}, timeout=20,
                     params={"interval": "1m", "period1": int(d0.timestamp()), "period2": int((d0 + timedelta(days=1)).timestamp())}).json()
    res = r["chart"]["result"][0]; q = res["indicators"]["quote"][0]
    b = pd.DataFrame({k.capitalize(): q[k] for k in ("open", "high", "low", "close")},
                     index=pd.to_datetime(res["timestamp"], unit="s", utc=True).tz_convert(ET)).dropna()
    return b[(b.index.time >= time(9, 30)) & (b.index.time < end_reg)]

def result_abs(b, start, entry, stop, tp, cut=time(15, 55)):
    """email absolute stop/target from the market fill, sell at 15:55 (close of the last bar before the cut)."""
    x = b[(b.index >= start) & (b.index.time < (cut if end_reg == time(16, 0) else time(12, 55)))]
    if not len(x): return None, "", ""
    if entry <= stop: return None, "stop_already", ""
    if entry >= tp: return None, "target_already", ""
    for ts, r in x.iterrows():
        if r.Low <= stop: return (stop / entry - 1) * 100 - FEE, "stop", ts.strftime("%H:%M")
        if r.High >= tp: return (tp / entry - 1) * 100 - FEE, "target", ts.strftime("%H:%M")
    return (x.Close.iloc[-1] / entry - 1) * 100 - FEE, "close", (x.index[-1] + pd.Timedelta(minutes=1)).strftime("%H:%M")

def result(b, start, entry):
    """tp20/stop10 from bars at/after start; returns (% net, exit, time)."""
    x = b[b.index >= start]
    if not len(x): return None, "", ""
    for ts, r in x.iterrows():
        if r.Low <= entry * (1 - SL): return -SL * 100 - FEE, "stop", ts.strftime("%H:%M")
        if r.High >= entry * (1 + TP): return TP * 100 - FEE, "target", ts.strftime("%H:%M")
    return (x.Close.iloc[-1] / entry - 1) * 100 - FEE, "close", x.index[-1].strftime("%H:%M")

its = requests.get("https://api.github.com/repos/idodoshnit-cmyk/roger-alerts/issues", headers={"User-Agent": "roger-shadow", **({"Authorization": "Bearer " + os.environ["GH_READ_TOKEN"]} if os.environ.get("GH_READ_TOKEN") else {})}, timeout=20,
                   params={"state": "all", "per_page": 100, "since": day + "T00:00:00Z"}).json()
rows = []
for i in sorted(its, key=lambda i: i["created_at"]):
    if not i["title"].startswith("🟢"): continue
    sent = datetime.strptime(i["created_at"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc).astimezone(ET)
    if sent.strftime("%Y-%m-%d") != day: continue
    t = i["title"].split()[2]; lim = float(i["title"].split("ב-")[1].split("$")[0])
    try:
        tp_abs = float(i["title"].split("טייק פרופיט")[1].split("$")[0]); sl_abs = float(i["title"].split("סטופ")[1].split("$")[0])
    except Exception:
        tp_abs, sl_abs = lim * (1 + TP), lim * (1 - SL)
    row = {"date": day, "email_stop": sl_abs, "email_tp": tp_abs, "ticker": t, "email_et": sent.strftime("%H:%M:%S"), "email_price": lim, "issue": i["number"]}
    try:
        b = bars1m(t)
    except Exception as e:
        row["error"] = str(e)[:80]; rows.append(row); continue
    m0 = pd.Timestamp(sent).floor("1min") + pd.Timedelta(minutes=1)          # first full minute after the email
    w = b[(b.index >= m0) & (b.index < m0 + pd.Timedelta(minutes=WIN))]
    for tag, lvl in (("fill", lim), ("strict", lim * 0.99)):
        hit = w[w.Low <= lvl]
        row[f"{tag}_filled"] = bool(len(hit))
        row[f"{tag}_fill_et"] = hit.index[0].strftime("%H:%M") if len(hit) else ""
        if len(hit):
            # the fill minute itself can't count both the fill and an exit: exits start the next minute
            r, ex, et = result(b, hit.index[0] + pd.Timedelta(minutes=1), lim)
            row[f"{tag}_result_pct"], row[f"{tag}_exit"], row[f"{tag}_exit_et"] = (round(r, 2) if r is not None else ""), ex, et
    mk = b[b.index >= m0]
    if len(mk):
        e = float(mk.Open.iloc[0]); row["market_entry"] = round(e, 4); row["market_slip_pct"] = round((e / lim - 1) * 100, 2)
        r, ex, et = result(b, mk.index[0], e)
        row["market_result_pct"], row["market_exit"], row["market_exit_et"] = (round(r, 2) if r is not None else ""), ex, et
        r, ex, et = result_abs(b, mk.index[0], e, sl_abs, tp_abs)
        row["market_abs_result_pct"], row["market_abs_exit"], row["market_abs_exit_et"] = (round(r, 2) if r is not None else ""), ex, et
    rows.append(row)
cols = ["date", "ticker", "email_et", "email_price", "issue", "market_entry", "market_slip_pct", "market_result_pct", "market_exit", "market_exit_et",
        "fill_filled", "fill_fill_et", "fill_result_pct", "fill_exit", "fill_exit_et",
        "strict_filled", "strict_fill_et", "strict_result_pct", "strict_exit", "strict_exit_et",
        "email_stop", "email_tp", "market_abs_result_pct", "market_abs_exit", "market_abs_exit_et", "error"]
with open(os.path.join(OUT, "limit_check.csv"), "w", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); w.writerows(rows)
df = pd.DataFrame(rows)
if len(df) and "fill_filled" in df:
    print(f"{day}: {len(df)} emails | limit filled {df.fill_filled.mean():.0%} | strict {df.strict_filled.mean():.0%}")
else:
    print(f"{day}: {len(df)} emails")
