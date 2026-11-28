import { getCafe } from "@/lib/data";
import { areaName } from "@/lib/areas";
import { ogImage, OG_SIZE } from "@/lib/og-image";
import { photoData } from "@/lib/story-card";

export const alt = "Cafe work scores on Rate My Caffeine";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const cafe = await getCafe((await params).id);
  if (!cafe) return ogImage({ eyebrow: "Jakarta Selatan", title: "Work friendly cafes" });
  const scores = [
    cafe.wifi_score != null && `Wifi ${cafe.wifi_score}%`,
    cafe.plugs_score != null && `Plugs ${cafe.plugs_score}%`,
    cafe.quiet_score != null && `Quiet ${cafe.quiet_score}%`,
  ].filter(Boolean);
  return ogImage({
    eyebrow: `Work cafe · ${areaName(cafe.area)}`,
    title: cafe.name,
    subtitle: scores.length ? scores.join("  ·  ") : "Not rated yet. Be the first to check in.",
    photo: await photoData(cafe.photo_name),
    badge: cafe.wfc_score != null ? `${cafe.wfc_score}` : "New",
  });
}