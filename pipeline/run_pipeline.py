"""
run_pipeline.py: Master pipeline entrypoint.

Run this to fetch, clean, and process all data sources in sequence.
Outputs land in data/processed/ and are ready for the API.

Usage:
    python pipeline/run_pipeline.py
    python pipeline/run_pipeline.py --source permits   # single source only
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import argparse
import logging
from pipeline.sources import permits, dominion, egrid, water, irp_chapters

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
log = logging.getLogger("pipeline")

SOURCES = {
    "permits": permits.run,
    "dominion": dominion.run,
    "egrid": egrid.run,
    "water": water.run,
    "irp_chapters": irp_chapters.run,
}


def main(source: str = None):
    targets = {source: SOURCES[source]} if source else SOURCES
    for name, fn in targets.items():
        log.info(f"Running source: {name}")
        try:
            fn()
            log.info(f"  ✓ {name} complete")
        except Exception as e:
            log.error(f"  ✗ {name} failed: {e}")
            raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", choices=SOURCES.keys(), help="Run a single source only")
    args = parser.parse_args()
    main(args.source)
