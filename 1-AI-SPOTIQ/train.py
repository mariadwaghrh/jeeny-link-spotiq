"""
Train SPOTIQ, run the LINK backtest, save everything the web app needs.

    python train.py                       # uses the built-in synthetic generator
    python train.py --csv my_data.csv     # use YOUR dataset
                                          # required columns: timestamp, station, congestion,
                                          #                   scooters_available, demand
                                          # (optional: rain, event). station must be one of the 4 hubs.
Outputs in ./artifacts : spotiq_model.joblib, data.csv, report.json, plots/*.png (slide-ready)
The app (main.py) uses these files; if they are missing it trains by itself on first start.
"""
import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

from link import Link
from spotiq import SpotIQ, generate_data, prepare_raw

HERE = Path(__file__).resolve().parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=None)
    ap.add_argument("--out", default=str(HERE / "artifacts"))
    ap.add_argument("--days", type=int, default=60)
    a = ap.parse_args()
    out = Path(a.out)
    (out / "plots").mkdir(parents=True, exist_ok=True)

    raw = prepare_raw(pd.read_csv(a.csv)) if a.csv else generate_data(days=a.days)
    print(f"data: {len(raw):,} rows, {raw.timestamp.min()} -> {raw.timestamp.max()}")

    model = SpotIQ().fit(raw)           # model is trained on the TRAIN days only; hold-out stays untouched
    r = model.report
    print("\n== SPOTIQ: hold-out results (last %d days, never seen in training) ==" % r["test_days"])
    print(f"{'model':32s}{'MAE':>8s}{'RMSE':>8s}{'WAPE%':>8s}{'peakMAE':>9s}")
    for k, v in r["holdout"].items():
        print(f"{k:32s}{v['MAE']:8.3f}{v['RMSE']:8.3f}{v['WAPE_pct']:8.1f}{v['peak_MAE']:9.3f}")
    print(f"selected by CV : {r['best_model']}")
    print(f"vs best naive  : -{r['improvement_vs_best_baseline_pct']:.1f}% MAE  ({r['best_baseline']})")
    print(f"80% interval coverage on hold-out: {r['interval_80_coverage']:.1%} (target 80%)")

    bt = Link().backtest(model, raw)
    print("\n== LINK rebalancing backtest (hold-out hours, one-hour counterfactual) ==")
    for k, v in bt["policies"].items():
        print(f"{k:9s} lost={v['lost_rides']:6.0f} ({v['lost_pct_of_demand']:4.1f}%)  recovered={v['rides_recovered']:5.0f} "
              f"({v['recovered_pct']:4.1f}%)  moved={v['scooters_moved']:4d}  net={v['net_jod']:7.1f} JOD")

    imp = model.feature_importance()
    report = dict(spotiq=r, link_backtest=bt, feature_importance=imp.head(12).to_dict())
    (out / "report.json").write_text(json.dumps(report, indent=2, default=float))
    model.slim().save(out / "spotiq_model.joblib")
    raw.drop(columns=[c for c in ("station_id", "capacity", "dist_to_center_km") if c in raw]).to_csv(out / "data.csv", index=False)

    # ---- slide-ready plots
    h = pd.DataFrame(r["holdout"]).T.sort_values("MAE", ascending=False)
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.barh(h.index, h["MAE"], color=["#9aa5b1" if i.startswith("Naive") else "#e6007e" for i in h.index])
    ax.set_xlabel("MAE (rides / hub / hour) - lower is better")
    ax.set_title("SPOTIQ model comparison - hold-out days")
    fig.tight_layout(); fig.savefig(out / "plots" / "model_comparison.png", dpi=200); plt.close(fig)

    tf = model.test_frame
    day = tf.timestamp.dt.date.unique()[2]
    for hub in tf.station.unique()[:1]:
        d = tf[(tf.station == hub) & (tf.timestamp.dt.date == day)]
        fig, ax = plt.subplots(figsize=(8, 4))
        ax.fill_between(d.timestamp, d.p10, d.p90, alpha=0.25, color="#e6007e", label="80% interval")
        ax.plot(d.timestamp, d.pred, color="#3a1450", label="SPOTIQ forecast")
        ax.plot(d.timestamp, d.demand, "k.", label="actual")
        ax.set_title(f"{hub} - forecast vs actual ({day})"); ax.legend()
        fig.tight_layout(); fig.savefig(out / "plots" / "forecast_vs_actual.png", dpi=200); plt.close(fig)

    fig, ax = plt.subplots(figsize=(8, 4))
    imp.head(10)[::-1].plot.barh(ax=ax, color="#e6007e")
    ax.set_title("What drives the forecast (XGBoost importance)")
    fig.tight_layout(); fig.savefig(out / "plots" / "feature_importance.png", dpi=200); plt.close(fig)

    p = pd.DataFrame(bt["policies"]).T
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.bar(p.index, p["lost_rides"], color=["#9aa5b1", "#e8892b", "#e6007e", "#1f8f57"])
    ax.set_ylabel("lost rides on hold-out"); ax.set_title("Rebalancing policies - fewer lost rides is better")
    fig.tight_layout(); fig.savefig(out / "plots" / "rebalancing_backtest.png", dpi=200); plt.close(fig)
    print(f"\nsaved to {out.resolve()}")


if __name__ == "__main__":
    main()
