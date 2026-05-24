# Data Sources & Reproduction Guide

This document explains how to reproduce all raw data from scratch.
Raw files are not committed to the repo (see `.gitignore`): this guide
is the canonical record of how they were obtained.

---

## 1. Loudoun County Building Permits

**Source:** Loudoun County Open Data Portal  
**URL:** https://data-loudoun.opendata.arcgis.com/  
**Access:** Public ArcGIS REST API (no authentication required)  
**Pipeline:** `pipeline/sources/permits.py`: runs automatically  

Notes:
- Filter applied: description/use field contains data center keywords
- Geometry: WGS84 (EPSG:4326)
- Update frequency: County updates approximately weekly

---

## 2. EPA eGRID Emissions Data

**Source:** U.S. EPA Emissions & Generation Resource Integrated Database  
**URL:** https://www.epa.gov/egrid/download-data  
**Access:** Public Excel download (no authentication required)  
**Pipeline:** `pipeline/sources/egrid.py`: runs automatically  

Subregion focus: RFCE (RFC East): covers Dominion Energy Virginia territory  
Key metric: Annual CO2 equivalent emissions rate (lb/MWh)  

---

## 3. Dominion Energy IRP Filings

**Source:** Virginia State Corporation Commission filing index  
**URL:** https://www.dominionenergy.com/-/media/content/about/our-company/irp/pdfs/2025-integrated-resource-plan-update.pdf 
**Access:** Public PDF downloads  
**Pipeline:** Manual extraction required

### Extraction Steps

1. Download the most recent IRP filing PDF from the SCC index
2. Open in Adobe Acrobat or similar
3. Extract the following tables to CSV:
   - Chapter 2: Load forecast by year (peak MW, energy GWh)
   - Chapter 3: Renewable capacity additions and retirements
4. Save as:
   - `data/raw/dominion/irp_2025_load_forecast.csv`
   - `data/raw/dominion/irp_2025_renewables.csv`
5. Run `python pipeline/run_pipeline.py --source dominion`

---

## 4. Water Consumption (FOIA)

**Source:** Loudoun County Department of Utilities  
**Access:** Virginia FOIA request  
**Log:** `data/foia/foia_log.csv`  

Virginia FOIA requires response within 5 business days. County may request
a 7-business-day extension. Budget 2–3 weeks total.

Once received, save response to `data/foia/water_consumption_response.csv`
and run `python pipeline/run_pipeline.py --source water`.

---

## Data Dictionary

See individual pipeline source files for column-level documentation.
Processed outputs in `data/processed/` follow these conventions:

| Convention | Description |
|------------|-------------|
| `_mw` suffix | Megawatts (electrical capacity) |
| `_gwh` suffix | Gigawatt-hours (energy) |
| `_gal` suffix | Gallons (water) |
| `_lbmwh` suffix | Pounds CO2e per MWh (emissions intensity) |
| `year` column | Calendar year (integer) |
