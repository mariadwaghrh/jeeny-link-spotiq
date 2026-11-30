"""
LINK - trip decision + scooter rebalancing on top of SPOTIQ forecasts.

1) trip_plan()  : direct Jeeny ride  vs  "Jeeny ride to a hub + scooter" for every hub -> best option + why.
                  Risk-aware: uses P(scooter available on arrival) from the SPOTIQ forecast,
                  and re-checks the decision under a stress scenario (heavier demand + traffic).
2) breakeven()  : the congestion level above which the hub route wins (great for the pitch).
3) rebalance()  : which scooters to move between hubs (greedy on marginal lost-ride probability).
4) backtest()   : replays the hold-out days and measures lost rides with/without rebalancing.

Both options use a Jeeny ride, so Jeeny earns on the car leg and again on the scooter leg.
ALL prices / speeds / costs live in LinkConfig = ASSUMPTIONS (illustrative). Say so to the judges.
"""
from __future__ import annotations

import math
from dataclasses import dataclass, asdict

import numpy as np
import pandas as pd
from scipy.stats import poisson

from spotiq import DOWNTOWN, STATION_AR, STATION_NAMES, STATIONS, haversine_km

# Approximate origin neighbourhoods (lat, lon) for the "home" dropdown. Verify before claiming accuracy.
ORIGINS = {
    "Khalda":         (31.9930, 35.8480),
    "Dabouq":         (32.0050, 35.8300),
    "Tla' Al-Ali":    (31.9800, 35.8800),
    "Sweileh":        (32.0270, 35.8450),
    "Jubeiha":        (32.0150, 35.8700),
    "Abdoun":         (31.9500, 35.8850),
    "Marj Al-Hamam":  (31.9000, 35.8500),
}
ORIGIN_AR = {"Khalda": "خلدا", "Dabouq": "دابوق", "Tla' Al-Ali": "تلاع العلي", "Sweileh": "صويلح",
             "Jubeiha": "الجبيهة", "Abdoun": "عبدون", "Marj Al-Hamam": "مرج الحمام"}


@dataclass
class LinkConfig:
    circuity: float = 1.35                 # road distance = straight line x this
    free_flow_kmh: float = 45.0
    core_cong_penalty: float = 0.10        # downtown core is more congested than hub areas
    # Jeeny ride (illustrative fare)
    jeeny_base_jod: float = 0.35
    jeeny_jod_per_km: float = 0.20
    jeeny_jod_per_min: float = 0.03
    core_dropoff_base_min: float = 2.0     # stopping inside the jammed core + walking to the address
    core_dropoff_cong_min: float = 6.0     # extra minutes at congestion = 1 (scaled by cong^2)
    hub_dropoff_min: float = 1.0
    # scooter
    scooter_kmh: float = 15.0
    scooter_path_factor: float = 1.25
    scooter_unlock_jod: float = 0.20
    scooter_jod_per_min: float = 0.06
    scooter_pickup_min: float = 2.0
    scooter_dropoff_min: float = 2.0
    fallback_min: float = 10.0             # extra delay if the hub has no scooter left
    value_of_time_jod_hr: float = 4.0
    transfer_penalty_min: float = 6.0      # standard transport-modelling term: hassle of changing mode
    incentive_rate: float = 0.15           # discount for parking a scooter at a hub that is running out
    # rebalancing economics
    revenue_per_ride_jod: float = 1.5
    van_capacity: int = 10
    handling_jod_per_scooter: float = 0.15
    van_jod_per_km: float = 0.30


# ------------------------------------------------------------------ helpers --
def exp_lost(mu: float, stock: int) -> float:
    """Expected unserved rides E[(D - stock)+] with D ~ Poisson(mu)."""
    mu = max(float(mu), 1e-9)
    k = np.arange(0, int(mu * 4 + 60))
    return float(((k - stock).clip(0) * poisson.pmf(k, mu)).sum())


def p_stockout(mu: float, stock: int) -> float:
    """P(at least one ride is lost) = P(D > stock)."""
    return float(poisson.sf(stock, max(float(mu), 1e-9)))


def with_full_stock(fc: pd.DataFrame) -> pd.DataFrame:
    """Same forecast, but every hub full: used to find the hub we WOULD pick if scooters were everywhere."""
    full = fc.copy()
    full["scooters_available"] = full["station"].map({h: STATIONS[h]["capacity"] for h in STATION_NAMES})
    return full


class Link:
    def __init__(self, cfg: LinkConfig | None = None):
        self.cfg = cfg or LinkConfig()

    # ----------------------------------------------------------- physics --
    def speed(self, cong: float) -> float:
        return max(7.0, self.cfg.free_flow_kmh * (1 - 0.75 * float(np.clip(cong, 0, 1))))

    def jeeny_fare(self, km: float, minutes: float) -> float:
        c = self.cfg
        return c.jeeny_base_jod + c.jeeny_jod_per_km * km + c.jeeny_jod_per_min * minutes

    def _origin(self, origin):
        return ORIGINS[origin] if isinstance(origin, str) else tuple(origin)

    # ------------------------------------------- direct Jeeny ride option --
    def _car(self, o, core_cong):
        c = self.cfg
        d = haversine_km(o, DOWNTOWN) * c.circuity
        drive = d / self.speed(core_cong) * 60
        drop = c.core_dropoff_base_min + c.core_dropoff_cong_min * core_cong ** 2
        total = drive + drop
        cost = self.jeeny_fare(d, drive)
        return dict(mode="car", km=d, drive_min=drive, dropoff_min=drop, total_min=total, cost_jod=cost,
                    gen_cost=cost + total / 60 * c.value_of_time_jod_hr)

    # ------------------------------------ Jeeny ride to a hub + scooter --
    def _hub(self, o, hub, fc, cong_shift=0.0, demand_col="pred"):
        c = self.cfg
        st = STATIONS[hub]
        s1 = fc[(fc.step == 1) & (fc.station == hub)].iloc[0]
        cong_h = float(np.clip(s1.congestion + cong_shift, 0, 0.98))
        d = haversine_km(o, (st["lat"], st["lon"])) * c.circuity
        drive = d / self.speed(cong_h) * 60
        step = int(min(drive // 60 + 1, fc.step.max()))
        row = fc[(fc.step == step) & (fc.station == hub)].iloc[0]
        frac = (drive % 60) / 60 if step == int(drive // 60 + 1) else 1.0
        mu_before = float(row[demand_col]) * frac          # rides expected BEFORE we arrive
        stock = int(row.scooters_available)
        p_av = float(poisson.cdf(stock - 1, max(mu_before, 1e-9))) if stock >= 1 else 0.0
        ride_km = haversine_km((st["lat"], st["lon"]), DOWNTOWN) * c.scooter_path_factor
        ride = ride_km / c.scooter_kmh * 60
        wait = (1 - p_av) * c.fallback_min
        handling = c.hub_dropoff_min + c.scooter_pickup_min + c.scooter_dropoff_min
        total = drive + handling + wait + ride
        jeeny = self.jeeny_fare(d, drive)
        scooter = c.scooter_unlock_jod + ride * c.scooter_jod_per_min
        cost = jeeny + scooter
        return dict(mode="hub", hub=hub, km_drive=d, drive_min=drive, ride_km=ride_km, ride_min=ride,
                    handling_min=handling, wait_min=wait, p_scooter=p_av, stock=stock,
                    pred_demand=float(row.pred), p10_demand=float(row.p10), p90_demand=float(row.p90),
                    congestion=cong_h, total_min=total, jeeny_jod=jeeny, scooter_jod=scooter, cost_jod=cost,
                    gen_cost=cost + (total + c.transfer_penalty_min) / 60 * c.value_of_time_jod_hr)

    # ---------------------------------------------------------- evaluate ---
    def _evaluate(self, o, fc, cong_shift=0.0, demand_col="pred"):
        core = float(np.clip(fc[fc.step == 1].congestion.mean() + self.cfg.core_cong_penalty + cong_shift, 0, 0.98))
        car = self._car(o, core)
        car["core_congestion"] = core
        hubs = sorted((self._hub(o, h, fc, cong_shift, demand_col) for h in STATION_NAMES),
                      key=lambda x: x["gen_cost"])
        return car, hubs

    def trip_plan(self, origin, forecast: pd.DataFrame, cong_shift: float = 0.0, rain: bool = False) -> dict:
        """Everything the rider's screen needs: both options, the pick, and whether we had to re-route."""
        o = self._origin(origin)
        car, hubs = self._evaluate(o, forecast, cong_shift)
        with_stock = [h for h in hubs if h["stock"] > 0]
        chosen = with_stock[0] if with_stock else hubs[0]   # never send a rider to an empty hub
        _, hubs_full = self._evaluate(o, with_full_stock(forecast), cong_shift)
        ideal_name = hubs_full[0]["hub"]
        ideal = next(h for h in hubs if h["hub"] == ideal_name)
        rerouted = ideal_name != chosen["hub"] and (ideal["stock"] == 0 or ideal["p_scooter"] < 0.5)

        notes = []
        if rain:
            choice = "car"
            notes.append("rain")
        else:
            choice = "hub" if chosen["gen_cost"] < car["gen_cost"] else "car"
            if choice == "car":
                notes.append("car_better")

        # stress test: +0.10 congestion everywhere and p90 demand (pessimistic about scooters)
        car_s, hubs_s = self._evaluate(o, forecast, cong_shift + 0.10, demand_col="p90")
        choice_s = "hub" if hubs_s[0]["gen_cost"] < car_s["gen_cost"] and not rain else "car"
        robust = choice_s == choice
        if robust and chosen["p_scooter"] >= 0.8:
            conf = "high"
        elif robust or chosen["p_scooter"] >= 0.8:
            conf = "medium"
        else:
            conf = "low"
        return dict(car=car, hubs=hubs, chosen=chosen, ideal=ideal, rerouted=bool(rerouted),
                    reroute_reason=("empty" if ideal["stock"] == 0 else "low") if rerouted else None,
                    recommendation=choice, notes=notes, stress_holds=bool(robust), confidence=conf,
                    saving_min=float(car["total_min"] - chosen["total_min"]),
                    saving_jod=float(car["cost_jod"] - chosen["cost_jod"]),
                    assumptions=asdict(self.cfg))

    def incentive_value(self, mu: float, stock: int) -> float:
        """Value of one extra scooter parked at a hub: rides it recovers x revenue, minus the rider's discount."""
        c = self.cfg
        typical_scooter_fare = c.scooter_unlock_jod + 8 * c.scooter_jod_per_min
        return c.revenue_per_ride_jod * p_stockout(mu, stock) - c.incentive_rate * typical_scooter_fare

    # --------------------------------------------------------- break-even --
    def breakeven(self, origin, forecast: pd.DataFrame, grid=None) -> dict:
        """Sweep congestion (all hubs) and find where hub+scooter starts to beat the direct ride.
        time_breakeven : first congestion where the hub route is FASTER (the headline number)
        decision_breakeven : first congestion where it wins on generalized cost (time + transfer penalty + money)"""
        o = self._origin(origin)
        grid = np.round(np.arange(0.05, 0.96, 0.05), 2) if grid is None else grid
        base = forecast[forecast.step == 1].congestion.mean()
        rows, t_cross, d_cross = [], None, None
        for g in grid:
            car, hubs = self._evaluate(o, forecast, cong_shift=float(g - base))
            h = hubs[0]
            faster, cheaper = h["total_min"] < car["total_min"], h["gen_cost"] < car["gen_cost"]
            rows.append(dict(congestion=float(g), car_min=car["total_min"], hub_min=h["total_min"],
                             car_jod=car["cost_jod"], hub_jod=h["cost_jod"], hub_faster=bool(faster), hub_wins=bool(cheaper)))
            t_cross = float(g) if faster and t_cross is None else t_cross
            d_cross = float(g) if cheaper and d_cross is None else d_cross
        return _clean(dict(origin=origin, time_breakeven=t_cross, decision_breakeven=d_cross, curve=rows))

    # --------------------------------------------------------- rebalance ---
    def _move_cost(self, a, b) -> float:
        c = self.cfg
        km = haversine_km((STATIONS[a]["lat"], STATIONS[a]["lon"]), (STATIONS[b]["lat"], STATIONS[b]["lon"])) * c.circuity
        return c.handling_jod_per_scooter + c.van_jod_per_km * km / c.van_capacity

    def plan_moves(self, stock: dict, mu: dict, max_moves: int | None = None) -> list[tuple]:
        """Greedy on marginal benefit.
        +1 scooter at j recovers P(D_j > s_j) rides; -1 scooter at i loses P(D_i >= s_i) rides.
        Both are exact marginals of E[lost rides] (convex), so greedy is optimal for the 1-hour horizon
        up to the cost model. Move only if revenue gain > handling + van cost."""
        c = self.cfg
        s = dict(stock)
        cap = {h: STATIONS[h]["capacity"] for h in s}
        moves = []
        for _ in range(max_moves or c.van_capacity):
            best, best_net = None, 0.0
            for i in s:
                if s[i] <= 0:
                    continue
                loss = p_stockout(mu[i], s[i] - 1)
                for j in s:
                    if i == j or s[j] >= cap[j]:
                        continue
                    gain = p_stockout(mu[j], s[j])
                    net = c.revenue_per_ride_jod * (gain - loss) - self._move_cost(i, j)
                    if net > best_net:
                        best, best_net = (i, j), net
            if best is None:
                break
            s[best[0]] -= 1
            s[best[1]] += 1
            moves.append(best)
        return moves

    def rebalance(self, forecast: pd.DataFrame, step: int = 1, max_moves: int | None = None) -> dict:
        fc = forecast[forecast.step == step].set_index("station")
        stock = {h: int(fc.loc[h, "scooters_available"]) for h in STATION_NAMES}
        mu = {h: float(fc.loc[h, "pred"]) for h in STATION_NAMES}
        moves = self.plan_moves(stock, mu, max_moves)
        after = dict(stock)
        agg: dict[tuple, int] = {}
        for i, j in moves:
            after[i] -= 1
            after[j] += 1
            agg[(i, j)] = agg.get((i, j), 0) + 1
        hubs = []
        for h in STATION_NAMES:
            hubs.append(dict(hub=h, stock_before=stock[h], stock_after=after[h], capacity=STATIONS[h]["capacity"],
                             pred_demand=mu[h], p10=float(fc.loc[h, "p10"]), p90=float(fc.loc[h, "p90"]),
                             p_stockout_before=p_stockout(mu[h], stock[h]), p_stockout_after=p_stockout(mu[h], after[h]),
                             lost_before=exp_lost(mu[h], stock[h]), lost_after=exp_lost(mu[h], after[h])))
        lb, la = sum(x["lost_before"] for x in hubs), sum(x["lost_after"] for x in hubs)
        cost = sum(self._move_cost(i, j) * n for (i, j), n in agg.items())
        plan = [dict(from_hub=i, to_hub=j, scooters=n, p_stockout_to=p_stockout(mu[j], stock[j]))
                for (i, j), n in sorted(agg.items(), key=lambda kv: -kv[1])]
        return _clean(dict(timestamp=str(fc.timestamp.iloc[0]), plan=plan, hubs=hubs,
                           lost_rides_before=lb, lost_rides_after=la, rides_recovered=lb - la,
                           revenue_gain_jod=(lb - la) * self.cfg.revenue_per_ride_jod, move_cost_jod=cost,
                           net_jod=(lb - la) * self.cfg.revenue_per_ride_jod - cost))

    # ---------------------------------------------------------- backtest ---
    def backtest(self, model, raw: pd.DataFrame) -> dict:
        """Replay the HOLD-OUT hours. For every hour: stock = real stock, demand = real demand.
        Policies (one-hour counterfactual; stock dynamics are NOT re-simulated -> say this honestly):
          none      : do nothing
          reactive  : equalise fill-ratio between hubs (no forecast)
          spotiq    : LINK greedy plan using the SPOTIQ forecast made at t-1
          oracle    : knows the true demand (upper bound)"""
        tf = model.test_frame.merge(raw[["timestamp", "station", "scooters_available"]], on=["timestamp", "station"])
        cap = {h: STATIONS[h]["capacity"] for h in STATION_NAMES}
        tot = {k: dict(lost=0.0, moves=0, cost=0.0) for k in ("none", "reactive", "spotiq", "oracle")}
        demand_total = 0.0
        for _, g in tf.groupby("timestamp"):
            if len(g) < len(STATION_NAMES):
                continue
            g = g.set_index("station")
            s0 = {h: int(g.loc[h, "scooters_available"]) for h in STATION_NAMES}
            d = {h: float(g.loc[h, "demand"]) for h in STATION_NAMES}
            mu = {h: float(g.loc[h, "pred"]) for h in STATION_NAMES}
            demand_total += sum(d.values())

            def lost(s):
                return sum(max(d[h] - s[h], 0) for h in s)

            def apply(moves):
                s = dict(s0)
                for i, j in moves:
                    s[i] -= 1
                    s[j] += 1
                return s, sum(self._move_cost(i, j) for i, j in moves)

            plans = {"none": [], "spotiq": self.plan_moves(s0, mu)}
            # reactive
            s, mv = dict(s0), []
            for _ in range(self.cfg.van_capacity):
                hi = max(s, key=lambda h: s[h] / cap[h])
                lo = min(s, key=lambda h: s[h] / cap[h])
                if s[hi] / cap[hi] - s[lo] / cap[lo] < 0.25 or s[hi] <= 0 or s[lo] >= cap[lo]:
                    break
                s[hi] -= 1
                s[lo] += 1
                mv.append((hi, lo))
            plans["reactive"] = mv
            # oracle
            s, mv = dict(s0), []
            for _ in range(self.cfg.van_capacity):
                need = [h for h in s if d[h] > s[h] and s[h] < cap[h]]
                give = [h for h in s if s[h] > d[h] and s[h] > 0]
                if not need or not give:
                    break
                j = max(need, key=lambda h: d[h] - s[h])
                i = max(give, key=lambda h: s[h] - d[h])
                if self.cfg.revenue_per_ride_jod <= self._move_cost(i, j):
                    break
                s[i] -= 1
                s[j] += 1
                mv.append((i, j))
            plans["oracle"] = mv
            for name, mv in plans.items():
                s, cst = apply(mv)
                tot[name]["lost"] += lost(s)
                tot[name]["moves"] += len(mv)
                tot[name]["cost"] += cst
        base = tot["none"]["lost"]
        res = {}
        for k, v in tot.items():
            rec = base - v["lost"]
            res[k] = dict(lost_rides=v["lost"], lost_pct_of_demand=100 * v["lost"] / max(demand_total, 1e-9),
                          rides_recovered=rec, recovered_pct=100 * rec / base if base else 0.0,
                          scooters_moved=v["moves"], move_cost_jod=v["cost"],
                          net_jod=rec * self.cfg.revenue_per_ride_jod - v["cost"])
        return _clean(dict(hours=int(tf["timestamp"].nunique()), total_demand=demand_total, policies=res))


def _clean(o):
    if isinstance(o, dict):
        return {str(k): _clean(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [_clean(v) for v in o]
    if isinstance(o, (np.floating,)):
        return float(o)
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.bool_,)):
        return bool(o)
    if isinstance(o, float) and (math.isnan(o) or math.isinf(o)):
        return None
    return o
