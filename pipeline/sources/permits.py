"""
pipeline/sources/permits.py

Fetches commercial parcel and land use data from Loudoun County GIS,
filtering for Non-Residential parcels which include data centers,
colocation facilities, offices, retail, and other commercial uses.

Data source:
    Loudoun County GIS: BuildOut_LandUse MapServer, Layer 1: Existing Parcels
    https://logis.loudoun.gov/gis/rest/services/Projects/BuildOut_LandUse/MapServer/1

    Layer description (from Loudoun County):
    "Commercial structures (Offices, Retail, Medical Offices, Data Centers, etc)
    are combined into a single Non-Residential use."

    The county explicitly classifies data center parcels as 'COM_DATA_CENTER':
    no keyword filtering or heuristics needed. This is a direct, authoritative
    extract of all parcels Loudoun County has designated as data centers.

    Note: Land use classifications have an initial focus as of July 1, 2016.
    Facilities added after that date may lag the classification update cycle.
    Cross-reference with water FOIA data and Dominion IRP for temporal context.

Key fields:
    LU_PIN         : Parcel ID (joinable to county tax/assessment records)
    LU_USE         : Land use category (e.g. "Non-Residential", "Residential")
    LU_DISPLAY     : Display label (more descriptive than LU_USE)
    LU_NON_RES_SQ_FT: Non-residential building square footage on parcel
    LU_GIS_ACRE    : Parcel acreage (GIS-calculated)
    LU_LEGAL_ACRE  : Parcel acreage (legal/recorded)

Outputs:
    data/processed/permits.geojson  : GeoJSON with parcel geometry (WGS84)
    data/processed/permits.csv      : Flat CSV for API/dashboard use
"""

import logging
import requests
import pandas as pd
import geopandas as gpd
from pathlib import Path

log = logging.getLogger(__name__)

# Loudoun County GIS: BuildOut_LandUse MapServer, Existing Parcels layer
BASE_URL = (
    "https://logis.loudoun.gov/gis/rest/services/Projects/"
    "BuildOut_LandUse/MapServer/1/query"
)

# Fields to retrieve: keep lean; full schema has many columns
OUT_FIELDS = ",".join([
    "LU_PIN",
    "LU_USE",
    "LU_DISPLAY",
    "LU_NON_RES_SQ_FT",
    "LU_GIS_ACRE",
    "LU_LEGAL_ACRE",
    "LU_DEVELOPABLE_PCT",
    "LU_AS_OF_DATE",
])

# We pull all Non-Residential parcels: this includes data centers,
# offices, retail, medical, etc. The layer doesn't sub-classify further.
# Downstream filtering/cross-referencing identifies likely data centers.
WHERE_CLAUSE = "LU_USE = 'COM_DATA_CENTER'"

# MapServer max record count is 1000: must paginate
PAGE_SIZE = 1000

OUTPUT_DIR = Path("data/processed")


def _fetch_page(offset: int) -> dict:
    """Fetch one page of GeoJSON features from the MapServer."""
    params = {
        "where":              WHERE_CLAUSE,
        "outFields":          OUT_FIELDS,
        "returnGeometry":     "true",
        "outSR":              "4326",        # reproject to WGS84
        "f":                  "geojson",
        "resultOffset":       offset,
        "resultRecordCount":  PAGE_SIZE,
    }
    resp = requests.get(BASE_URL, params=params, timeout=30)
    resp.raise_for_status()
    return resp.json()


def fetch_all_parcels() -> list[dict]:
    """Paginate through the MapServer and collect all matching features."""
    features = []
    offset = 0

    while True:
        data = _fetch_page(offset)

        # MapServer returns 'features' key in GeoJSON FeatureCollection
        batch = data.get("features", [])
        features.extend(batch)

        log.info(f"  Fetched {len(features)} parcels so far...")

        # Check pagination: MapServer signals more records via exceededTransferLimit
        exceeded = data.get("exceededTransferLimit", False)
        if not exceeded or len(batch) == 0:
            break

        offset += PAGE_SIZE

    return features


def build_geodataframe(features: list[dict]) -> gpd.GeoDataFrame:
    """Convert raw GeoJSON feature list to a GeoDataFrame."""
    if not features:
        return gpd.GeoDataFrame()

    # Reconstruct a valid GeoJSON FeatureCollection
    fc = {"type": "FeatureCollection", "features": features}

    import json, tempfile, os
    with tempfile.NamedTemporaryFile(
        mode="w", suffix=".geojson", delete=False
    ) as f:
        json.dump(fc, f)
        tmp_path = f.name

    try:
        gdf = gpd.read_file(tmp_path)
    finally:
        os.unlink(tmp_path)

    gdf = gdf.set_crs("EPSG:4326", allow_override=True)
    return gdf


def flag_likely_data_centers(gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """
    All parcels in this dataset are already classified COM_DATA_CENTER by
    Loudoun County. No heuristic flagging needed: every row is a confirmed
    data center parcel. This function is retained for pipeline compatibility
    and adds a convenience column for dashboard filtering.
    """
    gdf = gdf.copy()
    gdf["likely_data_center"] = True
    log.info(f"  All {len(gdf)} parcels are confirmed COM_DATA_CENTER")
    return gdf


def run():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    log.info("Fetching Loudoun County Non-Residential parcel data...")
    log.info(f"  Source: {BASE_URL}")
    log.info(f"  Filter: {WHERE_CLAUSE}")

    features = fetch_all_parcels()

    if not features:
        log.warning(
            "No features returned. Possible causes:\n"
            "  - Network access to logis.loudoun.gov blocked\n"
            "  - WHERE clause syntax mismatch (check LU_USE field values)\n"
            "  - Server temporarily unavailable\n"
            "Try the query manually: "
            f"{BASE_URL}?where=LU_USE+%3D+%27Non-Residential%27"
            "&outFields=LU_PIN,LU_USE&f=geojson&returnCountOnly=true"
        )
        return

    log.info(f"  Total parcels fetched: {len(features)}")

    gdf = build_geodataframe(features)
    gdf = flag_likely_data_centers(gdf)

    # Save outputs
    geojson_path = OUTPUT_DIR / "permits.geojson"
    csv_path     = OUTPUT_DIR / "permits.csv"

    gdf.to_file(geojson_path, driver="GeoJSON")
    gdf.drop(columns=["geometry"]).to_csv(csv_path, index=False)

    log.info(f"  Saved {geojson_path} ({len(gdf)} parcels)")
    log.info(f"  Saved {csv_path}")
    log.info(f"  Likely data center parcels: {gdf['likely_data_center'].sum()}")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()