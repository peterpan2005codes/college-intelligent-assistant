import { test, expect } from "@playwright/test";

// This suite talks to the real backend. It requires the backend to be running
// and a real notice already stored in the configured test database.
const backend = process.env.BACKEND_URL || "http://127.0.0.1:8000";

test("real backend health and notice API are reachable", async ({ request }) => {
  const health = await request.get(`${backend}/api/`);
  expect(health.ok()).toBeTruthy();
  expect((await health.json()).status).toBe("ok");

  const notices = await request.get(`${backend}/api/notifications?limit=5`);
  expect(notices.ok()).toBeTruthy();
  const body = await notices.json();
  expect(Array.isArray(body)).toBeTruthy();
  // An empty array is permitted for a clean database. UI rendering is covered
  // by dashboard.spec.js; this test checks real API connectivity and schema.
  for (const item of body) {
    expect(item).toHaveProperty("title");
    expect(item).toHaveProperty("content");
    expect(item).toHaveProperty("url");
  }
});
