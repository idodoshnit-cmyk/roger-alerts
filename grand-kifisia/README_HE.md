# Grand Kifisia — איך ממשיכים לעבוד ממשתמש אחר

בתיקייה הזאת יש **את כל המשחק** (תיקיית `gk3`, כולל טקסטורות ודמויות), את כל המסמכים, הכלים ויומני הבוטים,
וקובץ **HANDOFF_PROMPT.md** שמסביר ל-Claude החדש בדיוק מה הפרויקט, מה הכללים, מה כבר עשינו ומה הצעד הבא.

## דרך 1 — דרך GitHub (הכי טובה ל-Claude Code)
הקוד שמור בריפו `idodoshnit-cmyk/roger-alerts`, בענף `claude/friendly-pasteur-5edxg6`, בתיקייה `grand-kifisia`.
1. במשתמש החדש ב-Claude: לחבר את GitHub (הגדרות ← Connectors / GitHub).
   - אם זה **אותו חשבון GitHub** — אין צורך בשום דבר נוסף.
   - אם זה **חשבון GitHub אחר** — בחשבון שלך ב-GitHub: הריפו ← Settings ← Collaborators ← להוסיף את החשבון השני.
2. לפתוח את Claude Code באתר (claude.ai/code), לבחור את הריפו `roger-alerts`, ולהדביק את הפרומפט שלמטה.

## דרך 2 — קובץ ZIP
לפרוס את ה-ZIP, להעלות אותו לריפו חדש ב-GitHub (או לתיקייה במחשב שעובדים בה עם Claude Code), ולהדביק את הפרומפט שלמטה.
לשחק במחשב: `python3 serve.py` ואז לפתוח בדפדפן http://localhost:8000

## הפרומפט להדבקה ב-Claude החדש
```
We are continuing my game "Grand Kifisia" (an open-world browser game set 1:1 in real central Kifisia, Athens).
The whole project is in the folder grand-kifisia (on GitHub: repo roger-alerts, branch claude/friendly-pasteur-5edxg6).
First read grand-kifisia/HANDOFF_PROMPT.md completely and follow it: it explains the project, my hard rules,
how to run and test, what is done, what is broken and what to do next. Then read docs/OWNER_BRIEF.md and docs/MASTER_CHECKLIST.md.
Run the boot check (bash tools/setup.sh && node tools/probe.js) and look at screenshots before changing anything.
Start with what I complained about most: the driving is very broken, the map is hard to close/navigate,
it must look much more realistic, and the streets and buildings must be exactly like reality.
Never claim something is fixed without evidence. Answer me in Hebrew.
```

## שימו לב
- הלינק הישן של המשחק (https://claude.ai/artifact/XpvfvrLvEA5VRyQCnNiJoj) שייך למשתמש הישן ואי אפשר לעדכן אותו מהחדש.
  Claude החדש יפרסם לינק חדש (ההסבר בסעיף 9 של HANDOFF_PROMPT.md).
- תמונות הרפרנס (כולל התמונות של מיתוס ששלחת) לא נשמרו בגיבוי — אם צריך, לשלוח אותן שוב ל-Claude החדש.
