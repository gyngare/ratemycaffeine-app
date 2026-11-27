import { AREAS } from "./areas";
import type { Category, Checkin } from "./types";

const PERSONA: Record<Category, string> = {
  "es-kopi-susu": "kopi susu loyalist",
  latte: "latte regular",
  americano: "black coffee purist",
  "manual-brew": "pour over nerd",
  matcha: "matcha devotee",
  "non-coffee": "non coffee rebel",
  other: "cafe explorer",
};

const mode = <T,>(xs: T[]): T | null => {
  const counts = new Map<T, number>();
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1);
  let best: T | null = null;
  let max = 0;
  for (const [k, v] of counts) if (v > max) [best, max] = [k, v];
  return best;
};

export function passportSummary(checkins: Checkin[], year = new Date().getFullYear()) {
  const stamps = AREAS.map((a) => ({ ...a, visits: checkins.filter((c) => c.area === a.id).length }));
  const topArea = mode(checkins.map((c) => c.area));
  const topCategory = mode(checkins.map((c) => c.drink_category).filter((c): c is Category => !!c));
  const areaLabel = AREAS.find((a) => a.id === topArea)?.name;
  const persona = checkins.length
    ? `${areaLabel ?? "Jaksel"} ${PERSONA[topCategory ?? "other"]}`
    : "New in town";

  const thisYear = checkins.filter((c) => new Date(c.created_at).getFullYear() === year);
  const topCafeId = mode(thisYear.map((c) => c.cafe_id));
  return {
    stamps,
    areasVisited: stamps.filter((s) => s.visits > 0).length,
    cafesVisited: new Set(checkins.map((c) => c.cafe_id)).size,
    total: checkins.length,
    persona,
    year,
    yearCheckins: thisYear.length,
    yearMonths: new Set(thisYear.map((c) => new Date(c.created_at).getMonth())).size,
    yearTopCafe: thisYear.find((c) => c.cafe_id === topCafeId)?.cafe_name ?? null,
  };
}
