"""Keeper (12-25, audit A87): starts alerts.yml + shadow.yml at 13:00Z on weekdays
without depending on GitHub's late crons or on a Claude task.
Each run sleeps up to MAX_SLEEP, then either re-dispatches keeper.yml (chain hop)
or, at the target time, dispatches the missing bot runs and then the next hop.
DRY=1 prints what it would do and does not sleep or dispatch."""
import os, sys, time, json, datetime as dt, urllib.request

REPO = os.environ.get("GITHUB_REPOSITORY", "idodoshnit-cmyk/roger-alerts")
TOKEN = os.environ.get("GITHUB_TOKEN", "")
DRY = os.environ.get("DRY") == "1"
TARGET_HM = os.environ.get("KEEPER_AT", "13:00")
MAX_SLEEP = int(os.environ.get("KEEPER_MAX_SLEEP_MIN", "340")) * 60
NOW = os.environ.get("KEEPER_NOW")  # test only, ISO UTC


def now():
    return dt.datetime.fromisoformat(NOW) if NOW else dt.datetime.now(dt.timezone.utc)


def api(path, data=None):
    req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/{path}",
                                 data=None if data is None else json.dumps(data).encode(),
                                 method="GET" if data is None else "POST")
    req.add_header("Authorization", f"Bearer {TOKEN}")
    req.add_header("Accept", "application/vnd.github+json")
    with urllib.request.urlopen(req, timeout=30) as r:
        body = r.read()
    return json.loads(body) if body else {}


def next_target(t):
    h, m = map(int, TARGET_HM.split(":"))
    d = t.replace(hour=h, minute=m, second=0, microsecond=0)
    if d <= t - dt.timedelta(minutes=30):  # past today's slot by >30 min -> tomorrow
        d += dt.timedelta(days=1)
    while d.weekday() >= 5:
        d += dt.timedelta(days=1)
    return d


def dispatch(wf, inputs=None):
    if DRY:
        print("DRY dispatch", wf, inputs or {}); return
    api(f"actions/workflows/{wf}/dispatches", {"ref": "main", **({"inputs": inputs} if inputs else {})})
    print("dispatched", wf, flush=True)


def active_today(wf, t):
    day = t.strftime("%Y-%m-%d")
    runs = api(f"actions/workflows/{wf}/runs?per_page=20&created=%3E%3D{day}").get("workflow_runs", [])
    live = [r for r in runs if r["status"] in ("queued", "in_progress", "waiting", "pending", "requested")]
    print(wf, "runs today:", len(runs), "active:", len(live), flush=True)
    return len(live) > 0


def main():
    t = now(); tgt = next_target(t); wait = (tgt - t).total_seconds()
    print("now", t.isoformat(), "target", tgt.isoformat(), "wait_min", round(wait / 60, 1), flush=True)
    if wait > MAX_SLEEP:
        print("hop: sleep", MAX_SLEEP // 60, "min then re-dispatch keeper", flush=True)
        if not DRY:
            time.sleep(MAX_SLEEP)
        dispatch("keeper.yml"); return
    if wait > 0:
        if not DRY:
            time.sleep(wait)
        t = tgt if DRY else now()
    for wf, inputs in (("alerts.yml", {"test_email": "false", "follow": "false"}), ("shadow.yml", None)):
        try:
            if DRY and not TOKEN:
                print("DRY (no token) would check", wf, "then dispatch if none active")
            elif not active_today(wf, t):
                dispatch(wf, inputs)
        except Exception as e:  # never let one failure stop the chain
            print("ERR", wf, e, flush=True)
    # wait until the slot is >30 min old, so the next hop aims at tomorrow (no loop)
    rest = (tgt + dt.timedelta(minutes=31) - (tgt if DRY else now())).total_seconds()
    print("slot done; sleep", round(max(rest, 0) / 60, 1), "min, then next hop", flush=True)
    if not DRY and rest > 0:
        time.sleep(rest)
    dispatch("keeper.yml")  # next hop for tomorrow


if __name__ == "__main__":
    main()
