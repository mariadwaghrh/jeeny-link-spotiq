# Jeeny LINK + SPOTIQ

Hackathon project from **Jeeny Next Stop** (Mobility × AI, Al-Ahliyya Amman University, Nov 2026), Track 01 · Micro-Mobility. Team Null Squad, Top 30 of 1,500+ participants.

**Idea:** one connected trip across Amman. A Jeeny car takes you through the traffic, then a scooter covers the last short leg, all planned in one app. When it rains, LINK switches to a car.

## 🚀 Try it live

- **Live demo:** https://incompatible-hopeful-adware.replit.app
- **Pitch slides:** https://incompatible-hopeful-adware.replit.app/pitch

Tip: open *The morning commute*, then use **Jeeny ops → Set 0** on First Circle and watch the trip replan. Turn on **Rain** to see LINK switch to a car.

## Folders

| Folder | What's inside |
|---|---|
| `1-AI-SPOTIQ/` | SPOTIQ forecasting model in Python (XGBoost with Poisson objective, 80% intervals). Trained on **simulated** data: 60 days, hourly, 4 hubs. |
| `2-APP-Demo/` | Snapshot of the React/TypeScript app source (Replit). This is an **earlier** snapshot: it still contains a walking option that was removed in the final published version. |
| `3-BRIDGE/` | `spotiq_forecast.json`: the model's forecasts that the app reads. |
| `4-SLIDES/` | Pitch deck (EN/AR), PDF and PPTX. |

## Results (holdout, 12 unseen days)

| Model | MAE |
|---|---|
| Same hour last week (baseline) | 2.123 |
| XGBoost (Poisson) | **1.582** (25.5% lower error) |

80% interval coverage: 79.9%.

## Run the model

```bash
cd 1-AI-SPOTIQ
pip install -r requirements.txt
python train.py
python export_forecast.py
```

> Note: all data is simulated. The same pipeline can be retrained on real trip data.
