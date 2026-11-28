import { expect, test } from "@playwright/test";
import { AUTH_FILE } from "./global-setup";

/**
 * Touch flows on two representative phones. Requests that would write to the database are
 * intercepted and answered here, so running the suite never adds votes, check ins or saves.
 * Runs on iPhone 15 and Pixel 7 only (see testIgnore in playwright.config.ts).
 */

test("area chip responds on tap, before results arrive", async ({ page }) => {
  await page.goto("/cafes");
  await page.waitForLoadState("networkidle"); // tap after hydration, like a person who just looked at the page
  const chip = page.getByRole("navigation", { name: "Filter by area" }).getByRole("link", { name: "Kemang" });
  // Measure inside the page, from the tap to the chip lighting up (Doherty threshold: under 400ms).
  await page.evaluate(() => {
    const w = window as unknown as { __tap?: number; __lit?: number };
    document.addEventListener("click", () => (w.__tap ??= performance.now()), { capture: true, once: true });
    new MutationObserver(() => {
      const a = document.querySelector('nav[aria-label="Filter by area"] a[aria-current]');
      if (a?.textContent === "Kemang") w.__lit ??= performance.now();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  });
  await chip.tap();
  await expect(chip).toHaveAttribute("aria-current", "page", { timeout: 2000 });
  const ms = await page.evaluate(() => {
    const w = window as unknown as { __tap?: number; __lit?: number };
    return (w.__lit ?? Infinity) - (w.__tap ?? 0);
  });
  expect(ms, "chip highlights within 400ms of the tap").toBeLessThan(400);
  await expect(page).toHaveURL(/area=kemang/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kemang");
});

test("bottom tab bar switches pages and lights the tab at once", async ({ page }) => {
  await page.goto("/cafes");
  await page.waitForLoadState("networkidle");
  const tabs = page.getByRole("navigation", { name: "Main" });
  await expect(tabs).toBeVisible();
  await tabs.getByRole("link", { name: "Battle" }).tap();
  await expect(tabs.getByRole("link", { name: "Battle" })).toHaveAttribute("aria-current", "page", { timeout: 400 });
  await expect(page).toHaveURL(/\/battle/);
  await tabs.getByRole("link", { name: "Check in at a cafe" }).tap();
  await expect(page).toHaveURL(/checkin=1/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Which cafe are you at");
});

test("filter sheet opens from the bottom and applies", async ({ page }) => {
  await page.goto("/cafes");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /^Filters/ }).tap();
  const sheet = page.getByRole("dialog", { name: "Filter cafes" });
  await expect(sheet).toBeVisible();
  // The sheet sits at the bottom of the screen, in thumb reach.
  const box = await sheet.boundingBox();
  const vh = page.viewportSize()!.height;
  expect(box!.y + box!.height).toBeGreaterThan(vh - 4);
  await sheet.getByRole("radio", { name: "Compact list" }).tap();
  await sheet.getByRole("button", { name: "Show cafes" }).tap();
  await expect(page).toHaveURL(/view=list/);
  await expect(sheet).toBeHidden();
});

test("scrolling to the end loads more cafes by itself", async ({ page }) => {
  await page.goto("/cafes?view=list");
  await page.waitForLoadState("networkidle");
  const cards = page.locator('section[aria-label="Cafes"] ul > li a[href^="/cafes/"]');
  const before = await cards.count();
  test.skip(before < 24, "needs more than one page of cafes");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page).toHaveURL(/show=48/, { timeout: 10_000 });
  await expect.poll(() => cards.count(), { timeout: 10_000 }).toBeGreaterThan(before);
});

test("battle vote advances to the next round", async ({ page }) => {
  await page.route("**/api/battles", (route) =>
    route.request().method() === "POST" ? route.fulfill({ json: { ok: true } }) : route.continue()
  );
  await page.goto("/battle");
  await page.waitForLoadState("networkidle");
  const cards = page.getByRole("button", { name: /^Vote for/ });
  await expect(cards.first()).toBeVisible();
  await expect(page.getByText("Daily battle 1 of 5")).toBeVisible();
  await cards.first().tap();
  await expect(page.getByText("Daily battle 2 of 5")).toBeVisible({ timeout: 8000 });
});

test.describe("signed in", () => {
  test.use({ storageState: AUTH_FILE });

  test("check in with a photo reaches the success screen", async ({ page }) => {
    await page.route("**/api/checkins", (route) =>
      route.request().method() === "POST" ? route.fulfill({ json: { ok: true, id: "00000000-0000-0000-0000-000000000000", cafeName: "Test", photoSaved: true } }) : route.continue()
    );
    await page.goto("/cafes?checkin=1");
    await page.waitForLoadState("networkidle");
    await page.locator('ul a[href^="/checkin?cafe="]').first().tap();
    await expect(page).toHaveURL(/\/checkin\?cafe=/);
    // Phones show one step at a time: the rating and the three setup answers move on by themselves.
    await expect(page.getByRole("progressbar", { name: "Step 1 of 4" })).toBeVisible();
    await page.getByRole("radiogroup", { name: "Rating" }).getByRole("radio").nth(3).tap();
    await expect(page.getByRole("progressbar", { name: "Step 2 of 4" })).toBeVisible();
    for (const label of ["Wifi worked well", "Found a free plug", "Quiet enough to focus"]) {
      await page.getByRole("group", { name: label }).getByRole("button", { name: "Yes" }).tap();
    }
    await expect(page.getByRole("progressbar", { name: "Step 3 of 4" })).toBeVisible();
    await page.getByRole("button", { name: "Skip" }).tap();
    await expect(page.getByRole("progressbar", { name: "Step 4 of 4" })).toBeVisible();
    await page.locator('input[type="file"]:not([capture])').setInputFiles("tests/mobile/fixtures/cafe.png");
    await page.getByRole("button", { name: "Check in", exact: true }).last().tap();
    await expect(page.getByRole("heading", { name: /Checked in at/ })).toBeVisible();
  });

  test("save a cafe toggles at once", async ({ page }) => {
    await page.route("**/api/cafes/*/save", (route) => route.fulfill({ json: { saved: true } }));
    await page.goto("/cafes");
    await page.locator('ul a[href^="/cafes/"]').first().tap();
    const save = page.getByRole("button", { name: /Save to your spots/ });
    await save.tap();
    await expect(page.getByRole("button", { name: /Saved to your spots/ })).toBeVisible({ timeout: 1000 });
  });
});
