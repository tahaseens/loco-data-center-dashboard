"""
pipeline/

Data ingestion and processing for the LoCo Data Center Dashboard project.

Modules:
    run_pipeline  : master entrypoint; orchestrates all sources
    sources/      : one module per data source

Usage:
    python pipeline/run_pipeline.py              # all sources
    python pipeline/run_pipeline.py --source permits
"""
