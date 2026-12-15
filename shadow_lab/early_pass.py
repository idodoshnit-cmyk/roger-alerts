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
HERE = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[sys.argv.index("--bars") + 1] if "--bars" in sys.argv else os.path.join(D, "strat_live", "bars")
E = os.path.join(os.environ.get("EARLY_ROOT", "/tmp/early_pass"), day)
shutil.rmtree(E, ignore_errors=True); os.makedirs(os.path.join(E, "bars"))
cut = pd.Timestamp(f"{day} {BAR}", tz="America/New_York")
n_ok = 0
ONLY = set(json.load(open(sys.argv[sys.argv.index("--tickers") + 1]))) if "--tickers" in sys.argv else None  # replay: universe at that time
for f in glob.glob(os.path.join(src, "*.csv")):
    if ONLY is not None and os.path.basename(f)[:-4] not in ONLY: continue
    try:
        b = pd.read_csv(f, index_col=0)
        ix = pd.to_datetime(b.index, utc=True).tz_convert("America/New_York")
        keep = (ix < cut) | (ix == cut)
        b = b[keep].copy(); ix = ix[keep]
        if (ix == cut).any():
            k = (ix == cut); o = b.loc[k, "Open"].values
            b.loc[k, "High"] = o; b.loc[k, "Low"] = o; b.loc[k, "Close"] = o; b.loc[k, "Volume"] = 0
            n_ok += 1
        b.to_csv(os.path.join(E, "bars", os.path.basename(f)))
    except Exception as ex:
        print("early skip", f, ex)
for x in ("strat_meta.csv", "news_log.csv", "halts.csv", "candidates.csv", "combo_daily.csv", "IWM_5m.csv", "board_trades.csv"):
    p = os.path.join(D, x)
    if os.path.exists(p): shutil.copy(p, os.path.join(E, x))
tk = sys.argv[sys.argv.index("--tickers") + 1] if "--tickers" in sys.argv else os.path.join(D, "tickers.json")
if os.path.exists(tk): shutil.copy(tk, os.path.join(E, "tickers.json"))
print(f"early {day} {BAR}: {n_ok} bar files have the {BAR} candle", flush=True)
env = dict(os.environ, TOPMAIL_EARLY=D, TOPMAIL_EARLY_BAR=BAR)
if DRY: env["TOPMAIL_DRY"] = "1"
for cmd, to in ((["python3", os.path.join(HERE, "strat_bots.py"), E], 240), (["python3", os.path.join(HERE, "combo_bots.py"), E], 200)):
    r = subprocess.run(cmd, cwd="/tmp", capture_output=True, text=True, timeout=to)
    if r.returncode: print("early step failed", cmd[1], r.stderr[-400:]); sys.exit(1)
if "--no-mail" in sys.argv: sys.exit(0)
r = subprocess.run(["python3", os.path.join(HERE, "top_mail.py"), E], cwd="/tmp", capture_output=True, text=True, timeout=60, env=env)
print(r.stdout[-3000:], r.stderr[-800:])
