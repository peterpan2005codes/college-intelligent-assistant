# Frontend browser test suite

The Playwright suite tests React rendering and interactions in a real browser. `dashboard.spec.js` stubs the API to make UI tests deterministic; `live-backend.spec.js` calls your running FastAPI backend.

## Install browser test dependencies

From `app/frontend`:

```powershell
npm install
npm install --save-dev @playwright/test
npx playwright install chromium
```

This installs Playwright and updates `package.json` and `package-lock.json` on your machine.

## Run deterministic UI tests

```powershell
npx playwright test tests/e2e/dashboard.spec.js
```

These tests cover notice cards, official links, search/empty states, saving a notice, opening AI chat, rendering the AI answer and citations, fetch feedback, and source management rendering. API responses are intentionally mocked, so these are UI tests, not proof that MongoDB/Ollama is live.

## Run against the real backend

Start MongoDB and Ollama if needed, start the backend in another PowerShell window, then start the frontend:

```powershell
# backend window
cd app\backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn server:app --reload --host 127.0.0.1 --port 8000
```

```powershell
# frontend window
cd app\frontend
npm run dev
```

In a third window:

```powershell
cd app\frontend
$env:BACKEND_URL = "http://127.0.0.1:8000"
$env:UI_BASE_URL = "http://127.0.0.1:5173"
npx playwright test tests/e2e/live-backend.spec.js
```

## Run all browser tests

```powershell
npx playwright test
```

To have Playwright start Vite automatically:

```powershell
$env:PLAYWRIGHT_START_WEB = "1"
npx playwright test tests/e2e/dashboard.spec.js
```

The real-backend suite checks backend reachability and response shape. It does not create production data or require a notice to exist.
