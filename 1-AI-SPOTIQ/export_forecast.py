"""Export real SPOTIQ forecasts to spotiq_forecast.json for the web demo (no Python needed in the demo)."""
import json
from pathlib import Path

import pandas as pd

import spotiq as sp
import ui_bridge as br

model, raw = br.load_or_train("artifacts")
rep = json.loads(Path("artifacts/report.json").read_text())["spotiq"]

# demo day = last Wednesday in the data (held-out test day, never seen in training)
days = sorted(raw["timestamp"].dt.normalize().unique())
day = [d for d in days if pd.Timestamp(d).dayofweek == 2][-1]


def predict_day(rain: int):
    r = raw.copy()
    mask = r["timestamp"].dt.normalize() == day
    r.loc[mask, "rain"] = rain
    feats = sp.add_features(r)
    f = feats[feats["timestamp"].dt.normalize() == day].dropna(subset=sp.FEATURES).sort_values(["station", "timestamp"])
    p = model.predict(f)
    p["station"], p["hour"], p["actual"] = f["station"].values, f["timestamp"].dt.hour.values, f["demand"].values
    return p, f


out = {"source": "SPOTIQ XGBoost (Poisson) model, trained by the team on simulated Amman data",
       "demo_day": str(pd.Timestamp(day).date()),
       "metrics": {"model": "XGBoost (Poisson)",
                   "mae_model": round(rep["holdout"]["XGBoost (Poisson)"]["MAE"], 2),
                   "mae_baseline": round(rep["holdout"]["Naive: same hour last week"]["MAE"], 2),
                   "test_days": rep["test_days"]},
       "hubs": {}}
m = out["metrics"]
m["improvement_pct"] = round(100 * (1 - m["mae_model"] / m["mae_baseline"]), 1)

dry, f_dry = predict_day(0)
wet, _ = predict_day(1)
for s in sp.STATION_NAMES:
    d, w = dry[dry["station"] == s], wet[wet["station"] == s]
    hub = {"name_ar": sp.STATION_AR[s], "lat": sp.STATIONS[s]["lat"], "lon": sp.STATIONS[s]["lon"],
           "capacity": sp.STATIONS[s]["capacity"], "hours": []}
    for (_, a), (_, b) in zip(d.iterrows(), w.iterrows()):
        hub["hours"].append({"hour": int(a["hour"]),
                             "pred": round(float(a["pred"]), 1), "low": round(float(a["p10"]), 1),
                             "high": round(float(a["p90"]), 1), "actual": int(a["actual"]),
                             "rain_pred": round(float(b["pred"]), 1)})
    row8 = f_dry[(f_dry["station"] == s) & (f_dry["timestamp"].dt.hour == 8)]
    hub["why_8am"] = [{"factor": e["label"], "factor_ar": ar["label"], "multiplier": round(e["effect"], 2)}
                      for e, ar in zip(model.explain(row8, top=3), model.explain(row8, top=3, lang="ar"))]
    out["hubs"][s] = hub

# coverage of the 80% range on this day
c = ((dry["actual"] >= dry["p10"].round()) & (dry["actual"] <= dry["p90"].round())).mean()
m["coverage_80_on_demo_day_pct"] = round(100 * float(c), 1)

Path("spotiq_forecast.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print(json.dumps(out["metrics"]), out["demo_day"])
for s, h in out["hubs"].items():
    x = h["hours"][8]
    print(s, x, h["why_8am"])
