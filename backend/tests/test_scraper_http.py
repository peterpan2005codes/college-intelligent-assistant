"""HTTP scraping integration test against a local deterministic website.

This exercises requests + BeautifulSoup + detail-page extraction over HTTP.
It does not call any third-party site. Trusted-domain validation is patched
only for this local fixture server.
"""
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

import pytest
import scraper


class FixtureHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        pages = {
            "/notices": """<!doctype html><html><body><ul class='notices'>
              <li><a class='notice' href='/notice-1'>Semester Examination Timetable</a></li>
            </ul></body></html>""",
            "/notice-1": """<!doctype html><html><body><main>
              <h1>Semester Examination Timetable</h1>
              <p>Official notice: Semester examination timetable for all eligible students.</p>
              <p>Published on 24/10/2026. Please consult the examination office for details.</p>
            </main></body></html>""",
        }
        body = pages.get(urlparse(self.path).path)
        if body is None:
            self.send_response(404)
            self.end_headers()
            return
        raw = body.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def log_message(self, *args):
        pass


@pytest.fixture
def fixture_site(monkeypatch):
    server = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = f"http://127.0.0.1:{server.server_port}"
    # Explicitly permit only the local test server in this test process.
    monkeypatch.setattr(scraper, "is_trusted_domain", lambda url: urlparse(url).hostname == "127.0.0.1")
    yield base
    server.shutdown()
    thread.join(timeout=3)
    server.server_close()


def test_real_http_listing_and_detail_extraction(fixture_site):
    source = {
        "name": "Local test fixture",
        "url": f"{fixture_site}/notices",
        "scrape_mode": "html",
        "list_selector": "ul.notices li",
        "title_selector": "a.notice",
        "link_selector": "a.notice",
    }
    results = scraper.fetch_source(source)
    assert len(results) == 1
    notice = results[0]
    assert notice["title"] == "Semester Examination Timetable"
    assert "examination timetable" in notice["content"].lower()
    assert notice["url"] == f"{fixture_site}/notice-1"
    assert notice["category"] == "exam"
    assert notice["published_at"].year == 2026
    assert notice["published_at"].month == 10
    assert notice["published_at"].day == 24


def test_bad_selector_fails_instead_of_reporting_false_success(fixture_site):
    source = {
        "name": "Local test fixture",
        "url": f"{fixture_site}/notices",
        "scrape_mode": "html",
        "list_selector": ".does-not-exist",
        "title_selector": "a",
        "link_selector": "a",
    }
    with pytest.raises(ValueError, match="zero valid notice"):
        scraper.fetch_source(source)
