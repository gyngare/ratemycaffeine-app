import { NextResponse } from "next/server";
import { drinkRank, getDrink } from "@/lib/data";
import { areaName } from "@/lib/areas";
import { formatIdr } from "@/lib/format";
import { categoryLabel } from "@/lib/types";
import { photoData, storyCard } from "@/lib/story-card";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const drink = await getDrink((await params).id);
  if (!drink) return NextResponse.json({ error: "Drink not found" }, { status: 404 });
  const rank = await drinkRank(drink);
  const label = categoryLabel(drink.category).toLowerCase();

  return storyCard({
    eyebrow: rank ? `Best ${label} in Jaksel` : `${categoryLabel(drink.category)} battle`,
    headline: rank ? `#${rank}` : "New",
    title: drink.name,
    subtitle: `${drink.cafe_name} · ${areaName(drink.area)}`,
    photo: await photoData(drink.photo_name),
    stats: [
      { label: "votes won", value: drink.battles ? `${Math.round((drink.wins / drink.battles) * 100)}%` : "0%" },
      { label: "battles", value: String(drink.battles) },
      ...(drink.price_idr ? [{ label: "price", value: formatIdr(drink.price_idr)! }] : []),
    ],
    footer: "Disagree? Vote at",
  });
}
