import type { Page, TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export const MIN_TAP = 44;

/** Start collecting layout shifts before the page loads. Call before page.goto. */
export async function trackLayoutShift(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}

export async function layoutShift(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __cls?: number }).__cls ?? 0);
}

export async function horizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const wide = [...document.querySelectorAll("body *")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || getComputedStyle(el).position === "fixed") return false;
        // Ignore content inside horizontal scrollers, which may extend past the edge on purpose.
        for (let p = el.parentElement; p; p = p.parentElement) {
          const o = getComputedStyle(p).overflowX;
          if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return false;
        }
        return r.right > width + 1 || r.left < -1;
      })
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 3).join(".")}`);
    return { overflow: document.documentElement.scrollWidth > width + 1, scrollWidth: document.documentElement.scrollWidth, width, wide };
  });
}

/**
 * Interactive elements smaller than 44 x 44. Exempt: links inline in running text (WCAG 2.5.8 exception),
 * elements hidden from everyone, and anything marked data-tap-exempt.
 */
export async function smallTapTargets(page: Page) {
  return page.evaluate((min) => {
    const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], label:has(input)';
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      if (el.closest("[data-tap-exempt], [aria-hidden=true], [inert]")) continue;
      if (el.matches("input[type=file].sr-only, .sr-only")) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (el.tagName === "A" && cs.display === "inline" && el.parentElement?.closest("p, li, span") && (el.parentElement?.textContent ?? "").trim().length > (el.textContent ?? "").trim().length + 10) continue;
      if (r.width < min || r.height < min) {
        const label = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("name") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
        out.push(`${Math.round(r.width)}x${Math.round(r.height)} <${el.tagName.toLowerCase()}> ${label}`);
      }
    }
    return [...new Set(out)];
  }, MIN_TAP);
}

export async function smallText(page: Page) {
  return page.evaluate(() => {
    const inputs = [...document.querySelectorAll<HTMLElement>("input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]), select, textarea")]
      .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
      .map((el) => `input ${getComputedStyle(el).fontSize} ${el.getAttribute("name") ?? el.id ?? el.getAttribute("placeholder") ?? ""}`);
    const tiny = new Set<string>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent?.trim();
      const el = n.parentElement;
      if (!t || !el || el.closest("[aria-hidden=true], .sr-only, svg")) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 12) tiny.add(`${size}px "${t.slice(0, 30)}"`);
    }
    return { inputs, tiny: [...tiny].slice(0, 10) };
  });
}

export async function a11y(page: Page) {
  const results = await new AxeBuilder({ page }).disableRules(["color-contrast"]).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.impact}: ${v.id} (${v.nodes.length}) ${v.help}`);
}

/** Bottom fixed UI must leave room for the last content and respect the home indicator. */
export async function bottomBarCoverage(page: Page) {
  return page.evaluate(async () => {
    // Scroll to the very end; infinite scroll may grow the page, so repeat until it stops growing.
    for (let i = 0, last = -1; i < 6 && last !== document.documentElement.scrollHeight; i++) {
      last = document.documentElement.scrollHeight;
      window.scrollTo(0, last);
      await new Promise((r) => setTimeout(r, 600));
    }
    const fixed = [...document.querySelectorAll<HTMLElement>("body *")].filter((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.position === "fixed" && r.height > 0 && r.bottom >= innerHeight - 2 && r.top > innerHeight / 2 && cs.pointerEvents !== "none";
    });
    if (!fixed.length) return null;
    const top = Math.min(...fixed.map((el) => el.getBoundingClientRect().top));
    const footer = document.querySelector("footer");
    const lastBottom = footer ? footer.getBoundingClientRect().bottom : document.body.getBoundingClientRect().bottom;
    return lastBottom > top + 1 ? `fixed UI at ${Math.round(top)}px covers content ending at ${Math.round(lastBottom)}px` : null;
  });
}

/** Attach a finding list to the report and soft fail, so one run shows every problem. */
export function report(testInfo: TestInfo, name: string, findings: string[] | string | null) {
  const list = !findings ? [] : Array.isArray(findings) ? findings : [findings];
  if (list.length) testInfo.annotations.push({ type: name, description: list.join(" | ") });
  return list;
}
