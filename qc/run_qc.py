"""Run qc/main.py on QuantConnect's cloud through its REST API v2, then save every order to qc/out/.
Needs env QC_USER_ID and QC_API_TOKEN (GitHub repo secrets). Usage: python qc/run_qc.py emails|dipch|ping
"""
import base64, hashlib, json, os, sys, time
import requests

API = "https://www.quantconnect.com/api/v2/"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")


def call(ep, payload=None):
    uid, tok = os.environ["QC_USER_ID"].strip(), os.environ["QC_API_TOKEN"].strip()
    ts = str(int(time.time()))
    h = hashlib.sha256(f"{tok}:{ts}".encode()).hexdigest()
    auth = base64.b64encode(f"{uid}:{h}".encode()).decode()
    for attempt in range(5):
        try:
            r = requests.post(API + ep, json=payload or {}, timeout=60,
                              headers={"Authorization": f"Basic {auth}", "Timestamp": ts})
            j = r.json()
            break
        except Exception as ex:
            print("retry", ep, ex); time.sleep(5 * (attempt + 1))
    else:
        raise SystemExit(f"{ep} failed")
    if not j.get("success", False):
        print(ep, "->", json.dumps(j)[:1500])
    return j


def project_id(name):
    j = call("projects/read")
    for p in j.get("projects", []):
        if p.get("name") == name:
            return p["projectId"]
    j = call("projects/create", {"name": name, "language": "Py"})
    return j["projects"][0]["projectId"]


def put_file(pid, name, content):
    j = call("files/update", {"projectId": pid, "name": name, "content": content})
    if not j.get("success"):
        call("files/create", {"projectId": pid, "name": name, "content": content})


def main(mode):
    os.makedirs(OUT, exist_ok=True)
    if mode == "ping":
        j = call("authenticate")
        print("authenticate:", j.get("success"))
        json.dump({"authenticate": j.get("success"), "time": time.time()}, open(os.path.join(OUT, "ping.json"), "w"))
        return
    pid = project_id(f"roger-alerts {mode}")
    src = open(os.path.join(HERE, "main.py")).read().replace('MODE = "emails"', f'MODE = "{mode}"', 1)
    put_file(pid, "main.py", src)
    put_file(pid, "qc_inputs.py", open(os.path.join(HERE, "qc_inputs.py")).read())
    c = call("compile/create", {"projectId": pid})
    cid = c["compileId"]
    for _ in range(60):
        s = call("compile/read", {"projectId": pid, "compileId": cid})
        if s.get("state") in ("BuildSuccess", "BuildError"):
            break
        time.sleep(5)
    print("compile:", s.get("state"), s.get("logs", [])[-10:])
    if s.get("state") != "BuildSuccess":
        json.dump(s, open(os.path.join(OUT, f"{mode}_compile_error.json"), "w"), indent=1)
        raise SystemExit("compile failed")
    b = call("backtests/create", {"projectId": pid, "compileId": cid, "backtestName": f"{mode} {time.strftime('%m-%d %H:%M')}"})
    bid = b["backtest"]["backtestId"]
    t0 = time.time()
    while True:
        r = call("backtests/read", {"projectId": pid, "backtestId": bid})
        bt = r.get("backtest", {})
        if bt.get("error") or bt.get("stacktrace"):
            print("ERROR", bt.get("error"), bt.get("stacktrace"))
        if bt.get("completed") or bt.get("status", "").startswith("Completed") or bt.get("status") in ("Runtime Error", "Aborted"):
            break
        if time.time() - t0 > 5 * 3600:
            raise SystemExit("backtest timeout")
        print("progress", bt.get("progress"), bt.get("status")); time.sleep(30)
    orders, start = [], 0
    while True:
        o = call("backtests/orders/read", {"projectId": pid, "backtestId": bid, "start": start, "end": start + 100})
        got = o.get("orders", [])
        orders += got
        if len(got) < 100:
            break
        start += 100
    logs = call("backtests/read/log", {"projectId": pid, "backtestId": bid, "start": 0, "end": 5000, "query": " "})
    json.dump({"mode": mode, "projectId": pid, "backtestId": bid, "status": bt.get("status"), "error": bt.get("error"),
               "stacktrace": bt.get("stacktrace"), "statistics": bt.get("statistics"), "orders": orders,
               "logs": logs.get("logs")}, open(os.path.join(OUT, f"{mode}.json"), "w"), indent=1, default=str)
    print("orders", len(orders), "status", bt.get("status"))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "ping")
