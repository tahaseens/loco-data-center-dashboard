"""
pipeline/sources/

One module per data source. Each module exposes a single run() function
that fetches, cleans, and writes to data/processed/.

Sources:
    permits  : Loudoun County building permits (ArcGIS API, auto)
    egrid    : EPA eGrid emissions intensity, PJM region (public download, auto)
    dominion : Dominion Energy IRP load forecasts (PDF, manual extraction)
    water    : Water consumption by facility (FOIA, pending response)
"""