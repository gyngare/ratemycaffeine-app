import "server-only";
import { db, usingDemoData } from "./db";
import { demoCafes, demoCheckins, demoDrinks } from "./demo-data";
import { distanceM } from "./areas";
import { cachedCafeCards } from "./cafe-cache";
import { isOpenNow, parseHours } from "./hours";

/** A score at or above this counts as "good" in the cafes filters. */
export const GOOD_SCORE = 70;
import { PHOTO_BUCKET, STORED_PHOTO_PREFIX, photoUrl } from "./format";
import {
  MIN_BATTLES,
  type Cafe,
  type CafePhoto,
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
  /** Filters from the cafes filter sheet. Scores use GOOD_SCORE as the bar. */
  openNow?: boolean;
  goodWifi?: boolean;
  goodPlugs?: boolean;
  quiet?: boolean;
}): Promise<Cafe[]> {
  const { area, q, lat, lng, limit = 60, openNow, goodWifi, goodPlugs, quiet } = opts;
  const near = lat != null && lng != null;
  let rows: Cafe[];

  if (db()) {
    // One cached list of every cafe (a few hundred rows), filtered here. Most visits skip the database.
    const needle = q?.toLowerCase();
    rows = (await cachedCafeCards()).filter(
      (c) =>
        (!area || c.area === area) &&
        (!needle || c.name.toLowerCase().includes(needle)) &&
        (!near || (Math.abs(c.lat - lat) <= 0.023 && Math.abs(c.lng - lng) <= 0.023))
    );
  } else if (usingDemoData()) {
    rows = demoCafes
      .filter((c) => !area || c.area === area)
      .filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => (b.wfc_score ?? 0) - (a.wfc_score ?? 0));
  } else {
    rows = [];
  }

  if (openNow || goodWifi || goodPlugs || quiet) {
    const now = new Date();
    rows = rows.filter(
      (c) =>
        (!openNow || isOpenNow(parseHours(c.opening_hours), now) === true) &&
        (!goodWifi || (c.wifi_score ?? 0) >= GOOD_SCORE) &&
        (!goodPlugs || (c.plugs_score ?? 0) >= GOOD_SCORE) &&
        (!quiet || (c.quiet_score ?? 0) >= GOOD_SCORE)
    );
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
      // Rated = has a work score after blending in check ins.
      client.from("cafe_cards").select("id", { count: "exact", head: true }).not("wfc_score", "is", null),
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

export async function leaderboard(category: Category, area?: string, limit = 50, minBattles = MIN_BATTLES): Promise<Drink[]> {
  const client = db();
  if (client) {
    let query = client
      .from("drink_cards").select("*").eq("category", category).gte("battles", minBattles);
    if (area) query = query.eq("area", area);
    const { data, error } = await query.order("elo", { ascending: false }).limit(limit);
    fail("leaderboard", error);
    return (data ?? []) as Drink[];
  }
  if (!usingDemoData()) return [];
  return demoDrinks
    .filter((d) => d.category === category && d.battles >= minBattles && (!area || d.area === area))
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

export async function recordBattle(a: string, b: string, winner: string, voter: string | null, device: string | null = null) {
  const client = db();
  if (client) {
    const args = { p_a: a, p_b: b, p_winner: winner, p_voter: voter };
    let { error } = await client.rpc("record_battle", device ? { ...args, p_device: device } : args);
    // Before migration 0004 the function has no device argument: record the vote without it.
    if (error && device && (error.code === "PGRST202" || /p_device|function/i.test(error.message))) {
      ({ error } = await client.rpc("record_battle", args));
    }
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
 * Re-pick the cafe cover from its photos: the owner's newest, else the most liked, else the oldest.
 * Covers from Google are never replaced. See refresh_cafe_cover in migration 0003.
 */
async function refreshCover(client: SupabaseClient, cafeId: string) {
  const { error } = await client.rpc("refresh_cafe_cover", { p_cafe: cafeId });
  if (error) console.error(`cover not refreshed: ${error.message}`);
}

/** Record a stored photo in the gallery. Logged, never thrown, so a check-in is never lost over it. */
async function addGalleryPhoto(
  client: SupabaseClient,
  row: { cafe_id: string; path: string; source: "checkin" | "owner"; user_email: string; checkin_id?: string | null }
) {
  const { error } = await client.from("cafe_photos").insert(row);
  if (error) console.error(`gallery photo not recorded: ${error.message}`);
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
}): Promise<{ photoSaved: boolean; id: string | null }> {
  const client = db();
  if (client) {
    // A photo problem never blocks the check-in itself: the answers are what matter most.
    const photoPath = input.photo ? await uploadPhoto(client, input.cafeId, input.photo) : null;
    const drinkId = await resolveDrink(client, input.cafeId, input);
    const { data: inserted, error } = await client
      .from("checkins")
      .insert({
        user_email: input.userEmail,
        cafe_id: input.cafeId,
        drink_id: drinkId,
        rating: input.rating,
        wifi_ok: input.wifiOk,
        plugs_ok: input.plugsOk,
        quiet_ok: input.quietOk,
        // Only send the column when there is a photo, so check-ins work before migration 0002 runs.
        ...(photoPath ? { photo_path: photoPath } : {}),
      })
      .select("id")
      .single();
    if (error) await removePhoto(client, photoPath);
    fail("createCheckin", error);
    if (photoPath) {
      await addGalleryPhoto(client, {
        cafe_id: input.cafeId,
        checkin_id: inserted?.id ?? null,
        path: photoPath,
        source: "checkin",
        user_email: input.userEmail,
      });
      await refreshCover(client, input.cafeId);
    }
    return { photoSaved: !input.photo || photoPath != null, id: inserted?.id ?? null };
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
  return { photoSaved: !input.photo, id: null };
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
    // The gallery row follows the check-in's photo: old one out, new one in.
    if (own.photo_path) await client.from("cafe_photos").delete().eq("path", own.photo_path);
    if (newPath) {
      await addGalleryPhoto(client, { cafe_id: own.cafe_id, checkin_id: id, path: newPath, source: "checkin", user_email: email });
    }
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
  // The gallery row goes with it (cafe_photos.checkin_id cascades).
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

/* ----------------------------------------------------------------- photos */

/** Reads for features from migration 0003 degrade to empty instead of breaking the page. */
function soft(context: string, error: { message: string } | null) {
  if (error) console.error(`${context}: ${error.message}`);
  return !error;
}

/** Visible photos of a cafe, in cover order, with whether the viewer liked each one. */
export async function cafePhotos(cafeId: string, viewer: string | null): Promise<CafePhoto[]> {
  const client = db();
  if (!client) return [];
  const { data, error } = await client
    .from("cafe_photos")
    .select("id, cafe_id, path, source, user_email, likes, created_at")
    .eq("cafe_id", cafeId)
    .eq("hidden", false)
    .order("likes", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(48);
  if (!soft("cafePhotos", error) || !data) return [];
  let liked = new Set<string>();
  if (viewer && data.length) {
    const likes = await client
      .from("photo_likes")
      .select("photo_id")
      .eq("user_email", viewer)
      .in("photo_id", data.map((p) => p.id));
    liked = new Set((likes.data ?? []).map((l) => l.photo_id as string));
  }
  const rows = data.map((p) => ({
    id: p.id as string,
    cafe_id: p.cafe_id as string,
    url: photoUrl(`${STORED_PHOTO_PREFIX}${p.path}`) ?? "",
    source: p.source as CafePhoto["source"],
    likes: p.likes as number,
    liked: liked.has(p.id),
    mine: viewer != null && p.user_email === viewer,
    created_at: p.created_at as string,
  }));
  // Owner photos first, matching the cover rule.
  return [...rows.filter((r) => r.source === "owner"), ...rows.filter((r) => r.source !== "owner")];
}

/** Owner upload. Only the email that claimed the cafe may add owner photos. */
export async function addOwnerPhoto(cafeId: string, email: string, photo: PhotoUpload): Promise<"ok" | "forbidden" | "failed"> {
  const client = db();
  if (!client) return "failed";
  const cafe = await getCafe(cafeId);
  if (!cafe || cafe.claimed_by !== email) return "forbidden";
  const path = await uploadPhoto(client, cafeId, photo);
  if (!path) return "failed";
  const { error } = await client.from("cafe_photos").insert({ cafe_id: cafeId, path, source: "owner", user_email: email });
  if (error) {
    await removePhoto(client, path);
    console.error(`owner photo not recorded: ${error.message}`);
    return "failed";
  }
  await refreshCover(client, cafeId);
  return "ok";
}

/** Like or unlike. Returns the new count, or null when the photo does not exist. */
export async function togglePhotoLike(photoId: string, email: string): Promise<number | null> {
  const client = db();
  if (!client) return null;
  const { data, error } = await client.rpc("toggle_photo_like", { p_photo: photoId, p_email: email });
  if (error) {
    if (/not found|22P02|foreign key/i.test(`${error.message} ${error.code}`)) return null;
    fail("togglePhotoLike", error);
  }
  return data as number;
}

/** One report per person per photo; three reports hide it. False when already reported. */
export async function reportPhoto(photoId: string, email: string, reason: string | null): Promise<boolean | null> {
  const client = db();
  if (!client) return null;
  const { data, error } = await client.rpc("report_photo", { p_photo: photoId, p_email: email, p_reason: reason });
  if (error) {
    if (/not found|22P02|foreign key/i.test(`${error.message} ${error.code}`)) return null;
    fail("reportPhoto", error);
  }
  return data as boolean;
}

/* ------------------------------------------------------------ saved cafes */

export async function isSaved(cafeId: string, email: string): Promise<boolean> {
  const client = db();
  if (!client) return false;
  const { data, error } = await client
    .from("saved_cafes").select("cafe_id").eq("cafe_id", cafeId).eq("user_email", email).maybeSingle();
  return soft("isSaved", error) && !!data;
}

/** Save or unsave. Returns whether the cafe is saved afterwards. */
export async function toggleSaved(cafeId: string, email: string): Promise<boolean> {
  const client = db();
  if (!client) return false;
  if (await isSaved(cafeId, email)) {
    const { error } = await client.from("saved_cafes").delete().eq("cafe_id", cafeId).eq("user_email", email);
    fail("toggleSaved", error);
    return false;
  }
  const { error } = await client.from("saved_cafes").insert({ cafe_id: cafeId, user_email: email });
  fail("toggleSaved", error);
  return true;
}

export async function savedCafes(email: string): Promise<Cafe[]> {
  const client = db();
  if (!client) return [];
  const { data, error } = await client
    .from("saved_cafes").select("cafe_id, created_at").eq("user_email", email).order("created_at", { ascending: false }).limit(60);
  if (!soft("savedCafes", error) || !data?.length) return [];
  const ids = data.map((s) => s.cafe_id as string);
  const cafes = await client.from("cafe_cards").select("*").in("id", ids);
  if (!soft("savedCafes cards", cafes.error)) return [];
  const byId = new Map(((cafes.data ?? []) as Cafe[]).map((c) => [c.id, c]));
  return ids.map((id) => byId.get(id)).filter((c): c is Cafe => !!c);
}

/* -------------------------------------------------------- cafe suggestions */

export async function createSuggestion(input: { name: string; area: string | null; note: string | null; email: string | null }) {
  const client = db();
  if (!client) return;
  const { error } = await client.from("cafe_suggestions").insert({
    name: input.name,
    area: input.area,
    note: input.note,
    user_email: input.email,
  });
  fail("createSuggestion", error);
}

/* -------------------------------------------------------- weekly highlights */

export type WeeklyHighlights = {
  topCafe: { id: string; name: string; area: string; checkins: number } | null;
  topDrink: { id: string; name: string; cafe_name: string; wins: number } | null;
  photos: { id: string; url: string; cafe_id: string; cafe_name: string }[];
  checkins: number;
  votes: number;
};

/** What happened in the last 7 days, for the "This week in Jaksel" strip. */
export async function weeklyHighlights(): Promise<WeeklyHighlights> {
  const empty: WeeklyHighlights = { topCafe: null, topDrink: null, photos: [], checkins: 0, votes: 0 };
  const client = db();
  if (!client) return empty;
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const [ck, bt, ph] = await Promise.all([
    client.from("checkins").select("cafe_id, cafes(name, area)").gte("created_at", since).limit(2000),
    client.from("battles").select("winner").gte("created_at", since).limit(5000),
    client
      .from("cafe_photos")
      .select("id, path, cafe_id, cafes(name)")
      .eq("hidden", false)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const top = <K,>(keys: K[]) => {
    const m = new Map<K, number>();
    for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  };

  type CkRow = { cafe_id: string; cafes: { name: string; area: string } | null };
  const ckRows = soft("weekly checkins", ck.error) ? ((ck.data ?? []) as unknown as CkRow[]) : [];
  const cafeTop = top(ckRows.map((r) => r.cafe_id));
  const cafeRow = cafeTop && ckRows.find((r) => r.cafe_id === cafeTop[0]);

  const winners = soft("weekly battles", bt.error) ? (bt.data ?? []).map((b) => b.winner as string) : [];
  const drinkTop = top(winners);
  const drink = drinkTop ? await getDrink(drinkTop[0]) : null;

  type PhRow = { id: string; path: string; cafe_id: string; cafes: { name: string } | null };
  const phRows = soft("weekly photos", ph.error) ? ((ph.data ?? []) as unknown as PhRow[]) : [];

  return {
    topCafe: cafeTop && cafeRow?.cafes
      ? { id: cafeTop[0], name: cafeRow.cafes.name, area: cafeRow.cafes.area, checkins: cafeTop[1] }
      : null,
    topDrink: drink && drinkTop ? { id: drink.id, name: drink.name, cafe_name: drink.cafe_name, wins: drinkTop[1] } : null,
    photos: phRows.map((r) => ({
      id: r.id,
      url: photoUrl(`${STORED_PHOTO_PREFIX}${r.path}`) ?? "",
      cafe_id: r.cafe_id,
      cafe_name: r.cafes?.name ?? "",
    })),
    checkins: ckRows.length,
    votes: winners.length,
  };
}

/** How many photos the user has shared, for passport badges. */
export async function userPhotoCount(email: string): Promise<number> {
  const client = db();
  if (!client) return 0;
  const { count, error } = await client
    .from("cafe_photos").select("id", { count: "exact", head: true }).eq("user_email", email).eq("hidden", false);
  return soft("userPhotoCount", error) ? (count ?? 0) : 0;
}
/* ------------------------------------------------------------------ cover notifications */

/** Whether a photo is its cafe's cover right now, and who took it. */
export async function photoCoverState(photoId: string) {
  const client = db();
  if (!client) return null;
  const { data } = await client
    .from("cafe_photos")
    .select("path, user_email, cafe_id, cafes(name, photo_name)")
    .eq("id", photoId)
    .maybeSingle();
  if (!data) return null;
  const cafe = (Array.isArray(data.cafes) ? data.cafes[0] : data.cafes) as { name: string; photo_name: string | null } | null;
  return {
    isCover: cafe?.photo_name === `${STORED_PHOTO_PREFIX}${data.path}`,
    owner: data.user_email as string,
    cafeId: data.cafe_id as string,
    cafeName: cafe?.name ?? "the cafe",
  };
}

/** Push "Your photo is now the cover" to the photographer's browsers that opted in. */
export async function notifyCover(email: string, cafeId: string, cafeName: string) {
  const client = db();
  if (!client) return;
  const { pushReady, sendPush } = await import("./push");
  if (!pushReady()) return;
  const { data } = await client.from("push_subscriptions").select("*").eq("user_email", email).contains("topics", ["photo"]);
  for (const row of data ?? []) {
    await sendPush(row, {
      title: "Your photo is now the cover",
      body: `People liked your photo of ${cafeName} the most. It now leads the cafe page.`,
      url: `/cafes/${cafeId}?source=push-photo`,
      tag: `cover-${cafeId}`,
    });
  }
}
