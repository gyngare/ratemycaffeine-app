export const CATEGORIES = [
  { id: "es-kopi-susu", label: "Es kopi susu" },
  { id: "latte", label: "Latte" },
  { id: "americano", label: "Americano" },
  { id: "manual-brew", label: "Manual brew" },
  { id: "matcha", label: "Matcha" },
  { id: "non-coffee", label: "Non coffee" },
  { id: "other", label: "Other" },
] as const;

export type Category = (typeof CATEGORIES)[number]["id"];

export const categoryLabel = (id: string) =>
  CATEGORIES.find((c) => c.id === id)?.label ?? id;

export const isCategory = (v: unknown): v is Category =>
  CATEGORIES.some((c) => c.id === v);

export type Cafe = {
  id: string;
  place_id: string;
  name: string;
  address: string | null;
  area: string;
  lat: number;
  lng: number;
  google_rating: number | null;
  google_rating_count: number;
  photo_name: string | null;
  wfc_score: number | null;
  wifi_score: number | null;
  plugs_score: number | null;
  quiet_score: number | null;
  score_confidence: "low" | "medium" | "high" | null;
  score_summary: string | null;
  checkin_count: number;
  claimed_by: string | null;
  instagram: string | null;
  /** OpenStreetMap opening_hours syntax, for example "Mo-Fr 08:00-22:00; Sa-Su 09:00-23:00". */
  opening_hours?: string | null;
  distance_m?: number;
};

export type Drink = {
  id: string;
  cafe_id: string;
  name: string;
  category: Category;
  price_idr: number | null;
  elo: number;
  battles: number;
  wins: number;
  source: "reviews" | "owner" | "user";
  cafe_name: string;
  area: string;
  photo_name: string | null;
};

export type KopiSusuRow = {
  area: string;
  drinks: number;
  avg_price_idr: number | null;
  avg_elo: number;
  best_elo: number;
};

export type Checkin = {
  id: string;
  cafe_id: string;
  rating: number;
  created_at: string;
  cafe_name: string;
  area: string;
  drink_name: string | null;
  drink_category: Category | null;
};

/** A photo in a cafe gallery, as one viewer sees it. */
export type CafePhoto = {
  id: string;
  cafe_id: string;
  url: string;
  source: "checkin" | "owner";
  likes: number;
  liked: boolean;
  mine: boolean;
  created_at: string;
};

/** A check-in with every answer, as its author sees it when editing. */
export type OwnCheckin = {
  id: string;
  cafe_id: string;
  cafe_name: string;
  area: string;
  drink_id: string | null;
  rating: number;
  wifi_ok: boolean | null;
  plugs_ok: boolean | null;
  quiet_ok: boolean | null;
  photo_path: string | null;
  created_at: string;
};

export type MenuItem = { name: string; category: Category; price_idr: number | null };

/** Minimum battles before a drink appears on the leaderboard. */
export const MIN_BATTLES = 3;
