# QuantConnect (LEAN) algorithm: our bots on someone else's simulator and data (user request 12-16).
# MODE "emails": replay Roger's real buy emails (buy 1 min after the email at market, email stop/target, sell 15:55).
# MODE "dipch" : lab bot 44 DIPCH on QuantConnect's own data (gap>=5% vs QC prev close, 09:30 open $1-2,
#                10:25 5m bar closes in the bottom 30% of the 09:30-10:30 range -> buy at 10:30, stop -10%, target +15%,
#                max 2 a day in ticker A-Z order like the lab, sell 15:55).
# Fills are QuantConnect's own models (buy at ask / sell at bid when quote data exists). Fees set to zero here;
# the runner subtracts our 0.2% so the numbers compare 1:1 with sim2.
from AlgorithmImports import *
from qc_inputs import DIP_CANDIDATES, EMAILS

MODE = "emails"          # the runner rewrites this line
TRADE_USD = 5000.0


class ZeroFee(FeeModel):
    def get_order_fee(self, parameters):
        return OrderFee(CashAmount(0, "USD"))


class RogerOnQC(QCAlgorithm):
    def initialize(self):
        days = sorted(DIP_CANDIDATES) if MODE == "dipch" else sorted({e[1] for e in EMAILS})
        y, m, d = map(int, days[0].split("-")); self.set_start_date(y, m, d)
        y, m, d = map(int, days[-1].split("-")); self.set_end_date(y, m, d)
        self.set_cash(1_000_000)
        self.set_security_initializer(self._init_security)
        self.spy = self.add_equity("SPY", Resolution.MINUTE).symbol
        self.emails_by_day = {}
        for e in EMAILS:
            self.emails_by_day.setdefault(e[1], []).append(e)
        self.today = None
        self.subs = {}          # ticker -> symbol
        self.plans = []         # dicts: ticker, at (minute of day), stop, target or pct, tag
        self.open_pos = {}      # symbol -> dict(stop_ticket, target_ticket, tag)
        self.bars = {}          # ticker -> list of 1m bars (time, o, h, l, c, v)
        self.prev_close = {}
        self.dip_done = False
        self.trades = []
        self.schedule.on(self.date_rules.every_day(self.spy), self.time_rules.at(9, 0), self.start_day)
        self.schedule.on(self.date_rules.every_day(self.spy), self.time_rules.at(15, 55), self.close_all)
        self.schedule.on(self.date_rules.every_day(self.spy), self.time_rules.at(16, 5), self.end_day)

    def _init_security(self, sec):
        sec.set_fee_model(ZeroFee())
        sec.set_data_normalization_mode(DataNormalizationMode.RAW)

    def start_day(self):
        day = self.time.strftime("%Y-%m-%d")
        self.today, self.plans, self.bars, self.prev_close, self.dip_done = day, [], {}, {}, False
        if MODE == "emails":
            tickers = sorted({e[3] for e in self.emails_by_day.get(day, [])})
        else:
            tickers = DIP_CANDIDATES.get(day, [])
        for t in tickers:
            try:
                sym = self.add_equity(t, Resolution.MINUTE, extended_market_hours=False).symbol
            except Exception as ex:
                self.log(f"NOSUB|{day}|{t}|{ex}"); continue
            self.subs[t] = sym
            h = self.history(sym, 3, Resolution.DAILY)
            pc = None
            if h is not None and not h.empty:
                closes = [float(x) for x in h["close"].values]
                pc = closes[-1] if closes else None
            self.prev_close[t] = pc
            self.bars[t] = []
        if MODE == "emails":
            for (issue, _d, hhmm, t, price, stop, tp) in self.emails_by_day.get(day, []):
                hh, mm = map(int, hhmm.split(":"))
                self.plans.append({"ticker": t, "at": hh * 60 + mm + 1, "stop": stop, "target": tp,
                                   "tag": f"EMAIL|{issue}|{day}|{t}|{price}"})

    def on_data(self, data):
        if self.today is None:
            return
        now = self.time.hour * 60 + self.time.minute
        for t, sym in self.subs.items():
            if data.bars.contains_key(sym):
                b = data.bars[sym]
                bt = b.time.hour * 60 + b.time.minute   # bar START minute
                self.bars[t].append((bt, float(b.open), float(b.high), float(b.low), float(b.close), float(b.volume)))
        if MODE == "dipch" and not self.dip_done and now >= 630:
            self.dip_done = True
            self.dipch_signals()
        for p in list(self.plans):
            if now >= p["at"]:
                self.plans.remove(p)
                self.enter(p)

    def dipch_signals(self):
        picks = []
        for t in sorted(self.bars):
            bs = [x for x in self.bars[t] if 570 <= x[0] < 630]
            if not bs or bs[0][0] != 570:
                continue
            o0 = bs[0][1]; pc = self.prev_close.get(t)
            if not pc or pc <= 0:
                self.log(f"NOPC|{self.today}|{t}"); continue
            gap = o0 / pc - 1
            if not (gap >= 0.05 and 1 <= o0 <= 20 and o0 < 2):
                continue
            hi = max(x[2] for x in bs); lo = min(x[3] for x in bs)
            last = [x for x in bs if x[0] >= 625]
            if not last or hi <= lo:
                continue
            c625 = last[-1][4]
            pos = (c625 - lo) / (hi - lo)
            self.log(f"DIPCAND|{self.today}|{t}|gap={gap:.4f}|open={o0}|pos={pos:.3f}")
            if pos <= 0.30:
                picks.append(t)
        for t in picks[:2]:
            self.enter({"ticker": t, "pct": True, "tag": f"DIPCH|{self.today}|{t}"})

    def enter(self, p):
        sym = self.subs.get(p["ticker"])
        if sym is None:
            self.log(f"NOFILL_NOSUB|{p['tag']}"); return
        sec = self.securities[sym]
        price = sec.ask_price if sec.ask_price > 0 else sec.price
        if price <= 0:
            self.log(f"NOFILL_NOPRICE|{p['tag']}"); return
        if p.get("pct"):
            stop, target = price * 0.90, price * 1.15
        else:
            stop, target = p["stop"], p["target"]
            if price <= stop or price >= target:
                self.log(f"NOFILL_PAST_LEVEL|{p['tag']}|{price}"); return
        qty = int(TRADE_USD / price)
        if qty <= 0:
            return
        tk = self.market_order(sym, qty, tag=f"BUY|{p['tag']}")
        self.open_pos[sym] = {"qty": qty, "stop": stop, "target": target, "tag": p["tag"], "st": None, "tg": None,
                              "entry": tk}

    def on_order_event(self, ev):
        if ev.status != OrderStatus.FILLED:
            return
        sym = ev.symbol
        pos = self.open_pos.get(sym)
        if pos is None:
            return
        tag = pos["tag"]
        if ev.direction == OrderDirection.BUY:
            pos["entry_px"] = float(ev.fill_price)
            q = pos["qty"]
            pos["st"] = self.stop_market_order(sym, -q, round(pos["stop"], 4), tag=f"STOP|{tag}")
            pos["tg"] = self.limit_order(sym, -q, round(pos["target"], 4), tag=f"TARGET|{tag}")
        else:
            kind = "stop" if (pos.get("st") is not None and ev.order_id == pos["st"].order_id) else "target"
            self.record(pos, float(ev.fill_price), kind)
            for k in ("st", "tg"):
                t = pos.get(k)
                if t is not None and t.order_id != ev.order_id and t.status not in (OrderStatus.FILLED, OrderStatus.CANCELED):
                    t.cancel()
            self.open_pos.pop(sym, None)

    def close_all(self):
        for sym, pos in list(self.open_pos.items()):
            for k in ("st", "tg"):
                t = pos.get(k)
                if t is not None and t.status not in (OrderStatus.FILLED, OrderStatus.CANCELED):
                    t.cancel()
            q = self.portfolio[sym].quantity
            if q > 0:
                px = self.securities[sym].bid_price or self.securities[sym].price
                self.market_order(sym, -q, tag=f"CLOSE|{pos['tag']}")
                self.record(pos, float(px), "close")
            self.open_pos.pop(sym, None)

    def record(self, pos, exit_px, kind):
        e = pos.get("entry_px")
        if not e:
            return
        pct = (exit_px / e - 1) * 100 - 0.2      # our 0.2% fee, same as sim2 "light flat"
        self.trades.append((pos["tag"], e, exit_px, kind, pct))

    def on_end_of_algorithm(self):
        t = self.trades
        n = len(t); w = sum(1 for x in t if x[4] > 0)
        avg = sum(x[4] for x in t) / n if n else 0.0
        money = 100.0
        for x in t:
            money *= 1 + 0.5 * x[4] / 100       # $100, 50% per trade, like our reports
        self.set_runtime_statistic("Trades", str(n))
        self.set_runtime_statistic("Win %", f"{100 * w / n:.0f}" if n else "-")
        self.set_runtime_statistic("Avg % net", f"{avg:+.2f}")
        self.set_runtime_statistic("$100 ->", f"{money:.0f}")
        self.log(f"SUMMARY|{MODE}|n={n}|win={w}|avg={avg:+.3f}|money={money:.1f}")
        for x in t:
            self.log(f"T|{x[0]}|{x[1]:.4f}|{x[2]:.4f}|{x[3]}|{x[4]:+.2f}")

    def end_day(self):
        for t, sym in list(self.subs.items()):
            if self.portfolio[sym].quantity == 0:
                self.remove_security(sym)
                self.subs.pop(t, None)
        self.today = None
