import { expect, test } from "@playwright/test";
import { AUTH_FILE } from "./global-setup";

/**
 * The installed home screen app draws edge to edge on iPhones: 59px of status bar at the top and 34px
 * of home indicator at the bottom. Browsers on a PC report 0 for those, so this test sets the same
 * values through the --sat / --sab variables the layout uses, then checks that nothing fixed covers
 * the page's first heading.
 */
test.skip(({ isMobile }) => !isMobile, "phones only");

const ROUTES = ["/", "/cafes", "/battle", "/leaderboard", "/passport", "/privacy", "/cafes?checkin=1"];

test.use({ storageState: AUTH_FILE });

for (const path of ROUTES) {
  test(`notch: header clears the first heading on ${path}`, async ({ page }) => {
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        document.documentElement.style.setProperty("--sat", "59px");
        document.documentElement.style.setProperty("--sab", "34px");
      });
    });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const r = await page.evaluate(() => {
      const header = document.querySelector("header")!.getBoundingClientRect();
      const h1 = document.querySelector("main h1, main h2")!.getBoundingClientRect();
      const nav = document.querySelector('nav[aria-label="Main"]')?.getBoundingClientRect();
      return { headerTop: header.top, headerBottom: header.bottom, h1Top: h1.top, navBottom: nav?.bottom ?? null, vh: innerHeight };
    });
    expect(r.headerTop, "header sits below the status bar").toBeGreaterThanOrEqual(59);
    expect(r.h1Top, "first heading starts below the header").toBeGreaterThanOrEqual(r.headerBottom);
    if (r.navBottom != null) expect(r.navBottom, "tab bar reaches the bottom edge").toBeGreaterThanOrEqual(r.vh - 1);
  });
}
