"""Opt-in MongoDB + FastAPI pipeline integration test.

Requires TEST_MONGO_URL and uses a separate TEST_DB_NAME. It creates a source,
runs the real fetch-cycle orchestration with deterministic extracted notice
content, then verifies persistence, API listing, state update, stats and logs.
The scraper itself is separately exercised over real HTTP in test_scraper_http.py.
"""
import os
import sys
import uuid
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))

pytestmark = pytest.mark.skipif(
    not os.getenv("TEST_MONGO_URL"),
    reason="Set TEST_MONGO_URL to run MongoDB integration tests; never use production DB.",
)

from httpx import ASGITransport, AsyncClient
import pytest_asyncio
import server


@pytest_asyncio.fixture
async def api_client():
    # Do not use TestClient lifespan: it closes the module-global Mongo client.
    async with AsyncClient(transport=ASGITransport(app=server.app), base_url="http://test") as client:
        yield client


@pytest_asyncio.fixture
async def isolated_source(monkeypatch):
    suffix = uuid.uuid4().hex[:10]
    source_id = "test-source-" + suffix
    notice_title = "Integration test exam timetable " + suffix
    source = {
        "id": source_id, "name": "Integration Source " + suffix,
        "url": "https://annauniv.edu/notices", "scrape_mode": "auto",
        "active": True, "verified": True, "last_status": "pending",
        "created_at": server.now_iso(),
    }
    notice = {
        "title": notice_title,
        "content": "Official integration test notice about semester exam timetable and student examination dates. This fixture verifies extraction, persistence and retrieval.",
        "url": "https://annauniv.edu/test-notice-" + suffix,
        "published_at": None,
        "category": "exam",
    }
    await server.db.sources.insert_one(dict(source))

    def fake_fetch(_source):
        return [dict(notice)]

    monkeypatch.setattr(server, "fetch_source", fake_fetch)
    yield source, notice
    await server.db.notifications.delete_many({"source_id": source_id})
    await server.db.fetch_logs.delete_many({"source_id": source_id})
    await server.db.sources.delete_one({"id": source_id})


@pytest.mark.asyncio
async def test_fetch_to_mongodb_api_stats_and_state(api_client, isolated_source):
    source, expected = isolated_source

    response = await api_client.post("/api/notifications/fetch")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "completed"
    assert payload["inserted"] >= 1

    listed = await api_client.get("/api/notifications", params={"q": expected["title"]})
    assert listed.status_code == 200
    matches = [n for n in listed.json() if n["source_id"] == source["id"]]
    assert len(matches) == 1
    notice = matches[0]
    assert notice["title"] == expected["title"]
    assert notice["record_origin"] == "live_scrape"
    assert notice["url"] == expected["url"]

    state = await api_client.patch(
        f"/api/notifications/{notice['id']}/state", json={"state": "saved"}
    )
    assert state.status_code == 200
    assert state.json()["state"] == "saved"

    stats = await api_client.get("/api/stats")
    assert stats.status_code == 200
    assert stats.json()["total_notices"] >= 1

    logs = await api_client.get("/api/fetch-logs", params={"limit": 50})
    assert logs.status_code == 200
    assert any(row.get("source_id") == source["id"] for row in logs.json())


@pytest.mark.asyncio
async def test_second_fetch_deduplicates_notice(api_client, isolated_source):
    source, expected = isolated_source
    first = await api_client.post("/api/notifications/fetch")
    assert first.status_code == 200
    second = await api_client.post("/api/notifications/fetch")
    assert second.status_code == 200

    rows = await server.db.notifications.find(
        {"source_id": source["id"], "title": expected["title"]}, {"_id": 0}
    ).to_list(10)
    assert len(rows) == 1
