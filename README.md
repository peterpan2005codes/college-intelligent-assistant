# TN Notice Watch — Government & University Notice Monitoring Assistant

A full-stack web application for collecting official Tamil Nadu government and university notices, storing them in MongoDB, tracking notice status, and answering student questions using a locally hosted Ollama language model (`qwen3:4b`).

> **Project status (based on source inspection):** The repository contains a React/Vite frontend, FastAPI backend, scraper, MongoDB persistence code, Ollama chat integration, and automated tests. This confirms the main source modules are present; it does **not** prove the complete application currently runs on your computer. A successful live run still depends on valid MongoDB/Ollama installations, environment settings, reachable official sources, compatible Python/npm packages, and tests passing. The README cannot verify the live state of external services.

## Contents

- [Features and modules](#features-and-modules)
- [Architecture and data flow](#architecture-and-data-flow)
- [Repository structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [1. Configure MongoDB](#1-configure-mongodb)
- [2. Configure Ollama and qwen34b](#2-configure-ollama-and-qwen34b)
- [3. Configure the backend](#3-configure-the-backend)
- [4. Install and run the backend](#4-install-and-run-the-backend)
- [5. Configure and run the frontend](#5-configure-and-run-the-frontend)
- [6. Configure official notice sources](#6-configure-official-notice-sources)
- [7. Verify the application](#7-verify-the-application)
- [Testing](#testing)
- [API overview](#api-overview)
- [Troubleshooting](#troubleshooting)
- [Security and operational notes](#security-and-operational-notes)
- [Current limitations and future improvements](#current-limitations-and-future-improvements)

## Features and modules

1. **Official-source configuration** — add, update, test, activate/deactivate, and remove source definitions. Source URLs must use HTTP(S) and pass the scraper's trusted-domain checks.
2. **Automatic notice fetching** — the backend fetch engine runs configured active and verified sources. It records fetch logs and reports failures instead of silently treating failed fetches as success.
3. **HTML and PDF extraction** — the scraper supports selector-based HTML listings (`html`) and keyword-based link discovery (`auto`). It extracts readable HTML text and text from PDFs when possible.
4. **Trusted-domain validation** — extracted and redirected notice URLs are validated against government suffixes (`.gov.in`, `.nic.in`) or the `ALLOWED_DOMAINS` allowlist.
5. **Duplicate prevention** — a SHA-256 content hash based on normalized title and URL, together with a unique MongoDB index, helps avoid repeated notice records.
6. **Notice dashboard** — shows statistics and notice feed, with category/search/state filtering and notice state actions such as unread, read, saved, and archived.
7. **AI notice assistant** — sends questions to the local Ollama API using `qwen3:4b`, grounding the prompt in notice evidence selected by the backend. Notice answers use an evidence-only Markdown structure for document summary, supported dates/status details, and a concise summary. The React chat safely renders headings, bold labels, lists, and paragraphs, then shows retrieved source titles once as clickable official-document links.
8. **Source and fetch monitoring** — view source status and fetch logs, including errors and counts.
9. **Scheduled-fetch endpoint** — a cron configuration is provided in `.emergent/crons.yml` for a scheduler that can call the backend cron endpoint.
10. **Automated tests** — backend unit/contract, HTTP scraper, MongoDB, live official-source and Ollama tests; frontend Playwright dashboard and live-backend tests.

## Architecture and data flow

```text
Official government / university listing pages
                  |
                  v
        backend/scraper.py
     HTML selectors / auto discovery
       HTML or PDF text extraction
     URL trust checks + categorization
                  |
                  v
          backend/server.py
       fetch orchestration + dedupe
       validation + REST API + logs
                  |
                  v
               MongoDB
    sources / notifications / fetch_logs
                  |
          +-------+---------+
          |                 |
          v                 v
 React dashboard        Chat endpoint
 frontend/src           evidence from notices
          |                 |
          |                 v
          |           Ollama HTTP API
          |             qwen3:4b
          |                 |
          +-------- API response --------+
```

The frontend calls the backend at `VITE_BACKEND_URL` (default `http://127.0.0.1:8000`) and adds `/api` to form its API base URL. The backend reads its configuration from `backend/.env`. MongoDB and Ollama are separate local services and must be running for their respective live features.

## Repository structure

```text
app/
├── README.md                         # Project documentation (this file)
├── .gitignore                        # Files that should not be committed
├── .emergent/
│   └── crons.yml                     # Optional 30-minute scheduled-fetch definition
├── design_guidelines.json            # UI/design guidance metadata
├── backend/
│   ├── server.py                     # FastAPI app, routes, MongoDB, fetch engine, chat/Ollama
│   ├── scraper.py                    # Official-source fetching, extraction, trust checks
│   ├── requirements.txt              # Python runtime dependencies
│   ├── .env                          # Local secrets/configuration; do not commit or share
│   ├── .env.example                  # Template for backend configuration
│   └── tests/
│       ├── README.md                 # Backend test instructions
│       ├── conftest.py               # Shared pytest fixtures/configuration
│       ├── pytest.ini                # Pytest settings
│       ├── test_scraper_unit.py      # Scraper unit-level behaviour
│       ├── test_scraper_http.py      # HTTP/HTML extraction using local test server
│       ├── test_api_contract.py      # API contract checks
│       ├── test_mongodb_pipeline.py  # MongoDB-backed fetch/persistence/API flow
│       ├── test_live_official_source.py # Opt-in live source smoke test
│       ├── test_ollama_live.py       # Opt-in real Ollama test
│       └── test_live_full_pipeline.py # Opt-in source → DB/API → Ollama integration
└── frontend/
    ├── index.html                    # Browser document entry point
    ├── package.json                  # npm scripts and JS dependencies
    ├── package-lock.json             # Locked frontend dependency tree
    ├── vite.config.js                # Vite, React and Tailwind plugin configuration
    ├── .env.example                  # Frontend environment template
    ├── src/
    │   ├── index.jsx                 # React entry point; mounts the application
    │   ├── App.jsx                   # Main dashboard layout and application state
    │   ├── index.css                 # Global styles/design tokens
    │   ├── constants/
    │   │   └── testIds.js            # Stable selectors used by UI tests
    │   ├── lib/
    │   │   ├── api.js                # Axios client and backend API helper functions
    │   │   └── categories.js         # Notice category labels/metadata
    │   └── components/
    │       ├── app/
    │       │   ├── Header.jsx        # Application header/navigation
    │       │   ├── StatsBar.jsx      # Dashboard statistic cards
    │       │   ├── NoticeFeed.jsx    # Notice listing/feed UI
    │       │   ├── ChatAssistant.jsx # AI chat interface
    │       │   ├── SourcesPanel.jsx  # Source management UI
    │       │   └── LogsTable.jsx     # Fetch execution logs
    │       └── ui/
    │           ├── badge.jsx         # Reusable badge
    │           ├── button.jsx        # Reusable button
    │           ├── dialog.jsx        # Reusable dialog
    │           ├── input.jsx         # Reusable input
    │           ├── select.jsx        # Reusable select
    │           ├── skeleton.jsx      # Loading placeholder
    │           ├── sonner.jsx        # Toast notification wrapper
    │           └── switch.jsx        # Reusable switch
    └── tests/
        ├── README.md                 # Frontend test instructions
        └── e2e/
            ├── dashboard.spec.js     # Browser tests with mocked API responses
            └── live-backend.spec.js  # Browser checks against a running backend
```

### Main source files

- **`backend/server.py`**: creates the FastAPI application, loads `backend/.env`, opens the asynchronous MongoDB client, creates indexes, validates source definitions, coordinates fetch jobs, stores notices/logs, exposes REST endpoints, and calls Ollama for chat responses. Its `SYSTEM_PROMPT` instructs the model to use Markdown and only include notice facts supported by retrieved evidence.
- **`backend/scraper.py`**: requests source pages with a timeout, validates source and redirected URLs, finds notice links, extracts HTML or PDF text, assigns categories, parses dates where supported, and creates stable hashes. Real sites may require selector changes when their HTML changes.
- **`backend/requirements.txt`**: backend dependencies, including FastAPI/Uvicorn, Motor/PyMongo, Pydantic, dotenv, requests, BeautifulSoup, pypdf, and httpx.
- **`frontend/src/index.jsx`**: React bootstrap file. This project uses `index.jsx`, not `index.js`.
- **`frontend/src/App.jsx`**: top-level dashboard and coordination of the visible application.
- **`frontend/src/lib/api.js`**: Axios wrapper for stats, notices, source management, fetch logs, and chat. The configured API base is `VITE_BACKEND_URL` plus `/api`.
- **`frontend/src/components/app/ChatAssistant.jsx`**: chat UI, safe Markdown rendering with `react-markdown` (raw HTML is not enabled), and clickable source links restricted to HTTP(S) URLs.
- **`frontend/src/index.css`**: dark-theme styling for Markdown headings, lists, paragraph spacing, the AI response card, and its source-link section.
- **`frontend/package.json`**: declares the `react-markdown` dependency used to render model-generated Markdown.
- **`frontend/vite.config.js`**: starts Vite on `127.0.0.1:5173` and enables the React and Tailwind Vite plugins.
- **`backend/tests/` and `frontend/tests/`**: separate backend and browser test layers. Live tests are opt-in and require external services.

## Prerequisites

Recommended local setup on Windows 10/11 with PowerShell:

- **Node.js and npm** compatible with the frontend dependencies. Use a current Node.js LTS release where possible.
- **Python 3.11 or 3.12 recommended** for a conservative compatibility baseline. Newer Python versions may work, but confirm every dependency installs successfully.
- **MongoDB Community Server** running locally, or a reachable MongoDB deployment.
- **Ollama** installed and running, with the `qwen3:4b` model downloaded.
- Internet access for installing packages and fetching public notice pages.
- Enough RAM/disk for the model; inference speed depends on hardware. A GPU is optional.

Open separate PowerShell windows for MongoDB (if run interactively), Ollama, backend, frontend, and tests as needed.

## 1. Configure MongoDB

1. Install **MongoDB Community Server** for Windows using the official MongoDB installer, or use an existing MongoDB server. The ZIP archive distribution may require manual setup of the data directory and service; the installer is usually simpler.
2. Start the MongoDB Windows service if the installer configured one. Otherwise, start `mongod` with a valid data directory and configuration.
3. Verify that the server is listening on the expected address/port. If `mongosh` is installed and on `PATH`, run:

   ```powershell
   mongosh "mongodb://127.0.0.1:27017"
   ```

   If PowerShell says `mongosh` is not recognized, install MongoDB Shell separately or add its installation folder to `PATH`. The server and shell are separate tools.
4. The default backend URI is `mongodb://127.0.0.1:27017`. The application uses the database name `tn_notice_watch`; MongoDB creates the database/collections when records are written.
5. Keep test data separate from real data. The integration-test instructions use `tn_notice_watch_test`.

Do not expose MongoDB publicly without authentication, firewall restrictions, and appropriate access controls.

## 2. Configure Ollama and qwen3:4b

1. Install Ollama from its official website for your operating system.
2. Start Ollama. On Windows it commonly runs as a background application and exposes its local API at `http://127.0.0.1:11434`.
3. In PowerShell, download the model:

   ```powershell
   ollama pull qwen3:4b
   ollama list
   ```

4. Confirm it can answer a prompt:

   ```powershell
   ollama run qwen3:4b
   ```

   Type a short question and exit the interactive session when finished.
5. The backend defaults to `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_MODEL=qwen3:4b`. If Ollama runs elsewhere, update those values in `backend/.env`.
6. Chat uses the local Ollama `/api/chat` endpoint. The first response can be slower while the model loads; allow for the configured request timeout.

The model is local to your machine; the project does not install the model through `pip` or `npm`. Downloading it requires separate disk space and may take time.

## 3. Configure the backend

From the project root, go to the backend directory:

```powershell
cd app\backend
```

Create the local environment file if it does not already exist:

```powershell
Copy-Item .env.example .env
```

If `.env` already exists, edit it rather than overwriting it. Configure the following values in `backend/.env`:

```dotenv
MONGO_URL=mongodb://127.0.0.1:27017
DB_NAME=tn_notice_watch

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:4b

WEBHOOK_CRON_SECRET=replace_with_a_long_random_secret
ALLOWED_DOMAINS=tnpsc.gov.in,tnpscexams.in,annauniv.edu,aucoe.annauniv.edu,unom.ac.in,mkuniversity.ac.in
```

Notes:

- `MONGO_URL`: MongoDB connection URI.
- `DB_NAME`: database to use.
- `CORS_ORIGINS`: allowed frontend origins; include the exact local origin you use.
- `OLLAMA_BASE_URL` / `OLLAMA_MODEL`: Ollama server and model name.
- `WEBHOOK_CRON_SECRET`: secret for scheduled/cron endpoint authentication where configured. Use a unique random value; never publish it.
- `ALLOWED_DOMAINS`: comma-separated trusted university domains. `.gov.in` and `.nic.in` hosts are accepted by the scraper's built-in suffix rule; other institutions must be included explicitly.

**Important:** `server.py` accesses `MONGO_URL` and `DB_NAME` as required environment variables. If either is missing, backend import/startup fails. The `.env` file is loaded from the backend directory at startup. Do not commit `backend/.env`; keep `.env.example` free of secrets.

Create and activate a virtual environment (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install pytest pytest-asyncio
```

If PowerShell blocks activation because of the execution policy, use a process-scoped policy for that terminal only:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Do not use a global policy change unless you understand the security implications.

## 4. Install and run the backend

Ensure MongoDB is running and `backend/.env` is configured. From `app\backend` with `.venv` activated:

```powershell
python -m uvicorn server:app --reload --host 127.0.0.1 --port 8000
```

Expected local addresses:

- API root: `http://127.0.0.1:8000/api/`
- Interactive API documentation: `http://127.0.0.1:8000/docs`
- OpenAPI schema: `http://127.0.0.1:8000/openapi.json`

The root route is under the `/api` prefix. The application creates MongoDB indexes for source names, notification content hashes, and fetch timestamps during FastAPI startup.

Keep this terminal running. Use `Ctrl+C` to stop the backend.

## 5. Configure and run the frontend

Open a **new** PowerShell window. From the project root:

```powershell
cd app\frontend
```

Create `.env.local` from the template if desired:

```powershell
Copy-Item .env.example .env.local
```

Set the API URL in `frontend/.env.local`:

```dotenv
VITE_BACKEND_URL=http://127.0.0.1:8000
```

This value is the backend origin, **not** the `/api` URL; `src/lib/api.js` adds `/api` itself. Vite only exposes client-side variables prefixed with `VITE_`. Never put secrets in frontend environment variables.

Install packages and start Vite:

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser. Keep this terminal running. Stop with `Ctrl+C`.

Production build check:

```powershell
npm run build
```

To preview a built frontend locally:

```powershell
npm run preview
```

### Start-up order

1. Start MongoDB.
2. Start Ollama and ensure `qwen3:4b` is available.
3. Start the backend from `app\backend`.
4. Start the frontend from `app\frontend`.
5. Open the Vite URL and test the dashboard.

The dashboard can load only when the backend is reachable. Fetching notices also requires reachable and correctly configured source websites. AI chat requires Ollama to be running and the configured model to be present.

## 6. Configure official notice sources

Use the Sources panel/API to add each official listing page. Choose one of the supported modes:

- **`auto`**: discovers links whose visible text contains configured notice-related keywords. This is convenient for simple listing pages, but it may miss notices when sites use generic link text, scripts, unusual markup, or different terminology.
- **`html`**: use when the listing page needs explicit CSS selectors. Configure `list_selector`, `title_selector`, and `link_selector` after inspecting the current HTML structure of that official website.

For every source:

1. Confirm the listing URL is the official page.
2. Ensure the domain is allowed by the scraper's built-in government suffix rule or `ALLOWED_DOMAINS`.
3. Use the source's **test** action before activating it.
4. For selector-based scraping, verify the selectors against the live HTML.
5. Activate and verify the source before running a manual fetch.
6. Review fetch logs for extraction errors and zero-notice results.

The scraper supports HTML detail pages and PDF files with extractable text. Scanned/image-only PDFs may need OCR, which is not currently included. Source websites can change their HTML or block automated requests; source-specific maintenance may be required. Fetching should respect each site's terms, rate limits, and robots/access policies.

The scheduled job in `.emergent/crons.yml` describes a request to `POST {{BASE_URL}}/api/cron/fetch` every 30 minutes. This YAML is a scheduler definition, not a scheduler by itself: configure a compatible hosting/scheduling service, set `BASE_URL`, and configure the same cron secret expected by the backend. Do not expose the cron endpoint without its intended authentication.

## 7. Verify the application

With the backend running, open these URLs:

- `http://127.0.0.1:8000/api/` — should return service/status JSON.
- `http://127.0.0.1:8000/docs` — should display the FastAPI API documentation.
- `http://127.0.0.1:5173` — should display the React dashboard.

Then verify in the UI:

1. Dashboard statistics load without a backend connection error.
2. Add a trusted official source and run its source test.
3. Activate a verified source and trigger a manual fetch.
4. Review fetch logs for success/failure and notice counts.
5. Confirm fetched notices appear in the feed and open their official links.
6. Change a notice state (read/saved/archived) and confirm it persists after refreshing.
7. Open the assistant and ask a question that can be answered from a fetched notice.
8. Confirm the assistant response shows a Document Summary, supported Important Information, a concise Summary, and clickable source links. Unsupported fields should be omitted rather than shown as invented values or placeholders.
9. Check the backend terminal for MongoDB, scraper, or Ollama errors if any step fails.

### Chat response presentation

The backend sends `SYSTEM_PROMPT` together with the retrieved notice evidence to Ollama. The prompt asks for a concise Markdown response with these sections when appropriate:

- **Document Summary** — include the issuing organization, reference number, or description only when the retrieved documents provide them.
- **Important Information** — list only supported publication dates, deadlines, statuses, and other relevant facts.
- **Summary** — answer the user's question directly using the retrieved evidence.

Sections and fields without evidence are omitted; the model must not fill them with placeholders or invented details. Source URLs are returned as chat response metadata and rendered once beneath the answer as clickable links. The frontend uses `react-markdown` without raw-HTML support, and only HTTP(S) links are allowed.

If frontend dependencies were just updated, install them from `app\frontend`:

```powershell
npm ci
```

Restart the frontend development server after installing:

```powershell
npm run dev
```

An empty dashboard can simply mean no notices have been fetched yet; it is not automatically a frontend defect.

## Testing

### Backend tests

Install test tools in the backend virtual environment:

```powershell
cd app\backend
.\.venv\Scripts\Activate.ps1
python -m pip install pytest pytest-asyncio
```

Fast tests (no third-party live site required; the HTTP scraper test uses a local test server):

```powershell
python -m pytest tests/test_scraper_unit.py tests/test_scraper_http.py tests/test_api_contract.py -v
```

Run the complete backend test directory:

```powershell
python -m pytest tests -v
```

Tests that need live services require explicit configuration and may be skipped otherwise.

#### MongoDB integration test

Use a dedicated disposable test database. Start MongoDB, then run in the same PowerShell window:

```powershell
$env:TEST_MONGO_URL = "mongodb://127.0.0.1:27017"
$env:TEST_DB_NAME = "tn_notice_watch_test"
$env:MONGO_URL = $env:TEST_MONGO_URL
$env:DB_NAME = $env:TEST_DB_NAME
python -m pytest tests/test_mongodb_pipeline.py -v
```

Never point destructive/integration tests at a production database.

#### Live official website test

```powershell
$env:LIVE_SOURCE_URL = "https://www.tnpsc.gov.in/English/Notification.aspx"
$env:LIVE_SOURCE_NAME = "TNPSC live smoke test"
$env:LIVE_SOURCE_MODE = "auto"
python -m pytest tests/test_live_official_source.py -v
```

This test requires network access and can fail if the site is unavailable, changes markup, blocks requests, or contains no links the current discovery logic recognizes. For `html` mode, also configure `LIVE_LIST_SELECTOR`, `LIVE_TITLE_SELECTOR`, and `LIVE_LINK_SELECTOR` using real selectors from that page.

#### Live Ollama test

Make sure Ollama is running and `qwen3:4b` is installed:

```powershell
$env:TEST_OLLAMA = "1"
$env:OLLAMA_BASE_URL = "http://127.0.0.1:11434"
$env:OLLAMA_MODEL = "qwen3:4b"
python -m pytest tests/test_ollama_live.py -v
```

#### Full source → MongoDB → API → Ollama pipeline

This is an opt-in integration test requiring a live source, MongoDB, and Ollama:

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

If auto discovery does not work, configure `html` mode and the three CSS selector variables. Run only against a disposable test database.

### Frontend browser tests

From `app\frontend`:

```powershell
npm install
npm install --save-dev @playwright/test
npx playwright install chromium
```

Run deterministic dashboard tests (API is mocked):

```powershell
npx playwright test tests/e2e/dashboard.spec.js
```

Run tests against the real backend (backend and frontend must already be running):

```powershell
$env:BACKEND_URL = "http://127.0.0.1:8000"
$env:UI_BASE_URL = "http://127.0.0.1:5173"
npx playwright test tests/e2e/live-backend.spec.js
```

Run all configured Playwright tests:

```powershell
npx playwright test
```

The deterministic tests validate browser rendering/interactions against mock responses; they do not prove that MongoDB, official websites, or Ollama are available. The live-backend test checks the UI/backend integration but should be complemented by the opt-in backend integration tests above.

## API overview

The backend mounts routes under `/api`:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/` | Service health/status |
| `GET` | `/api/stats` | Dashboard counts and category statistics |
| `GET` | `/api/notifications` | List/filter notices |
| `GET` | `/api/notifications/{notif_id}` | Retrieve one notice |
| `PATCH` | `/api/notifications/{notif_id}/state` | Change notice state |
| `POST` | `/api/notifications/fetch` | Trigger a manual fetch |
| `GET` | `/api/sources` | List configured sources |
| `POST` | `/api/sources` | Add a source |
| `PATCH` | `/api/sources/{source_id}` | Update source configuration/status |
| `DELETE` | `/api/sources/{source_id}` | Delete a source |
| `POST` | `/api/sources/{source_id}/test` | Test a source |
| `GET` | `/api/fetch-logs` | List fetch logs |
| `POST` | `/api/chat` | Ask the AI assistant |
| `GET` | `/api/chat/history` | Retrieve chat history if available |
| `POST` | `/api/cron/fetch` | Scheduled fetch hook |
| `POST` | `/api/seed` | Seed/demo helper; use cautiously |

Use `/docs` for the actual request schemas, response models, and any authentication requirements. The backend API is the source of truth if this table and runtime behaviour ever differ.

## Troubleshooting

### `No module named uvicorn`

Activate the backend virtual environment and install dependencies from the correct directory:

```powershell
cd app\backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn server:app --reload --host 127.0.0.1 --port 8000
```

If the install fails, read the first pip error; verify your Python version and architecture. Python 3.11/3.12 are recommended as a troubleshooting baseline.

### Backend fails at startup with missing `MONGO_URL` or `DB_NAME`

Confirm `app\backend\.env` exists and contains both settings. Run Uvicorn from `app\backend` and ensure the file was copied from `.env.example`. Do not paste secret values into public issue reports.

### MongoDB connection errors

- Confirm the MongoDB service/process is running.
- Check the URI and port (`27017` by default).
- Confirm the test database name is not accidentally the production database.
- If using a remote cluster, use its correct URI, credentials, network allowlist, and TLS configuration.

### `ollama` command not found / chat fails

- Install Ollama and reopen PowerShell after installation.
- Run `ollama list` and verify `qwen3:4b` is present.
- Check the Ollama API at `http://127.0.0.1:11434`.
- Ensure `OLLAMA_BASE_URL` matches the server location.
- Allow extra time for initial model loading; inspect the backend terminal for timeout/HTTP errors.

### Frontend says the backend is unreachable / CORS error

- Start the backend first and confirm `http://127.0.0.1:8000/api/` responds.
- Set `VITE_BACKEND_URL=http://127.0.0.1:8000` in `frontend/.env.local`.
- Restart Vite after changing environment variables.
- Ensure `CORS_ORIGINS` in `backend/.env` includes the frontend's exact origin, such as `http://127.0.0.1:5173` or `http://localhost:5173`.

### Vite cannot load `/src/index.js`

This repository's entry file is **`frontend/src/index.jsx`**. Check `frontend/index.html` and make sure its module script points to `/src/index.jsx`, not `/src/index.js`. Do not rename JSX-bearing files to `.js` unless Vite is configured to parse JSX in that extension.

### JSX parse/import-analysis error

Check the exact filename shown in the Vite error. JSX should be in `.jsx` files (the app components in this repository use `.jsx`). Also check for malformed JSX, missing closing tags/braces, and imports that do not match real filenames.

### Source test returns zero notices

- Check the source URL and domain allowlist.
- Inspect whether listing links contain recognizable notice keywords (`auto` mode).
- Use `html` mode with verified CSS selectors when needed.
- Check whether links redirect to a trusted official domain and whether detail pages return HTML or text-based PDF.
- Review backend logs for skipped links and extraction errors.

### No notices or AI answers appear

Fetch notices first. Chat is grounded in notice evidence, so it may not be able to answer questions about notices that are absent from the database. Check MongoDB connection, API response, Ollama status, and the browser console.

## Security and operational notes

- Never commit `backend/.env`, credentials, cron secrets, or other private configuration. Keep `.env.example` populated only with safe placeholders.
- Do not expose the Ollama API, MongoDB, or development server directly to the public internet without appropriate controls.
- The source allowlist is a safety boundary, not a guarantee that every notice is accurate or current. Review official links and dates.
- Scraping can be brittle; respect source policies and use reasonable request frequency.
- The cron YAML is a deployment/scheduler configuration stub; it does not run on its own.
- Use a dedicated test database for integration tests.
- Add authentication and authorization before deploying source-management, state-changing, seed, or cron endpoints for multiple users.
- Avoid treating AI-generated answers as authoritative when deadlines or eligibility are important. The assistant should link users to the official notice for confirmation.

## Current limitations and future improvements

### Current limitations visible from the code structure

- Scraping depends on live site markup, keywords, and optional CSS selectors; websites can change without notice.
- PDF extraction uses text extraction, not OCR for scanned documents.
- Automatic categorization and date parsing are rule-based and may misclassify unusual titles or date formats.
- `qwen3:4b` responses depend on the model, available notice content, and local hardware; model output can be incomplete or incorrect.
- Local setup requires independently running MongoDB and Ollama services.
- Browser mock tests, backend unit tests, and opt-in live integration tests prove different things; all layers must be run to establish end-to-end confidence.
- The scheduled-fetch YAML needs an external scheduler/host configuration.
- This README is based on repository source inspection, not a successful execution of all services on every target machine.

### Recommended improvements

1. **Reliability of scraping**
   - Add per-source rate limits, retries with exponential backoff, conditional requests (`ETag`/`Last-Modified`), and clearer timeouts.
   - Add source-specific parsers and fixtures for important institutions.
   - Detect markup changes and alert when a source repeatedly produces zero notices.
   - Add OCR support for scanned PDFs and better handling of DOC/DOCX attachments if required.
2. **Notice quality**
   - Normalize dates and time zones, store closing deadlines separately, and flag expired notices.
   - Improve categorization with tested rules or a lightweight classifier.
   - Preserve source page, canonical URL, extraction timestamp, and extraction diagnostics for traceability.
3. **AI assistant**
   - Add retrieval-augmented generation (RAG) using text chunking and vector/full-text search instead of relying only on a small set of notice records.
   - Require citations to notice IDs/official URLs and provide an explicit “not found in available notices” answer.
   - Add tests for groundedness, prompt-injection resistance in notice content, and incorrect deadline answers.
   - Add conversation persistence with retention controls if long-lived history is needed.
4. **Security**
   - Add authentication/roles, CSRF protections where applicable, request rate limits, audit trails, and stricter cron authentication.
   - Validate source URLs against SSRF risks, including private/internal IP ranges and DNS/redirect edge cases, and apply outbound network controls.
   - Keep dependencies updated and run dependency/security scans.
5. **Production architecture**
   - Move scraping to a background queue/worker so long fetches do not block HTTP requests.
   - Add health/readiness endpoints that test MongoDB and Ollama separately.
   - Add structured logs, metrics, alerts, backups, and documented recovery procedures.
   - Configure production CORS, TLS/reverse proxy, environment-based settings, and deployment automation.
6. **Testing and maintainability**
   - Add CI to run linting, type/static checks, backend tests, frontend build, and Playwright tests.
   - Add more API integration tests for validation, authentication, source failures, and concurrent fetches.
   - Add frontend lint/format scripts and pin/test a supported Node/Python version matrix.
   - Keep test data isolated and make live tests report clear skip reasons and service prerequisites.
7. **User experience**
   - Add pagination, richer filters, deadline reminders, notification subscriptions, and export options.
   - Show each source's last successful fetch, next scheduled fetch, and source-health history.
   - Improve accessibility, mobile layout, and loading/error/empty states.

## License and attribution

No license terms are asserted by this README. Add a `LICENSE` file and acknowledge any third-party libraries, icons, model licences, and source-site terms before distributing or deploying the application.
