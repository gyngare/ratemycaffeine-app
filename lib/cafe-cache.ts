import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "./db";
import type { Cafe } from "./types";

const TAG = "cafe-cards";

/**
 * Every cafe card, sorted by work score, cached for 60 seconds across requests.
 * The cafes list, area filters, search and Near me all read from this one copy, so a visit
 * costs no database round trip. Check ins and photo changes clear it straight away.
 */
export const cachedCafeCards = unstable_cache(
  async (): Promise<Cafe[]> => {
    const client = db();
    if (!client) return [];
    const { data, error } = await client
      .from("cafe_cards")
      .select("*")
      .order("wfc_score", { ascending: false, nullsFirst: false })
      .order("checkin_count", { ascending: false })
      .order("name")
      .limit(5000);
    if (error) throw new Error(`cafe_cards: ${error.message}`);
    return (data ?? []) as Cafe[];
  },
  [TAG],
  { revalidate: 60, tags: [TAG] }
);

/** Call after anything that changes a score, a check in count or a cover photo. */
export function refreshCafeList() {
  revalidateTag(TAG, { expire: 0 });
}
