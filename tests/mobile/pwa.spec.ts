import { expect, test } from "@playwright/test";

/**
 * Install and offline checks. The service worker only runs in production builds, so these need
 * `next build && next start` and PW_BASE_URL pointing at it:
 *   PW_BASE_URL=http://localhost:3100 pnpm test:mobile pwa --project=pixel-7
 */
test.skip(!process.env.PW_BASE_URL, "needs a production server (PW_BASE_URL)");
test.skip(({ browserName }) => browserName !== "chromium", "service worker checks run in Chromium");

test("manifest and icons are installable", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.display).toBe("standalone");
  expect(m.start_url).toContain("/");
  expect(m.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
  for (const icon of m.icons) {
    const res = await request.get(icon.src);
    expect(res.status(), icon.src).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
  expect((await request.get("/sw.js")).status()).toBe(200);
});

test("works offline: visited pages from cache, others show the offline screen", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Reload once so the worker controls the page, then visit a page to cache it.
  await page.reload();
  await page.goto("/leaderboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);

  await context.setOffline(true);
  await page.waitForTimeout(300);
  await page.goto("/leaderboard");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Best");
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "No connection right now" })).toBeVisible();
  await context.setOffline(false);
});

test("never caches the passport", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.goto("/passport");
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await page.waitForTimeout(300); // let the offline switch reach the service worker
  await page.goto("/passport");
  await expect(page.getByRole("heading", { name: "No connection right now" })).toBeVisible();
  await context.setOffline(false);
});
