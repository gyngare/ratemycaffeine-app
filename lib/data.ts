import "server-only";
import { db, usingDemoData } from "./db";
import { demoCafes, demoCheckins, demoDrinks } from "./demo-data";
import { distanceM } from "./areas";
import { PHOTO_BUCKET, STORED_PHOTO_PREFIX } from "./format";
import {
  MIN_BATTLES,
  type Cafe,
  type Category,
  type Checkin,
  type Drink,
  type KopiSusuRow,
  type MenuItem,
  type OwnCheckin,
} from "./types";

export { usingDemoData };

const escapeLike = (s: string) => s.replace(/[%_\\]/g, (c) => `\\${c}`);

function fail(context: string, error: { message: string } | null): never | void {
  if (error) throw new Error(`${context}: ${error.message}`);
}

/* ------------------------------------------------------------------ cafes */

export async function listCafes(opts: {
  area?: string;
  q?: string;
  lat?: number;
  lng?: number;
  limit?: number;
}): Promise<Cafe[]> {
  const { area, q, lat, lng, limit = 60 } = opts;
  const near = lat != null && lng != null;
  let rows: Cafe[];

  const client = db();
  if (client) {
    let query = client.from("cafe_cards").select("*");
    if (area) query = query.eq("area", area);
    if (q) query = query.ilike("name", `%${escapeLike(q)}%`);
    if (near) {
      // ~2.5 km box, refined by real distance below.
      query = query
        .gte("lat", lat - 0.023).lte("lat", lat + 0.023)
        .gte("lng", lng - 0.023).lte("lng", lng + 0.023);
    }
    const { data, error } = await query
      .order("wfc_score", { ascending: false, nullsFirst: false })
      .order("checkin_count", { ascending: false })
      .order("name")
      .limit(near ? 300 : limit);
    fail("listCafes", error);
    rows = (data ?? []) as Cafe[];
  } else if (usingDemoData()) {
    rows = demoCafes
      .filter((c) => !area || c.area === area)
      .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (b.wfc_score ?? 0) - (a.wfc_score ?? 0));
  } else {
    rows = [];
  }

  if (near) {
    rows = rows
      .map((c) => ({ ...c, distance_m: distanceM(lat, lng, c.lat, c.lng) }))
      .sort((a, b) => a.distance_m - b.distance_m);
  }
  return rows.slice(0, limit);
}

export async function getCafe(id: string): Promise<Cafe | null> {
  const client = db();
  if (client) {
    const { data, error } = await client.from("cafe_cards").select("*").eq("id", id).maybeSingle();
    if (error && error.code !== "22P02") fail("getCafe", error); // 22P02: not a uuid
    return (data as Cafe) ?? null;
  }
  return usingDemoData() ? demoCafes.find((c) => c.id === id) ?? null : null;
}

/** Rank of a cafe by work score within its area, for badges. */
export async function cafeAreaRank(cafe: Cafe): Promise<{ rank: number; total: number } | null> {
  if (cafe.wfc_score == null) return null;
  const inArea = await listCafes({ area: cafe.area, limit: 1000 });
  const scored = inArea.filter((c) => c.wfc_score != null);
  const rank = scored.findIndex((c) => c.id === cafe.id) + 1;
  return rank > 0 ? { rank, total: scored.length } : null;
}

export async function stats(): Promise<{ cafes: number; drinks: number; votes: number }> {
  const client = db();
  if (client) {
    const [c, d, b] = await Promise.all([
      client.from("cafes").select("id", { count: "exact", head: true }).not("wfc_score", "is", null),
      client.from("drinks").select("id", { count: "exact", head: true }),
      client.from("battles").select("id", { count: "exact", head: true }),
    ]);
    return { cafes: c.count ?? 0, drinks: d.count ?? 0, votes: b.count ?? 0 };
  }
  if (usingDemoData()) {
    return {
      cafes: demoCafes.length,
      drinks: demoDrinks.length,
      votes: demoDrinks.reduce((s, d) => s + d.battles, 0) / 2,
    };
  }
  return { cafes: 0, drinks: 0, votes: 0 };
}

/* ----------------------------------------------------------------- drinks */

export async function cafeDrinks(cafeId: string): Promise<Drink[]> {
  const client = db();
  if (client) {
    const { data, error } = await client
      .from("drink_cards").select("*").eq("cafe_id", cafeId).order("elo", { ascending: false });
    fail("cafeDrinks", error);
    return (data ?? []) as Drink[];
  }
  return usingDemoData()
    ? demoDrinks.filter((d) => d.cafe_id === cafeId).sort((a, b) => b.elo - a.elo)
    : [];
}

export async function getDrink(id: string): Promise<Drink | null> {
  const client = db();
  if (client) {
    const { data, error } = await client.from("drink_cards").select("*").eq("id", id).maybeSingle();
    if (error && error.code !== "22P02") fail("getDrink", error);
    return (data as Drink) ?? null;
  }
  return usingDemoData() ? demoDrinks.find((d) => d.id === id) ?? null : null;
}

export async function leaderboard(category: Category, area?: string, limit = 50): Promise<Drink[]> {
  const client = db();
  if (client) {
    let query = client
      .from("drink_cards").select("*").eq("category", category).gte("battles", MIN_BATTLES);
    if (area) query = query.eq("area", area);
    const { data, error } = await query.order("elo", { ascending: false }).limit(limit);
    fail("leaderboard", error);
    return (data ?? []) as Drink[];
  }
  if (!usingDemoData()) return [];
  return demoDrinks
    .filter((d) => d.category === category && d.battles >= MIN_BATTLES && (!area || d.area === area))
    .sort((a, b) => b.elo - a.elo)
    .slice(0, limit);
}

/** 1-based rank of a drink in its category leaderboard (all of Jaksel), or null if unranked. */
export async function drinkRank(drink: Drink): Promise<number | null> {
  if (drink.battles < MIN_BATTLES) return null;
  const board = await leaderboard(drink.category, undefined, 500);
  const i = board.findIndex((d) => d.id === drink.id);
  return i >= 0 ? i + 1 : null;
}

export async function kopiSusuIndex(): Promise<KopiSusuRow[]> {
  const client = db();
  if (client) {
    const { data, error } = await client
      .from("kopi_susu_index").select("*").order("avg_elo", { ascending: false });
    fail("kopiSusuIndex", error);
    return (data ?? []) as KopiSusuRow[];
  }
  if (!usingDemoData()) return [];
  const byArea = new Map<string, Drink[]>();
  for (const d of demoDrinks.filter((d) => d.category === "es-kopi-susu")) {
    byArea.set(d.area, [...(byArea.get(d.area) ?? []), d]);
  }
  return [...byArea.entries()]
    .map(([area, ds]) => ({
      area,
      drinks: ds.length,
      avg_price_idr: Math.round(ds.reduce((s, d) => s + (d.price_idr ?? 0), 0) / ds.length),
      avg_elo: Math.round(ds.reduce((s, d) => s + d.elo, 0) / ds.length),
      best_elo: Math.round(Math.max(...ds.map((d) => d.elo))),
    }))
    .sort((a, b) => b.avg_elo - a.avg_elo);
}

/* ---------------------------------------------------------------- battles */

export async function battlePair(category?: Category): Promise<[Drink, Drink] | null> {
  const client = db();
  if (client) {
    const { data, error } = await client.rpc("battle_pair", { p_category: category ?? null });
    fail("battlePair", error);
    const rows = (data ?? []) as Drink[];
    return rows.length === 2 ? [rows[0], rows[1]] : null;
  }
  if (!usingDemoData()) return null;
  const pool = demoDrinks.filter((d) => !category || d.category === category);
  if (pool.length < 2) return null;
  const a = pool[Math.floor(Math.random() * pool.length)];
  const rest = pool.filter((d) => d.cafe_id !== a.cafe_id);
  if (!rest.length) return null;
  return [a, rest[Math.floor(Math.random() * rest.length)]];
}

export async function recordBattle(a: string, b: string, winner: string, voter: string | null) {
  const client = db();
  if (client) {
    const { error } = await client.rpc("record_battle", {
      p_a: a, p_b: b, p_winner: winner, p_voter: voter,
    });
    fail("recordBattle", error);
    return;
  }
  if (!usingDemoData()) throw new Error("Database not configured");
  const da = demoDrinks.find((d) => d.id === a);
  const dbb = demoDrinks.find((d) => d.id === b);
  if (!da || !dbb || ![a, b].includes(winner) || a === b) throw new Error("invalid battle");
  const expected = 1 / (1 + 10 ** ((dbb.elo - da.elo) / 400));
  const sa = winner === a ? 1 : 0;
  da.elo += 32 * (sa - expected);
  dbb.elo += 32 * (1 - sa - (1 - expected));
  da.battles++; dbb.battles++;
  da.wins += sa; dbb.wins += 1 - sa;
}

/* --------------------------------------------------------------- checkins */

type SupabaseClient = NonNullable<ReturnType<typeof db>>;
type PhotoUpload = { bytes: Uint8Array; type: "image/webp" | "image/jpeg" };

/** Upload a check-in photo. Returns its storage path, or null when storage refused it (logged, never thrown). */
async function uploadPhoto(client: SupabaseClient, cafeId: string, photo: PhotoUpload): Promise<string | null> {
  const ext = photo.type === "image/webp" ? "webp" : "jpg";
  const path = `${cafeId}/${crypto.randomUUID()}.${ext}`;
  const up = await client.storage
    .from(PHOTO_BUCKET)
    .upload(path, photo.bytes, { contentType: photo.type, cacheControl: "31536000", upsert: false });
  if (up.error) {
    console.error(`check-in photo skipped: ${up.error.message}`);
    return null;
  }
  return path;
}

async function removePhoto(client: SupabaseClient, path: string | null | undefined) {
  if (!path) return;
  const { error } = await client.storage.from(PHOTO_BUCKET).remove([path]);
  if (error) console.error(`check-in photo not removed (${path}): ${error.message}`);
}

/** Existing drink id, or find or create the drink the user typed. Users can add a drink the cafe sells. */
async function resolveDrink(
  client: SupabaseClient,
  cafeId: string,
  input: { drinkId?: string | null; drinkName?: string | null; drinkCategory?: Category | null }
): Promise<string | null> {
  if (input.drinkId) return input.drinkId;
  if (!input.drinkName) return null;
  // Case-insensitive match first (unique index is on lower(name)).
  const existing = await client
    .from("drinks").select("id")
    .eq("cafe_id", cafeId).ilike("name", escapeLike(input.drinkName))
    .maybeSingle();
  if (existing.data) return existing.data.id;
  const { data, error } = await client
    .from("drinks")
    .insert({ cafe_id: cafeId, name: input.drinkName, category: input.drinkCategory ?? "other", source: "user" })
    .select("id")
    .single();
  fail("check-in drink", error);
  return data?.id ?? null;
}

/**
 * Point the cafe cover at its newest check-in photo, or clear it when none are left. Only touches
 * covers that came from check-ins; a Google or owner photo is never replaced.
 */
async function refreshCover(client: SupabaseClient, cafeId: string) {
  const latest = await client
    .from("checkins")
    .select("photo_path")
    .eq("cafe_id", cafeId)
    .not("photo_path", "is", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latest.error) return console.error(`cover not refreshed: ${latest.error.message}`);
  const path = (latest.data as { photo_path: string } | null)?.photo_path;
  const { error } = await client
    .from("cafes")
    .update({ photo_name: path ? `${STORED_PHOTO_PREFIX}${path}` : null })
    .eq("id", cafeId)
    .or(`photo_name.is.null,photo_name.like."${STORED_PHOTO_PREFIX}*"`);
  if (error) console.error(`cover not refreshed: ${error.message}`);
}

export async function createCheckin(input: {
  userEmail: string;
  cafeId: string;
  drinkId?: string | null;
  drinkName?: string | null;
  drinkCategory?: Category | null;
  rating: number;
  wifiOk: boolean | null;
  plugsOk: boolean | null;
  quietOk: boolean | null;
  photo?: PhotoUpload | null;
}): Promise<{ photoSaved: boolean }> {
  const client = db();
  if (client) {
    // A photo problem never blocks the check-in itself: the answers are what matter most.
    const photoPath = input.photo ? await uploadPhoto(client, input.cafeId, input.photo) : null;
    const drinkId = await resolveDrink(client, input.cafeId, input);
    const { error } = await client.from("checkins").insert({
      user_email: input.userEmail,
      cafe_id: input.cafeId,
      drink_id: drinkId,
      rating: input.rating,
      wifi_ok: input.wifiOk,
      plugs_ok: input.plugsOk,
      quiet_ok: input.quietOk,
      // Only send the column when there is a photo, so check-ins work before migration 0002 runs.
      ...(photoPath ? { photo_path: photoPath } : {}),
    });
    if (error) await removePhoto(client, photoPath);
    fail("createCheckin", error);
    if (photoPath) await refreshCover(client, input.cafeId);
    return { photoSaved: !input.photo || photoPath != null };
  }
  if (!usingDemoData()) throw new Error("Database not configured");
  const cafe = demoCafes.find((c) => c.id === input.cafeId);
  if (!cafe) throw new Error("cafe not found");
  const drink = demoDrinks.find((d) => d.id === input.drinkId);
  demoCheckins.unshift({
    id: crypto.randomUUID(),
    user_email: input.userEmail,
    cafe_id: cafe.id,
    rating: input.rating,
    created_at: new Date().toISOString(),
    cafe_name: cafe.name,
    area: cafe.area,
    drink_name: drink?.name ?? input.drinkName ?? null,
    drink_category: drink?.category ?? input.drinkCategory ?? null,
  });
  cafe.checkin_count++;
  return { photoSaved: !input.photo };
}

export async function userCheckins(email: string): Promise<Checkin[]> {
  const client = db();
  if (client) {
    const { data, error } = await client
      .from("checkins")
      .select("id, cafe_id, rating, created_at, cafes(name, area), drinks(name, category)")
      .eq("user_email", email)
      .order("created_at", { ascending: false })
      .limit(500);
    fail("userCheckins", error);
    type Row = {
      id: string; cafe_id: string; rating: number; created_at: string;
      cafes: { name: string; area: string } | null;
      drinks: { name: string; category: Category } | null;
    };
    return ((data ?? []) as unknown as Row[]).map((r) => ({
      id: r.id,
      cafe_id: r.cafe_id,
      rating: r.rating,
      created_at: r.created_at,
      cafe_name: r.cafes?.name ?? "Unknown cafe",
      area: r.cafes?.area ?? "",
      drink_name: r.drinks?.name ?? null,
      drink_category: r.drinks?.category ?? null,
    }));
  }
  return usingDemoData() ? demoCheckins.filter((c) => c.user_email === email) : [];
}

/** One of the user's own check-ins with every answer, for editing. Null when missing or not theirs. */
export async function getOwnCheckin(id: string, email: string): Promise<OwnCheckin | null> {
  const client = db();
  if (client) {
    // select("*") so this works before migration 0002 adds photo_path.
    const { data, error } = await client
      .from("checkins")
      .select("*, cafes(name, area)")
      .eq("id", id)
      .eq("user_email", email)
      .maybeSingle();
    if (error && error.code !== "22P02") fail("getOwnCheckin", error); // 22P02: not a uuid
    if (!data) return null;
    const r = data as {
      id: string; cafe_id: string; drink_id: string | null; rating: number; created_at: string;
      wifi_ok: boolean | null; plugs_ok: boolean | null; quiet_ok: boolean | null; photo_path?: string | null;
      cafes: { name: string; area: string } | null;
    };
    return {
      id: r.id,
      cafe_id: r.cafe_id,
      cafe_name: r.cafes?.name ?? "Unknown cafe",
      area: r.cafes?.area ?? "",
      drink_id: r.drink_id,
      rating: r.rating,
      wifi_ok: r.wifi_ok,
      plugs_ok: r.plugs_ok,
      quiet_ok: r.quiet_ok,
      photo_path: r.photo_path ?? null,
      created_at: r.created_at,
    };
  }
  if (!usingDemoData()) return null;
  const c = demoCheckins.find((x) => x.id === id && x.user_email === email);
  return c
    ? { ...c, drink_id: null, wifi_ok: null, plugs_ok: null, quiet_ok: null, photo_path: null }
    : null;
}

/** Edit the answers, drink and photo of the user's own check-in. Null when missing or not theirs. */
export async function updateCheckin(
  id: string,
  email: string,
  input: {
    drinkId?: string | null;
    drinkName?: string | null;
    drinkCategory?: Category | null;
    rating: number;
    wifiOk: boolean | null;
    plugsOk: boolean | null;
    quietOk: boolean | null;
    photo?: PhotoUpload | null;
    removePhoto?: boolean;
  }
): Promise<{ photoSaved: boolean } | null> {
  const own = await getOwnCheckin(id, email);
  if (!own) return null;
  const client = db();
  if (!client) {
    const c = demoCheckins.find((x) => x.id === id);
    if (c) c.rating = input.rating;
    return { photoSaved: !input.photo };
  }

  const newPath = input.photo ? await uploadPhoto(client, own.cafe_id, input.photo) : null;
  // Replace when a new photo uploaded, clear when asked, otherwise leave the photo alone.
  const photoChange = newPath ? { photo_path: newPath } : input.removePhoto && own.photo_path ? { photo_path: null } : {};
  const drinkId = await resolveDrink(client, own.cafe_id, input);
  const { error } = await client
    .from("checkins")
    .update({
      drink_id: drinkId,
      rating: input.rating,
      wifi_ok: input.wifiOk,
      plugs_ok: input.plugsOk,
      quiet_ok: input.quietOk,
      ...photoChange,
    })
    .eq("id", id)
    .eq("user_email", email);
  if (error) await removePhoto(client, newPath);
  fail("updateCheckin", error);
  if ("photo_path" in photoChange) {
    await removePhoto(client, own.photo_path);
    await refreshCover(client, own.cafe_id);
  }
  return { photoSaved: !input.photo || newPath != null };
}

/** Delete the user's own check-in and its photo. Drinks it added stay, since others may have voted on them. */
export async function deleteCheckin(id: string, email: string): Promise<boolean> {
  const own = await getOwnCheckin(id, email);
  if (!own) return false;
  const client = db();
  if (!client) {
    const i = demoCheckins.findIndex((x) => x.id === id);
    if (i >= 0) {
      demoCheckins.splice(i, 1);
      const cafe = demoCafes.find((c) => c.id === own.cafe_id);
      if (cafe) cafe.checkin_count--;
    }
    return true;
  }
  const { error } = await client.from("checkins").delete().eq("id", id).eq("user_email", email);
  fail("deleteCheckin", error);
  if (own.photo_path) {
    await removePhoto(client, own.photo_path);
    await refreshCover(client, own.cafe_id);
  }
  return true;
}

/* ----------------------------------------------------------------- claims */

export async function createClaim(input: {
  cafeId: string;
  userEmail: string;
  ownerName: string;
  instagram: string | null;
  menu: MenuItem[];
}) {
  const client = db();
  if (client) {
    const { error } = await client.from("cafe_claims").insert({
      cafe_id: input.cafeId,
      user_email: input.userEmail,
      owner_name: input.ownerName,
      instagram: input.instagram,
      menu: input.menu,
    });
    fail("createClaim", error);
    return;
  }
  if (!usingDemoData()) throw new Error("Database not configured");
}
