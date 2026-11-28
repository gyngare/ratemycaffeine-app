/**
 * Import Jakarta Selatan cafes from OpenStreetMap (free, no API key, no billing).
 *
 *   pnpm import:osm --dry-run       # fetch and print, no writes
 *   pnpm import:osm                 # fetch and save to Supabase
 *   pnpm import:osm --from-cache    # reuse the last fetch from .cache/osm-cafes.json
 *
 * Data © OpenStreetMap contributors, ODbL. The site footer credits OSM, which the license requires.
 * Uses one Overpass API request per run. Please keep it that way (fair use, shared public servers).
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { AREAS, distanceM, nearestArea } from "../lib/areas.ts";

const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"] as const;
  })
);
const dryRun = args.has("dry-run");
/** Places further than this from every area center are outside the launch zone. */
const MAX_DISTANCE_M = 2500;
/**
 * OSM tags plenty of non coffee places as amenity=cafe: food stalls (bakso, pempek, roti bakar, cendol),
 * bars and shisha lounges, warnet (internet cafes), and the odd mistake like a motorbike park.
 * No trailing \b so "Warung168spin" matches too.
 */
const SKIP_NAME =
  /\b(warung|warkop|warnet|bakso|pempek|cendol|roti bakar|beer|liquor|cigar|shisha|thai tea|parkir|circle k)|delivery only|berbagai macam/i;
/** Bubble tea and dessert kiosks are not places to sit and work, unless they also say coffee. */
const SKIP_CUISINE = new Set(["bubble_tea", "ice_cream", "dessert"]);
/** Same name within this distance is one place mapped twice. */
const DUPLICATE_M = 150;
const normalize = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
const CACHE_FILE = join(".cache", "osm-cafes.json");
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

function need(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name}. Add it to .env or .env.local.`);
    process.exit(1);
  }
  return v;
}

const supabase = dryRun
  ? null
  : createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false },
    });

type Element = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

/** Bounding box around all areas plus the import radius: south, west, north, east. */
function bbox() {
  const pad = MAX_DISTANCE_M / 111_320;
  const lats = AREAS.map((a) => a.lat);
  const lngs = AREAS.map((a) => a.lng);
  return [Math.min(...lats) - pad, Math.min(...lngs) - pad, Math.max(...lats) + pad, Math.max(...lngs) + pad]
    .map((n) => n.toFixed(5))
    .join(",");
}

async function fetchOsm(): Promise<Element[]> {
  const b = bbox();
  const query = `[out:json][timeout:90];
(
  nwr["amenity"="cafe"](${b});
  nwr["shop"="coffee"](${b});
);
out center tags;`;
  // Public servers get busy; retry with backoff and alternate between two free mirrors.
  let wait = 5_000;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const server = OVERPASS[(attempt - 1) % OVERPASS.length];
    const res = await fetch(server, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "ratemycaffeine-importer/1.0" },
      body: new URLSearchParams({ data: query }),
    }).catch(() => null);
    if (res?.ok) return ((await res.json()) as { elements: Element[] }).elements;
    const status = res ? `${res.status}` : "network error";
    if (attempt === 5 || (res && res.status < 500 && res.status !== 429)) {
      throw new Error(`Overpass ${status}: ${res ? (await res.text()).slice(0, 300) : ""}`);
    }
    console.warn(`${new URL(server).host} busy (${status}), retrying in ${wait / 1000}s`);
    await new Promise((r) => setTimeout(r, wait));
    wait *= 2;
  }
  throw new Error("unreachable");
}

function address(t: Record<string, string>): string | null {
  if (t["addr:full"]) return t["addr:full"].replace(/,\s*,/g, ",").trim();
  const street = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
  const parts = [street, t["addr:suburb"] ?? t["addr:subdistrict"], t["addr:city"]].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

function instagram(t: Record<string, string>): string | null {
  const raw = t["contact:instagram"] ?? t["instagram"];
  if (!raw) return null;
  const handle = raw.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@/, "");
  return /^[\w.]{1,30}$/.test(handle) ? `@${handle}` : null;
}

async function main() {
  let elements: Element[];
  if (args.has("from-cache")) {
    elements = JSON.parse(await readFile(CACHE_FILE, "utf8")) as Element[];
    console.log(`Loaded ${elements.length} places from ${CACHE_FILE}.`);
  } else {
    elements = await fetchOsm();
    await mkdir(".cache", { recursive: true });
    await writeFile(CACHE_FILE, JSON.stringify(elements));
    console.log(`Fetched ${elements.length} places from OpenStreetMap, cached to ${CACHE_FILE}.`);
  }

  const skipped = new Map<string, string[]>();
  const skip = (reason: string, name: string) => {
    skipped.set(reason, [...(skipped.get(reason) ?? []), name]);
    return null;
  };

  const candidates = elements
    .map((e) => {
      const t = e.tags ?? {};
      const lat = e.lat ?? e.center?.lat;
      const lng = e.lon ?? e.center?.lon;
      // OSM separates alternative values with ";", e.g. "Pandav Coffee;pandav coffe".
      const name = (t.name ?? t["name:en"] ?? t["name:id"])?.split(";")[0].trim();
      if (lat == null || lng == null || !name) return null;
      if (t["disused:amenity"] || t["abandoned:amenity"] || t.opening_hours === "closed") return skip("closed", name);
      if (t.shop && t.shop !== "coffee") return skip("shop, not a cafe", name);
      if (SKIP_NAME.test(name)) return skip("name", name);
      if (/ice cream/i.test(name) && !/coffee|kopi/i.test(name)) return skip("name", name);
      const cuisines = (t.cuisine ?? "").toLowerCase().split(";").map((c) => c.trim());
      if (cuisines.some((c) => SKIP_CUISINE.has(c)) && !cuisines.some((c) => c.startsWith("coffee"))) {
        return skip("bubble tea or dessert", name);
      }
      const area = nearestArea(lat, lng);
      if (distanceM(lat, lng, area.lat, area.lng) > MAX_DISTANCE_M) return null;
      return {
        place_id: `osm:${e.type}/${e.id}`,
        name,
        address: address(t),
        area: area.id,
        lat,
        lng,
        instagram: instagram(t),
        opening_hours: t.opening_hours?.trim() || null,
        refreshed_at: new Date().toISOString(),
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  // The same cafe is often mapped twice (a node plus a building, or two editors). Same name within
  // DUPLICATE_M counts as one place; keep the entry with more detail. Chain branches further apart stay separate.
  const detail = (r: (typeof candidates)[number]) => (r.address ? 2 : 0) + (r.instagram ? 1 : 0);
  const rows: typeof candidates = [];
  for (const r of [...candidates].sort((a, b) => detail(b) - detail(a))) {
    const key = normalize(r.name);
    const dupe = rows.find((k) => normalize(k.name) === key && distanceM(k.lat, k.lng, r.lat, r.lng) < DUPLICATE_M);
    if (dupe) skip("duplicate", r.name);
    else rows.push(r);
  }
  rows.sort((a, b) => a.name.localeCompare(b.name));

  for (const [reason, names] of skipped) {
    console.log(`Skipped ${names.length} (${reason}): ${[...new Set(names)].join(", ")}`);
  }

  const perArea = Object.fromEntries(AREAS.map((a) => [a.name, rows.filter((r) => r.area === a.id).length]));
  console.log(`\n${rows.length} cafes kept (within ${MAX_DISTANCE_M / 1000} km of an area).`);
  console.log("Per area:", perArea);
  console.log(
    `With address: ${rows.filter((r) => r.address).length}, with Instagram: ${rows.filter((r) => r.instagram).length}, with opening hours: ${rows.filter((r) => r.opening_hours).length}`
  );

  if (dryRun || !supabase) {
    console.table(rows.slice(0, 20).map(({ name, area, address }) => ({ name, area, address: address ?? "" })));
    console.log("Dry run, nothing saved. Next: pnpm import:osm --from-cache");
    return;
  }

  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase.from("cafes").upsert(rows.slice(i, i + 200), { onConflict: "place_id" });
    if (error) throw new Error(`Supabase upsert failed: ${error.message}`);
  }
  console.log(`Saved ${rows.length} cafes.`);

  // Remove OSM cafes from earlier imports that the current rules drop, unless people already used them.
  const keep = new Set(rows.map((r) => r.place_id));
  const { data: existing, error: listError } = await supabase.from("cafe_cards").select("id, place_id, name, checkin_count").like("place_id", "osm:%");
  if (listError) throw new Error(`Supabase list failed: ${listError.message}`);
  const stale = (existing ?? []).filter((c) => !keep.has(c.place_id));
  if (!stale.length) return;
  const { data: withDrinks, error: drinkError } = await supabase.from("drinks").select("cafe_id").in("cafe_id", stale.map((c) => c.id));
  if (drinkError) throw new Error(`Supabase drinks check failed: ${drinkError.message}`);
  const used = new Set((withDrinks ?? []).map((d) => d.cafe_id));
  const removable = stale.filter((c) => c.checkin_count === 0 && !used.has(c.id));
  if (removable.length) {
    const { error } = await supabase.from("cafes").delete().in("id", removable.map((c) => c.id));
    if (error) throw new Error(`Supabase delete failed: ${error.message}`);
  }
  console.log(`Removed ${removable.length} old entries: ${removable.map((c) => c.name).join(", ")}`);
  const keptUsed = stale.length - removable.length;
  if (keptUsed) console.log(`Kept ${keptUsed} old entries that already have check ins or drinks.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
