"""
pipeline/sources/dominion.py

Processes Dominion Energy IRP data from the 2025 IRP Update filed with
the Virginia State Corporation Commission (SCC).

Source filing:
    2025 Update to the 2024 Integrated Resource Plan
    Virginia Electric and Power Company (Dominion Energy Virginia)
    SCC Case No. PUE-2024-00066

Manual extraction required: see docs/dominion-extraction-guide.md.

Raw files expected in data/raw/dominion/:
    irp_2025_load_forecast.csv  : Figure 2.1.9: 2025 Company Load Forecast
    irp_2025_dc_contracts.csv   : Figure 2.1.15: Data Center Contract Growth

Outputs (data/processed/):
    dominion_load_forecast.csv  : peak MW + energy GWh, 2025–2045
    dominion_dc_contracts.csv   : ESA/CLOA/ELOA pipeline, July 2023–2025
    dominion_dc_summary.csv     : key headline stats for dashboard cards
"""

import logging
import pandas as pd
from pathlib import Path

log = logging.getLogger(__name__)

RAW_DIR    = Path("data/raw/dominion")
OUTPUT_DIR = Path("data/processed")

EXPECTED_FILES = {
    "irp_2025_load_forecast.csv": None,   # processed inline below
    "irp_2025_dc_contracts.csv":  None,
}


def _process_load_forecast(df: pd.DataFrame) -> pd.DataFrame:
    """
    Clean and standardize the load forecast table (Figure 2.1.9).
    Source columns: year, peak_demand_mw, energy_gwh
    Adds derived column: peak_growth_pct_from_2025
    """
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    df["year"]           = df["year"].astype(int)
    df["peak_demand_mw"] = pd.to_numeric(df["peak_demand_mw"], errors="coerce")
    df["energy_gwh"]     = pd.to_numeric(df["energy_gwh"],     errors="coerce")

    base = df.loc[df["year"] == 2025, "peak_demand_mw"].values
    if len(base):
        df["peak_growth_pct_from_2025"] = (
            (df["peak_demand_mw"] - base[0]) / base[0] * 100
        ).round(1)

    log.info(f"  Load forecast: {len(df)} years ({df.year.min()}–{df.year.max()})")
    return df


def _process_dc_contracts(df: pd.DataFrame) -> pd.DataFrame:
    """
    Clean and standardize the data center contract pipeline table (Figure 2.1.15).

    Contract stages:
        ESAs  : Electric Service Agreements (firm, highest commitment)
        CLOAs : Construction Letters of Authorization (firm, mid-stage)
        ELOAs : Engineering Letters of Authorization (earliest stage, studying)

    Firm capacity = ESAs + CLOAs
    Total pipeline = firm + ELOAs

    Also computes yoy_firm_growth_pct for dashboard annotation.
    """
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]

    numeric_cols = ["esas_mw", "cloas_mw", "firm_total_mw", "eloas_mw", "total_pipeline_mw"]
    for c in numeric_cols:
        df[c] = pd.to_numeric(df[c], errors="coerce")

    df["period"] = pd.to_datetime(df["period"] + "-01")  # e.g. 2025-07 → 2025-07-01

    df = df.sort_values("period").reset_index(drop=True)
    df["yoy_firm_growth_pct"] = (
        df["firm_total_mw"].pct_change() * 100
    ).round(1)

    log.info(f"  DC contracts: {len(df)} snapshots")
    return df


def _build_summary(forecast: pd.DataFrame, contracts: pd.DataFrame) -> pd.DataFrame:
    """
    Headline stats for dashboard stat cards.
    """
    latest_contracts = contracts.iloc[-1]
    forecast_2025    = forecast.loc[forecast["year"] == 2025].iloc[0]
    forecast_2045    = forecast.loc[forecast["year"] == 2045].iloc[0]

    rows = [
        {"metric": "firm_pipeline_mw",
         "value": latest_contracts["firm_total_mw"],
         "label": "Firm data center capacity (ESA+CLOA) as of July 2025",
         "source": "Dominion 2025 IRP Update, Fig 2.1.15"},

        {"metric": "eloa_pipeline_mw",
         "value": latest_contracts["eloas_mw"],
         "label": "Data center capacity under study (ELOA) as of July 2025",
         "source": "Dominion 2025 IRP Update, Fig 2.1.15"},

        {"metric": "total_pipeline_mw",
         "value": latest_contracts["total_pipeline_mw"],
         "label": "Total data center pipeline (firm + ELOA) as of July 2025",
         "source": "Dominion 2025 IRP Update, Fig 2.1.15"},

        {"metric": "peak_demand_2025_mw",
         "value": forecast_2025["peak_demand_mw"],
         "label": "Dominion system peak demand forecast, 2025",
         "source": "Dominion 2025 IRP Update, Fig 2.1.9"},

        {"metric": "peak_demand_2045_mw",
         "value": forecast_2045["peak_demand_mw"],
         "label": "Dominion system peak demand forecast, 2045",
         "source": "Dominion 2025 IRP Update, Fig 2.1.9"},

        {"metric": "peak_growth_2025_2045_pct",
         "value": round((forecast_2045["peak_demand_mw"] - forecast_2025["peak_demand_mw"])
                        / forecast_2025["peak_demand_mw"] * 100, 1),
         "label": "Projected peak demand growth 2025–2045",
         "source": "Dominion 2025 IRP Update, Fig 2.1.9"},
    ]
    return pd.DataFrame(rows)


def run():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    missing = [f for f in EXPECTED_FILES if not (RAW_DIR / f).exists()]
    if missing:
        log.warning(
            f"Missing Dominion raw files: {missing}\n"
            "  See docs/dominion-extraction-guide.md\n"
            f"  Expected in: {RAW_DIR}"
        )
        if len(missing) == len(EXPECTED_FILES):
            return

    results = {}

    # Load forecast
    lf_path = RAW_DIR / "irp_2025_load_forecast.csv"
    if lf_path.exists():
        forecast = _process_load_forecast(pd.read_csv(lf_path))
        out = OUTPUT_DIR / "dominion_load_forecast.csv"
        forecast.to_csv(out, index=False)
        log.info(f"  Saved {out}")
        results["forecast"] = forecast

    # DC contracts
    dc_path = RAW_DIR / "irp_2025_dc_contracts.csv"
    if dc_path.exists():
        contracts = _process_dc_contracts(pd.read_csv(dc_path))
        out = OUTPUT_DIR / "dominion_dc_contracts.csv"
        contracts.to_csv(out, index=False)
        log.info(f"  Saved {out}")
        results["contracts"] = contracts

    # Summary
    if "forecast" in results and "contracts" in results:
        summary = _build_summary(results["forecast"], results["contracts"])
        out = OUTPUT_DIR / "dominion_dc_summary.csv"
        summary.to_csv(out, index=False)
        log.info(f"  Saved {out}")

        log.info("\n  === Dominion IRP Summary ===")
        for _, row in summary.iterrows():
            log.info(f"  {row.metric}: {row.value:,.0f}  ({row.label})")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()
