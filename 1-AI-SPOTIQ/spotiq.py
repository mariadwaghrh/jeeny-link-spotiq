"""
SPOTIQ - Demand forecasting engine for shared e-scooters at Amman transfer hubs.

What it does
------------
* generate_data()  : realistic SYNTHETIC hourly data (clearly synthetic - say so to the judges).
* add_features()   : calendar + lag features, built WITHOUT leakage (forecast horizon = 1 hour).
* SpotIQ.fit()     : compares 6 models with time-series CV + a held-out last 20% of days.
* SpotIQ.predict() : mean forecast + 80% prediction interval (p10 / p90).
* SpotIQ.explain() : why the model predicted what it predicted (XGBoost contributions).
* SpotIQ.forecast(): recursive multi-step forecast (next N hours) from a live history.
* cluster_hubs()   : K-Means groups every (hub, hour) into light / medium / heavy traffic.
* load_or_train()  : loads the saved model, or trains a fresh one if it is missing or incompatible.

Forecast task (state it exactly like this in the pitch):
    "At the end of hour t-1, predict the number of scooter requests at each hub in hour t."
"""
from __future__ import annotations

import math
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import xgboost as xgb
from sklearn.cluster import KMeans
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBRegressor

# --------------------------------------------------------------------------- #
# Static knowledge about the 4 hubs (coordinates are APPROXIMATE - verify)
# --------------------------------------------------------------------------- #
STATIONS = {
    "Abdali":       dict(lat=31.9585, lon=35.9100, base=9.0, capacity=30, cong_offset=0.05),
    "First Circle": dict(lat=31.9525, lon=35.9230, base=6.5, capacity=24, cong_offset=0.08),
    "Lweibdeh":     dict(lat=31.9610, lon=35.9230, base=5.0, capacity=20, cong_offset=0.03),
    "Ras Al-Ain":   dict(lat=31.9475, lon=35.9340, base=4.0, capacity=18, cong_offset=0.10),
}
STATION_NAMES = list(STATIONS)
STATION_AR = {"Abdali": "العبدلي", "First Circle": "الدوار الأول", "Lweibdeh": "اللويبدة", "Ras Al-Ain": "رأس العين"}
DOWNTOWN = (31.9517, 35.9387)  # Al-Balad (approx.)

RETURN_RATE = 0.6                       # share of picked-up scooters that come back as returns next hour
RESTOCK = {5: 0.75, 12: 0.60, 17: 0.60}  # operator restocks (fraction of capacity)
REQUIRED_COLUMNS = ["timestamp", "station", "congestion", "scooters_available", "demand"]
LEVEL_AR = ["زحمة خفيفة", "زحمة متوسطة", "زحمة عالية"]


def haversine_km(a, b) -> float:
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    d = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(d))


# --------------------------------------------------------------------------- #
# 1) Synthetic data
# --------------------------------------------------------------------------- #
def _g(h, mu, s, a):
    return a * np.exp(-0.5 * ((h - mu) / s) ** 2)


def _demand_profile(h, weekend):
    if weekend:  # Jordan weekend = Friday + Saturday
        return 0.10 + _g(h, 13, 2.5, 0.55) + _g(h, 19.5, 2.5, 0.80)
    return 0.08 + _g(h, 8, 1.2, 1.0) + _g(h, 13.5, 1.3, 0.40) + _g(h, 17.5, 1.6, 0.90)


def _congestion_profile(h, weekend):
    if weekend:
        return 0.25 + _g(h, 13, 2.5, 0.20) + _g(h, 19, 2.0, 0.30)
    return 0.25 + _g(h, 8, 1.3, 0.45) + _g(h, 14, 1.5, 0.15) + _g(h, 17.5, 1.6, 0.45)


def _ar1(n, rho, sigma, rng):
    x = np.zeros(n)
    for t in range(1, n):
        x[t] = rho * x[t - 1] + rng.normal(0, sigma)
    return x


def generate_data(days: int = 60, start: str = "2026-09-01", seed: int = 42) -> pd.DataFrame:
    """Hourly synthetic data: days x 24 x 4 hubs (default 5,760 rows).

    Built-in structure (so the ML has something real to learn, and so you can explain it):
    - morning/evening peaks on weekdays, smoother leisure pattern on Fri/Sat
    - congestion raises demand for micro-mobility
    - rain lowers demand and raises congestion; random evening events boost demand
    - AR(1) noise -> demand is autocorrelated -> lag features carry real information
    - scooter inventory is simulated (pickups, returns, operator restocks)
    """
    rng = np.random.default_rng(seed)
    idx = pd.date_range(start, periods=days * 24, freq="h")
    n = len(idx)
    rain = np.repeat(rng.random(days) < 0.15, 24) & (rng.random(n) < 0.7)
    rows = []
    for s, meta in STATIONS.items():
        cap = meta["capacity"]
        ev_days = set(rng.choice(days, 6, replace=False).tolist())
        dem_noise = _ar1(n, 0.6, 0.18, rng)
        cong_noise = _ar1(n, 0.8, 0.04, rng)
        avail = int(round(cap * 0.7))
        prev_pick = 0
        for t, ts in enumerate(idx):
            h, dow = ts.hour, ts.dayofweek
            wk = dow in (4, 5)
            day_i = t // 24
            event = int(day_i in ev_days and 18 <= h <= 21)
            if h in RESTOCK:
                avail = max(avail, int(RESTOCK[h] * cap))
            cong = float(np.clip(_congestion_profile(h, wk) + meta["cong_offset"]
                                 + 0.08 * rain[t] + cong_noise[t], 0.05, 0.98))
            lam = (meta["base"] * _demand_profile(h, wk) * (1 + 0.6 * cong)
                   * (0.75 if rain[t] else 1.0) * (1.7 if event else 1.0) * math.exp(dem_noise[t]))
            demand = int(rng.poisson(lam))
            rows.append(dict(timestamp=ts, station=s, congestion=round(cong, 4), rain=int(rain[t]),
                             event=event, scooters_available=avail, demand=demand))
            pick = min(demand, avail)
            returns = int(rng.poisson(RETURN_RATE * prev_pick))
            avail = int(np.clip(avail - pick + returns, 0, cap))
            prev_pick = pick
    df = pd.DataFrame(rows)
    return prepare_raw(df)


def prepare_raw(df: pd.DataFrame) -> pd.DataFrame:
    """Validate + attach static hub columns. Works for generated data AND your own CSV."""
    df = df.copy()
    missing = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing:
        raise ValueError(f"Missing columns: {missing}. Required: {REQUIRED_COLUMNS}")
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    unknown = set(df["station"]) - set(STATIONS)
    if unknown:
        raise ValueError(f"Unknown stations {unknown}; expected {STATION_NAMES}")
    for c in ("rain", "event"):
        if c not in df.columns:
            df[c] = 0
    df["station_id"] = df["station"].map({s: i for i, s in enumerate(STATION_NAMES)})
    df["capacity"] = df["station"].map({s: m["capacity"] for s, m in STATIONS.items()})
    df["dist_to_center_km"] = df["station"].map(
        {s: haversine_km((m["lat"], m["lon"]), DOWNTOWN) for s, m in STATIONS.items()})
    return df.sort_values(["station", "timestamp"]).reset_index(drop=True)


# --------------------------------------------------------------------------- #
# 2) Features (leak-free: every lag is >= 1 hour)
# --------------------------------------------------------------------------- #
ST_DUMMIES = [f"st_{i}" for i in range(len(STATION_NAMES))]
FEATURES = [
    "hour_sin", "hour_cos", "dow_sin", "dow_cos", "is_weekend", "is_peak", "rain", "event",
    "station_id", "dist_to_center_km", "capacity", "scooters_available", "avail_ratio",
    "cong_lag_1",
    "demand_lag_1", "demand_lag_2", "demand_lag_3", "demand_lag_24", "demand_lag_168",
    "roll_mean_3", "roll_mean_24", "roll_std_24",
]
LINEAR_FEATURES = [f for f in FEATURES if f != "station_id"] + ST_DUMMIES


def add_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.sort_values(["station", "timestamp"]).reset_index(drop=True)
    ts = df["timestamp"]
    df["hour"], df["dow"] = ts.dt.hour, ts.dt.dayofweek
    df["is_weekend"] = df["dow"].isin([4, 5]).astype(int)
    df["is_peak"] = (df["hour"].isin([7, 8, 9, 16, 17, 18, 19]) & (df["is_weekend"] == 0)).astype(int)
    df["hour_sin"] = np.sin(2 * np.pi * df["hour"] / 24)
    df["hour_cos"] = np.cos(2 * np.pi * df["hour"] / 24)
    df["dow_sin"] = np.sin(2 * np.pi * df["dow"] / 7)
    df["dow_cos"] = np.cos(2 * np.pi * df["dow"] / 7)
    for i in range(len(STATION_NAMES)):
        df[f"st_{i}"] = (df["station_id"] == i).astype(int)

    g = df.groupby("station", sort=False)
    for L in (1, 2, 3, 24, 168):
        df[f"demand_lag_{L}"] = g["demand"].shift(L)
    lag1 = g["demand"].shift(1)
    by_station = lag1.groupby(df["station"], sort=False)
    df["roll_mean_3"] = by_station.transform(lambda s: s.rolling(3, min_periods=3).mean())
    df["roll_mean_24"] = by_station.transform(lambda s: s.rolling(24, min_periods=12).mean())
    df["roll_std_24"] = by_station.transform(lambda s: s.rolling(24, min_periods=12).std())
    df["cong_lag_1"] = g["congestion"].shift(1)
    df["avail_ratio"] = df["scooters_available"] / df["capacity"]
    return df


# --------------------------------------------------------------------------- #
# 3) Models
# --------------------------------------------------------------------------- #
class NaiveLag:
    """Baseline: predict demand = demand at a lag (yesterday / last week)."""

    def __init__(self, col):
        self.col = col

    def fit(self, X, y):
        return self

    def predict(self, X):
        return X[self.col].to_numpy(dtype=float)


_XGB = dict(n_estimators=500, learning_rate=0.04, max_depth=4, min_child_weight=3, subsample=0.8,
            colsample_bytree=0.8, reg_lambda=2.0, random_state=42, n_jobs=2)


def model_zoo(seed: int = 42) -> dict:
    return {
        "Naive: same hour last week": (NaiveLag("demand_lag_168"), ["demand_lag_168"]),
        "Naive: same hour yesterday": (NaiveLag("demand_lag_24"), ["demand_lag_24"]),
        "Ridge": (make_pipeline(StandardScaler(), Ridge(alpha=3.0)), LINEAR_FEATURES),
        "Random Forest": (RandomForestRegressor(n_estimators=300, min_samples_leaf=3, max_features=0.6,
                                                n_jobs=2, random_state=seed), FEATURES),
        "XGBoost": (XGBRegressor(**_XGB), FEATURES),
        "XGBoost (Poisson)": (XGBRegressor(objective="count:poisson", **_XGB), FEATURES),
    }


MODEL_AR = {
    "Naive: same hour last week": "بسيط: نفس الساعة الأسبوع الماضي",
    "Naive: same hour yesterday": "بسيط: نفس الساعة أمس",
    "Ridge": "انحدار خطي (Ridge)",
    "Random Forest": "Random Forest",
    "XGBoost": "XGBoost",
    "XGBoost (Poisson)": "XGBoost (Poisson)",
}


def _score(y, p, peak) -> dict:
    y = np.asarray(y, float)
    p = np.clip(np.asarray(p, float), 0, None)
    e = y - p
    peak = np.asarray(peak).astype(bool)
    return dict(MAE=float(np.abs(e).mean()), RMSE=float(np.sqrt((e ** 2).mean())),
                WAPE_pct=float(100 * np.abs(e).sum() / max(y.sum(), 1e-9)),
                peak_MAE=float(np.abs(e[peak]).mean()) if peak.any() else float("nan"))


GROUPS = {
    **{f: "time_of_day" for f in ("hour_sin", "hour_cos")},
    **{f: "day_of_week" for f in ("dow_sin", "dow_cos")},
    "is_weekend": "weekend", "is_peak": "peak_hour", "rain": "rain", "event": "event",
    **{f: "hub" for f in ("station_id", "dist_to_center_km", "capacity")},
    "scooters_available": "scooter_stock", "avail_ratio": "scooter_stock",
    "cong_lag_1": "congestion",
    "demand_lag_1": "recent_demand", "demand_lag_2": "recent_demand", "demand_lag_3": "recent_demand",
    "roll_mean_3": "recent_demand", "roll_mean_24": "daily_level", "roll_std_24": "daily_level",
    "demand_lag_24": "same_hour_yesterday", "demand_lag_168": "same_hour_last_week",
}
LABELS = {
    "time_of_day": ("Time of day", "الوقت خلال اليوم"),
    "day_of_week": ("Day of week", "يوم الأسبوع"),
    "weekend": ("Weekend (Fri/Sat)", "عطلة نهاية الأسبوع"),
    "peak_hour": ("Rush hour", "ساعة الذروة"),
    "rain": ("Rain", "المطر"),
    "event": ("Event nearby", "فعالية قريبة"),
    "hub": ("Hub characteristics", "خصائص المحطة"),
    "scooter_stock": ("Scooters in stock", "عدد السكوترات المتوفرة"),
    "congestion": ("Traffic congestion", "الازدحام المروري"),
    "recent_demand": ("Demand in last 3 hours", "الطلب في آخر 3 ساعات"),
    "daily_level": ("Today's demand level", "مستوى الطلب اليوم"),
    "same_hour_yesterday": ("Same hour yesterday", "نفس الساعة أمس"),
    "same_hour_last_week": ("Same hour last week", "نفس الساعة الأسبوع الماضي"),
}


class SpotIQ:
    def __init__(self, seed: int = 42):
        self.seed = seed
        self.models: dict = {}
        self.q_lo = self.q_hi = None
        self.best_name = None
        self.xgb_name = None
        self.report: dict = {}
        self.test_frame: pd.DataFrame | None = None

    # ---------------------------------------------------------------- fit --
    def fit(self, raw: pd.DataFrame, test_fraction: float = 0.2) -> "SpotIQ":
        raw = prepare_raw(raw)
        start = raw["timestamp"].min().normalize()
        df = add_features(raw).dropna(subset=FEATURES).copy()   # drops first 7 days (lag_168)
        df["day"] = (df["timestamp"].dt.normalize() - start).dt.days
        n_days = int(df["day"].max()) + 1
        split = int(round(n_days * (1 - test_fraction)))
        train, test = df[df["day"] < split], df[df["day"] >= split]

        # (a) rolling-origin CV inside the training period -> used to PICK the model
        windows = [(split - 12, split - 8), (split - 8, split - 4), (split - 4, split)]
        cv = {name: [] for name in model_zoo()}
        for a, b in windows:
            tr = train[train["day"] < a]
            va = train[(train["day"] >= a) & (train["day"] < b)]
            for name, (m, feats) in model_zoo(self.seed).items():
                m.fit(tr[feats], tr["demand"])
                cv[name].append(_score(va["demand"], m.predict(va[feats]), va["is_peak"])["MAE"])
        cv_mean = {k: float(np.mean(v)) for k, v in cv.items()}
        ml_names = [k for k in cv_mean if not k.startswith("Naive")]
        self.best_name = min(ml_names, key=cv_mean.get)
        self.xgb_name = min([k for k in ml_names if k.startswith("XGBoost")], key=cv_mean.get)

        # (b) untouched hold-out (last days) -> used ONLY to report
        holdout, fitted = {}, {}
        for name, (m, feats) in model_zoo(self.seed).items():
            m.fit(train[feats], train["demand"])
            fitted[name] = (m, feats)
            holdout[name] = _score(test["demand"], m.predict(test[feats]), test["is_peak"])
        self.models = fitted

        # (c) prediction intervals (quantile regression) + empirical coverage on hold-out
        self.q_lo = XGBRegressor(objective="reg:quantileerror", quantile_alpha=0.10, **_XGB)
        self.q_hi = XGBRegressor(objective="reg:quantileerror", quantile_alpha=0.90, **_XGB)
        self.q_lo.fit(train[FEATURES], train["demand"])
        self.q_hi.fit(train[FEATURES], train["demand"])
        pred = self.predict(test)
        out = test[["timestamp", "station", "demand", "is_peak"]].reset_index(drop=True).join(pred.reset_index(drop=True))
        self.test_frame = out
        coverage = float(((out["demand"] >= out["p10"]) & (out["demand"] <= out["p90"])).mean())
        per_station = {s: float(np.abs(g["demand"] - g["pred"]).mean()) for s, g in out.groupby("station")}

        best_naive = min([k for k in holdout if k.startswith("Naive")], key=lambda k: holdout[k]["MAE"])
        base_mae = holdout[best_naive]["MAE"]
        best_mae = holdout[self.best_name]["MAE"]
        self.report = dict(
            n_rows=int(len(df)), train_days=int(split - 7), test_days=int(n_days - split),
            cv_mae=cv_mean, holdout=holdout, best_model=self.best_name, best_baseline=best_naive,
            improvement_vs_best_baseline_pct=float(100 * (base_mae - best_mae) / base_mae),
            interval_80_coverage=coverage, per_station_mae=per_station, split_day=int(split),
        )
        return self

    def slim(self) -> "SpotIQ":
        """Keep only the models the app uses (best + XGBoost for explanations). Scores stay in self.report."""
        keep = {self.best_name, self.xgb_name}
        self.models = {k: v for k, v in self.models.items() if k in keep}
        return self

    def refit_all(self, raw: pd.DataFrame) -> "SpotIQ":
        """Refit on ALL data for deployment (call after you have reported the hold-out scores)."""
        df = add_features(prepare_raw(raw)).dropna(subset=FEATURES)
        for name, (m, feats) in model_zoo(self.seed).items():
            if name in self.models:
                m.fit(df[feats], df["demand"])
                self.models[name] = (m, feats)
        self.q_lo.fit(df[FEATURES], df["demand"])
        self.q_hi.fit(df[FEATURES], df["demand"])
        return self

    # ------------------------------------------------------------ predict --
    def predict(self, feats_df: pd.DataFrame) -> pd.DataFrame:
        m, f = self.models[self.best_name]
        mean = np.clip(m.predict(feats_df[f]), 0, None)
        lo = np.clip(self.q_lo.predict(feats_df[FEATURES]), 0, None)
        hi = np.clip(self.q_hi.predict(feats_df[FEATURES]), 0, None)
        return pd.DataFrame({"pred": mean, "p10": np.minimum(lo, mean), "p90": np.maximum(hi, mean)},
                            index=feats_df.index)

    def explain(self, feats_row: pd.DataFrame, top: int = 4, lang: str = "en") -> list[dict]:
        """Why this forecast? Contributions are summed into human-readable groups.
        Poisson model -> contributions live in log space, so we show them as multipliers (x1.4 = +40%)."""
        m, f = self.models[self.xgb_name]
        contrib = m.get_booster().predict(xgb.DMatrix(feats_row[f].iloc[[0]]), pred_contribs=True)[0]
        is_log = "Poisson" in self.xgb_name
        agg: dict[str, float] = {}
        for feat, c in zip(f, contrib[:-1]):
            agg[GROUPS.get(feat, feat)] = agg.get(GROUPS.get(feat, feat), 0.0) + float(c)
        items = sorted(agg.items(), key=lambda kv: -abs(kv[1]))[:top]
        k = 1 if lang == "ar" else 0
        return [dict(factor=g, label=LABELS.get(g, (g, g))[k],
                     effect=float(math.exp(c)) if is_log else float(c), is_multiplier=is_log)
                for g, c in items]

    # ----------------------------------------------------------- forecast --
    def forecast(self, history: pd.DataFrame, steps: int = 3, rain: int | None = None,
                 event: int | None = None) -> pd.DataFrame:
        """Recursive forecast of the next `steps` hours for every hub.
        Assumptions for future inputs: congestion = same hour last week, rain persists (unless `rain`
        is given), event = 0 (unless `event` is given), stock evolves with RETURN_RATE and restocks."""
        hist = prepare_raw(history)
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
                avail = int(np.clip(last["scooters_available"] - pick + round(RETURN_RATE * pick), 0, last["capacity"]))
                if ts.hour in RESTOCK:
                    avail = max(avail, int(RESTOCK[ts.hour] * last["capacity"]))
                new.append(dict(timestamp=ts, station=s, congestion=cong,
                                rain=int(last["rain"]) if rain is None else int(rain),
                                event=0 if event is None else int(event),
                                scooters_available=avail, demand=np.nan))
            new = prepare_raw(pd.DataFrame(new))
            ts_new = new["timestamp"].iloc[0]
            feats = add_features(pd.concat([hist, new], ignore_index=True))
            f_new = feats[feats["timestamp"] == ts_new].sort_values("station")
            pred = self.predict(f_new)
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

    def feature_importance(self) -> pd.Series:
        m, f = self.models[self.xgb_name]
        return pd.Series(m.feature_importances_, index=f).sort_values(ascending=False)

    def grouped_importance(self, lang: str = "ar") -> pd.Series:
        """Feature importance summed into the same human-readable groups used by explain()."""
        k = 1 if lang == "ar" else 0
        imp = self.feature_importance()
        grouped = imp.groupby(lambda f: LABELS.get(GROUPS.get(f, f), (f, f))[k]).sum()
        return (grouped / grouped.sum()).sort_values(ascending=False)

    # --------------------------------------------------------------- io ----
    def save(self, path: str | Path):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(self, path)

    @staticmethod
    def load(path: str | Path) -> "SpotIQ":
        return joblib.load(path)


# --------------------------------------------------------------------------- #
# 4) K-Means: which (hub, hour) behave alike
# --------------------------------------------------------------------------- #
def cluster_hubs(raw: pd.DataFrame, k: int = 3, seed: int = 42) -> pd.DataFrame:
    """One point per (hub, hour, weekday/weekend): its average traffic and scooter demand."""
    df = raw.copy()
    df["hour"] = df["timestamp"].dt.hour
    df["is_weekend"] = df["timestamp"].dt.dayofweek.isin([4, 5]).astype(int)
    prof = (df.groupby(["station", "hour", "is_weekend"])
              .agg(mean_congestion=("congestion", "mean"), mean_demand=("demand", "mean"))
              .reset_index())
    X = StandardScaler().fit_transform(prof[["mean_congestion", "mean_demand"]])
    km = KMeans(n_clusters=k, n_init=10, random_state=seed).fit(X)
    prof["cluster"] = km.labels_
    order = prof.groupby("cluster")["mean_congestion"].mean().sort_values().index.tolist()  # light -> heavy
    prof["level"] = prof["cluster"].map({c: i for i, c in enumerate(order)})
    prof["label"] = prof["level"].map(dict(enumerate(LEVEL_AR)))
    prof["station_ar"] = prof["station"].map(STATION_AR)
    return prof


# --------------------------------------------------------------------------- #
# 5) Load a saved model, or train one
# --------------------------------------------------------------------------- #
def load_or_train(art_dir: str | Path = "artifacts") -> tuple[SpotIQ, pd.DataFrame]:
    """Use artifacts/ from train.py when they load cleanly; otherwise train on the built-in data (~1 min)."""
    art = Path(art_dir)
    model_path, data_path = art / "spotiq_model.joblib", art / "data.csv"
    if model_path.exists() and data_path.exists():
        try:
            model = SpotIQ.load(model_path)
            raw = prepare_raw(pd.read_csv(data_path, parse_dates=["timestamp"]))
            model.predict(add_features(raw).dropna(subset=FEATURES).head(4))  # smoke test across versions
            return model, raw
        except Exception:
            pass  # different library versions -> train a fresh model below
    raw = generate_data()
    model = SpotIQ().fit(raw).slim()
    try:
        model.save(model_path)
        raw.drop(columns=["station_id", "capacity", "dist_to_center_km"]).to_csv(data_path, index=False)
    except OSError:
        pass
    return model, raw
