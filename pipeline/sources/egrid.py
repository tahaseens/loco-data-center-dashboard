"""
pipeline/sources/egrid.py

Downloads EPA eGrid emissions intensity data for the PJM grid subregion,
which covers Loudoun County / Dominion Energy territory.

Data source:
    EPA Emissions & Generation Resource Integrated Database (eGRID)
    https://www.epa.gov/egrid

Output:
    data/processed/egrid_pjm.csv  : Annual CO2e intensity for PJM (lb/MWh)
"""

import logging
import requests
import pandas as pd
from pathlib import Path
from io import BytesIO

log = logging.getLogger(__name__)

# eGRID summary Excel files by year: update URLs as EPA releases new data
EGRID_URLS = {
    2022: "https://www.epa.gov/system/files/documents/2024-01/egrid2022_data.xlsx",
    2023: "https://www.epa.gov/system/files/documents/2025-06/egrid2023_data_rev2.xlsx",
}

# RFC East (RFCE) is the PJM subregion covering Dominion/Loudoun
PJM_SUBREGIONS = ["RFCE", "RFCM", "RFCW"]

OUTPUT_DIR = Path("data/processed")

# eGrid subregion sheet names vary by year - try all known variants
SRL_SHEET_CANDIDATES = ["SRL", "SRL23", "SRL22", "SRL21", "SUBRGN"]

# Key columns we want - aliases vary by year, so we map by content
# SRCO2RTA = Subregion annual CO2 output emission rate (lb/MWh)
CO2_RATE_CANDIDATES = [
    "SRCO2RTA",   # standard name
    "SRC2ERTA",   # alternate
    "CO2_RATE",
]


def fetch_egrid_year(year: int, url: str) -> pd.DataFrame | None:
    log.info(f"  Downloading eGrid {year} from EPA...")
    try:
        resp = requests.get(url, timeout=60, headers={"User-Agent": "Mozilla/5.0"})
        resp.raise_for_status()
    except Exception as e:
        log.error(f"  Failed to download eGrid {year}: {e}")
        return None

    try:
        xls = pd.ExcelFile(BytesIO(resp.content))
    except Exception as e:
        log.error(f"  Failed to parse Excel for {year}: {e}")
        return None

    log.info(f"  Available sheets: {xls.sheet_names}")

    # Find the subregion sheet
    sheet = None
    for candidate in SRL_SHEET_CANDIDATES:
        # Case-insensitive match
        match = next((s for s in xls.sheet_names if s.upper().startswith(candidate.upper())), None)
        if match:
            sheet = match
            break

    if not sheet:
        log.error(f"  No SRL sheet found in eGrid {year}. Sheets: {xls.sheet_names}")
        return None

    log.info(f"  Using sheet: {sheet}")

    # Row 0 is often a header description row in eGrid - skip it
    try:
        df = pd.read_excel(xls, sheet_name=sheet, header=1)
    except Exception:
        df = pd.read_excel(xls, sheet_name=sheet, header=0)

    # Normalize column names
    df.columns = [str(c).strip().upper() for c in df.columns]

    # Find subregion column
    subregion_col = next(
        (c for c in df.columns if "SUBRGN" in c or "SUBREGION" in c or c == "SEQSRR"),
        None
    )
    if not subregion_col:
        # Try first string column
        str_cols = df.select_dtypes(include="object").columns.tolist()
        log.warning(f"  No subregion col found, trying: {str_cols[:5]}")
        subregion_col = str_cols[0] if str_cols else None

    if not subregion_col:
        log.error(f"  Cannot identify subregion column for {year}")
        return None

    # Filter to PJM subregions
    pjm = df[df[subregion_col].isin(PJM_SUBREGIONS)].copy()
    log.info(f"  Found {len(pjm)} PJM rows (subregion col: {subregion_col})")

    if pjm.empty:
        log.warning(f"  No PJM rows found. Sample values: {df[subregion_col].unique()[:10]}")
        return None

    # Find CO2 rate column
    co2_col = next((c for c in CO2_RATE_CANDIDATES if c in pjm.columns), None)
    if not co2_col:
        # Search for any column with CO2 and rate-like name
        co2_col = next(
            (c for c in pjm.columns if "CO2" in c and ("RT" in c or "RATE" in c)),
            None
        )

    if co2_col:
        log.info(f"  CO2 rate column: {co2_col}")
    else:
        log.warning(f"  No CO2 rate column found. Available: {[c for c in pjm.columns if 'CO2' in c]}")

    pjm["year"] = year
    pjm["subregion"] = pjm[subregion_col]
    if co2_col:
        pjm["co2_lbmwh"] = pd.to_numeric(pjm[co2_col], errors="coerce")

    # Keep only essential columns for the API
    keep = ["year", "subregion"]
    if co2_col:
        keep.append("co2_lbmwh")

    # Also keep any other emission rate columns we find
    for c in pjm.columns:
        if any(x in c for x in ["NOX", "SO2", "CH4", "N2O"]) and "RTA" in c:
            keep.append(c)

    return pjm[[c for c in keep if c in pjm.columns]]


def run():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    frames = []
    for year, url in EGRID_URLS.items():
        df = fetch_egrid_year(year, url)
        if df is not None and not df.empty:
            frames.append(df)
            log.info(f"  eGrid {year}: {len(df)} subregion rows")

    if not frames:
        log.error(
            "No eGrid data retrieved. Possible causes:\n"
            "  1. EPA changed the download URLs: update EGRID_URLS in egrid.py\n"
            "  2. Network blocked: try downloading manually from:\n"
            "     https://www.epa.gov/egrid/download-data\n"
            "     Save to data/raw/egrid/ and update this script to read local files"
        )
        return

    combined = pd.concat(frames, ignore_index=True)
    out = OUTPUT_DIR / "egrid_pjm.csv"
    combined.to_csv(out, index=False)
    log.info(f"  Saved {out} ({len(combined)} rows)")

    # Print what we got
    if "co2_lbmwh" in combined.columns:
        for year in combined["year"].unique():
            y = combined[combined["year"] == year]
            rfce = y[y["subregion"] == "RFCE"]["co2_lbmwh"].values
            if len(rfce):
                log.info(f"  {year} RFCE CO2: {rfce[0]:.1f} lb/MWh")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()
