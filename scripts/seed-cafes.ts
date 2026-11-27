/**
 * Pre-load Jakarta Selatan cafes from Google Places API (New) into Supabase.
 *
 *   pnpm seed:cafes                 # all areas
 *   pnpm seed:cafes --area=kemang   # one area
 *   pnpm seed:cafes --dry-run       # fetch and print, no writes
 *   pnpm seed:cafes --from-cache    # reuse the last fetch from .cache/, no Google calls
 *   pnpm seed:cafes --min-reviews=100
 *   pnpm seed:cafes --max-calls=600 # default cap is 300 billed calls per run
 *
 * Every fetch is cached to .cache/places-<area|all>.json, because a full sweep is ~2,000 billed calls.
 * Needs GOOGLE_MAPS_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env or .env.local.
 * Nearby Search returns at most 20 places per call, so any circle that comes back full is
 * split into four smaller circles until results stop saturating.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { AREAS, nearestArea } from "../lib/areas.ts";

const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"] as const;
  })
);
const dryRun = args.has("dry-run");
/** Places with fewer Google reviews are mostly tiny stalls with too little to score. */
const MIN_REVIEWS = Number(args.get("min-reviews") ?? 50);
const SKIP_NAME = /\b(warung|warkop)\b/i;
const CACHE_DIR = ".cache";

function need(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name}. Add it to .env or .env.local.`);
    process.exit(1);
  }
  return v;
}

const GOOGLE_KEY = need("GOOGLE_MAPS_API_KEY");
const supabase = dryRun
  ? null
  : createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false },
    });

type Place = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  photos?: { name: string }[];
  businessStatus?: string;
};

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.photos",
  "places.businessStatus",
].join(",");

let calls = 0;
/** Hard stop on billed Google calls per run. Raise with --max-calls=N when you mean to. */
const MAX_CALLS = Number(args.get("max-calls") ?? 300);

async function nearby(lat: number, lng: number, radius: number): Promise<Place[]> {
  if (calls >= MAX_CALLS) return [];
  calls++;
  const res = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": GOOGLE_KEY,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      includedTypes: ["cafe", "coffee_shop"],
      maxResultCount: 20,
      languageCode: "id",
      regionCode: "ID",
      locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius } },
    }),
  });
  if (!res.ok) throw new Error(`Places ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { places?: Place[] };
  return data.places ?? [];
}

/** Search a circle; split it when it is saturated (20 results). */
async function sweep(lat: number, lng: number, radius: number, out: Map<string, Place>) {
  const places = await nearby(lat, lng, radius);
  for (const p of places) out.set(p.id, p);
  if (places.length >= 20 && radius > 150) {
    const r = radius / 2;
    const dLat = r / 111_320;
    const dLng = r / (111_320 * Math.cos((lat * Math.PI) / 180));
    for (const [sy, sx] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      await sweep(lat + sy * dLat, lng + sx * dLng, r * 1.15, out);
    }
  }
}

async function main() {
  const only = args.get("area");
  const areas = only ? AREAS.filter((a) => a.id === only) : AREAS;
  if (!areas.length) throw new Error(`Unknown area "${only}". Options: ${AREAS.map((a) => a.id).join(", ")}`);

  const cacheFile = join(CACHE_DIR, `places-${only ?? "all"}.json`);
  let places: Place[];
  if (args.has("from-cache")) {
    places = JSON.parse(await readFile(cacheFile, "utf8")) as Place[];
    console.log(`Loaded ${places.length} places from ${cacheFile} (no Google calls).`);
  } else {
    const found = new Map<string, Place>();
    for (const area of areas) {
      const before = found.size;
      // 3x3 grid of 500 m circles, ~720 m apart, around each area center.
      for (const dy of [-1, 0, 1]) {
        for (const dx of [-1, 0, 1]) {
          await sweep(area.lat + dy * 0.0065, area.lng + dx * 0.0065, 500, found);
        }
      }
      console.log(`${area.name}: +${found.size - before} places`);
    }
    if (calls >= MAX_CALLS) {
      console.warn(`Stopped at the ${MAX_CALLS} call cap, so some areas are incomplete. Use --max-calls=N to allow more.`);
    }
    places = [...found.values()];
    await mkdir(CACHE_DIR, { recursive: true });
    await writeFile(cacheFile, JSON.stringify(places));
    console.log(`${places.length} places from ${calls} Places calls, cached to ${cacheFile}.`);
  }

  const open = places.filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY" && p.displayName?.text);
  const kept = open.filter((p) => (p.userRatingCount ?? 0) >= MIN_REVIEWS && !SKIP_NAME.test(p.displayName!.text));
  console.log(`\n${open.length} open places, ${kept.length} kept (at least ${MIN_REVIEWS} Google reviews, no warung or warkop).`);
  for (const n of [0, 20, 50, 100, 200, 500]) {
    console.log(`  ${String(n).padStart(3)}+ reviews: ${open.filter((p) => (p.userRatingCount ?? 0) >= n).length}`);
  }

  const rows = kept
    .sort((a, b) => (b.userRatingCount ?? 0) - (a.userRatingCount ?? 0))
    .map((p) => ({
      place_id: p.id,
      name: p.displayName!.text,
      address: p.formattedAddress ?? null,
      area: nearestArea(p.location.latitude, p.location.longitude).id,
      lat: p.location.latitude,
      lng: p.location.longitude,
      google_rating: p.rating ?? null,
      google_rating_count: p.userRatingCount ?? 0,
      photo_name: p.photos?.[0]?.name ?? null,
      refreshed_at: new Date().toISOString(),
    }));

  const perArea = Object.fromEntries(AREAS.map((a) => [a.name, rows.filter((r) => r.area === a.id).length]));
  console.log("\nKept per area:", perArea);
  if (dryRun || !supabase) {
    const pick = ({ name, area, google_rating, google_rating_count }: (typeof rows)[number]) => ({ name, area, google_rating, reviews: google_rating_count });
    console.log("\nMost reviewed:");
    console.table(rows.slice(0, 15).map(pick));
    console.log("Fewest reviews that still pass:");
    console.table(rows.slice(-8).map(pick));
    console.log("Dry run, nothing saved. Next: pnpm seed:cafes --from-cache");
    return;
  }

  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase.from("cafes").upsert(rows.slice(i, i + 200), { onConflict: "place_id" });
    if (error) throw new Error(`Supabase upsert failed: ${error.message}`);
  }
  console.log("Saved. Next: pnpm score:cafes");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
