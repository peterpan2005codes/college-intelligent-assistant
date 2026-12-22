"""Offline scraper unit tests: no external site, MongoDB, or Ollama required."""
import os
import sys
from pathlib import Path
from datetime import datetime

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
os.environ.setdefault("ALLOWED_DOMAINS", "annauniv.edu")

import pytest
import scraper


@pytest.mark.parametrize("url", [
    "https://www.tnpsc.gov.in/English/Notification.aspx",
    "https://portal.nic.in/notices",
    "https://annauniv.edu/",
    "https://coe.annauniv.edu/results",
])
def test_allowed_official_domains(url):
    assert scraper.is_trusted_domain(url)


@pytest.mark.parametrize("url", [
    "https://annauniv.edu.attacker.example/",
    "https://example.com/",
    "javascript:alert(1)",
    "file:///etc/passwd",
    "https://user:password@annauniv.edu/",
    "not a url",
])
def test_untrusted_urls_rejected(url):
    assert not scraper.is_trusted_domain(url)


def test_hash_canonicalizes_fragment_slash_and_case():
    a = scraper.content_hash(" Exam Results ", "https://annauniv.edu/result/#top")
    b = scraper.content_hash("exam results", "https://annauniv.edu/result/")
    assert a == b


@pytest.mark.parametrize(("title", "category"), [
    ("Semester Exam Timetable", "exam"),
    ("Recruitment vacancy notice", "recruitment"),
    ("Admission counselling schedule", "admission"),
    ("Scholarship notification", "scholarship"),
    ("Important circular", "circular"),
    ("General student notification", "notification"),
])
def test_categorization(title, category):
    assert scraper.categorize(title) == category


@pytest.mark.parametrize(("text", "expected"), [
    ("Published on 24/10/2026", datetime(2026, 10, 24)),
    ("Date: 2026-10-24", datetime(2026, 10, 24)),
    ("No publication date here", None),
])
def test_date_parsing(text, expected):
    assert scraper.parse_date(text) == expected


def test_unsupported_mode_fails_clearly():
    with pytest.raises(ValueError, match="Unsupported scraping mode"):
        scraper.fetch_source({"name": "Test", "url": "https://annauniv.edu/", "scrape_mode": "bad"})


def test_html_mode_requires_selectors():
    with pytest.raises(ValueError, match="requires list/title/link CSS selectors"):
        scraper.fetch_source({"name": "Test", "url": "https://annauniv.edu/", "scrape_mode": "html"})
