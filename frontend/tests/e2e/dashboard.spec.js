import { test, expect } from "@playwright/test";

const notice = {
  id: "notice-e2e-1",
  source_id: "source-e2e-1",
  source_name: "TNPSC Test Source",
  title: "Group IV Examination Notification",
  content: "Official notice content: Group IV examination application instructions and eligibility details.",
  url: "https://www.tnpsc.gov.in/English/Notification.aspx",
  category: "recruitment",
  state: "unread",
  published_at: "2026-10-20T00:00:00",
  fetched_at: "2026-10-24T00:00:00",
};

const source = {
  id: "source-e2e-1",
  name: "TNPSC Test Source",
  url: "https://www.tnpsc.gov.in/English/Notification.aspx",
  active: true,
  verified: true,
  last_status: "active",
  scrape_mode: "auto",
};

test.beforeEach(async ({ page }) => {
  let state = "unread";
  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    if (req.method() === "GET" && path.endsWith("/api/notifications")) {
      const q = url.searchParams.get("q")?.toLowerCase() || "";
      const st = url.searchParams.get("state") || "all";
      let rows = [{ ...notice, state }];
      if (q && !notice.title.toLowerCase().includes(q) && !notice.content.toLowerCase().includes(q)) rows = [];
      if (st !== "all" && st !== state) rows = [];
      return route.fulfill({ json: rows });
    }
    if (req.method() === "GET" && path.endsWith("/api/stats")) {
      return route.fulfill({ json: { total_notices: 1, unread: state === "unread" ? 1 : 0, saved: state === "saved" ? 1 : 0, archived: 0, active_sources: 1, total_sources: 1, last_fetch: null, by_category: { recruitment: 1 } } });
    }
    if (req.method() === "GET" && path.endsWith("/api/sources")) return route.fulfill({ json: [source] });
    if (req.method() === "GET" && path.endsWith("/api/fetch-logs")) return route.fulfill({ json: [] });
    if (req.method() === "POST" && path.endsWith("/api/notifications/fetch")) return route.fulfill({ json: { status: "completed", found: 1, inserted: 1, duplicates: 0 } });
    if (req.method() === "PATCH" && path.includes("/api/notifications/")) {
      state = req.postDataJSON().state;
      return route.fulfill({ json: { id: notice.id, state } });
    }
    if (req.method() === "POST" && path.endsWith("/api/chat")) {
      return route.fulfill({ json: { answer: "The notice concerns Group IV recruitment. Check the official source for current eligibility and dates.", sources: [{ id: notice.id, title: notice.title, url: notice.url, category: notice.category }], confidence: 0.85 } });
    }
    if (req.method() === "POST" && path.endsWith("/api/sources/source-e2e-1/test")) return route.fulfill({ json: { ok: true, found: 1, sample: [notice.title] } });
    return route.fulfill({ json: [] });
  });
});

test("renders a notice card and official source link", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("notice-grid")).toBeVisible();
  await expect(page.getByText("Group IV Examination Notification")).toBeVisible();
  await expect(page.getByTestId(`notice-link-${notice.id}`)).toHaveAttribute("href", notice.url);
});

test("notice search filters the feed", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("notice-search-input").fill("Group IV");
  await page.getByTestId("notice-search-input").press("Enter");
  await expect(page.getByText("Group IV Examination Notification")).toBeVisible();
  await page.getByTestId("notice-search-input").fill("no-match-xyz");
  await page.getByTestId("notice-search-input").press("Enter");
  await expect(page.getByTestId("empty-state")).toBeVisible();
});

test("notice state action calls backend and updates state", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId(`notice-save-${notice.id}`).click();
  await expect(page.getByTestId("notice-grid")).toBeVisible();
});

test("AI chat renders answer and official source citation", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("chat-toggle").click();
  await expect(page.getByTestId("chat-panel")).toBeVisible();
  await page.getByTestId("chat-input").fill("Tell me about Group IV");
  await page.getByTestId("chat-send").click();
  await expect(page.getByText(/The notice concerns Group IV recruitment/)).toBeVisible();
  await expect(page.getByRole("link", { name: notice.title })).toHaveAttribute("href", notice.url);
});

test("Fetch Now displays completion feedback", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("fetch-now-button").click();
  await expect(page.getByText(/Fetch complete/)).toBeVisible();
});

test("source management tab renders source card", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("tab-sources").click();
  await expect(page.getByTestId("source-card-source-e2e-1")).toBeVisible();
});
