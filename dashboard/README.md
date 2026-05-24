# Dashboard

React frontend for The LoCo Data Center Dashboard. Pulls data from the FastAPI backend.

## Quickstart

```bash
# Install dependencies
npm install

# Start dev server (requires API running on :8000)
npm start
```

The dashboard proxies API requests to `http://localhost:8000` (configured in
`package.json`). Start the FastAPI backend first:

```bash
# From repo root
uvicorn api.main:app --reload
```

## Pages

| Page | Route | Data Source |
|------|-------|-------------|
| Overview | default | `/api/summary` |
| Permits | nav | `/api/permits` |
| Emissions | nav | `/api/emissions`, `/api/load-forecast` |
| Water | nav | `/api/water` |
| Sensors | nav | `/api/sensors/latest` (add when node is live) |

## Adding Real Data

All pages handle missing data gracefully: they show instructional empty states
until the pipeline has run and the API has data to serve. Run sources one at a
time as they become available:

```bash
python pipeline/run_pipeline.py --source permits    # live now
python pipeline/run_pipeline.py --source egrid      # live now
python pipeline/run_pipeline.py --source dominion   # after PDF extraction
python pipeline/run_pipeline.py --source water      # after FOIA response
```

## Deployment

```bash
npm run build   # outputs to dashboard/build/
```

Serve `build/` as a static site (Vercel, Netlify, or GitHub Pages all work).
Update the CORS origin in `api/main.py` to match your deployed URL.
