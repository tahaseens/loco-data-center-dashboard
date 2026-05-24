"""
pipeline/sources/irp_chapters.py

Processes data extracted from Chapters 3 and 4 of the Dominion Energy
2025 IRP Update: resource mix, DSM savings, bill projections,
and portfolio modeling results.

These are the data points that contextualize the data center demand story:
  - Ch. 3: What is Dominion currently running on? (capacity mix, CO2 intensity)
  - Ch. 3: What is being built? (solar, storage, gas bridge, SMR pilots)
  - Ch. 3: What is DSM saving? (energy and capacity offsets)
  - Ch. 4: What will this cost ratepayers? (bill projections by portfolio)
  - Ch. 4: What are the portfolio tradeoffs? (NPV, capex, emissions)

Manual extraction required. Save CSVs to data/raw/dominion/:
    irp_2025_capacity_mix.csv
    irp_2025_bill_projections.csv
    irp_2025_dsm_impact.csv
    irp_2025_portfolio_summary.csv

Source: Dominion Energy Virginia 2025 IRP Update
        SCC Case No. PUR-2025-00184, filed October 15, 2025
"""

import logging
import pandas as pd
from pathlib import Path

log = logging.getLogger(__name__)

RAW_DIR    = Path("data/raw/dominion")
OUTPUT_DIR = Path("data/processed")

FILES = [
    "irp_2025_capacity_mix.csv",
    "irp_2025_bill_projections.csv",
    "irp_2025_dsm_impact.csv",
    "irp_2025_portfolio_summary.csv",
]


def _process_capacity_mix(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [c.strip().lower().replace(" ", "_").replace("/", "_") for c in df.columns]
    df["capacity_mw"] = pd.to_numeric(df["capacity_mw"], errors="coerce")
    df["pct_of_total"] = pd.to_numeric(df["pct_of_total"], errors="coerce")

    # Group into clean/firm/fossil for dashboard donut chart
    def categorize(resource):
        r = str(resource).lower()
        if "nuclear" in r:       return "Nuclear (clean firm)"
        if "coal" in r:          return "Coal (fossil)"
        if "natural gas" in r:   return "Natural Gas (fossil)"
        if "oil" in r:           return "Oil (fossil)"
        if "pumped" in r:        return "Pumped Storage"
        if "battery" in r:       return "Battery Storage"
        if "renewable" in r:     return "Renewable"
        return "Other"

    df["category"] = df["resource_type"].apply(categorize)
    log.info(f"  Capacity mix: {len(df)} resource types, {df.capacity_mw.sum():,.0f} MW total")
    return df


def _process_bill_projections(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    df["projected_bill_usd"] = pd.to_numeric(df["projected_bill_usd"], errors="coerce")
    df["cagr_from_oct2025"]  = pd.to_numeric(df["cagr_from_oct2025"],  errors="coerce")
    df["year"] = pd.to_numeric(df["year"], errors="coerce").astype("Int64")
    log.info(f"  Bill projections: {len(df)} rows across {df.geography.nunique()} geographies")
    return df


def _process_dsm(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    df["energy_savings_gwh"]    = pd.to_numeric(df["energy_savings_gwh"],    errors="coerce")
    df["capacity_reduction_mw"] = pd.to_numeric(df["capacity_reduction_mw"], errors="coerce")
    log.info(f"  DSM impact: {len(df)} data points")
    return df


def _process_portfolio_summary(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    for col in ["npv_total_billion", "construction_capex_billion", "co2_free_pct_2045_mtons"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    log.info(f"  Portfolio summary: {len(df)} portfolios")
    return df


PROCESSORS = {
    "irp_2025_capacity_mix.csv":       _process_capacity_mix,
    "irp_2025_bill_projections.csv":   _process_bill_projections,
    "irp_2025_dsm_impact.csv":         _process_dsm,
    "irp_2025_portfolio_summary.csv":  _process_portfolio_summary,
}

OUTPUT_NAMES = {
    "irp_2025_capacity_mix.csv":       "dominion_capacity_mix.csv",
    "irp_2025_bill_projections.csv":   "dominion_bill_projections.csv",
    "irp_2025_dsm_impact.csv":         "dominion_dsm_impact.csv",
    "irp_2025_portfolio_summary.csv":  "dominion_portfolio_summary.csv",
}


def run():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    missing = [f for f in FILES if not (RAW_DIR / f).exists()]
    if missing:
        log.warning(f"Missing IRP chapter files: {missing}: place in {RAW_DIR}")

    for filename in FILES:
        path = RAW_DIR / filename
        if not path.exists():
            continue
        df = pd.read_csv(path)
        processed = PROCESSORS[filename](df)
        out = OUTPUT_DIR / OUTPUT_NAMES[filename]
        processed.to_csv(out, index=False)
        log.info(f"  Saved {out}")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()
