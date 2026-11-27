import { NextResponse } from "next/server";
import { cafeAreaRank, getCafe } from "@/lib/data";
import { areaName } from "@/lib/areas";
import { photoData, storyCard } from "@/lib/story-card";

const pct = (v: number | null) => (v == null ? "?" : `${v}%`);

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const cafe = await getCafe((await params).id);
  if (!cafe) return NextResponse.json({ error: "Cafe not found" }, { status: 404 });
  const rank = await cafeAreaRank(cafe);
  const area = areaName(cafe.area);

  return storyCard({
    eyebrow: `Work cafe ranking · ${area}`,
    headline: rank ? `#${rank.rank}` : `${cafe.wfc_score ?? "?"}`,
    title: cafe.name,
    subtitle: rank ? `Out of ${rank.total} scored cafes in ${area}` : `Work score in ${area}`,
    photo: await photoData(cafe.photo_name),
    stats: [
      { label: "wifi", value: pct(cafe.wifi_score) },
      { label: "plugs", value: pct(cafe.plugs_score) },
      { label: "quiet", value: pct(cafe.quiet_score) },
    ],
    footer: "Find work cafes at",
  });
}
