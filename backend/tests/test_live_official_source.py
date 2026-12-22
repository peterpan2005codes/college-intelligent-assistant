"""Optional real-site smoke test.

Run only when LIVE_SOURCE_URL is a permitted official source and its domain is
listed in ALLOWED_DOMAINS (or is *.gov.in / *.nic.in). Configure selectors if
the source uses scrape_mode=html. This intentionally makes a real network call.
"""
import os
import sys
from pathlib import Path
import pytest

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
import scraper

LIVE_URL = os.getenv("LIVE_SOURCE_URL", "").strip()
pytestmark = pytest.mark.skipif(not LIVE_URL, reason="Set LIVE_SOURCE_URL to enable real official-site smoke test")


def test_configured_official_site_returns_real_notices():
    assert scraper.is_trusted_domain(LIVE_URL), (
        "LIVE_SOURCE_URL is not trusted. Add its exact official domain to ALLOWED_DOMAINS."
    )
    mode = os.getenv("LIVE_SOURCE_MODE", "auto").strip().lower()
    source = {
        "name": os.getenv("LIVE_SOURCE_NAME", "Configured official live source"),
        "url": LIVE_URL,
        "scrape_mode": mode,
        "list_selector": os.getenv("LIVE_LIST_SELECTOR"),
        "title_selector": os.getenv("LIVE_TITLE_SELECTOR"),
        "link_selector": os.getenv("LIVE_LINK_SELECTOR"),
    }
    notices = scraper.fetch_source(source)
    assert notices, "No notices extracted; check site availability and CSS selectors."
    for notice in notices:
        assert notice["title"].strip()
        assert len(notice["content"].strip()) >= 40
        assert scraper.is_trusted_domain(notice["url"])
