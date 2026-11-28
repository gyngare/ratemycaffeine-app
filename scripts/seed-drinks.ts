/**
 * Starter drinks so drink battles and the leaderboard work on day one. Free: Supabase only.
 *
 *   pnpm seed:drinks --dry-run   # show what would be added
 *   pnpm seed:drinks             # add them (safe to run again, existing drinks are kept)
 *
 * Deliberately conservative, so nothing on the site is made up:
 * - Well known chains get one signature drink whose name is widely published.
 * - Kopi chains get an es kopi susu. Other coffee shops get a latte and an americano, which
 *   practically every espresso bar sells.
 * - Bakeries, tea and dessert places get nothing.
 * Drinks are marked source = 'seed'. Owners who claim their page replace them with their real menu.
 * Edit CHAINS below to add or correct drinks, then run again.
 */
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

type Category = "es-kopi-susu" | "latte" | "americano" | "manual-brew" | "matcha" | "non-coffee" | "other";
type Seed = { name: string; category: Category };

const dryRun = process.argv.includes("--dry-run");

const CHAINS: { match: RegExp; drinks: Seed[] }[] = [
  { match: /\bstarbucks\b/i, drinks: [{ name: "Caffè Latte", category: "latte" }, { name: "Caffè Americano", category: "americano" }] },
  { match: /\bkopi kenangan\b/i, drinks: [{ name: "Kopi Kenangan Mantan", category: "es-kopi-susu" }] },
  { match: /\btuku\b/i, drinks: [{ name: "Es Kopi Susu Tetangga", category: "es-kopi-susu" }] },
  { match: /^fore\b/i, drinks: [{ name: "Aren Latte", category: "es-kopi-susu" }, { name: "Americano", category: "americano" }] },
  { match: /\b(janji jiwa|tomoro|point coffee|kopi nako|flash coffee|kopi kalyan|kopibrug|kopitagram)\b/i, drinks: [{ name: "Es Kopi Susu", category: "es-kopi-susu" }] },
];

const COFFEE_NAME = /\b(coffee|kopi|koffie|cofee|coffe|espresso|roaster|roasters|brew|kafe|cafe|café|caffe)\b/i;
const NOT_COFFEE = /\b(bakery|cake|cakery|cheesecake|matcha|tea|chai|ice cream|kaya toast|bagel|dimsum)\b/i;
const KOPI = /\bkopi\b/i;

function need(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing ${name}. Add it to .env or .env.local.`);
    process.exit(1);
  }
  return v;
}

async function cuisines(): Promise<Map<string, string>> {
  // OpenStreetMap cuisine tags from the last import, keyed like cafes.place_id.
  try {
    const els = JSON.parse(await readFile(".cache/osm-cafes.json", "utf8")) as { type: string; id: number; tags?: Record<string, string> }[];
    return new Map(els.map((e) => [`osm:${e.type}/${e.id}`, (e.tags?.cuisine ?? "").toLowerCase()]));
  } catch {
    return new Map();
  }
}

function drinksFor(name: string, cuisine: string): Seed[] {
  const chain = CHAINS.find((c) => c.match.test(name));
  if (chain) return chain.drinks;
  const coffeeShop = cuisine.includes("coffee") || COFFEE_NAME.test(name);
  if (!coffeeShop || NOT_COFFEE.test(name)) return [];
  if (KOPI.test(name)) return [{ name: "Es Kopi Susu", category: "es-kopi-susu" }, { name: "Americano", category: "americano" }];
  return [{ name: "Latte", category: "latte" }, { name: "Americano", category: "americano" }];
}

async function main() {
  const supabase = createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const [{ data: cafes, error }, tags] = await Promise.all([supabase.from("cafes").select("id, name, place_id").limit(5000), cuisines()]);
  if (error) throw new Error(`Could not read cafes: ${error.message}`);
  const { data: existing, error: dErr } = await supabase.from("drinks").select("cafe_id, name").limit(20000);
  if (dErr) throw new Error(`Could not read drinks: ${dErr.message}`);
  const have = new Set((existing ?? []).map((d) => `${d.cafe_id}|${d.name.toLowerCase()}`));

  const rows = (cafes ?? []).flatMap((c) =>
    drinksFor(c.name, tags.get(c.place_id) ?? "")
      .filter((d) => !have.has(`${c.id}|${d.name.toLowerCase()}`))
      .map((d) => ({ cafe_id: c.id, name: d.name, category: d.category, source: "seed", _cafe: c.name }))
  );

  const byCat = rows.reduce<Record<string, number>>((m, r) => ((m[r.category] = (m[r.category] ?? 0) + 1), m), {});
  console.log(`${rows.length} starter drinks for ${new Set(rows.map((r) => r.cafe_id)).size} cafes.`, byCat);
  console.table(rows.slice(0, 15).map((r) => ({ cafe: r._cafe, drink: r.name, category: r.category })));
  if (dryRun) return console.log("Dry run, nothing saved.");

  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200).map((r) => ({ cafe_id: r.cafe_id, name: r.name, category: r.category, source: r.source }));
    const { error: insErr } = await supabase.from("drinks").insert(batch);
    if (insErr) throw new Error(`Insert failed: ${insErr.message}${/source_check/.test(insErr.message) ? " (run migration 0003 first)" : ""}`);
  }
  console.log("Saved. Battles now have drinks to compare.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});