# CIA backend test suite

The suite is layered so fast tests do not need live services.

## 1. Install

PowerShell:

```powershell
cd app\backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip install pytest pytest-asyncio
```

## 2. Run offline tests

```powershell
python -m pytest tests/test_scraper_unit.py tests/test_scraper_http.py tests/test_api_contract.py -v
```

`test_scraper_http.py` starts a local HTTP server and exercises real HTTP fetching and HTML extraction without relying on a third-party site.

## 3. Run MongoDB integration tests

Use a dedicated throwaway database. Start MongoDB first, then set environment variables in the same PowerShell window:

```powershell
$env:TEST_MONGO_URL = "mongodb://127.0.0.1:27017"
$env:TEST_DB_NAME = "tn_notice_watch_test"
$env:MONGO_URL = $env:TEST_MONGO_URL
$env:DB_NAME = $env:TEST_DB_NAME
python -m pytest tests/test_mongodb_pipeline.py -v
```

The tests create uniquely named records and clean them up afterward. Do not set these values to a production database. The tests exercise fetch orchestration, MongoDB persistence, notice listing, state updates, stats, logs and duplicate handling. The extraction result is deterministic in this test; the HTTP scraper itself is tested separately.

## 4. Test a real official website (network required)

Set `ALLOWED_DOMAINS` to include the official domain, unless it is already a `*.gov.in` or `*.nic.in` domain. Choose a page whose listing links lead to readable HTML or PDF notice pages.

```powershell
$env:LIVE_SOURCE_URL = "https://www.tnpsc.gov.in/English/Notification.aspx"
$env:LIVE_SOURCE_NAME = "TNPSC live smoke test"
$env:LIVE_SOURCE_MODE = "auto"
python -m pytest tests/test_live_official_source.py -v
```

This test can fail if the site is temporarily unavailable, blocks automated requests, changes its markup, or has no links matching the scraper's discovery keywords. A failure should be investigated rather than hidden.

For a selector-driven source, set:

```powershell
$env:LIVE_SOURCE_MODE = "html"
$env:LIVE_LIST_SELECTOR = "REPLACE_WITH_REAL_LIST_SELECTOR"
$env:LIVE_TITLE_SELECTOR = "REPLACE_WITH_REAL_TITLE_SELECTOR"
$env:LIVE_LINK_SELECTOR = "REPLACE_WITH_REAL_LINK_SELECTOR"
```

Use selectors inspected from the actual site; do not copy these placeholders literally.

## 5. Test Ollama

Start Ollama and verify the model exists:

```powershell
ollama list
ollama run qwen3:4b
```

In a separate PowerShell window:

```powershell
$env:TEST_OLLAMA = "1"
$env:OLLAMA_BASE_URL = "http://127.0.0.1:11434"
$env:OLLAMA_MODEL = "qwen3:4b"
python -m pytest tests/test_ollama_live.py -v
```

This calls the real configured model and may take a while on CPU.

## 6. Run all backend tests

```powershell
python -m pytest tests -v
```

Tests requiring explicit opt-in variables are skipped when those variables are not configured. A green offline run is not evidence that a live website, MongoDB or Ollama is available; run each opt-in layer for that.


## 7. Full real-source → MongoDB → API → Ollama pipeline

This is the highest-level backend test. It performs a real HTTP scrape of your configured official site, persists the extracted notices in the dedicated test database, checks the API can return the same notice, then calls the actual Ollama model with that notice as evidence.

Configure the test database and source first:

```powershell
$env:TEST_MONGO_URL = "mongodb://127.0.0.1:27017"
$env:TEST_DB_NAME = "tn_notice_watch_test"
$env:MONGO_URL = $env:TEST_MONGO_URL
$env:DB_NAME = $env:TEST_DB_NAME
$env:TEST_OLLAMA = "1"
$env:LIVE_SOURCE_URL = "https://www.tnpsc.gov.in/English/Notification.aspx"
$env:LIVE_SOURCE_NAME = "TNPSC end-to-end"
$env:LIVE_SOURCE_MODE = "auto"
python -m pytest tests/test_live_full_pipeline.py -v
```

The domain must pass `ALLOWED_DOMAINS` validation. If auto discovery cannot extract notice detail pages from that site, use `LIVE_SOURCE_MODE=html` and set all three CSS selector variables after inspecting the live listing HTML. This test is intentionally not run by default because it requires an external website, MongoDB, and Ollama simultaneously.
