"""
pipeline/sources/water.py

Processes water consumption data for Loudoun County data center facilities,
obtained via FOIA request to Loudoun County Department of Utilities (Loudoun Water).

Two water streams are tracked separately:
  - Potable:   municipal drinking water (used for cooling and operations)
  - Reclaimed: treated wastewater (some facilities use for cooling towers)

Some accounts appear in BOTH sheets (same facility, different water type).
We report streams separately to avoid double-counting. A combined
lower-bound total is computed and flagged as an estimate.

FOIA source file:
    data/foia/FOIA_2026-05-13b_Shaik_Datacenter_Consumption.xlsx

Outputs:
    data/processed/water_potable.csv     : annual gallons by account (potable)
    data/processed/water_reclaimed.csv   : annual gallons by account (reclaimed)
    data/processed/water_annual_totals.csv: year-level summary (both streams + combined floor)
"""

import logging
import pandas as pd
from pathlib import Path

log = logging.getLogger(__name__)

FOIA_DIR  = Path("data/foia")
OUTPUT_DIR = Path("data/processed")

FOIA_FILE = FOIA_DIR / "FOIA 2026-05-13b_Shaik Datacenter Consumption.xlsx"
YEARS = [str(y) for y in range(2015, 2026)]


def _parse_sheet(sheet_name: str) -> pd.DataFrame:
    """
    Parse one sheet from the FOIA Excel file.

    Row 0: year headers (2015–2025)
    Row 1: 'Consumption (GAL)' labels: skip
    Row 2+: one account per row, anonymous (no IDs)

    Returns a tidy DataFrame: one row per account, columns = YEARS.
    Accounts are assigned a sequential integer ID within the sheet.
    """
    raw = pd.read_excel(FOIA_FILE, sheet_name=sheet_name, header=None)

    # Row 0 = years, skip rows 0 and 1 (headers), data starts row 2
    data = raw.iloc[2:].copy().reset_index(drop=True)
    data.columns = ["premise_type"] + YEARS

    # Convert to numeric: blanks become NaN, treat as 0 for analysis
    for y in YEARS:
        data[y] = pd.to_numeric(data[y], errors="coerce").fillna(0)

    # Drop the premise_type column (all rows are identical)
    data = data[YEARS].copy()

    # Add account index and water type
    data.insert(0, "account_id", range(1, len(data) + 1))
    data.insert(1, "water_type", sheet_name.lower())

    # Derived fields
    data["total_gal"] = data[YEARS].sum(axis=1)
    data["first_active_year"] = data[YEARS].apply(
        lambda row: next((y for y in YEARS if row[y] > 0), None), axis=1
    )

    log.info(f"  {sheet_name}: {len(data)} accounts parsed")
    return data


def _annual_totals(potable: pd.DataFrame, reclaimed: pd.DataFrame) -> pd.DataFrame:
    """
    Build a year-level summary table with potable, reclaimed, and combined totals.

    combined_floor_gal is the sum of both streams. It is an undercount of true
    total withdrawal for facilities that appear in both sheets (those facilities'
    combined consumption is captured but cannot be attributed to a single account
    without address identifiers). Label accordingly in outputs.
    """
    rows = []
    for y in YEARS:
        potable_total   = potable[y].sum()
        reclaimed_total = reclaimed[y].sum()
        rows.append({
            "year":                  int(y),
            "potable_gal":           potable_total,
            "reclaimed_gal":         reclaimed_total,
            "combined_floor_gal":    potable_total + reclaimed_total,
            "note": "combined_floor_gal sums both streams; some accounts appear in both (confirmed by Loudoun Water); per-account totals not disaggregatable without address identifiers"
        })
    return pd.DataFrame(rows)


def run():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    if not FOIA_FILE.exists():
        log.warning(
            f"FOIA file not found: {FOIA_FILE}\n"
            "Save the Loudoun Water FOIA response to data/foia/ and re-run."
        )
        return

    log.info("Parsing potable sheet...")
    potable   = _parse_sheet("Potable")

    log.info("Parsing reclaimed sheet...")
    reclaimed = _parse_sheet("Reclaimed")

    log.info("Computing annual totals...")
    totals    = _annual_totals(potable, reclaimed)

    # Save outputs
    potable_path   = OUTPUT_DIR / "water_potable.csv"
    reclaimed_path = OUTPUT_DIR / "water_reclaimed.csv"
    totals_path    = OUTPUT_DIR / "water_annual_totals.csv"

    potable.to_csv(potable_path,   index=False)
    reclaimed.to_csv(reclaimed_path, index=False)
    totals.to_csv(totals_path,     index=False)

    log.info(f"  Saved {potable_path} ({len(potable)} accounts)")
    log.info(f"  Saved {reclaimed_path} ({len(reclaimed)} accounts)")
    log.info(f"  Saved {totals_path}")

    # Print summary to console
    log.info("\n  === Water Data Summary ===")
    for _, row in totals.iterrows():
        log.info(
            f"  {int(row.year)}: potable={row.potable_gal/1e6:.0f}M  "
            f"reclaimed={row.reclaimed_gal/1e6:.0f}M  "
            f"combined_floor={row.combined_floor_gal/1e6:.0f}M gal"
        )


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()