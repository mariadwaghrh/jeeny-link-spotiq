"""
ui_bridge.py - lets the website (main.py + web/) run on top of the ORIGINAL spotiq.py and link.py
without changing a single line in them. Everything the website needs on top of them lives here:

* Arabic names for hubs, origins and models
* load_or_train()   : uses artifacts/ from train.py, or trains once if missing
* forecast()        : the same recursive forecast as SpotIQ.forecast, plus "what if it rains / event" switches
* JeenyLink         : the same Link, but both options use a Jeeny ride (fare + drop-off) instead of the
                      rider's own car + parking, and trip_plan() returns what the phone screen shows.
                      Set JEENY_RIDE = False to keep the original private-car numbers.
"""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.stats import poisson

import spotiq as sp
from link import Link, LinkConfig, ORIGINS, p_stockout, _clean  # noqa: F401  (re-exported for main.py)

JEENY_RIDE = True

STATION_AR = {"Abdali": "العبدلي", "First Circle": "الدوار الأول", "Lweibdeh": "اللويبدة", "Ras Al-Ain": "رأس العين"}
ORIGIN_AR = {"Khalda": "خلدا", "Dabouq": "دابوق", "Tla' Al-Ali": "تلاع العلي", "Sweileh": "صويلح",
             "Jubeiha": "الجبيهة", "Abdoun": "عبدون", "Marj Al-Hamam": "مرج الحمام"}
MODEL_AR = {
    "Naive: same hour last week": "بسيط: نفس الساعة الأسبوع الماضي",
    "Naive: same hour yesterday": "بسيط: نفس الساعة أمس",
    "Ridge": "انحدار خطي (Ridge)",
    "Random Forest": "Random Forest",
    "XGBoost": "XGBoost",
    "XGBoost (Poisson)": "XGBoost (Poisson)",
}


# ------------------------------------------------------------------ model
def load_or_train(art_dir: str | Path = "artifacts"):
    art = Path(art_dir)
    model_path, data_path = art / "spotiq_model.joblib", art / "data.csv"
    if model_path.exists() and data_path.exists():
        try:
            model = sp.SpotIQ.load(model_path)
            raw = sp.prepare_raw(pd.read_csv(data_path, parse_dates=["timestamp"]))
            model.predict(sp.add_features(raw).dropna(subset=sp.FEATURES).head(4))  # smoke test
            return model, raw
        except Exception:
            pass  # different library versions -> train below
    raw = sp.generate_data()
    model = sp.SpotIQ().fit(raw)
    try:
        model.save(model_path)
        raw.drop(columns=["station_id", "capacity", "dist_to_center_km"]).to_csv(data_path, index=False)
    except OSError:
        pass
    return model, raw


def forecast(model, history: pd.DataFrame, steps: int = 3, rain: int | None = None, event: int | None = None):
    """Same as SpotIQ.forecast, with optional rain / event switches for the what-if buttons."""
    hist = sp.prepare_raw(history)
    hist = hist.groupby("station", group_keys=False).tail(24 * 9).copy()
    out = []
    for k in range(1, steps + 1):
        new = []
        for s, g in hist.groupby("station"):
            last = g.iloc[-1]
            ts = last["timestamp"] + pd.Timedelta(hours=1)
            seas = g.loc[g["timestamp"] == ts - pd.Timedelta(hours=168), "congestion"]
            cong = float(seas.iloc[0]) if len(seas) else float(last["congestion"])
            pick = min(last["demand"], last["scooters_available"])
            avail = int(np.clip(last["scooters_available"] - pick + round(sp.RETURN_RATE * pick), 0, last["capacity"]))
            if ts.hour in sp.RESTOCK:
                avail = max(avail, int(sp.RESTOCK[ts.hour] * last["capacity"]))
            new.append(dict(timestamp=ts, station=s, congestion=cong,
                            rain=int(last["rain"]) if rain is None else int(rain),
                            event=0 if event is None else int(event),
                            scooters_available=avail, demand=np.nan))
        new = sp.prepare_raw(pd.DataFrame(new))
        ts_new = new["timestamp"].iloc[0]
        feats = sp.add_features(pd.concat([hist, new], ignore_index=True))
        f_new = feats[feats["timestamp"] == ts_new].sort_values("station")
        pred = model.predict(f_new)
        pred["station"] = f_new["station"].values
        new = new.set_index("station")
        for s, r in pred.set_index("station").iterrows():
            out.append(dict(step=k, timestamp=ts_new, station=s, pred=float(r["pred"]), p10=float(r["p10"]),
                            p90=float(r["p90"]), congestion=float(new.loc[s, "congestion"]),
                            scooters_available=int(new.loc[s, "scooters_available"])))
        new = new.reset_index()
        new["demand"] = new["station"].map(pred.set_index("station")["pred"])
        hist = pd.concat([hist, new[hist.columns]], ignore_index=True)
    return pd.DataFrame(out)


# ------------------------------------------------------------------ LINK with a Jeeny ride
@dataclass
class JeenyConfig(LinkConfig):
    jeeny_base_jod: float = 0.35          # illustrative fare
    jeeny_jod_per_km: float = 0.20
    jeeny_jod_per_min: float = 0.03
    core_dropoff_base_min: float = 2.0    # stopping in the jammed core + walking
    core_dropoff_cong_min: float = 6.0
    hub_dropoff_min: float = 1.0
    scooter_unlock_jod: float = 0.20
    scooter_jod_per_min: float = 0.06


class JeenyLink(Link):
    def __init__(self):
        super().__init__(JeenyConfig() if JEENY_RIDE else LinkConfig())

    def fare(self, km, minutes):
        c = self.cfg
        return c.jeeny_base_jod + c.jeeny_jod_per_km * km + c.jeeny_jod_per_min * minutes

    def _car(self, o, core_cong):
        if not JEENY_RIDE:
            r = super()._car(o, core_cong)
            r["dropoff_min"] = r["parking_min"]
            return r
        c = self.cfg
        d = sp.haversine_km(o, sp.DOWNTOWN) * c.circuity
        drive = d / self.speed(core_cong) * 60
        drop = c.core_dropoff_base_min + c.core_dropoff_cong_min * core_cong ** 2
        total = drive + drop
        cost = self.fare(d, drive)
        return dict(mode="car", km=d, drive_min=drive, dropoff_min=drop, total_min=total, cost_jod=cost,
                    gen_cost=cost + total / 60 * c.value_of_time_jod_hr)

    def _hub(self, o, hub, fc, cong_shift=0.0, demand_col="pred"):
        r = super()._hub(o, hub, fc, cong_shift, demand_col)
        c = self.cfg
        row = fc[(fc.step == 1) & (fc.station == hub)].iloc[0]
        r["p10_demand"] = float(row.p10)
        if not JEENY_RIDE:
            r.update(handling_min=c.hub_parking_min + c.scooter_pickup_min + c.scooter_dropoff_min,
                     jeeny_jod=r["cost_jod"] - c.scooter_unlock_jod - r["ride_min"] * c.scooter_jod_per_min,
                     scooter_jod=c.scooter_unlock_jod + r["ride_min"] * c.scooter_jod_per_min)
            return r
        handling = c.hub_dropoff_min + c.scooter_pickup_min + c.scooter_dropoff_min
        total = r["drive_min"] + handling + r["wait_min"] + r["ride_min"]
        jeeny = self.fare(r["km_drive"], r["drive_min"])
        scooter = c.scooter_unlock_jod + r["ride_min"] * c.scooter_jod_per_min
        r.update(handling_min=handling, total_min=total, jeeny_jod=jeeny, scooter_jod=scooter, cost_jod=jeeny + scooter,
                 gen_cost=jeeny + scooter + (total + c.transfer_penalty_min) / 60 * c.value_of_time_jod_hr)
        return r

    def trip_plan(self, origin, fc, cong_shift=0.0, rain=False):
        o = self._origin(origin)
        car, hubs = self._evaluate(o, fc, cong_shift)
        with_stock = [h for h in hubs if h["stock"] > 0]
        chosen = with_stock[0] if with_stock else hubs[0]
        full = fc.copy()
        full["scooters_available"] = full["station"].map({h: sp.STATIONS[h]["capacity"] for h in sp.STATION_NAMES})
        ideal_name = self._evaluate(o, full, cong_shift)[1][0]["hub"]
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
        car_s, hubs_s = self._evaluate(o, fc, cong_shift + 0.10, demand_col="p90")
        choice_s = "hub" if hubs_s[0]["gen_cost"] < car_s["gen_cost"] and not rain else "car"
        robust = choice_s == choice
        conf = "high" if robust and chosen["p_scooter"] >= 0.8 else "medium" if robust or chosen["p_scooter"] >= 0.8 else "low"
        return dict(car=car, hubs=hubs, chosen=chosen, ideal=ideal, rerouted=bool(rerouted),
                    reroute_reason=("empty" if ideal["stock"] == 0 else "low") if rerouted else None,
                    recommendation=choice, notes=notes, stress_holds=bool(robust), confidence=conf)

    def rebalance(self, forecast, step=1, max_moves=None):
        r = super().rebalance(forecast, step, max_moves)
        risk = {h["hub"]: h["p_stockout_before"] for h in r["hubs"]}
        for m in r["plan"]:
            m["p_stockout_to"] = risk[m["to_hub"]]
        return r
