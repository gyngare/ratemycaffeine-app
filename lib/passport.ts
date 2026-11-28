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

export type Badge = { id: string; title: string; description: string; earned: boolean; progress: string };

/** Longest run of check-ins that fit inside any 7 day window. */
function bestWeek(checkins: Checkin[]) {
  const times = checkins.map((c) => new Date(c.created_at).getTime()).sort((a, b) => a - b);
  let best = 0;
  for (let i = 0, j = 0; j < times.length; j++) {
    while (times[j] - times[i] > 7 * 864e5) i++;
    best = Math.max(best, j - i + 1);
  }
  return best;
}

/** Small goals that give people a reason to come back. Earned state is computed, never stored. */
export function passportBadges(checkins: Checkin[], photos: number): Badge[] {
  const cafes = new Set(checkins.map((c) => c.cafe_id)).size;
  const areas = new Set(checkins.map((c) => c.area)).size;
  const week = bestWeek(checkins);
  // Jakarta time: UTC+7.
  const lateOnes = checkins.filter((c) => (new Date(c.created_at).getUTCHours() + 7) % 24 >= 19).length;
  const goal = (id: string, title: string, description: string, have: number, need: number): Badge => ({
    id,
    title,
    description,
    earned: have >= need,
    progress: `${Math.min(have, need)}/${need}`,
  });
  return [
    goal("first", "First stamp", "Check in at any cafe", checkins.length, 1),
    goal("explorer", "Explorer", "Check in at 5 different cafes", cafes, 5),
    goal("hopper", "Area hopper", "Work from 3 different areas", areas, 3),
    goal("focus-week", "Focus week", "3 check ins within one week", week, 3),
    goal("photographer", "Photographer", "Share a photo with a check in", photos, 1),
    goal("regular", "Regular", "10 check ins in total", checkins.length, 10),
    goal("night-owl", "Night owl", "Check in after 7 pm", lateOnes, 1),
    goal("jaksel", "All of Jaksel", `Check in at all ${AREAS.length} areas`, areas, AREAS.length),
  ];
}