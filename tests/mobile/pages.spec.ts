import { expect, test, type Page } from "@playwright/test";
import { AUTH_FILE } from "./global-setup";
import { a11y, bottomBarCoverage, horizontalOverflow, layoutShift, report, smallTapTargets, smallText, trackLayoutShift } from "./checks";

/** Every page, on every phone size. Findings are soft failures, so one run lists everything. */
const PUBLIC = [
  { name: "home", path: "/" },
  { name: "cafes", path: "/cafes" },
  { name: "cafes-area", path: "/cafes?area=kemang" },
  { name: "cafes-checkin", path: "/cafes?checkin=1" },
  { name: "cafe-detail", path: "FIRST_CAFE" },
  { name: "battle", path: "/battle" },
  { name: "leaderboard", path: "/leaderboard" },
  { name: "passport-signed-out", path: "/passport" },
  { name: "login", path: "/login" },
  { name: "privacy", path: "/privacy" },
  { name: "terms", path: "/terms" },
  { name: "not-found", path: "/this-page-does-not-exist" },
];
const PRIVATE = [
  { name: "passport", path: "/passport" },
  { name: "checkin", path: "CHECKIN_FIRST_CAFE" },
];

let firstCafe: string | null = null;
async function resolve(page: Page, path: string) {
  if (!path.includes("FIRST_CAFE")) return path;
  if (!firstCafe) {
    await page.goto("/cafes");
    firstCafe = await page.locator('ul a[href^="/cafes/"]').first().getAttribute("href");
  }
  const id = firstCafe!.split("/").pop();
  return path === "FIRST_CAFE" ? firstCafe! : `/checkin?cafe=${id}`;
}

async function audit(page: Page, path: string, name: string) {
  const info = test.info();
  await trackLayoutShift(page);
  const res = await page.goto(path, { waitUntil: "load" });
  expect(res?.status() ?? 200, "page responds").toBeLessThan(500);
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(500);

  // Screenshot first: the bottom bar check scrolls to the end, which can load more cafes.
  await page.screenshot({ path: `tests/mobile/__screens__/${info.project.name}/${name}.png`, fullPage: true });
  const overflow = await horizontalOverflow(page);
  const taps = await smallTapTargets(page);
  const text = await smallText(page);
  const axe = await a11y(page);
  const cls = await layoutShift(page);
  const cover = await bottomBarCoverage(page);

  expect.soft(report(info, "overflow", overflow.overflow ? `scrollWidth ${overflow.scrollWidth} > ${overflow.width}: ${overflow.wide.join(", ")}` : null), "no horizontal overflow").toEqual([]);
  expect.soft(report(info, "tap targets < 44px", taps), "tap targets at least 44px").toEqual([]);
  expect.soft(report(info, "inputs < 16px (iOS zoom)", text.inputs), "inputs at least 16px").toEqual([]);
  expect.soft(report(info, "text < 12px", text.tiny), "no text under 12px").toEqual([]);
  expect.soft(report(info, "accessibility", axe), "no serious accessibility issues").toEqual([]);
  expect.soft(report(info, "layout shift", cls > 0.1 ? `CLS ${cls.toFixed(3)}` : null), "CLS under 0.1").toEqual([]);
  expect.soft(report(info, "bottom bar", cover), "fixed bottom UI leaves room").toEqual([]);
}

test.describe("public pages", () => {
  for (const r of PUBLIC) {
    test(r.name, async ({ page }) => audit(page, await resolve(page, r.path), r.name));
  }
});

test.describe("signed in pages", () => {
  test.use({ storageState: AUTH_FILE });
  for (const r of PRIVATE) {
    test(r.name, async ({ page }) => audit(page, await resolve(page, r.path), r.name));
  }
});
