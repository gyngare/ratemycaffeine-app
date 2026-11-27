/**
 * Estimate work friendliness (wifi, plugs, quiet, overall) for each cafe from its public
 * Google reviews using Claude, and pull out drinks that reviewers mention so battles have
 * something to compare on day one.
 *
 *   pnpm score:cafes                    # cafes never scored or scored > 30 days ago
 *   pnpm score:cafes --limit=20         # try a small batch first
 *   pnpm score:cafes --area=senopati --force
 *
 * Needs GOOGLE_MAPS_API_KEY, ANTHROPIC_API_KEY (or `ant auth login`), Supabase env vars.
 */
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"] as const;
  })
);

function need(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name}. Add it to .env.local.`);
    process.exit(1);
  }
  return v;
}

const GOOGLE_KEY = need("GOOGLE_MAPS_API_KEY");
const supabase = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false },
});
const anthropic = new Anthropic();

const CATEGORY_IDS = ["es-kopi-susu", "latte", "americano", "manual-brew", "matcha", "non-coffee", "other"] as const;

const Signal = z.object({
  score: z.number().int().nullable().describe("0 to 100, or null when reviews say nothing about it"),
  evidence: z.string().describe("Short quote or paraphrase that supports the score, empty if null"),
});

const Assessment = z.object({
  wifi: Signal,
  plugs: Signal,
  quiet: Signal,
  work_friendly: Signal,
  confidence: z.enum(["low", "medium", "high"]),
  summary: z.string(),
  drinks: z.array(
    z.object({
      name: z.string(),
      category: z.enum(CATEGORY_IDS),
      price_idr: z.number().int().nullable(),
    })
  ),
});
type Assessment = z.infer<typeof Assessment>;

const SYSTEM = `You assess Jakarta cafes for people who want to work or study there (WFC, "work from cafe").
You get a cafe's name, its Google rating, and up to five public reviews, often in Indonesian or mixed Indonesian and English.

Score each signal from 0 to 100:
- wifi: how usable the internet is. Cues: "wifi kenceng/cepat/stabil" is good, "wifi lemot/ga ada wifi" is bad.
- plugs: how easy it is to get a power outlet. Cues: "colokan banyak", "stop kontak" is good, "susah colokan" is bad.
- quiet: how calm it is for focused work. Cues: "tenang", "sepi", "cozy" is good, "rame", "berisik", "musik kencang" is bad.
- work_friendly: overall suitability for a few hours of laptop work. Cues: "cocok buat nugas/WFC/kerja", comfortable seating, long stays tolerated.

Rules:
- Use only what the reviews say. When a signal is not mentioned, return null for it. Do not guess from the cafe name.
- work_friendly may be inferred from the other signals and general comments about atmosphere and seating.
- confidence: "high" when several reviews discuss working there, "medium" when one or two do, "low" otherwise.
- summary: one plain English sentence under 25 words describing what working there is like. No hyphens, no exclamation marks, no marketing words.
- drinks: list drinks that reviewers say they ordered or that the cafe serves. Use the cafe's own name for the drink in sentence case (for example "Es kopi susu aren"). Map iced milk coffee with palm sugar or similar house blends to "es-kopi-susu". Include price_idr only when a review states the price. Return an empty list when no drink is named. Skip food.`;

type Review = {
  rating?: number;
  text?: { text: string };
  originalText?: { text: string; languageCode?: string };
  relativePublishTimeDescription?: string;
};

async function placeDetails(placeId: string) {
  const res = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
    headers: { "X-Goog-Api-Key": GOOGLE_KEY, "X-Goog-FieldMask": "reviews,editorialSummary" },
  });
  if (!res.ok) throw new Error(`Places details ${res.status}: ${await res.text()}`);
  return (await res.json()) as { reviews?: Review[]; editorialSummary?: { text: string } };
}

const clamp = (n: number | null) => (n == null ? null : Math.max(0, Math.min(100, Math.round(n))));

type CafeRow = { id: string; place_id: string; name: string; area: string; google_rating: number | null; google_rating_count: number };

async function assess(cafe: CafeRow): Promise<Assessment | null> {
  const details = await placeDetails(cafe.place_id);
  const reviews = (details.reviews ?? [])
    .map((r) => ({ rating: r.rating, when: r.relativePublishTimeDescription, text: r.originalText?.text ?? r.text?.text ?? "" }))
    .filter((r) => r.text.trim());

  const content = [
    `Cafe: ${cafe.name} (${cafe.area}, Jakarta Selatan)`,
    `Google rating: ${cafe.google_rating ?? "n/a"} from ${cafe.google_rating_count} ratings`,
    details.editorialSummary?.text ? `Google summary: ${details.editorialSummary.text}` : null,
    reviews.length
      ? `Reviews:\n${reviews.map((r, i) => `${i + 1}. [${r.rating ?? "?"} stars, ${r.when ?? "unknown date"}] ${r.text}`).join("\n")}`
      : "Reviews: none available",
  ]
    .filter(Boolean)
    .join("\n\n");

  const response = await anthropic.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 8000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(Assessment) },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") {
    console.warn(`  ${cafe.name}: declined (${response.stop_details?.category ?? "no category"})`);
    return null;
  }
  return response.parsed_output ?? null;
}

async function save(cafe: CafeRow, a: Assessment) {
  const { error } = await supabase
    .from("cafes")
    .update({
      wifi_score: clamp(a.wifi.score),
      plugs_score: clamp(a.plugs.score),
      quiet_score: clamp(a.quiet.score),
      wfc_score: clamp(a.work_friendly.score),
      score_confidence: a.confidence,
      score_summary: a.summary,
      scored_at: new Date().toISOString(),
    })
    .eq("id", cafe.id);
  if (error) throw new Error(`update ${cafe.name}: ${error.message}`);

  for (const d of a.drinks.slice(0, 8)) {
    const name = d.name.trim();
    if (!name) continue;
    const { error: e } = await supabase
      .from("drinks")
      .insert({ cafe_id: cafe.id, name, category: d.category, price_idr: d.price_idr, source: "reviews" });
    if (e && e.code !== "23505") console.warn(`  drink "${name}": ${e.message}`); // 23505: already listed
  }
}

async function main() {
  // Each cafe costs one billed Google review lookup plus one Claude call, so default to a small batch.
  const limit = Number(args.get("limit") ?? 100);
  const staleBefore = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();

  let query = supabase
    .from("cafes")
    .select("id, place_id, name, area, google_rating, google_rating_count")
    .not("place_id", "like", "osm:%") // needs Google reviews; OpenStreetMap cafes are scored by check ins
    .order("google_rating_count", { ascending: false })
    .limit(limit);
  if (!args.has("force")) query = query.or(`scored_at.is.null,scored_at.lt.${staleBefore}`);
  if (args.get("area")) query = query.eq("area", args.get("area")!);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const cafes = (data ?? []) as CafeRow[];
  console.log(`Scoring ${cafes.length} cafes...`);

  let done = 0;
  let failed = 0;
  const queue = [...cafes];
  const worker = async () => {
    for (let cafe = queue.shift(); cafe; cafe = queue.shift()) {
      try {
        const a = await assess(cafe);
        if (a) await save(cafe, a);
        done++;
        console.log(`[${done + failed}/${cafes.length}] ${cafe.name}: work ${a?.work_friendly.score ?? "?"}, ${a?.drinks.length ?? 0} drinks, ${a?.confidence ?? "skipped"}`);
      } catch (e) {
        failed++;
        if (e instanceof Anthropic.RateLimitError) queue.push(cafe);
        console.error(`  ${cafe.name}: ${e instanceof Error ? e.message : e}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  console.log(`\nDone. ${done} scored, ${failed} failed.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
