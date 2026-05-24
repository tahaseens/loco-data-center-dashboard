# LoCo Data Center Dashboard

**A data center energy accountability platform for Loudoun County, Virginia.**

Loudoun County hosts more than 35% of the world's internet traffic through its data center corridor. Yet there is no publicly accessible tool connecting data center growth, energy demand, grid stress, and community impact in one place. This project builds that tool: and the policy analysis to explain what it reveals.

---

## Project Structure

```
loco-data-center-dashboard/
├── pipeline/          # Data ingestion and processing scripts
├── api/               # FastAPI backend serving processed data
├── dashboard/         # React frontend (interactive public dashboard)
├── sensors/           # ROS2 sensor node for real-time corridor monitoring
├── data/
│   ├── raw/           # Unmodified source data (never edited)
│   ├── processed/     # Pipeline outputs ready for the API
│   └── foia/          # FOIA request logs and responses
├── paper/             # Policy paper drafts and references
└── docs/              # Setup guides, data dictionaries, methodology notes
```

## Data Sources

| Source | Data | Access |
|--------|------|--------|
| Loudoun County Open Data | Permit records, zoning | Public API |
| Dominion Energy / Virginia SCC | IRP filings, load forecasts | Public filings |
| EPA eGrid | Grid emissions intensity (PJM region) | Public download |
| Loudoun County Utilities | Water consumption by facility | FOIA |

## Quickstart

```bash
# 1. Clone and set up environment
git clone https://github.com/tahaseens/loco-data-center-dashboard.git
cd loco-data-center-dashboard
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt

# 2. Run the data pipeline
python pipeline/run_pipeline.py

# 3. Start the API
cd api && uvicorn main:app --reload

# 4. Start the dashboard
cd dashboard && npm install && npm start
```

For Windows:
```bash
# 1. Clone and set up environment
git clone https://github.com/tahaseens/loco-data-center-dashboard.git
cd loco-data-center-dashboard

# Windows
python -m venv venv && venv\Scripts\activate

pip install -r requirements.txt

# 2. Run the data pipeline (from repo root)
python -m pipeline.run_pipeline

# 3. Start the API (from repo root)
uvicorn api.main:app --reload

# 4. Start the dashboard
cd dashboard && npm install && npm start
```

## License

Code: [MIT](LICENSE)  
Paper and datasets: [CC BY 4.0](LICENSE-DATA)
