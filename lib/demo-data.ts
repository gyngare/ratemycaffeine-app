// Placeholder data for local development without Supabase. Never used in production.
// Names are deliberately generic so nobody mistakes them for real cafes.
import { AREAS } from "./areas";
import type { Cafe, Category, Checkin, Drink } from "./types";

const DRINK_TEMPLATES: { name: string; category: Category; price: number }[] = [
  { name: "Es kopi susu aren", category: "es-kopi-susu", price: 27000 },
  { name: "Iced latte", category: "latte", price: 36000 },
  { name: "Long black", category: "americano", price: 31000 },
  { name: "V60 single origin", category: "manual-brew", price: 43000 },
  { name: "Iced matcha latte", category: "matcha", price: 39000 },
];

// Small deterministic PRNG so demo numbers are stable across reloads.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const rand = rng(42);
const pct = () => Math.round(35 + rand() * 60);

export const demoCafes: Cafe[] = AREAS.flatMap((area, ai) =>
  [0, 1].map((i) => {
    const n = ai * 2 + i + 1;
    return {
      id: `demo-${n}`,
      place_id: `demo-${n}`,
      name: `Demo cafe ${n}`,
      address: `${area.name}, Jakarta Selatan`,
      area: area.id,
      lat: area.lat + (rand() - 0.5) * 0.008,
      lng: area.lng + (rand() - 0.5) * 0.008,
      google_rating: Math.round((4 + rand() * 0.9) * 10) / 10,
      google_rating_count: Math.round(80 + rand() * 900),
      photo_name: null,
      wfc_score: pct(),
      wifi_score: pct(),
      plugs_score: pct(),
      quiet_score: pct(),
      score_confidence: (["low", "medium", "high"] as const)[n % 3],
      score_summary:
        "Demo summary. Connect Supabase and run the scoring script to see real estimates from reviews.",
      checkin_count: Math.round(rand() * 14),
      claimed_by: null,
      instagram: null,
    };
  })
);

export const demoDrinks: Drink[] = demoCafes.flatMap((cafe, ci) =>
  DRINK_TEMPLATES.filter((_, ti) => (ci + ti) % 2 === 0 || ti === 0).map((t, ti) => {
    const battles = Math.round(rand() * 23);
    return {
      id: `${cafe.id}-d${ti}`,
      cafe_id: cafe.id,
      name: t.name,
      category: t.category,
      price_idr: t.price + Math.round(rand() * 6) * 1000,
      elo: Math.round(1440 + rand() * 130),
      battles,
      wins: Math.round(battles * rand()),
      source: "reviews" as const,
      cafe_name: cafe.name,
      area: cafe.area,
      photo_name: null,
    };
  })
);

export const demoCheckins: (Checkin & { user_email: string })[] = [];
