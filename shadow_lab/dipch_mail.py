"""George 12-07 (user request + coordinator OK, practice): after strat_bots runs, email bot 44 DIPCH's TAKEN buys (taken==1 in
strat_trades.csv) once each, via the separate dipch_email.yml workflow (issue that mentions the owner). Only after 10:32 ET so the
10:25 bar is final (12-07 lesson: EXYN). Same rows as the lab -> the email and bot 44 always match. Sent list: DAY_DIR/dipch_sent.txt"""
import os, subprocess, sys
from datetime import datetime
from zoneinfo import ZoneInfo
import pandas as pd
D = sys.argv[1].rstrip("/"); now = datetime.now(ZoneInfo("America/New_York"))
hm = int(os.environ.get("DIPCH_TEST_HM", now.hour * 60 + now.minute))  # test hook only
sys.exit(0)  # USER 12-09 14:09Z: emails only from Roger + the top 3 lab bots (top_mail.py); bot 44 DIPCH emails paused
if not (632 <= hm < 720): sys.exit(0)  # 10:32-12:00 ET only (DIPCH buys at 10:30)
p = os.path.join(D, "strat_trades.csv"); sp = os.path.join(D, "dipch_sent.txt")
if not os.path.exists(p): sys.exit(0)
t = pd.read_csv(p); t = t[(t.bot == "44 DIPCH") & (t.taken == 1)]
sent = set(open(sp).read().split()) if os.path.exists(sp) else set()
for x in t.itertuples():
    if x.ticker in sent: continue
    e, st, tg = float(x.entry), float(x.stop), float(x.target)
    title = f"🧪 DIPCH בוט 44: קנה {x.ticker} בסביבות ${e:.4f} | סטופ ${st:.4f} | יעד ${tg:.4f} (תרגול)"
    body = (f"בוט 44 (קניית ירידה במניה זולה), לא רוג׳ר. תרגול בלבד.\\n\\nמניה: {x.ticker}\\n"
            f"מחיר קנייה בערך: ${e:.4f} (פתיחת נר 10:30 ניו יורק, 17:30 ישראל)\\nסכום: 50% מה-$100 = $50\\n"
            f"סטופ: ${st:.4f} (‎-10%)\\nיעד: ${tg:.4f} (‎+15%)\\nאם לא נגע בשניהם: למכור לפני הסגירה (22:55 ישראל).\\n\\n"
            f"למה: פער של 5%+ הבוקר, נר 10:25 נסגר ב-30% התחתונים של טווח השעה הראשונה, מחיר מתחת ל-$2.\\n\\nזה תרגול, לא ייעוץ השקעות")
    r = subprocess.run(["curl", "-s", "-o", "/dev/null", "-w", "%{http_code}", "-X", "POST",
                        "-H", "Authorization: Bearer " + os.environ.get("DISPATCH_TOKEN", ""), "-H", "Accept: application/vnd.github+json",
                        f"https://api.github.com/repos/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/workflows/dipch_email.yml/dispatches",
                        "-d", __import__("json").dumps({"ref": "main", "inputs": {"title": title, "body": body}})], capture_output=True, text=True)
    print("dipch mail", x.ticker, r.stdout)
    if r.stdout.strip() == "204":
        with open(sp, "a") as f: f.write(x.ticker + "\n")
