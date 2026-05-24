"""
api/main.py: FastAPI backend for the LoCo Data Center Dashboard.

Serves processed data from data/processed/ as JSON endpoints.
The React dashboard calls these endpoints.

Run: uvicorn api.main:app --reload
Docs: http://localhost:8000/docs
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
import json
from pathlib import Path

app = FastAPI(
    title="LoCo Data Center Dashboard API",
    description="Data center energy accountability platform: Loudoun County, VA",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

DATA_DIR = Path("data/processed")


def load_csv(filename: str) -> pd.DataFrame:
    path = DATA_DIR / filename
    if not path.exists():
        raise HTTPException(
            status_code=404,
            detail=f"{filename} not found: run: python -m pipeline.run_pipeline"
        )
    return pd.read_csv(path)


@app.get("/")
def root():
    return {"status": "ok", "project": "LoCo Data Center Dashboard"}


# ── Permits ──────────────────────────────────────────────────────────────────

@app.get("/api/permits")
def get_permits():
    """COM_DATA_CENTER parcels from Loudoun County GIS."""
    df = load_csv("permits.csv")
    return df.to_dict(orient="records")


@app.get("/api/permits/geojson")
def get_permits_geojson():
    path = DATA_DIR / "permits.geojson"
    if not path.exists():
        raise HTTPException(status_code=404, detail="permits.geojson not found")
    with open(path) as f:
        return json.load(f)


# ── Emissions / eGrid ────────────────────────────────────────────────────────

@app.get("/api/emissions")
def get_emissions():
    """EPA eGrid emissions intensity for PJM RFCE subregion."""
    df = load_csv("egrid_pjm.csv")
    # Return only RFCE rows with co2_lbmwh for the chart
    if "subregion" in df.columns:
        df = df[df["subregion"] == "RFCE"]
    if "co2_lbmwh" in df.columns:
        df = df[["year", "subregion", "co2_lbmwh"]].dropna(subset=["co2_lbmwh"])
    return df.to_dict(orient="records")


# ── Dominion IRP ─────────────────────────────────────────────────────────────

@app.get("/api/dominion/load-forecast")
def get_load_forecast():
    """Dominion 2025 IRP Update: system load forecast 2025–2045."""
    df = load_csv("dominion_load_forecast.csv")
    return df.to_dict(orient="records")


@app.get("/api/dominion/dc-contracts")
def get_dc_contracts():
    """Dominion 2025 IRP Update: data center contract pipeline."""
    df = load_csv("dominion_dc_contracts.csv")
    return df.to_dict(orient="records")


@app.get("/api/dominion/summary")
def get_dominion_summary():
    """Dominion IRP headline stats for dashboard stat cards."""
    df = load_csv("dominion_dc_summary.csv")
    return dict(zip(df["metric"], df["value"]))


@app.get("/api/dominion/capacity-mix")
def get_capacity_mix():
    """2024 generation capacity mix by resource type (Ch. 3, Fig 3.1.1.1)."""
    df = load_csv("dominion_capacity_mix.csv")
    return df.to_dict(orient="records")


@app.get("/api/dominion/bill-projections")
def get_bill_projections():
    """Virginia and NC residential bill projections 2019–2045."""
    df = load_csv("dominion_bill_projections.csv")
    return df.to_dict(orient="records")


@app.get("/api/dominion/dsm-impact")
def get_dsm_impact():
    """DSM program energy savings and capacity reduction."""
    df = load_csv("dominion_dsm_impact.csv")
    return df.to_dict(orient="records")


@app.get("/api/dominion/portfolio-summary")
def get_portfolio_summary():
    """Three primary portfolio NPV and capex comparison."""
    df = load_csv("dominion_portfolio_summary.csv")
    return df.to_dict(orient="records")


# ── Water (FOIA) ─────────────────────────────────────────────────────────────

@app.get("/api/water")
def get_water():
    """Water consumption: potable accounts (Loudoun Water FOIA)."""
    df = load_csv("water_potable.csv")
    return df.to_dict(orient="records")


@app.get("/api/water/reclaimed")
def get_water_reclaimed():
    """Water consumption: reclaimed accounts (Loudoun Water FOIA)."""
    df = load_csv("water_reclaimed.csv")
    return df.to_dict(orient="records")


@app.get("/api/water/totals")
def get_water_totals():
    """Annual water totals: potable + reclaimed + combined floor."""
    df = load_csv("water_annual_totals.csv")
    return df.to_dict(orient="records")


# ── Summary ───────────────────────────────────────────────────────────────────

@app.get("/api/summary")
def get_summary():
    """High-level summary stats for dashboard header cards."""
    summary = {}

    try:
        permits = load_csv("permits.csv")
        summary["total_permits"] = len(permits)
    except HTTPException:
        summary["total_permits"] = None

    try:
        egrid = load_csv("egrid_pjm.csv")
        summary["latest_egrid_year"] = int(egrid["year"].max()) if "year" in egrid.columns else None
    except HTTPException:
        summary["latest_egrid_year"] = None

    try:
        totals = load_csv("water_annual_totals.csv")
        summary["water_accounts_potable"] = 208
        summary["water_accounts_reclaimed"] = 47
        summary["water_latest_potable_gal"] = int(totals[totals["year"]==2025]["potable_gal"].values[0]) if len(totals) else None
    except (HTTPException, Exception):
        pass

    return summary
