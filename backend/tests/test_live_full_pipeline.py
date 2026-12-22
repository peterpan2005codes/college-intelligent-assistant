"""Opt-in true external-site -> scraper -> MongoDB -> API -> Ollama pipeline test.

Requires TEST_MONGO_URL, TEST_OLLAMA=1, and LIVE_SOURCE_URL. It uses a dedicated
test database, fetches a real approved source, verifies persistence and asks the
configured Ollama model about one of the extracted notices.
"""
import os
import sys
import uuid
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
import scraper
import server

ENABLED = bool(os.getenv("TEST_MONGO_URL")) and os.getenv("TEST_OLLAMA", "").lower() in ("1", "true", "yes") and bool(os.getenv("LIVE_SOURCE_URL"))
pytestmark = pytest.mark.skipif(
    not ENABLED,
    reason="Requires TEST_MONGO_URL, TEST_OLLAMA=1, and LIVE_SOURCE_URL.",
)


@pytest.mark.asyncio
async def test_real_source_to_mongodb_api_and_ollama():
    url = os.environ["LIVE_SOURCE_URL"].strip()
    assert scraper.is_trusted_domain(url), "LIVE_SOURCE_URL must be in ALLOWED_DOMAINS or a *.gov.in/*.nic.in host."

    suffix = uuid.uuid4().hex[:10]
    source_id = "live-e2e-" + suffix
    source = {
        "id": source_id,
        "name": os.getenv("LIVE_SOURCE_NAME", "Live pipeline test") + " " + suffix,
        "url": url,
        "scrape_mode": os.getenv("LIVE_SOURCE_MODE", "auto").strip().lower(),
        "list_selector": os.getenv("LIVE_LIST_SELECTOR") or None,
        "title_selector": os.getenv("LIVE_TITLE_SELECTOR") or None,
        "link_selector": os.getenv("LIVE_LINK_SELECTOR") or None,
        "active": True,
        "verified": True,
        "last_status": "pending",
        "created_at": server.now_iso(),
    }

    await server.db.sources.insert_one(dict(source))
    try:
        async with AsyncClient(transport=ASGITransport(app=server.app), base_url="http://test") as api:
            fetched = await api.post("/api/notifications/fetch")
            assert fetched.status_code == 200, fetched.text
            result = fetched.json()
            assert result["status"] in ("completed", "partial_failure"), result
            source_result = next((x for x in result.get("sources", []) if x.get("source") == source["name"]), None)
            assert source_result is not None, result
            assert source_result["status"].startswith("success"), source_result

            notices = await server.db.notifications.find(
                {"source_id": source_id, "record_origin": "live_scrape"}, {"_id": 0}
            ).to_list(50)
            assert notices, "The real official source yielded no persisted notices."
            notice = notices[0]
            assert notice["title"].strip()
            assert len(notice["content"].strip()) >= 40
            assert scraper.is_trusted_domain(notice["url"])

            listed = await api.get("/api/notifications", params={"q": notice["title"][:30], "limit": 200})
            assert listed.status_code == 200
            assert any(n["id"] == notice["id"] for n in listed.json())

            question = "Summarize this notice: " + notice["title"]
            answer = await api.post("/api/chat", json={
                "session_id": "live-pipeline-" + suffix,
                "question": question,
                "notice_id": notice["id"],
            })
            assert answer.status_code == 200, answer.text
            response = answer.json()
            assert response["answer"].strip()
            assert any(item["id"] == notice["id"] for item in response["sources"]), response
    finally:
        await server.db.notifications.delete_many({"source_id": source_id})
        await server.db.fetch_logs.delete_many({"source_id": source_id})
        await server.db.chat_history.delete_many({"session_id": "live-pipeline-" + suffix})
        await server.db.sources.delete_one({"id": source_id})
